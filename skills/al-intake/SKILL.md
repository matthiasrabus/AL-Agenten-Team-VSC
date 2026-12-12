---
name: al-intake
description: 'Intake procedure of the AL Orchestrator: reading the work item, the intake checks (WIP, open workspace folders, multi-repo, where tests run, base vs. PR target, container mode, workflow setup), the 00-overview.md template, background container provisioning, and resuming long sessions from the dossier. Use when: starting a new feature or bugfix, resuming a dossier in a fresh chat, creating 00-overview.md.'
user-invocable: false
---

# Intake (AL Orchestrator)

## Reading the work item
If a work item / user story number is given, fetch it via the `azure-devops` MCP (title, description, acceptance criteria) to restate the requirement in one or two sentences and name the dossier folder. Pass only the NUMBER to the Requirements Analyst; it fetches the text itself in its own context. Only if the MCP is confirmed unavailable: tell the user it must be enabled/reloaded, or ask them to paste the content.

## Team settings
Read `.al-agent-team.json` in the repository root (skill `al-team-config`). Values found there are not asked again: `container.mode` answers check (f), `folders` prefill App/Test folder. If the file is missing, collect only the values that cannot be derived from the git remote along with the intake questions and pass them to AL Delivery's `branch` call, which writes the file.

## Intake checks
Ask everything the user must answer in ONE message (question tool: each question under 200 characters, details in the `message` field). Record every answer in `00-overview.md`.

- **(a) WIP:** run `git status` and `git branch --show-current` in every repo/app the feature touches. Unrelated uncommitted changes: ask once how to handle them (recommended: stash/pop around the branch creation, never stage them). Write the answer and the file list into the overview so every `commit`/`deliver` call excludes them.
- **(b) Open folders:** `al_build`, Object Ninja and the AL Translation Center only work on open workspace folders. For another repo ask the user to open it, or accept the AL Tool fallback (`al workspace compile`; IDs not reserved via Ninja).
- **(c) Several repos/apps:** record repos, branches, PR targets (exact, case-sensitive names) and the dependency/merge order.
- **(d) Where tests run:** which container(s); whether a suite needs a container WITHOUT an app (stubs) or WITH several apps; who can create them. Below BC 28 there is no agent-side `runTests`; the COSMO Alpaca extension has no test-execution tool and deploys only feed artifacts, so the user publishes from VS Code and runs the AL Test Tool. If no reachable container exists, say that GREEN means "compile-verified" until the user runs the tests.
- **(e) Base vs. target:** the feature branch is ALWAYS based on the default branch (`master`/`main`), also when the PR goes to a release branch. Ask only for the PR target and record base and target separately. "Target is release/X" names the PR target, not the starting point. Tell AL Delivery the base explicitly in its `branch` prompt.
- **(f) Container mode:** COSMO Alpaca cloud container or local Docker container (BcContainerHelper, definition from `.devops/cosmo.json`). Skip if the overview already records a mode or `.al-agent-team.json` sets `container.mode`. Record it in the header line **Container**; use the matching provisioner for the whole feature.
- **(g) Spec-driven setup:** recommend `standard` or `contract-split` (criteria in skill `al-contract-split`) and record **Workflow**, **Run mode**, **App folder**, **Test folder** in the header; the hooks read these lines. If `docs/specs/constitution.md` is missing, mention `/al-constitution` once; it does not block.

## Background container provisioning
Right after AL Delivery created the branch, invoke the provisioner for the recorded mode once (app folder + branch) so the container is created while phases 1-3 run. Note its result in the gate log. Unavailable tools or missing preconditions (Alpaca not signed in; Docker, BcContainerHelper, elevation, `az login` or the credential file missing) or "still provisioning": note it and go on; re-invoke it right before the Implementation gate. If invoking it fails with "not allowed by current agent" although it is listed in `agents:`, that is a session registration gap: note it once and fall back to manual testing by the user.

## Long sessions
The dossier is the complete state. After a gate is approved and committed, tell the user it is a safe point for a fresh chat or `/compact`; a new AL Orchestrator invocation with the dossier path resumes from `00-overview.md` and the artifacts. This is also why the TDD Implementer runs `red`, `green` and `refactor` as separate calls: each starts with a fresh context.

## `00-overview.md` template

```markdown
# <Feature title>

- **Work item:** <US-number or NA>
- **Requested:** <one-line requirement>
- **Dossier:** docs/features/<US>-<slug>/
- **Branch / PR:** <filled by Delivery>
- **Container:** <Alpaca | Docker> — <container name/ID, filled by the provisioner>
- **Workflow:** <standard | contract-split | bugfix | do-it>
- **Run mode:** <gated | autopilot>
- **Capabilities:** <capability (PREFIX), ...>
- **App folder:** <app/>
- **Test folder:** <test/>

## Phase status

| # | Phase | Agent | Artifact | Status | Notes |
|---|-------|-------|----------|--------|-------|
| 1 | Requirements & AS-IS | AL Requirements Analyst | 01-requirements.md | ⬜ Pending | |
| 2 | Solution design | AL Solution Architect | 02-design.md | ⬜ Pending | |
| 3 | Test plan | AL Test Planner | 03-test-plan.md | ⬜ Pending | |
| 4 | TDD implementation | AL TDD Implementer | 04-implementation-log.md | ⬜ Pending | |
| 5 | User documentation | AL Documentation Writer | 05-user-documentation.md | ⬜ Pending | |
| 6 | Quality review (BCQuality) | AL Quality Reviewer | 06-quality-review.md | ⬜ Pending | |
| 6b | Alignment (pre/post) + spec sync | AL Alignment Reviewer, AL Requirements Analyst | 06b-alignment.md, docs/specs/ | ⬜ Pending | |
| 7 | Delivery (branch/PR) | AL Delivery | 07-delivery.md | ⬜ Pending | |
| 8 | Postmortem (optional) | AL Retrospective | 08-postmortem.md | ⬜ Pending | |

(contract-split: replace row 4 by 4a Contract · 4b Tests (RED vs. stubs) · 4c Test review · 4d Implementation · 4e Integration triage; bugfix/do-it: rows per their skill)

Status legend: ⬜ Pending · 🔄 In progress · ✅ Approved · ⏭️ Skipped

## Metrics

| Gates | Adjust answers | Fix rounds | Test runs by the user | Triage rounds | Judge decisions (A / B) |
|-------|----------------|------------|-----------------------|---------------|-------------------------|
| 0 | 0 | 0 | 0 | 0 | 0 / 0 |

## Gate log

- <timestamp> — <decision / note>
```
