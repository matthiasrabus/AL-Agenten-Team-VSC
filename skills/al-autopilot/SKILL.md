---
name: al-autopilot
description: 'Unattended run of the full AL flow: requirements, consistency check, design, test plan, implementation, reviews, spec sync and postmortem, with the AL Judge deciding class-A decisions. Stops before push and PR (Delivery gate) and on every decision that needs the user. Use when: /al-autopilot, the user wants the feature built while away.'
argument-hint: "<requirement or work item number> [workflow: standard | contract-split]"
---

# /al-autopilot — unattended until the Delivery gate

Run with the **AL Orchestrator** selected. Invoking `/al-autopilot` in this conversation is the user's explicit request to run autonomously; nothing else counts as one (a tool's "user not available" answer does not). Set `**Run mode:** autopilot` in `00-overview.md`.

## What changes compared to the gated flow
- **Phase gates** (after Requirements, Design, Test plan, Documentation, Quality Review, Alignment): the orchestrator writes the gate summary into the gate log as usual, sends the open decisions to the **AL Judge** (skill `al-judge`) and continues when all are class A. One class-B decision stops the run at that gate.
- **Implementation gate**: passed automatically only if ALL hold, otherwise stop and wait for the user:
  - the AL Alignment Reviewer (mode `pre`) reports no `gap` or `conflict` and no remaining `[NEEDS CLARIFICATION]`
  - the requirements contain no assumption the analyst marked as needing business sign-off
  - the container is reachable (otherwise there is no test evidence; stop)
  - every Intake question was answered by the user (WIP handling, PR target, container mode, test execution). Intake is NOT autonomous: ask these questions in one message at the start, then the user can leave.
- **Delivery gate**: never automatic. The run ends with the Delivery-gate summary (evidence checklist, what would be pushed, manual checks) and waits for the user's go.
- **Postmortem**: runs automatically before the Delivery gate (`/al-postmortem`), so the user reads the lessons together with the gate summary.

## Hard stops (report and wait)
- a class-B decision
- `CONTRACT CHANGE NEEDED`, triage verdict `spec-ambiguous`, or an alignment `gap`/`conflict` that needs a spec change
- tool or container unavailable after one retry (skill `al-feature-addendum`, retry cap)
- the same scenario failing in three consecutive rounds (proportionality checkpoint)
- anything the hooks answer with `ask` (in autopilot that is a deny anyway)

## Report when the run stops
First line: `Autopilot stopped at <phase>: <reason>` or `Autopilot finished: Delivery gate`. Then the gate log entries of this run (judge decisions included), the evidence, and the exact question for the user. The user can answer and say `/al-autopilot` again to continue from the dossier.
