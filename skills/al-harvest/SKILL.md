---
name: al-harvest
description: 'Collect lessons from all postmortems and the knowledge recorded in new requirements since the last harvest, find recurring patterns, and turn them into concrete proposals: constitution amendments (applied after approval) and ready-to-apply changes for the plugin''s skills and agents. Use when: /al-harvest, after several features were delivered, the agent files grow with one-off lessons, the same mistake happened twice.'
argument-hint: "[since <date>]"
---

# /al-harvest — from lessons to rules

Run with the **AL Orchestrator** selected; it delegates to **AL Retrospective** in mode `harvest`. Two gates: the proposals, then (if approved) the applied constitution change.

## Input
- Every `docs/features/*/08-postmortem.md` not yet listed in `docs/lessons/harvest-log.md`.
- New and changed living specs since the last harvest (`git log --since=<last harvest> -- docs/specs/`, read only): domain terms for the glossary, recurring requirement shapes that deserve a template or a principle.
- `docs/specs/constitution.md` and the plugin's skills (to avoid proposing what already exists).

## Output `docs/lessons/harvest-<YYYY-MM-DD>.md`

```markdown
# Harvest <date>
Sources: <list of postmortems and spec changes>

## Metrics across features
| Dossier | Workflow | Gates | Adjust | Fix rounds | User test runs | Triage rounds | Judge A/B |
|---------|----------|-------|--------|------------|----------------|---------------|-----------|
<one row per harvested postmortem; name outliers and what they have in common>

## Recurring patterns
| Pattern | Seen in | Lessons |
|---------|---------|---------|

## Proposals: constitution (this repo)
### P1 – <title>
- **Change:** new principle C-<n> / amend C-<n> / glossary entry
- **Text:** <exact text>
- **Evidence:** <postmortems, lessons>

## Proposals: plugin (AL-Agenten-Team-VSC)
### P5 – <title>
- **File:** skills/<name>/SKILL.md (or agents/<name>.agent.md)
- **Change:** <exact text to add / replace, as a small patch>
- **Why there:** <skill = know-how loaded at a step; agent file only for role, mode or hard safety rules>
- **Evidence:** ...

## Watch list
- <lessons seen once; propose only when they recur>
```

## Rules
- Propose a rule when a lesson recurs in two or more postmortems, or once when its cost was high (a wrong push target, data loss risk, more than three wasted rounds).
- Plugin proposals go into skills, not agent files, unless they concern a role, a mode or a hard safety rule. The point is to keep the agent files short.
- After the user approves constitution proposals, AL Retrospective applies them to `docs/specs/constitution.md` (version + amendment log, see skill `al-constitution`). Plugin proposals are NOT applied here: the plugin lives in another repo. The user applies them there (or opens the plugin repo and asks Copilot to apply the harvest file).
- Append every processed postmortem to `docs/lessons/harvest-log.md` (`<date> · <dossier> · harvested in harvest-<date>.md`).
- AL Delivery commits the harvest file, the log and the constitution change on a branch `chore/harvest-<date>` (normal Delivery gate for the push).
