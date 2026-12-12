---
name: al-gates
description: 'Gate and checkpoint procedure of the AL Orchestrator: how to present a phase gate, automated non-responses, autonomous runs, commit batching, the Implementation gate sequence (red/green/refactor/fix), Quality Review and Alignment gates, and the evidence checklist of the Delivery gate. Use when: a subagent returned and a gate is due, deciding when to commit, before starting implementation, before delivery.'
user-invocable: false
---

# Gates and checkpoints (AL Orchestrator)

## Presenting a phase gate
When a subagent returns, read its artifact, then:
1. Summarize the outcome in 3-6 bullets, in plain language (no internal shorthand like "U1", "D9", "spike" without half a sentence of explanation; say what the user must run, where, in which order).
2. List EVERY open decision, question or assumption as a numbered list, each with a recommended default. No open decisions: say so.
3. Mark the phase in `00-overview.md` and ask **go / adjust / stop**.
4. Update the **Metrics** row of `00-overview.md` (definitions below).
5. Record the decisions in the gate log: 3-5 factual sentences or bullets, appended as new lines at the end (read the tail first; never patch the start of an existing line).
A decision only someone outside the session can take (business sign-off) is flagged, not guessed.

## Metrics (in `00-overview.md`, updated at every gate)
- **Gates:** +1 per gate presented (phase gates and the two hard gates).
- **Adjust answers:** +1 per gate the user answered with "adjust"/"anpassen" (a stop does not count).
- **Fix rounds:** +1 per TDD Implementer / Implementer call in mode `fix`.
- **Test runs by the user:** +1 per time the user had to run tests or publish manually because the pipeline could not.
- **Triage rounds:** +1 per AL Integration Triage call (contract-split).
- **Judge decisions:** class A / class B counts from AL Judge outputs.
Only count; never estimate. The Retrospective and `/al-harvest` compare these numbers across features.

## Automated non-responses and autonomous runs
- A question tool returning "user not available, work autonomously" (or timing out) is NOT the user's permission to skip gates. Send exactly the decisions that were asked to the **AL Judge** (skill `al-judge`), apply its class-A choices, keep class B open, present the gate summary with the applied choices, and wait for the user's next message. Never chain into the next phase in the same turn.
- Phase gates may be skipped only when the user, speaking as themselves in THIS conversation, asks to run autonomously ("durchlaufen lassen", "no gates"), or runs `/al-autopilot`. Still update the overview after each phase. The Implementation and Delivery gates stay (autopilot exception: skill `al-autopilot`).

## Commit batching (all via AL Delivery `commit` mode)
- **Dossier batch 1:** after the Test-Plan gate: `01`, `02`, `03` in one commit.
- **Implementation:** one commit each after RED, GREEN, REFACTOR (contract-split: after contract, after tests, after implementation). Never batch code commits.
- **Dossier batch 2:** after the spec sync: `05`, `06`, `06b`, `01` (spec-sync section) and the changed `docs/specs/` files in one commit.
- `00-overview.md` changes ride along with the next commit; no commit only for bookkeeping.

## Implementation gate
1. Before asking: Alignment Reviewer mode `pre`; resolve all `[NEEDS CLARIFICATION]` markers (a hook refuses implementation subagents otherwise); re-invoke the container provisioner if it was not ready, and confirm it is.
2. **Test-suite size check:** compare planned test count with production touchpoints; flag a disproportionate suite (dozens of tests for a handful of small guards) and recommend trimming to representatives plus manual checks.
3. State what will be built, on which branch, and wait for an explicit "go"/"yes"/"weiter" in THIS conversation. Never inferred or defaulted.
4. Standard workflow: TDD Implementer mode `red` → confirm RED failed for the right reasons → commit → NEW call mode `green` → commit → only if worthwhile a NEW call mode `refactor` → commit. Never two modes in one call. Contract-split: the sequence of skill `al-contract-split`.
5. Later small changes (review findings, user-reported failing tests) go to mode `fix`: ALL accepted findings in ONE call, passing their location (e.g. `06-quality-review.md`), not their text. Failing tests reported by the user go to `fix` at once with the test names; do not investigate them yourself.

## Quality Review and Alignment gates
- After the Documentation gate: AL Quality Reviewer on the feature-branch diff. Gate it; accepted findings in ONE `fix` call; re-run the reviewer; no unresolved high-severity finding passes silently.
- Then AL Alignment Reviewer mode `post`. Every `gap`/`conflict` is fixed (spec owner first via the Requirements Analyst, then code/tests) or accepted by the user (acceptance in the gate log). Then Requirements Analyst mode `sync`.

## Delivery gate (never skipped, never automatic)
Ask for the go only when all of this is shown with EVIDENCE, not claims:
- `al_build` 0 errors / 0 warnings (the real compiler, not `get_errors`)
- test run with verbatim per-method results (`al runtests` output or the user's AL Test Tool table), all passing; contract-split: last triage round all green
- no `Assert.IsTrue(true` placeholder tests; translations in sync; every new object ID reserved via Object Ninja
- Quality Review findings resolved or accepted; `06b-alignment.md` all `aligned`/`accepted`; `01-requirements.md` has `## Spec sync` (not for `do-it`)
- all phase commits exist locally (AL Delivery squashes them into one before pushing)
- outstanding manual checks and deployment prerequisites listed explicitly (a demoted report test, a data upgrade that only runs on a version change)
Then state what will be pushed (one squashed commit) and that a PR will be opened, and wait for the explicit go. A subagent claiming GREEN without evidence is asked for the evidence before the question is even asked. Delivery needs the work-item number.

## Close out
Mark all phases done, summarize what shipped, link the PR. Offer `/al-postmortem` (recommend it after many rounds, adjust answers or triage rounds); after several postmortems suggest `/al-harvest`.
