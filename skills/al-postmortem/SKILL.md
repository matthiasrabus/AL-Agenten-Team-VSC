---
name: al-postmortem
description: 'Review an entire feature dossier (implementation record, gate log, logs, reviews, triage verdicts, git history) and write 08-postmortem.md with lessons learned, each with a target (constitution, skill, agent, spec template). Use when: /al-postmortem, a feature or bugfix was delivered, autopilot reaches its end, many rounds or surprises happened in a feature.'
argument-hint: "[dossier path, default: the newest dossier]"
---

# /al-postmortem — lessons from one dossier

Run with the **AL Orchestrator** selected; it delegates to **AL Retrospective** in mode `postmortem` with the dossier path. Present the lessons as a gate: the user may strike or reword lessons before they count.

## What the retrospective reads
`00-overview.md` (gate log: decisions, adjust answers, skipped phases), all phase artifacts, the implementation logs (rounds, false REDs, tool failures, deviations), `04c-triage.md` (verdicts per round), `06-quality-review.md`, `06b-alignment.md`, `07-delivery.md`, and `git log --stat <base>..HEAD` (read only).

## `08-postmortem.md`

```markdown
# 08 · Postmortem

## Summary
<what shipped, workflow, run mode, number of gates, adjust answers, fix rounds, triage rounds>

## What went well
- ...

## Friction
| # | What happened | Cost (rounds/turns/user round trips) | Root cause | Phase |
|---|---------------|--------------------------------------|------------|-------|

## Spec quality
- Requirements added or changed after the Implementation gate, `spec-ambiguous` triage verdicts, alignment gaps, silent requirements found in tests.

## Lessons
- [L1] <lesson as a rule someone can follow> → target: constitution | skill:<name> | agent:<name> | template:<file> · evidence: <where in the dossier>
- [L2] ...

## Not lessons
- <one-off causes that should NOT become rules, with reason>
```

## Rules
- A lesson is a rule for the future, not a description of the past. "Read the symbol of the standard event before designing a subscriber" - not "the event signature was wrong".
- Every lesson cites evidence from the dossier. No evidence, no lesson.
- Prefer few strong lessons. Things caused by a one-time outage go under "Not lessons".
- The retrospective does not change skills, agents or the constitution in this mode; `/al-harvest` collects and applies.
