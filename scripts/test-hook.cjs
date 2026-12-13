#!/usr/bin/env node
// Tests for scripts/al-hook.cjs: builds a throw-away AL repository with a dossier, feeds the hook
// simulated PreToolUse/SubagentStop payloads and checks the decisions. Also runs the stop checks over
// every example dossier under examples/ (they must pass all checks).
// Usage: node scripts/test-hook.cjs   (needs node and git; exit code 1 on any failure)
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');

const HOOK = path.join(__dirname, 'al-hook.cjs');
const ROOT = path.resolve(__dirname, '..');
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'al-hook-test-'));
const tmp = path.join(work, 'tmp');
fs.mkdirSync(tmp);
const env = { ...process.env, TMPDIR: tmp, TEMP: tmp, TMP: tmp, AL_HOOK_DEBUG: '' };

let failed = 0;
let passed = 0;

function git(repo, ...args) {
  cp.execFileSync('git', ['-C', repo, ...args], { stdio: 'ignore' });
}

function write(repo, rel, text) {
  const f = path.join(repo, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text);
}

function newRepo(name) {
  const repo = path.join(work, name);
  fs.mkdirSync(repo, { recursive: true });
  git(repo, 'init', '-q');
  git(repo, 'config', 'user.email', 'test@example.com');
  git(repo, 'config', 'user.name', 'Test');
  return repo;
}

function run(repo, kind, profile, payload) {
  const input = JSON.stringify({ cwd: repo, ...payload });
  const r = cp.spawnSync(process.execPath, [HOOK, kind, profile], { input, env, encoding: 'utf8', cwd: repo });
  const out = (r.stdout || '').trim();
  if (r.status !== 0) return { decision: `exit ${r.status}`, reason: r.stderr };
  if (!out) return { decision: kind === 'stop' ? 'pass' : 'allow', reason: '' };
  const j = JSON.parse(out);
  const h = j.hookSpecificOutput || {};
  if (kind === 'stop') return { decision: j.decision === 'block' ? 'block' : 'pass', reason: j.reason || '' };
  return { decision: h.permissionDecision || j.permissionDecision || j.decision || 'allow', reason: h.permissionDecisionReason || j.reason || '' };
}

function expect(label, repo, kind, profile, payload, want, reasonPart) {
  const got = run(repo, kind, profile, payload);
  const ok = got.decision === want && (!reasonPart || got.reason.includes(reasonPart));
  if (ok) passed++;
  else {
    failed++;
    console.log(`FAIL ${label}\n     expected ${want}${reasonPart ? ` with "${reasonPart}"` : ''}, got ${got.decision}: ${got.reason.slice(0, 300)}`);
  }
}

const tool = (agent, tool_name, tool_input) => ({ agent_type: agent, tool_name, tool_input });

// ---------- repository with a contract-split dossier ----------
const repo = newRepo('repo');
const D = 'docs/features/54428-avis';
write(repo, 'app/src/Advice.Codeunit.al', 'codeunit 50100 "Advice Mgt."\n{\n    procedure CreateAdvice()\n    begin\n    end;\n}\n');
write(repo, 'test/src/AdviceTests.Codeunit.al', 'codeunit 50200 "Advice Tests"\n{\n    Subtype = Test;\n}\n');
write(repo, `${D}/00-overview.md`, '# Avis\n- **Work item:** 54428\n- **Workflow:** contract-split\n- **Run mode:** gated\n- **App folder:** app/\n- **Test folder:** test/\n');
write(repo, `${D}/01-requirements.md`, [
  '# 01', '## Capabilities', '| zahlungsavis | ZAV | docs/specs/zahlungsavis/spec.md | new |',
  '## ADDED Requirements',
  '### ZAV-54428-01 – Reject advice without bank account', 'The system SHALL reject.', '- GIVEN a vendor without bank account WHEN an advice is created THEN an error is raised',
  '### ZAV-54428-02 – Store the advice date', 'The system SHALL store the date. [NEEDS CLARIFICATION: posting or document date?]',
  '## MODIFIED Requirements',
  '### ZAV-52391-02 – Advice e-mail', 'The system SHALL send.', '- GIVEN an advice WHEN it is released THEN an e-mail is sent',
  '## REMOVED Requirements', '### ZAV-50110-03 – Old printout', '- **Reason:** replaced', '',
].join('\n'));
git(repo, 'add', '-A');
git(repo, 'commit', '-qm', 'init');
git(repo, 'checkout', '-qb', 'feature/54428-avis');

const F = rel => path.join(repo, rel);

// Contract-split isolation (auto dispatch from hooks.json)
expect('test author reads app folder', repo, 'guard', 'auto', tool('AL Test Author', 'read_file', { filePath: F('app/src/Advice.Codeunit.al') }), 'deny');
expect('test author reads test folder', repo, 'guard', 'auto', tool('AL Test Author', 'read_file', { filePath: F('test/src/AdviceTests.Codeunit.al') }), 'allow');
expect('test author searches without path', repo, 'guard', 'auto', tool('AL Test Author', 'grep_search', { query: 'Advice' }), 'deny');
expect('test author searches in test folder', repo, 'guard', 'auto', tool('AL Test Author', 'grep_search', { query: 'Advice', includePattern: 'test/**' }), 'allow');
expect('test author broad glob', repo, 'guard', 'auto', tool('AL Test Author', 'file_search', { query: 'x', includePattern: '**/*.al' }), 'deny');
expect('test author reads 02-design.md', repo, 'guard', 'auto', tool('AL Test Author', 'read_file', { filePath: F(`${D}/02-design.md`) }), 'deny');
expect('test author reads 02b-contract.md', repo, 'guard', 'auto', tool('AL Test Author', 'read_file', { filePath: F(`${D}/02b-contract.md`) }), 'allow');
expect('test author edits app folder', repo, 'guard', 'auto', tool('AL Test Author', 'replace_string_in_file', { filePath: F('app/src/Advice.Codeunit.al') }), 'deny');
expect('test author edits test folder', repo, 'guard', 'auto', tool('AL Test Author', 'create_file', { filePath: F('test/src/New.Codeunit.al') }), 'allow');
expect('test author Get-Content app', repo, 'guard', 'auto', tool('AL Test Author', 'run_in_terminal', { command: 'Get-Content app\\src\\Advice.Codeunit.al' }), 'deny');
expect('test author git show', repo, 'guard', 'auto', tool('AL Test Author', 'run_in_terminal', { command: 'git show HEAD:app/src/Advice.Codeunit.al' }), 'deny');
expect('test author al runtests', repo, 'guard', 'auto', tool('AL Test Author', 'run_in_terminal', { command: 'al runtests 50200 --project test' }), 'allow');
expect('test author prism', repo, 'guard', 'auto', tool('AL Test Author', 'mcp_prism_find_references', {}), 'deny');
expect('test reviewer reads app folder', repo, 'guard', 'auto', tool('AL Test Reviewer', 'view', { path: 'app/src/Advice.Codeunit.al' }), 'deny');
expect('test reviewer writes its review', repo, 'guard', 'auto', tool('AL Test Reviewer', 'create_file', { filePath: F(`${D}/04d-test-review.md`) }), 'allow');
expect('implementer reads test folder', repo, 'guard', 'auto', tool('AL Implementer', 'view', { path: 'test/src/AdviceTests.Codeunit.al' }), 'deny');
expect('implementer reads 03-test-plan.md', repo, 'guard', 'auto', tool('AL Implementer', 'read_file', { filePath: F(`${D}/03-test-plan.md`) }), 'deny');
expect('implementer reads 06b-alignment.md', repo, 'guard', 'auto', tool('AL Implementer', 'read_file', { filePath: F(`${D}/06b-alignment.md`) }), 'deny');
expect('implementer runs tests', repo, 'guard', 'auto', tool('AL Implementer', 'run_in_terminal', { command: 'al runtests 50200' }), 'deny');
expect('implementer edits app folder', repo, 'guard', 'auto', tool('AL Implementer', 'replace_string_in_file', { filePath: F('app/src/Advice.Codeunit.al') }), 'allow');
expect('implementer edits test folder', repo, 'guard', 'auto', tool('AL Implementer', 'create_file', { filePath: F('test/src/X.al') }), 'deny');
expect('TDD implementer is not isolated', repo, 'guard', 'auto', tool('AL TDD Implementer', 'read_file', { filePath: F('test/src/AdviceTests.Codeunit.al') }), 'allow');
expect('contract designer edits test folder', repo, 'guard', 'auto', tool('AL Contract Designer', 'create_file', { filePath: F('test/src/X.al') }), 'deny');
expect('contract designer edits app folder', repo, 'guard', 'auto', tool('AL Contract Designer', 'create_file', { filePath: F('app/src/Contract.al') }), 'allow');
expect('triage edits code', repo, 'guard', 'auto', tool('AL Integration Triage', 'replace_string_in_file', { filePath: F('app/src/Advice.Codeunit.al') }), 'deny');
expect('triage writes handoff', repo, 'guard', 'auto', tool('AL Integration Triage', 'create_file', { filePath: F(`${D}/04c-to-implementer.md`) }), 'allow');
expect('alignment reviewer edits other file', repo, 'guard', 'auto', tool('AL Alignment Reviewer', 'create_file', { filePath: F(`${D}/06-quality-review.md`) }), 'deny');
expect('judge edits anything', repo, 'guard', 'auto', tool('AL Judge', 'create_file', { filePath: F('x.md') }), 'deny');
expect('retrospective writes lessons', repo, 'guard', 'auto', tool('AL Retrospective', 'create_file', { filePath: F('docs/lessons/harvest-2026-12-12.md') }), 'allow');
expect('retrospective edits code', repo, 'guard', 'auto', tool('AL Retrospective', 'create_file', { filePath: F('app/src/X.al') }), 'deny');
expect('quality reviewer uses fix_al_file', repo, 'guard', 'auto', tool('AL Quality Reviewer', 'fix_al_file', {}), 'deny');
expect('delivery edits .al', repo, 'guard', 'auto', tool('AL Delivery', 'replace_string_in_file', { filePath: F('app/src/Advice.Codeunit.al') }), 'deny');
expect('delivery uses az repos', repo, 'guard', 'auto', tool('AL Delivery', 'run_in_terminal', { command: 'az repos pr create' }), 'deny');

// Auto dispatch boundaries
expect('auto without agent_type does nothing', repo, 'guard', 'auto', { tool_name: 'create_file', tool_input: { filePath: F('app/src/X.al') } }, 'allow');
expect('auto skips the orchestrator (frontmatter hook)', repo, 'guard', 'auto', tool('AL Orchestrator', 'create_file', { filePath: F('app/src/X.al') }), 'allow');
expect('auto skips requirements analyst (no profile)', repo, 'guard', 'auto', tool('AL Requirements Analyst', 'create_file', { filePath: F(`${D}/01-requirements.md`) }), 'allow');

// Frontmatter profiles
expect('orchestrator edits .al', repo, 'guard', 'orchestrator', tool('AL Orchestrator', 'create_file', { filePath: F('app/src/X.al') }), 'deny');
expect('orchestrator edits overview', repo, 'guard', 'orchestrator', tool('AL Orchestrator', 'replace_string_in_file', { filePath: F(`${D}/00-overview.md`) }), 'allow');
expect('orchestrator profile ignores subagent edits', repo, 'guard', 'orchestrator', tool('AL TDD Implementer', 'create_file', { filePath: F('app/src/X.al') }), 'allow');
expect('orchestrator starts implementer with open clarification', repo, 'guard', 'orchestrator', tool('AL Orchestrator', 'runSubagent', { agentName: 'AL TDD Implementer', prompt: 'mode red' }), 'deny', 'NEEDS CLARIFICATION');
expect('orchestrator starts test planner', repo, 'guard', 'orchestrator', tool('AL Orchestrator', 'runSubagent', { agentName: 'AL Test Planner' }), 'allow');
expect('explainer edits .al', repo, 'guard', 'explainer', tool('AL Code Explainer', 'create_file', { filePath: F('app/src/X.al') }), 'deny');

// Global rules
expect('global force push', repo, 'guard', 'global', { tool_name: 'Bash', tool_input: { command: 'git push --force' } }, 'deny');
expect('global no-verify', repo, 'guard', 'global', { tool_name: 'Bash', tool_input: { command: 'git commit --no-verify -m x' } }, 'deny');
expect('global stage .app', repo, 'guard', 'global', { tool_name: 'Bash', tool_input: { command: 'git add out/App.app' } }, 'deny');
expect('global push asks', repo, 'guard', 'global', { tool_name: 'Bash', tool_input: { command: 'git push -u origin feature/54428-avis' } }, 'ask');

// Spec sync before push
const pushCall = tool('AL Delivery', 'run_in_terminal', { command: 'git push -u origin feature/54428-avis' });
expect('delivery push without spec sync', repo, 'guard', 'auto', pushCall, 'deny', 'Spec sync');
fs.appendFileSync(F(`${D}/01-requirements.md`), '\n## Spec sync\n- 2026-12-12 · docs/specs/zahlungsavis/spec.md · ADDED ZAV-54428-01\n');
expect('delivery push with spec sync asks', repo, 'guard', 'auto', pushCall, 'ask');

// ---------- stop checks ----------
const stopAs = agent => ({ agent_type: agent });
expect('requirements: scenario missing', repo, 'stop', 'auto', stopAs('AL Requirements Analyst'), 'block', 'ZAV-54428-02 has no GIVEN');
fs.writeFileSync(F(`${D}/01-requirements.md`), fs.readFileSync(F(`${D}/01-requirements.md`), 'utf8')
  .replace(' [NEEDS CLARIFICATION: posting or document date?]', '\n- GIVEN an advice WHEN it is created THEN the posting date is stored'));
expect('requirements: complete', repo, 'stop', 'auto', stopAs('AL Requirements Analyst'), 'pass');
expect('orchestrator starts implementer after clarification', repo, 'guard', 'orchestrator', tool('AL Orchestrator', 'runSubagent', { agentName: 'AL TDD Implementer' }), 'allow');

write(repo, `${D}/02-design.md`, `# 02\n## Object inventory\n| create | Codeunit | Advice Mgt. | src | x | ZAV-54428-01 |\n${'.'.repeat(300)}\n`);
expect('architect: IDs missing in design', repo, 'stop', 'auto', stopAs('AL Solution Architect'), 'block', 'ZAV-54428-02');
write(repo, `${D}/03-test-plan.md`, `# 03\n## Scenarios\nx\n## Coverage matrix\n| ZAV-54428-01 | a | t |\n${'.'.repeat(300)}\n`);
expect('planner: coverage missing', repo, 'stop', 'auto', stopAs('AL Test Planner'), 'block', 'ZAV-54428-02');
write(repo, `${D}/04a-test-log.md`, `# 04a\n## RED against contract\n| t | ZAV-54428-01 | NotImplementedErr | yes |\n${'.'.repeat(100)}\n`);
write(repo, 'test/src/AdviceTests.Codeunit.al', 'codeunit 50200 "Advice Tests"\n{\n    [Test]\n    procedure A()\n    begin\n        // [SCENARIO ZAV-54428-01] reject\n    end;\n}\n');
expect('test author: scenario tags missing', repo, 'stop', 'auto', stopAs('AL Test Author'), 'block', 'SCENARIO');
write(repo, 'test/src/More.Codeunit.al', '// [SCENARIO ZAV-54428-02, ZAV-52391-02] date and mail\n');
expect('test author: all requirements tagged', repo, 'stop', 'auto', stopAs('AL Test Author'), 'pass');
expect('test reviewer: file missing', repo, 'stop', 'auto', stopAs('AL Test Reviewer'), 'block');
expect('implementer (split): file missing', repo, 'stop', 'auto', stopAs('AL Implementer'), 'block');
write(repo, `${D}/04b-impl-log.md`, `# 04b\n## Build & analyzers\nal_build: 0 errors, 0 warnings\n${'.'.repeat(100)}\n`);
expect('implementer (split): build evidence', repo, 'stop', 'auto', stopAs('AL Implementer'), 'pass');
expect('triage: files missing', repo, 'stop', 'auto', stopAs('AL Integration Triage'), 'block');
expect('alignment: file missing', repo, 'stop', 'auto', stopAs('AL Alignment Reviewer'), 'block');
expect('contract: file missing', repo, 'stop', 'auto', stopAs('AL Contract Designer'), 'block');

// do-it triviality
fs.writeFileSync(F(`${D}/00-overview.md`), fs.readFileSync(F(`${D}/00-overview.md`), 'utf8').replace('contract-split', 'do-it'));
write(repo, `${D}/04-implementation-log.md`, `# 04\n## TRIVIAL\nCaption changed, al_build 0 errors\n${'.'.repeat(100)}\n`);
git(repo, 'add', '-A');
git(repo, 'commit', '-qm', 'state');
expect('do-it: clean working tree', repo, 'stop', 'auto', stopAs('AL TDD Implementer'), 'pass');
write(repo, 'app/src/New.Codeunit.al', 'codeunit 50101 "New" { }\n');
expect('do-it: new object', repo, 'stop', 'auto', stopAs('AL TDD Implementer'), 'block', 'not trivial');
fs.rmSync(F('app/src/New.Codeunit.al'));
fs.writeFileSync(F('app/src/Advice.Codeunit.al'), fs.readFileSync(F('app/src/Advice.Codeunit.al'), 'utf8').replace('    procedure CreateAdvice()', '    procedure CreateAdvice(VendorNo: Code[20])'));
expect('do-it: changed public signature', repo, 'stop', 'auto', stopAs('AL TDD Implementer'), 'block', 'not trivial');
git(repo, 'checkout', '-q', '--', 'app');
fs.writeFileSync(F('app/src/Advice.Codeunit.al'), fs.readFileSync(F('app/src/Advice.Codeunit.al'), 'utf8').replace('    begin\n    end;', '    begin\n        Message(\'x\');\n    end;'));
expect('do-it: body change only', repo, 'stop', 'auto', stopAs('AL TDD Implementer'), 'pass');
expect('stop_hook_active never blocks', repo, 'stop', 'auto', { agent_type: 'AL Test Reviewer', stop_hook_active: true }, 'pass');

// legacy dossier (no Workflow line): previous checks only
const legacy = newRepo('legacy');
write(legacy, 'docs/features/50000-old/00-overview.md', '# Old\n- **Work item:** 50000\n');
write(legacy, 'docs/features/50000-old/01-requirements.md', `# 01\n## Acceptance criteria\n- [ ] something\n${'.'.repeat(300)}\n`);
write(legacy, 'docs/features/50000-old/03-test-plan.md', `# 03\n## Scenarios\nx\n## Coverage matrix\n| AC | t |\n${'.'.repeat(300)}\n`);
expect('legacy requirements pass', legacy, 'stop', 'auto', stopAs('AL Requirements Analyst'), 'pass');
expect('legacy test plan pass', legacy, 'stop', 'auto', stopAs('AL Test Planner'), 'pass');
expect('legacy push asks (no spec sync needed)', legacy, 'guard', 'auto', tool('AL Delivery', 'run_in_terminal', { command: 'git push -u origin feature/50000-old' }), 'ask');

// ---------- example dossiers must pass every stop check ----------
const examplesDir = path.join(ROOT, 'examples');
if (fs.existsSync(examplesDir)) {
  for (const ex of fs.readdirSync(examplesDir, { withFileTypes: true }).filter(e => e.isDirectory())) {
    const exRepo = newRepo(`example-${ex.name}`);
    fs.cpSync(path.join(examplesDir, ex.name), exRepo, { recursive: true });
    git(exRepo, 'add', '-A');
    git(exRepo, 'commit', '-qm', 'example');
    const overviews = fs.readdirSync(path.join(exRepo, 'docs', 'features')).map(d => fs.readFileSync(path.join(exRepo, 'docs', 'features', d, '00-overview.md'), 'utf8'));
    const split = overviews.some(t => /\*\*Workflow:\*\*\s*contract-split/.test(t));
    const common = ['AL Requirements Analyst', 'AL Solution Architect', 'AL Test Planner', 'AL Documentation Writer', 'AL Quality Reviewer', 'AL Alignment Reviewer'];
    const agents = split
      ? [...common, 'AL Contract Designer', 'AL Test Author', 'AL Test Reviewer', 'AL Implementer', 'AL Integration Triage']
      : [...common, 'AL TDD Implementer'];
    for (const a of agents) expect(`example ${ex.name}: ${a}`, exRepo, 'stop', 'auto', stopAs(a), 'pass');
    expect(`example ${ex.name}: push allowed after spec sync`, exRepo, 'guard', 'auto', tool('AL Delivery', 'run_in_terminal', { command: 'git push -u origin HEAD' }), 'ask');
  }
}

fs.rmSync(work, { recursive: true, force: true });
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
