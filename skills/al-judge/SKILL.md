---
name: al-judge
description: 'Rules for autonomous decisions: which open decisions the AL Judge may decide instead of the user (reversible, inside the spec and the constitution, local to the feature branch), which it must escalate, and how decisions are logged. Use when: /al-judge, the user says "decide yourself" for the open decisions of a gate, autopilot needs a decision, a question tool returned the "user not available" non-response.'
argument-hint: "[which open decisions, default: all of the last gate]"
---

# /al-judge — autonomous decisions within limits

The **AL Judge** is a separate agent with read-only access. It decides open decisions so the flow can continue without the user, but only decisions whose wrong outcome is cheap to undo. The orchestrator calls it:
- when the user runs `/al-judge` (for the open decisions of the current gate),
- in autopilot (skill `al-autopilot`) for every gate,
- when a question tool returns the automated "user not available, work autonomously" answer (instead of silently applying its own default).

## Decision classes
**A – the judge decides** (all must hold):
- reversible on the local feature branch (code, tests, dossier text); nothing pushed, nothing deleted outside the branch
- inside the approved spec and the constitution: it chooses HOW, not WHAT
- no new permission, no data upgrade, no change to data that already exists in customer databases
- examples: which of two design options, naming, test-suite trimming to representatives, accepting a low-severity review finding as "defer", order of tasks, which container to use, `standard` vs. `contract-split`

**B – escalate to the user** (any one is enough):
- scope or behavior: adding, removing or changing a requirement, resolving a `[NEEDS CLARIFICATION]` marker, accepting an alignment `gap` or `conflict`
- the constitution itself, or a deviation from it
- base branch, PR target, branch reuse after delivery, anything about push, PR or other repos
- deleting containers, data, branches, files outside the dossier and the feature's code
- security, permissions, secrets, personal data
- a decision a stakeholder outside the session must make (business sign-off)
- the judge's confidence is low, or the two best options differ in a way the spec does not settle

## Output of the AL Judge (per decision)
```
D<n>: <decision in one line>
Class: A | B
Choice: <option>            (class A only)
Because: <one to three sentences, citing REQ IDs / constitution principles / dossier evidence>
Undo: <how to reverse it>   (class A only)
```
The orchestrator appends every class-A decision to the gate log as `judge: D<n> → <choice> (<because, short>)` and presents class-B decisions to the user. A gate is only passed automatically when ALL its decisions are class A.

The two hard gates (Implementation, Delivery) are not decided by the judge; see skill `al-autopilot` for the only exception (Implementation gate in autopilot).
