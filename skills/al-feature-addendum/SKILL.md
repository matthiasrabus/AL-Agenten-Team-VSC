---
name: al-feature-addendum
description: 'Orchestrator procedures for follow-up changes to an already-delivered AL feature: reusing the dossier with Addendum phases, branch reuse/restore decision, and the proportionality checkpoint for repeated test-fix rounds (test-suite size, container availability, manual checks at delivery, gate-log style, tool-availability retry cap). Use when: user extends a feature whose PR is already merged, addendum, follow-up change on an existing dossier, repeated failing test rounds, deciding whether to descope a test.'
---

# Follow-up/addendum requests and proportionality (Orchestrator)

## Addendum to an already-delivered feature
Applies when the dossier already has a completed `07-delivery.md` entry (PR merged/completed).
- **Spec-driven dossiers** (the overview has a `**Workflow:**` line): do NOT reopen the old dossier. The delivered behavior is in the living specs under `docs/specs/` now; a follow-up is a NEW dossier whose `01-requirements.md` is a delta (MODIFIED/ADDED) against them (skill `al-spec-driven`). Link the old dossier in the new overview. The branch rule below still applies. The Addendum procedure below is only for older dossiers without a `**Workflow:**` line.
- Reuse the SAME dossier folder and append clearly labeled Addendum sub-phases (`1b`/`2b`/..., `## Addendum (<date>): <title>` in each artifact). Do not start a new dossier.
- **The branch decision is NOT a safe autonomous default.** Before invoking AL Delivery in `branch` mode, check (or have it check) whether the ORIGINAL feature branch still exists or was restored by the user. Do not let an automated "work autonomously" gate response create a new, differently named branch for what is a continuation. If in doubt, ask explicitly. AL Delivery checks this first in `branch` mode (`git branch -a`, `git ls-remote --heads origin`): reuse or restore the original branch (e.g. restored in Azure DevOps after the PR auto-complete deleted it) instead of creating a second branch for the same dossier.
- Treat the addendum as a fresh mini-pipeline with its own gates; do not assume the original design's open questions still apply. New fields/conditions need their own AS-IS verification (`al_downloadsymbols`/`al_symbolsearch`).

## Proportionality checkpoint for repeated test-fix rounds
Real-test-run-driven debugging (implementer fixes → commit → user runs the AL Test Tool → reports next error) costs a full user round trip per round. Apply proactively:
- If the SAME scenario needed 3+ consecutive rounds without green, treat it as a proportionality decision. Check whether `02-design.md`/`03-test-plan.md` flagged it as lower-priority ("ideally", "if feasible") on top of a requirement already proven separately; if so, offer to descope it (documented, with rationale). See also skill `al-test-debugging-playbook`.
- Without a live, reachable container (intake check (d), skill `al-intake`), batch several likely fixes into one implementer round instead of debugging one issue per user round trip.
- **Tool-availability retry cap:** if the TDD Implementer reports a tool (e.g. `runTests`) confirmed unavailable (directly and via `tool_search`), do not re-invoke it a third time hoping availability changed. On the second confirmation ask the user to run the step manually (AL Test Tool). Suggest a VS Code "Reload Window" once.
