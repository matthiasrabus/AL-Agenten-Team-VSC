---
name: al-bugfix
description: 'Bugfix flow for AL: like the spec flow, but it starts with a reproduction test that must fail on the current code, and it decides whether the bug is a deviation from the spec (fix the code) or a gap in the spec (add or modify a requirement first). Use when: /al-bugfix, a bug work item, a defect in delivered behavior, "the bug is still there", regression.'
argument-hint: "<bug work item number or description>"
---

# /al-bugfix — reproduce first, then fix

Run this with the **AL Orchestrator** selected. `00-overview.md` gets `**Workflow:** bugfix`.

## Flow
1. **Intake** as usual (work item via azure-devops MCP, intake checks, container mode). If the bug belongs to a delivered feature with a dossier, still create a NEW dossier for the bug and link the old one in the overview.
2. AL Delivery `branch`; container provisioner in the background.
3. **AL Requirements Analyst, mode `bugfix`** → `01-requirements.md` with:
   - `## Bug` - observed vs. expected behavior, where, since when, evidence (logs, data, screenshots the user gave).
   - `## Reproduction` - minimal GIVEN/WHEN/THEN that shows the bug, with the data setup. This is the test plan for this flow.
   - `## Spec impact` - one of:
     - `deviation` - the living spec already requires the correct behavior: name the violated IDs. No delta.
     - `gap` - no requirement covers it, or a requirement is wrong: add a delta (`## ADDED` / `## MODIFIED Requirements`) per skill `al-spec-driven`. If the capability has no living spec yet, this bug starts it.
   - `## Root cause (hypothesis)` - only if the AS-IS analysis shows it; marked as hypothesis.
   Gate: the user confirms expected behavior and spec impact. Live evidence before redesign (skill `al-test-debugging-playbook`).
4. **Design** only if the fix needs new objects, events or a data upgrade (AL Solution Architect, short `02-design.md`). Otherwise note "design skipped: local fix" in the gate log.
5. **AL TDD Implementer, mode `red`** with the note "bugfix: implement `## Reproduction` of 01" → one reproduction test tagged `// [SCENARIO <ID>]`, run on the CURRENT code: it must fail and the failure must show the bug, not a setup problem. If it passes, the reproduction is wrong or the bug is environment/data specific: stop and go back to the analyst with the evidence. AL Delivery `commit`.
6. **Implementation gate** (never skipped, also not here). Then mode `green` → AL Delivery `commit`.
7. AL Quality Reviewer (diff scope), AL Alignment Reviewer mode `post` (the bug's IDs only, plus the requirements the changed code serves). Fixes in ONE `fix` call.
8. AL Requirements Analyst mode `sync` (also for `deviation`: the section then says "no spec changes").
9. **Delivery gate**, AL Delivery `deliver`.
10. Offer `/al-postmortem`; recommend it when the bug escaped an earlier dossier's tests (that is a lesson for test planning).
