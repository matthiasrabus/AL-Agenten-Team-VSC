#!/usr/bin/env node
// Checks the prompt size of every agent (text after the frontmatter) and every skill.
// Agents: warning above 15,000 characters, error above 30,000 (GitHub's documented limit for an agent prompt).
// Skills: warning above 15,000 characters (they are loaded at a step and should stay focused).
// Usage: node scripts/check-agent-size.cjs [--strict]   (--strict turns warnings into errors)
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const strict = process.argv.includes('--strict');
const AGENT_WARN = 15000;
const AGENT_MAX = 30000;
const SKILL_WARN = 15000;

function body(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const m = /^---\n[\s\S]*?\n---\n/.exec(text);
  return m ? text.slice(m[0].length) : text;
}

const rows = [];
const agentDir = path.join(root, 'com.github.copilot', 'agents');
for (const f of fs.readdirSync(agentDir).filter(n => n.endsWith('.agent.md'))) {
  rows.push({ kind: 'agent', name: f, size: [...body(path.join(agentDir, f))].length, warn: AGENT_WARN, max: AGENT_MAX });
}
const skillDir = path.join(root, 'skills');
for (const d of fs.readdirSync(skillDir)) {
  const f = path.join(skillDir, d, 'SKILL.md');
  if (fs.existsSync(f)) rows.push({ kind: 'skill', name: d, size: [...body(f)].length, warn: SKILL_WARN, max: Infinity });
}

let errors = 0;
let warnings = 0;
rows.sort((a, b) => b.size - a.size);
for (const r of rows) {
  let flag = '';
  if (r.size > r.max) { flag = 'ERROR'; errors++; }
  else if (r.size > r.warn) { flag = strict ? 'ERROR' : 'WARN'; strict ? errors++ : warnings++; }
  console.log(`${flag.padEnd(6)}${r.kind.padEnd(6)}${String(r.size).padStart(7)}  ${r.name}`);
}
console.log(`\n${rows.length} files, ${warnings} warning(s), ${errors} error(s). Limits: agent warn ${AGENT_WARN} / max ${AGENT_MAX}, skill warn ${SKILL_WARN}.`);
if (warnings && !strict) console.log('Move procedures from the agent into a skill; keep role, modes and hard rules in the agent.');
process.exit(errors ? 1 : 0);
