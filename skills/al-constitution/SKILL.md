---
name: al-constitution
description: 'Create or amend the project constitution docs/specs/constitution.md for a Business Central AL app repository: non-negotiable, repo-specific rules (affixes, ID ranges, permission sets, architecture principles, test minimums, forbidden patterns, dependencies, glossary) that design, contract, tests, reviews and the judge must follow. Use when: /al-constitution, set up spec-driven development in a repo, a postmortem or harvest proposes a project rule, a reviewer cites a constitution principle.'
argument-hint: "[create | amend <what should change>]"
---

# Project constitution

`docs/specs/constitution.md` holds the rules that apply to EVERY feature of this repository. The plugin's skills hold general AL know-how; the constitution holds what is true only here.

## Who does what
- **AL Orchestrator** (when the user runs `/al-constitution`): delegates to the **AL Solution Architect** in mode `constitution` with the repo path and, for `amend`, the requested change. Gate the result like a phase: summary, open questions with a recommended default, go / adjust / stop. Constitution changes are never decided by the AL Judge or in autopilot.
- **AL Solution Architect**, mode `constitution`: derives everything that can be derived, asks (through the orchestrator) only for what cannot, writes the file.
- **Readers**: Solution Architect (design), Contract Designer, Test Planner, Alignment Reviewer, Quality Reviewer, AL Judge. A violation is reported with the principle ID (`C-07`).

## Deriving instead of asking
Before asking anything, read: every `app.json` (id ranges, dependencies, target, runtime), `.vscode/settings.json` (CRS prefixes/suffixes, file-name pattern, analyzers), ruleset files, existing permission sets, the test app's install codeunit, `.devops/` definitions, and 3-5 representative objects for the established patterns. Record each derived rule with its source.

## Template

```markdown
# Constitution · <repo / app name>

Version <n> · last amended <date> · applies to: <apps / folders>

## Scope
<apps in this repo, their roles, related repos>

## Principles
### C-01 – <short title>
<rule, one to three sentences> · Source: <file / user decision / postmortem>
### C-02 – ...

(group with ### headings under these sections; keep IDs unique and stable)
## Naming & IDs            (affix, file-name pattern, id ranges per app, Object Ninja)
## Architecture            (layers, interfaces & dispatch, event usage, what goes into which app)
## Data & upgrade          (blob/JSON rules, upgrade tags, data that must survive)
## Security & permissions  (permission sets per object type, secrets, isolated storage)
## Testing                 (test app, runner, minimum per requirement, seams, forbidden test patterns)
## Forbidden patterns      (things that are never acceptable here, with reason)
## Dependencies            (apps, versions, feeds)
## Glossary                (domain terms as the business uses them → their AL names)

## Amendment log
- <date> · v<n> · <what changed> · <why: user decision / postmortem US ...>
```

## Rules
- Principles are testable statements ("Every new table gets read and write entries in permission set X"), not wishes ("code should be clean").
- Never renumber a principle; mark retired ones `(retired <date>)`.
- Amendments always add a line to the amendment log and raise the version.
- Keep it under ~250 lines. Detail that only matters for one capability belongs in that capability's living spec.
