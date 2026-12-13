#!/usr/bin/env node
'use strict';
// Hook script for the AL agent team. Usage: al-hook.cjs <guard|stop|init> <profile>
// guard = PreToolUse (deny/ask), stop = Stop/SubagentStop (artifact check, blocks at most once),
// init = SessionStart (records the plugin root for the agent-scoped hooks, see ROOT_MARKER).
// Spec-driven checks (requirement IDs, coverage, alignment, spec sync, contract-split isolation) apply to dossiers
// whose 00-overview.md has a "**Workflow:**" line; older dossiers keep the previous checks.
// Any internal error fails open (exit 0) so a script bug never blocks the agents.
// Copilot runtime hooks are fail-closed for preToolUse: a non-zero exit denies the tool call.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cp = require('node:child_process');

const [kind, profile] = process.argv.slice(2);
const LOG = path.join(os.tmpdir(), 'al-agent-team-hooks.log');
// Agent-scoped (frontmatter) hooks get no ${PLUGIN_ROOT}; their bootstrap reads the plugin root from this file.
const ROOT_MARKER = path.join(os.tmpdir(), 'al-agent-team-root.txt');
const PLUGIN_ROOT = path.dirname(__dirname);

function log(msg) {
  try {
    fs.appendFileSync(LOG, `${new Date().toISOString()} [${kind}:${profile}] ${msg}\n`);
  } catch { /* logging is best effort */ }
}

function emit(obj) {
  process.stdout.write(JSON.stringify(obj));
}

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', c => (raw += c));
process.stdin.on('end', () => {
  try {
    const ev = normalize(raw.trim() ? JSON.parse(raw) : {});
    if (process.env.AL_HOOK_DEBUG) log(`event=${ev.hook_event_name} agent=${ev.agent_type} tool=${ev.tool_name} input=${JSON.stringify(ev.tool_input || {}).slice(0, 300)}`);
    if (kind === 'init' || (kind === 'guard' && profile === 'global')) rememberRoot();
    if (kind === 'guard') guard(ev);
    else if (kind === 'stop') { rememberRoot(); stop(ev); }
  } catch (e) {
    log(`error ${e && e.stack}`);
  }
  process.exit(0);
});

// Accepts the VS Code compatible (snake_case) and the camelCase payload of the Copilot runtime.
function normalize(ev) {
  let input = ev.tool_input !== undefined ? ev.tool_input : ev.toolArgs;
  if (typeof input === 'string') {
    try { input = JSON.parse(input); } catch { input = { input }; }
  }
  return {
    ...ev,
    hook_event_name: ev.hook_event_name || ev.hookEventName,
    tool_name: ev.tool_name || ev.toolName || '',
    tool_input: input || {},
    agent_type: [ev.agent_type, ev.agentType, ev.agent_name, ev.agentName, ev.agent_display_name, ev.agentDisplayName].filter(Boolean).join(' '),
    stop_hook_active: ev.stop_hook_active || ev.stopHookActive,
  };
}

function rememberRoot() {
  try {
    let current = null;
    try { current = fs.readFileSync(ROOT_MARKER, 'utf8').trim(); } catch { /* first run */ }
    if (current !== PLUGIN_ROOT) fs.writeFileSync(ROOT_MARKER, PLUGIN_ROOT);
  } catch (e) {
    log(`cannot write ${ROOT_MARKER}: ${e && e.message}`);
  }
}

// ---------- guard (PreToolUse) ----------

// VS Code tool names, Copilot runtime names (edit, create, apply_patch, ...) and Claude names (Edit, Write) reported for PascalCase PreToolUse.
const EDIT_TOOL = /^(edit|create|write|multiedit|notebookedit|str_replace|str_replace_editor|apply_patch)$|create_file|replace_string|multi_replace|insert_edit|apply_patch|applyPatch|edit_file|edit_notebook|write_file|create_directory|editFiles|createFile/i;
const GIT_WRITE = /\bgit\b(?:\s+-C\s+\S+)?\s+(commit|push|add|rm|mv|reset|checkout|switch|stash|merge|rebase|cherry-pick|revert|tag|restore|clean|worktree|branch\s+-[dDmM])\b/;

function decide(decision, reason) {
  log(`${decision}: ${reason}`);
  emit({
    permissionDecision: decision,
    permissionDecisionReason: reason,
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: decision,
      permissionDecisionReason: reason,
      additionalContext: reason,
    },
  });
}

function commandOf(ev) {
  const ti = ev.tool_input || {};
  return typeof ti.command === 'string' ? ti.command : '';
}

function editedPaths(ev) {
  const ti = ev.tool_input || {};
  const out = [];
  for (const k of ['filePath', 'file_path', 'path', 'uri', 'notebook_path']) if (typeof ti[k] === 'string') out.push(ti[k]);
  if (Array.isArray(ti.files)) for (const f of ti.files) out.push(typeof f === 'string' ? f : f && (f.filePath || f.path));
  if (Array.isArray(ti.replacements)) for (const r of ti.replacements) if (r && r.filePath) out.push(r.filePath);
  for (const k of ['input', 'patch', 'patchText']) {
    if (typeof ti[k] === 'string') for (const m of ti[k].matchAll(/^\*\*\* (?:Add|Update|Delete) File: (.+)$/gm)) out.push(m[1].trim());
  }
  return out.filter(Boolean).map(p => String(p).replace(/\\/g, '/'));
}

// Agent-scoped profiles apply to their own agent only. Subagent tool calls carry agent_type;
// without this check the orchestrator profile denied edits made by its subagents (e.g. TDD Implementer).
const PROFILE_AGENT = {
  delivery: /delivery/i,
  orchestrator: /orchestrator/i,
  reviewer: /quality.?reviewer/i,
  provisioner: /container.?provisioner/i,
  docker: /docker.?provisioner/i,
  explainer: /explainer/i,
};

// "guard auto" (hooks.json) picks the profile from agent_type, so subagent-only agents need no frontmatter hook.
// Agents a user can select directly keep their frontmatter hook (a top-level agent's calls carry no agent_type);
// auto skips them to avoid running their rules twice.
const AUTO_ORDER = ['test-author', 'test-reviewer', 'alignment', 'triage', 'contract', 'implementer', 'delivery', 'reviewer', 'judge', 'retro'];
const FRONTMATTER_PROFILES = new Set(['orchestrator', 'explainer', 'provisioner', 'docker']);

function matchesAgent(key, agent) {
  const owner = PROFILE_AGENT[key];
  return !!owner && (typeof owner === 'function' ? owner(agent) : owner.test(agent));
}

function autoProfile(agent) {
  if (!agent) return null;
  if ([...FRONTMATTER_PROFILES].some(k => matchesAgent(k, agent))) return null;
  return AUTO_ORDER.find(k => matchesAgent(k, agent)) || null;
}

function guard(ev) {
  const name = String(ev.tool_name || '');
  const agent = String(ev.agent_type || '');
  const active = profile === 'auto' ? autoProfile(agent) : profile;
  if (!active) return;
  if (profile !== 'auto' && PROFILE_AGENT[profile] && agent && !matchesAgent(profile, agent)) return;
  const cmd = commandOf(ev);
  const isEdit = EDIT_TOOL.test(name);
  const paths = isEdit ? editedPaths(ev) : [];
  const isRead = !isEdit && READ_TOOL.test(name);
  const readPaths = isRead ? readTargets(ev) : [];
  const rules = PROFILES[active];
  if (!rules) return;
  let cached;
  const info = () => (cached === undefined ? (cached = workspaceInfo(ev)) : cached);
  for (const rule of rules) {
    const r = rule({ name, cmd, paths, isRead, readPaths, ev, info });
    if (r) return decide(r[0], r[1]);
  }
}

const gitWrite = ({ cmd }) =>
  GIT_WRITE.test(cmd) ? ['deny', 'This agent must not change git state. Hand git operations to the AL Delivery agent.'] : null;

const noAlEdits = ({ paths }) =>
  paths.some(p => /\.al$/i.test(p)) ? ['deny', 'This agent must not edit .al files.'] : null;

const onlyFiles = (pattern, label) => ({ paths }) => {
  const bad = paths.filter(p => !pattern.test(p));
  return bad.length ? ['deny', `This agent may only edit ${label}. Blocked: ${bad.join(', ')}`] : null;
};

const pushRule = ({ cmd }) => {
  if (/--no-verify/.test(cmd) && /\bgit\b/.test(cmd)) return ['deny', 'Never bypass git hooks (--no-verify).'];
  if (/\bgit\b[^\n;|&]*\bpush\b/.test(cmd)) {
    if (/--force|--force-with-lease|(^|\s)-f(\s|$)|--delete/.test(cmd)) return ['deny', 'Force-push or remote branch deletion is not allowed.'];
    return ['ask', 'Push is only allowed after the user\'s explicit go-ahead for the push and PR. Confirm that you approved it.'];
  }
  return null;
};

const appStagingRule = ({ cmd }) =>
  /\bgit\s+add\b[^\n;|&]*\.app\b/.test(cmd) ? ['deny', 'Never stage build output (*.app).'] : null;

const PROFILES = {
  global: [pushRule, appStagingRule],
  delivery: [
    pushRule,
    ({ cmd }) =>
      /(^|[\s;|&(])az\s+(repos|devops|pipelines|boards|login|account)\b/.test(cmd)
        ? ['deny', 'Use the azure-devops MCP tools for Azure DevOps, never the az CLI.'] : null,
    appStagingRule,
    ({ cmd }) =>
      /\bgit\s+add\b\s+(-A|--all|\.)(\s|$|[;|&])/.test(cmd)
        ? ['ask', 'Blanket staging may include unrelated WIP of the user. Stage only the files of this phase.'] : null,
    ({ cmd }) =>
      /\bgit\s+(reset\s+--hard|clean\s+-\w*f|checkout\s+--\s+\.)/.test(cmd)
        ? ['ask', 'Destructive git command: this can discard uncommitted work.'] : null,
    noAlEdits,
  ],
  orchestrator: [
    gitWrite,
    onlyFiles(/(^|\/)00-overview\.md$|\/docs\/features(\/[^/]*)?$/i, '00-overview.md and the dossier folder'),
  ],
  reviewer: [
    ({ name }) =>
      /fix_al_(file|workspace)/.test(name) ? ['deny', 'Review only: fix_al_file/fix_al_workspace change code.'] : null,
    gitWrite,
    onlyFiles(/(^|\/)06-quality-review\.md$/i, '06-quality-review.md'),
  ],
  provisioner: [
    gitWrite,
    ({ cmd }) =>
      /\bdocker\s+(run|compose)\b/.test(cmd) ? ['deny', 'No local Docker fallback; use the COSMO Alpaca container tools.'] : null,
    onlyFiles(/(^|\/)launch\.json$/i, 'launch.json'),
  ],
  docker: [
    gitWrite,
    ({ cmd }) =>
      /\bdocker\s+(system|container|image|volume)\s+prune\b/i.test(cmd)
        ? ['deny', 'No bulk cleanup. Remove only the containers the user named, one Remove-BcContainer call each.'] : null,
    ({ cmd }) =>
      /\b(Remove-(Bc|Nav)Container)\b|\bdocker\s+(rm|rmi|container\s+rm)\b/i.test(cmd)
        ? ['ask', 'This deletes a container. Only containers the user named explicitly in this conversation may be removed.'] : null,
    ({ cmd }) =>
      /\bdocker\s+(run|compose)\b/i.test(cmd) ? ['deny', 'Create BC containers with BcContainerHelper (New-BcContainer), not docker run.'] : null,
    onlyFiles(/(^|\/)launch\.json$/i, 'launch.json'),
  ],
  explainer: [
    onlyFiles(/(^|\/)docs\/code-analysis\/.+\.md$/i, 'markdown files under docs/code-analysis/'),
  ],
};


// ---------- spec-driven helpers ----------

const REQ_ID = /\b[A-Z][A-Z0-9]{1,7}-\d{4,8}-\d{2,3}\b/g;
const CLARIFY = /\[(NEEDS CLARIFICATION|KLÄRUNG NÖTIG)\b/i;

function gitOut(args, cwd) {
  try {
    return cp.execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000 }).trim();
  } catch { return null; }
}

function overviewField(text, label) {
  const m = new RegExp(`\\*\\*${label}:\\*\\*\\s*([^\\n]*)`, 'i').exec(text || '');
  if (!m) return null;
  const v = m[1].replace(/<[^>]*>/g, '').replace(/[`*]/g, '').trim();
  return v || null;
}

// Facts about a dossier: workflow (null = legacy dossier without "**Workflow:**"), app/test folder as absolute paths.
function dossierFacts(dir, root) {
  const text = dir ? readText(path.join(dir, '00-overview.md')) : null;
  const wf = overviewField(text, 'Workflow');
  const workflow = wf ? (wf.toLowerCase().match(/contract-split|standard|bugfix|do-it/) || [null])[0] : null;
  const base = root || (dir ? path.resolve(dir, '..', '..', '..') : process.cwd());
  const folder = (label, dflt) => {
    const raw = (overviewField(text, label) || dflt).split(/[\s(·]/)[0].replace(/\\/g, '/').replace(/\/+$/, '') || dflt;
    return path.resolve(base, raw);
  };
  return { dir, text, workflow, app: folder('App folder', 'app'), test: folder('Test folder', 'test') };
}

function workspaceInfo(ev) {
  const cwd = ev.cwd || process.cwd();
  const root = gitOut(['rev-parse', '--show-toplevel'], cwd) || cwd;
  const dir = newestDossier([cwd, root, process.cwd()]);
  return { cwd, root, ...dossierFacts(dir, root) };
}

function within(file, folder) {
  const rel = path.relative(folder, file);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function absPath(p, info) {
  let s = String(p).replace(/^file:\/\/\/?/i, '');
  try { s = decodeURIComponent(s); } catch { /* keep */ }
  s = s.replace(/\\/g, '/');
  if (/^\/[A-Za-z]:\//.test(s)) s = s.slice(1);
  return path.resolve(info.root || info.cwd, s);
}

function activeReqs(dir) {
  const text = readText(path.join(dir, '01-requirements.md')) || '';
  const active = new Set();
  const removed = new Set();
  const sections = [];
  for (const sec of text.split(/^## /m)) {
    const title = sec.split('\n', 1)[0];
    const kind = /^(ADDED|MODIFIED)\b/i.test(title) ? 'active' : /^REMOVED\b/i.test(title) ? 'removed' : null;
    if (!kind) continue;
    sections.push({ kind, body: sec });
    for (const line of sec.split('\n')) if (/^###\s/.test(line)) for (const id of line.match(REQ_ID) || []) (kind === 'active' ? active : removed).add(id);
  }
  return { text, sections, active: [...active], removed: [...removed] };
}

function alFiles(folder, out = [], depth = 0) {
  if (depth > 8 || out.length > 3000) return out;
  let entries;
  try { entries = fs.readdirSync(folder, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const p = path.join(folder, e.name);
    if (e.isDirectory()) alFiles(p, out, depth + 1);
    else if (/\.al$/i.test(e.name)) out.push(p);
  }
  return out;
}

function scenarioTags(folder) {
  const ids = new Set();
  for (const f of alFiles(folder)) {
    const t = readText(f) || '';
    for (const m of t.matchAll(/\[SCENARIO\b([^\]]*)\]/gi)) for (const id of m[1].match(REQ_ID) || []) ids.add(id);
  }
  return ids;
}

function missingIds(ids, text, where) {
  const miss = ids.filter(id => !(text || '').includes(id));
  return miss.length ? [`${where} does not mention the requirement(s) ${miss.join(', ')}.`] : [];
}

// ---------- contract-split isolation and spec-driven guard rules ----------

// Read and search tools (VS Code, Copilot runtime and Claude names).
const READ_TOOL = /^(read|view|grep|glob|ls|search|codebase)$|read_?file|view_file|list_?dir|listdirectory|file_search|grep_search|text_search|semantic_search|find_?files|findtextinfiles|get_file|open_file|search_workspace|search_codebase/i;
const SEARCH_TOOL = /grep|glob|search|codebase|find/i;
const READ_CMD = /(^|[\s;|&(])(cat|type|more|less|head|tail|gc|Get-Content|Select-String|sls|findstr|grep|rg|ls|dir|gci|Get-ChildItem|tree|code|notepad|cp|copy|Copy-Item|xcopy|robocopy|Compress-Archive|tar|7z)(\s|$)/i;
const GIT_READ = /\bgit\b(?:\s+-C\s+\S+)?\s+(diff|show|log|blame|grep|cat-file|archive|difftool|stash\s+show)\b/;
const GRAPH_TOOL = /prism|find_references|object_to_source|find_flows|find_rimd|find_commits/i;

function readTargets(ev) {
  const ti = ev.tool_input || {};
  const out = [];
  for (const k of ['filePath', 'file_path', 'path', 'uri', 'notebook_path', 'dirPath', 'directory', 'folder', 'includePattern', 'include_pattern', 'include', 'glob']) {
    if (typeof ti[k] === 'string' && ti[k].trim()) out.push(ti[k]);
  }
  for (const k of ['paths', 'filePaths', 'files', 'uris']) {
    if (Array.isArray(ti[k])) for (const f of ti[k]) out.push(typeof f === 'string' ? f : f && (f.filePath || f.path || f.uri));
  }
  if (/^glob$/i.test(String(ev.tool_name)) && typeof ti.pattern === 'string') out.push(ti.pattern);
  return out.filter(Boolean).map(String);
}

function mentionsFolder(cmd, folder, i) {
  const rel = path.relative(i.root || i.cwd, folder).replace(/\\/g, '/');
  const norm = cmd.replace(/\\/g, '/');
  if (norm.toLowerCase().includes(folder.replace(/\\/g, '/').toLowerCase())) return true;
  if (!rel || rel.startsWith('..')) return false;
  const esc = rel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[\\s"'=/])(\\./)?${esc}(/|["'\\s]|$)`, 'i').test(norm);
}

// side: which folder and dossier files this agent must not see; own: the folder it works in.
function hidden({ label, why, hide, own, files }) {
  return ({ name, cmd, isRead, readPaths, info }) => {
    const i = info();
    const ownDir = own(i);
    const folders = hide(i);
    const blocked = p => {
      const a = absPath(p, i);
      if (files.includes(path.basename(a).toLowerCase())) return true;
      return folders.some(f => within(a, f) && !(ownDir && within(a, ownDir) && within(ownDir, f)));
    };
    if (GRAPH_TOOL.test(name)) return ['deny', `${label}: no code-graph tools here, they show the other side's code. ${why}`];
    if (isRead) {
      if (!readPaths.length && SEARCH_TOOL.test(name)) {
        return ['deny', `${label}: restrict the search to the folders you may read (includePattern/path); a workspace-wide search includes hidden files. ${why}`];
      }
      const broad = readPaths.filter(p => /^\s*(\*|\/?\*\*)/.test(p));
      if (broad.length) return ['deny', `${label}: pattern ${broad.join(', ')} is too broad, it covers hidden files. Start the pattern with your own folder. ${why}`];
      const bad = readPaths.filter(blocked);
      if (bad.length) return ['deny', `${label}: you may not read ${bad.join(', ')}. ${why}`];
    }
    if (cmd) {
      if (GIT_READ.test(cmd)) return ['deny', `${label}: git history and diffs show the other side's code. ${why}`];
      if (READ_CMD.test(cmd) && (folders.some(f => mentionsFolder(cmd, f, i)) || files.some(f => cmd.toLowerCase().includes(f)))) {
        return ['deny', `${label}: this command reads hidden files. ${why}`];
      }
    }
    return null;
  };
}

function onlyWhere(label, allow) {
  return ({ paths, info }) => {
    if (!paths.length) return null;
    const i = info();
    const bad = paths.filter(p => !allow(absPath(p, i), i));
    return bad.length ? ['deny', `This agent may only edit ${label}. Blocked: ${bad.join(', ')}`] : null;
  };
}

const isFile = (...names) => a => names.includes(path.basename(a).toLowerCase());

const TEST_SIDE_HIDDEN = ['02-design.md', '04b-impl-log.md', '04c-triage.md', '04c-to-implementer.md', '06b-alignment.md'];
const IMPL_SIDE_HIDDEN = ['03-test-plan.md', '04a-test-log.md', '04d-test-review.md', '04c-triage.md', '04c-to-test-author.md', '06b-alignment.md'];

const testSide = hidden({
  label: 'Contract-split isolation',
  why: 'Tests are written from the spec (01), the contract (02b-contract.md) and the test plan only. If the contract is not enough, report CONTRACT CHANGE NEEDED.',
  hide: i => [i.app],
  own: i => i.test,
  files: TEST_SIDE_HIDDEN,
});

const implSide = hidden({
  label: 'Contract-split isolation',
  why: 'The implementation is written from the spec (01), the design (02) and the contract (02b-contract.md) only; tests are judged by the Integration Triage.',
  hide: i => [i.test],
  own: i => i.app,
  files: IMPL_SIDE_HIDDEN,
});

const noTestRuns = ({ name, cmd }) =>
  /runtests|run_tests|runTests/i.test(name) || /\bal(\.exe)?\s+runtests\b|Run-TestsIn(Bc|Nav)Container|Invoke-\w*Test/i.test(cmd)
    ? ['deny', 'The AL Implementer does not run tests in contract-split; test output shows the tests. Report the build evidence, the Integration Triage runs the suite.'] : null;

// Orchestrator: no implementation subagent while 01 still has clarification markers.
const clarifyRule = ({ name, ev, info }) => {
  if (!/subagent|^agent$|^task$|invoke_?agent|delegate/i.test(name)) return null;
  const input = JSON.stringify(ev.tool_input || {});
  if (!/TDD Implementer|AL Implementer|Contract Designer|Test Author/i.test(input)) return null;
  if (/\btrivial\b/i.test(input)) return null;
  const i = info();
  if (!i.dir || !i.workflow) return null;
  const text = readText(path.join(i.dir, '01-requirements.md')) || '';
  return CLARIFY.test(text)
    ? ['deny', '01-requirements.md still contains [NEEDS CLARIFICATION] markers. Resolve them with the user (Requirements Analyst updates 01) before implementation starts.'] : null;
};

// Delivery: no push of a spec-driven feature before the spec sync.
const specSyncPushRule = ({ cmd, info }) => {
  if (!/\bgit\b[^\n;|&]*\bpush\b/.test(cmd) || /--delete/.test(cmd)) return null;
  const i = info();
  if (!i.dir || !i.workflow || i.workflow === 'do-it') return null;
  const branch = gitOut(['rev-parse', '--abbrev-ref', 'HEAD'], i.root) || '';
  const key = path.basename(i.dir).split('-')[0];
  if (key && key.toUpperCase() !== 'NA' && branch && !branch.includes(key)) return null;
  const text = readText(path.join(i.dir, '01-requirements.md'));
  if (text === null || /^## Spec sync\b/m.test(text)) return null;
  return ['deny', `${path.basename(i.dir)}/01-requirements.md has no "## Spec sync" section. Run the AL Requirements Analyst in mode sync (skill al-spec-driven) and commit docs/specs before pushing.`];
};

Object.assign(PROFILE_AGENT, {
  'test-author': /test.?author/i,
  'test-reviewer': /test.?reviewer/i,
  implementer: a => /implementer/i.test(a) && !/tdd/i.test(a),
  contract: /contract/i,
  triage: /triage/i,
  alignment: /alignment/i,
  judge: /judge/i,
  retro: /retrospective/i,
});

PROFILES.orchestrator.unshift(clarifyRule);
PROFILES.delivery.unshift(specSyncPushRule);

Object.assign(PROFILES, {
  'test-author': [gitWrite, testSide, onlyWhere('the test folder and 04a-test-log.md', (a, i) => within(a, i.test) || isFile('04a-test-log.md')(a))],
  'test-reviewer': [gitWrite, testSide, onlyWhere('04d-test-review.md', isFile('04d-test-review.md'))],
  implementer: [gitWrite, implSide, noTestRuns, onlyWhere('the app folder and 04b-impl-log.md', (a, i) => (within(a, i.app) && !within(a, i.test)) || isFile('04b-impl-log.md')(a))],
  contract: [gitWrite, onlyWhere('the app folder and 02b-contract.md', (a, i) => (within(a, i.app) && !within(a, i.test)) || isFile('02b-contract.md')(a))],
  triage: [gitWrite, onlyWhere('04c-triage.md, 04c-to-implementer.md and 04c-to-test-author.md', isFile('04c-triage.md', '04c-to-implementer.md', '04c-to-test-author.md'))],
  alignment: [
    ({ name }) => /fix_al_(file|workspace)/.test(name) ? ['deny', 'Review only.'] : null,
    gitWrite,
    onlyWhere('06b-alignment.md', isFile('06b-alignment.md')),
  ],
  judge: [gitWrite, ({ paths }) => paths.length ? ['deny', 'The AL Judge is read-only; the orchestrator logs its decisions.'] : null],
  retro: [gitWrite, onlyWhere('08-postmortem.md, docs/lessons/ and docs/specs/constitution.md', (a, i) =>
    isFile('08-postmortem.md')(a) || within(a, path.join(i.root || i.cwd, 'docs', 'lessons')) || a.replace(/\\/g, '/').endsWith('docs/specs/constitution.md'))],
});

// ---------- stop / subagent stop ----------

function newestDossier(startDirs) {
  const seen = new Set();
  const candidates = [];
  const probe = dir => {
    const features = path.join(dir, 'docs', 'features');
    let entries;
    try { entries = fs.readdirSync(features, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (!e.isDirectory()) continue;
      const f = path.join(features, e.name, '00-overview.md');
      try { candidates.push({ dir: path.join(features, e.name), mtime: fs.statSync(f).mtimeMs }); } catch { /* no overview */ }
    }
  };
  for (const start of startDirs.filter(Boolean)) {
    let d = path.resolve(start);
    for (let i = 0; i < 4; i++) {
      if (!seen.has(d)) { seen.add(d); probe(d); }
      const parent = path.dirname(d);
      if (parent === d) break;
      d = parent;
    }
    try {
      for (const e of fs.readdirSync(start, { withFileTypes: true })) if (e.isDirectory() && !e.name.startsWith('.') && e.name !== 'node_modules') probe(path.join(start, e.name));
    } catch { /* unreadable */ }
  }
  candidates.sort((a, b) => b.mtime - a.mtime);
  const best = candidates[0];
  return best && Date.now() - best.mtime < 24 * 3600 * 1000 ? best.dir : null;
}

function readText(file) {
  try { return fs.readFileSync(file, 'utf8'); } catch { return null; }
}

function artifact(dir, file, { min = 100, headings = [] } = {}) {
  const text = readText(path.join(dir, file));
  if (text === null) return [`${file} does not exist in ${dir}. Write it before finishing.`];
  const problems = [];
  if (text.length < min) problems.push(`${file} is almost empty.`);
  for (const h of headings) if (!text.includes(h)) problems.push(`${file} lacks the section "${h}".`);
  return problems;
}

function trivialAsserts(cwd) {
  const out = [];
  let root;
  try {
    root = cp.execFileSync('git', ['-C', cwd, 'rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const status = cp.execFileSync('git', ['-C', root, 'status', '--porcelain', '-uall'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    for (const line of status.split('\n')) {
      const file = line.slice(3).trim();
      if (!/\.al$/i.test(file)) continue;
      const text = readText(path.join(root, file));
      if (text && /Assert\.(IsTrue\(\s*true\b|IsFalse\(\s*false\b)/i.test(text)) out.push(file);
    }
  } catch { /* not a git repo */ }
  return out;
}

function greenEvidence(dir) {
  const text = readText(path.join(dir, '04-implementation-log.md'));
  if (!text) return [];
  const section = text.split(/^## /m).find(s => /^GREEN\b/.test(s));
  const body = (section || '').replace(/^GREEN[^\n]*\n?/, '').replace(/<[^>]*>/g, '').trim();
  if (body.length < 40) return [];
  const evidence = /\b(pass(ed)?|bestanden|success|user|manual|manuell|AL Test Tool)\b|\b\d+\s*(\/|of|von)\s*\d+\b|0 (errors?|warnings?|fehler|warnungen)/i;
  return evidence.test(body) ? [] : ['The GREEN section of 04-implementation-log.md has no evidence (al_build summary and per-method test counts or an explicit "user runs the tests" note).'];
}

// Spec-driven checks of 01-requirements.md (dossiers with a "**Workflow:**" line).
function requirementProblems(dir, workflow) {
  const r = activeReqs(dir);
  const p = [];
  if (!r.text) return p;
  if (workflow === 'bugfix') {
    for (const h of ['## Bug', '## Reproduction', '## Spec impact']) if (!r.text.includes(h)) p.push(`01-requirements.md lacks the section "${h}" (skill al-bugfix).`);
    if (!(r.text.match(REQ_ID) || []).length) p.push('01-requirements.md names no requirement ID: for a deviation the violated IDs, for a gap a delta with new IDs (skill al-spec-driven).');
  } else {
    if (!/^## Capabilities\b/m.test(r.text)) p.push('01-requirements.md lacks the section "## Capabilities" (skill al-spec-driven).');
    if (!r.active.length && !r.removed.length) p.push('01-requirements.md has no requirement with ID under "## ADDED/MODIFIED/REMOVED Requirements" (heading format: ### <PREFIX>-<WORKITEM>-<NN> – <title>, skill al-spec-driven).');
  }
  for (const s of r.sections.filter(x => x.kind === 'active')) {
    for (const block of s.body.split(/^###\s/m).slice(1)) {
      const head = block.split('\n', 1)[0].trim();
      const id = (head.match(REQ_ID) || [])[0];
      if (!id) { p.push(`Requirement heading without a valid ID: "### ${head}".`); continue; }
      if (!/\b(GIVEN|GEGEBEN)\b/i.test(block)) p.push(`${id} has no GIVEN/WHEN/THEN scenario.`);
    }
  }
  const heads = (r.text.match(/^###\s.*$/gm) || []).map(h => (h.match(REQ_ID) || [])[0]).filter(Boolean);
  const dup = [...new Set(heads.filter((x, n) => heads.indexOf(x) !== n))];
  if (dup.length) p.push(`Duplicate requirement IDs in 01-requirements.md: ${dup.join(', ')}.`);
  return p;
}

function section(text, heading) {
  const start = (text || '').indexOf(heading);
  if (start < 0) return '';
  const rest = text.slice(start + heading.length);
  const next = rest.search(/^## /m);
  return next < 0 ? rest : rest.slice(0, next);
}

function scenarioProblems(facts, ids) {
  if (!ids.length) return [];
  const tags = scenarioTags(facts.test);
  const miss = ids.filter(id => !tags.has(id));
  return miss.length ? [`No AL test in ${facts.test} carries "// [SCENARIO <ID>]" for ${miss.join(', ')}. Tag every [Test] procedure with the requirement it proves.`] : [];
}

// /al-do-it: the change must not add objects, fields, enum values, public procedures or events.
function notTrivial(root) {
  const status = gitOut(['status', '--porcelain', '-uall'], root);
  if (status === null) return [];
  const added = status.split('\n').filter(l => /^(\?\?|A.)\s/.test(l) && /\.al"?$/i.test(l)).map(l => l.slice(3).trim());
  const diff = gitOut(['diff', 'HEAD', '--unified=0', '--', '*.al'], root) || '';
  const decl = diff.split('\n')
    .filter(l => /^[+-](?![+-])/.test(l))
    .map(l => l.slice(1))
    .filter(l => /^\s*(procedure\s|\[(Integration|Business|Internal)Event\b|(table|tableextension|page|pageextension|codeunit|report|reportextension|enum|enumextension|interface|query|xmlport|permissionset|permissionsetextension)\s+\d+)/i.test(l)
      || /^\s*field\(\s*\d+\s*;/i.test(l) || /^\s*value\(\s*\d+\s*;/i.test(l));
  const found = [];
  if (added.length) found.push(`new AL files: ${added.join(', ')}`);
  if (decl.length) found.push(`changed declarations: ${decl.slice(0, 5).map(s => s.trim()).join(' | ')}`);
  return found.length ? [`Workflow do-it allows no new objects, fields, enum values, public procedures or events, but the working tree has ${found.join('; ')}. Stop and report "not trivial" to the orchestrator (skill al-do-it).`] : [];
}

function constitutionJustChanged(dir, root) {
  try {
    const c = fs.statSync(path.join(root, 'docs', 'specs', 'constitution.md')).mtimeMs;
    if (Date.now() - c > 30 * 60 * 1000) return false;
    let d = 0;
    try { d = fs.statSync(path.join(dir, '02-design.md')).mtimeMs; } catch { /* no design */ }
    return c > d;
  } catch { return false; }
}

const v2 = f => !!f.workflow;

const STOP_CHECKS = {
  requirements: (dir, cwd, f) => [...artifact(dir, '01-requirements.md', { min: 300 }), ...(v2(f) ? requirementProblems(dir, f.workflow) : [])],
  architect: (dir, cwd, f) => {
    if (v2(f) && constitutionJustChanged(dir, f.root)) return [];
    const problems = artifact(dir, '02-design.md', { min: 300, headings: ['## Object inventory'] });
    if (v2(f) && !problems.length && f.workflow !== 'bugfix') problems.push(...missingIds(activeReqs(dir).active, readText(path.join(dir, '02-design.md')), '02-design.md (REQ column of the object inventory)'));
    return problems;
  },
  planner: (dir, cwd, f) => {
    const problems = artifact(dir, '03-test-plan.md', { min: 300, headings: ['## Scenarios', '## Coverage matrix'] });
    if (v2(f) && !problems.length) problems.push(...missingIds(activeReqs(dir).active, section(readText(path.join(dir, '03-test-plan.md')), '## Coverage matrix'), 'The coverage matrix of 03-test-plan.md'));
    return problems;
  },
  implementer: (dir, cwd, f) => {
    const problems = [...artifact(dir, '04-implementation-log.md', { min: 100 }), ...greenEvidence(dir)];
    const bad = trivialAsserts(cwd);
    if (bad.length) problems.push(`Trivial always-true assertions found in: ${bad.join(', ')}. Replace them with real assertions.`);
    if (f.workflow === 'do-it') problems.push(...notTrivial(f.root));
    else if (v2(f) && /^## RED\b/m.test(readText(path.join(dir, '04-implementation-log.md')) || '')) {
      const r = activeReqs(dir);
      if (f.workflow === 'bugfix') {
        const ids = [...new Set(r.text.match(REQ_ID) || [])];
        const tags = scenarioTags(f.test);
        if (ids.length && !ids.some(id => tags.has(id))) problems.push(`The reproduction test carries none of the bug's requirement IDs (${ids.join(', ')}) in its "// [SCENARIO <ID>]" tag.`);
      } else problems.push(...scenarioProblems(f, r.active));
    }
    return problems;
  },
  contract: (dir, cwd, f) => {
    const problems = artifact(dir, '02b-contract.md', { min: 300, headings: ['## Folders', '## Public API', '## Data contract', '## Error labels', '## Seams'] });
    if (!problems.length) problems.push(...missingIds(activeReqs(dir).active, readText(path.join(dir, '02b-contract.md')), '02b-contract.md'));
    return problems;
  },
  'test-author': (dir, cwd, f) => {
    const problems = artifact(dir, '04a-test-log.md', { min: 100, headings: ['## RED against contract'] });
    const bad = trivialAsserts(cwd);
    if (bad.length) problems.push(`Trivial always-true assertions found in: ${bad.join(', ')}. Replace them with real assertions.`);
    problems.push(...scenarioProblems(f, activeReqs(dir).active));
    return problems;
  },
  'test-reviewer': (dir, cwd, f) => {
    const problems = artifact(dir, '04d-test-review.md', { min: 200, headings: ['## Outcome'] });
    if (!problems.length) problems.push(...missingIds(activeReqs(dir).active, readText(path.join(dir, '04d-test-review.md')), '04d-test-review.md'));
    return problems;
  },
  'impl-split': dir => {
    const problems = artifact(dir, '04b-impl-log.md', { min: 100, headings: ['## Build & analyzers'] });
    const body = section(readText(path.join(dir, '04b-impl-log.md')), '## Build & analyzers');
    if (!problems.length && !/\b0\s*(errors?|fehler)\b/i.test(body)) problems.push('The "## Build & analyzers" section of 04b-impl-log.md has no al_build evidence (0 errors / 0 warnings).');
    return problems;
  },
  triage: dir => [
    ...artifact(dir, '04c-triage.md', { min: 200, headings: ['### Test run', '### Verdicts', '### Outcome'] }),
    ...artifact(dir, '04c-to-implementer.md', { min: 10 }),
    ...artifact(dir, '04c-to-test-author.md', { min: 10 }),
  ],
  alignment: (dir, cwd, f) => {
    const problems = artifact(dir, '06b-alignment.md', { min: 200 });
    const text = readText(path.join(dir, '06b-alignment.md')) || '';
    if (!problems.length && !/^#{2,3} Outcome\b/m.test(text)) problems.push('06b-alignment.md lacks an "Outcome" section.');
    if (!problems.length && f.workflow !== 'do-it') problems.push(...missingIds(activeReqs(dir).active, text, '06b-alignment.md'));
    return problems;
  },
  docs: dir => artifact(dir, '05-user-documentation.md', { min: 300 }),
  reviewer: dir => artifact(dir, '06-quality-review.md', { min: 200, headings: ['## Outcome'] }),
};

// Order matters: the more specific names first ("AL Implementer" vs. "AL TDD Implementer", "Test Reviewer" vs. "Quality Reviewer").
const AGENT_PROFILE = [
  [/test.?author/i, 'test-author'],
  [/test.?reviewer/i, 'test-reviewer'],
  [/alignment/i, 'alignment'],
  [/triage/i, 'triage'],
  [/contract/i, 'contract'],
  [/tdd/i, 'implementer'],
  [/implementer/i, 'impl-split'],
  [/requirements/i, 'requirements'],
  [/architect/i, 'architect'],
  [/test.?planner/i, 'planner'],
  [/documentation|doc.?writer/i, 'docs'],
  [/quality.?reviewer/i, 'reviewer'],
];

function stop(ev) {
  if (ev.stop_hook_active) return;
  const key = profile === 'auto'
    ? (AGENT_PROFILE.find(([re]) => re.test(String(ev.agent_type || ''))) || [])[1]
    : profile;
  const check = STOP_CHECKS[key];
  if (!check) return;
  const cwd = ev.cwd || process.cwd();
  const dir = newestDossier([cwd, process.cwd()]);
  if (!dir) return;
  const root = gitOut(['rev-parse', '--show-toplevel'], cwd) || path.resolve(dir, '..', '..', '..');
  const facts = { root, ...dossierFacts(dir, root) };
  const problems = check(dir, cwd, facts);
  if (!problems.length) return;
  const reason = `Before finishing: ${problems.join(' ')}`;
  log(`block: ${reason}`);
  emit({
    decision: 'block',
    reason,
    hookSpecificOutput: { hookEventName: ev.hook_event_name || 'Stop', decision: 'block', reason },
  });
}
