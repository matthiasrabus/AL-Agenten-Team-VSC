---
name: al-spec-driven
description: 'Spec-driven development rules for the AL agent team: requirement IDs, delta specs in 01-requirements.md (ADDED/MODIFIED/REMOVED), living specs under docs/specs/, spec sync before delivery, traceability from requirement to design, contract, test and code, and the alignment review. Use when: writing or reading 01-requirements.md, choosing requirement IDs, writing a coverage matrix, tagging AL tests with [SCENARIO], syncing the delta into docs/specs, reviewing spec/code/test alignment.'
user-invocable: false
---

# Spec-driven development (all agents)

The specification is the source of truth. Design, contract, tests and code are derived from it, and every artifact points back to it through requirement IDs. Behavior that is not in the spec is either added to the spec or removed.

## Files in the app repository

```
docs/specs/
  constitution.md                 # project rules, see skill al-constitution
  <capability>/spec.md            # living spec: how the capability behaves TODAY (on the default branch)
docs/features/<US>-<slug>/
  00-overview.md                  # Workflow, Run mode, Capabilities, App/Test folder
  01-requirements.md              # delta spec of THIS change + AS-IS analysis
  ...
```

- A **capability** is a business function that users recognise (e.g. `zahlungsavis`, `mahnwesen`), not an object or a technical layer. Folder name: kebab-case. Each capability has a short **prefix** of 2-8 upper-case letters/digits (e.g. `ZAV`), stored in the spec's frontmatter.
- The living specs are only changed by **spec sync** (below), never during design or implementation. Until sync, the delta in `01-requirements.md` is the proposal.
- Apps without living specs grow them feature by feature. Do not reverse-engineer a whole app into specs unless the user asks for it.

## Requirement IDs

Format: `<PREFIX>-<WORKITEM>-<NN>`, e.g. `ZAV-54428-01`. Without a work item use the date `YYMMDD` (`ZAV-261211-01`).
- The work-item segment makes IDs collision-free across parallel feature branches. Never renumber an ID.
- A MODIFIED requirement keeps its original ID (e.g. `ZAV-52391-02` modified by US 54428). A REMOVED ID is never reused.
- Regex used by the hooks: `\b[A-Z][A-Z0-9]{1,7}-\d{4,8}-\d{2,3}\b`.

## Requirement form

```markdown
### ZAV-54428-01 – Reject payment advice without bank account
The system SHALL reject a payment advice when the vendor has no bank account.
- GIVEN a vendor without bank account WHEN a payment advice is created THEN the error "..." is raised and no advice is stored
- GIVEN ... WHEN ... THEN ...
```
- One heading per requirement: `### <ID> – <title>` (en dash or hyphen).
- One sentence with **SHALL** (German dossiers may use **MUSS**), then at least one GIVEN/WHEN/THEN scenario. Scenarios describe observable behavior: fields, records, errors, messages, UI state. No object names, no procedures, no AL - that is the design's job.
- Open points are marked inline with `[NEEDS CLARIFICATION: <question>]` (German: `[KLÄRUNG NÖTIG: ...]`). None may remain when implementation starts; the orchestrator's hook blocks implementation subagents otherwise.

## Delta spec in `01-requirements.md`

```markdown
## Capabilities
| Capability | Prefix | Living spec | Status |
|------------|--------|-------------|--------|
| zahlungsavis | ZAV | docs/specs/zahlungsavis/spec.md | existing / new |

## ADDED Requirements
### ZAV-54428-01 – ...

## MODIFIED Requirements
### ZAV-52391-02 – ... (complete new text, not only the change)
- **Was:** <one line: what changes compared to the living spec>

## REMOVED Requirements
### ZAV-50110-03 – ...
- **Reason:** ...
```
- Read the living spec of every touched capability FIRST (`docs/specs/<capability>/spec.md`). Behavior that already exists and stays unchanged is not repeated in the delta.
- Leave empty sections out. An empty delta is only valid for a bugfix that restores specified behavior (`## Spec impact: deviation`).
- **Active requirements** of a change = ADDED + MODIFIED. These are what design, tests, code and the alignment review must cover. REMOVED requirements must have their tests and code removed.

## Living spec `docs/specs/<capability>/spec.md`

```markdown
---
capability: zahlungsavis
prefix: ZAV
---
# Zahlungsavis

## Purpose
<two to four sentences: what the capability is for, who uses it>

## Requirements
### ZAV-52391-01 – ...
### ZAV-52391-02 – ...

## Retired
- ZAV-50110-03 – <title> (removed by US 54428)

## History
- 2026-12-11 · US 54428 · ADDED ZAV-54428-01 · MODIFIED ZAV-52391-02 · REMOVED ZAV-50110-03
```

## Spec sync (Requirements Analyst, mode `sync`)

Runs after the alignment review is approved and before AL Delivery's `deliver` mode.
1. For every capability in the delta: read `docs/specs/<capability>/spec.md` on the feature branch AND on the default branch (`git show origin/<default>:docs/specs/<capability>/spec.md`, read only). If the default branch changed the same requirement meanwhile, stop and report the conflict instead of merging.
2. Apply: ADDED → append under `## Requirements`; MODIFIED → replace the requirement with the same ID completely (drop the **Was:** line); REMOVED → delete from `## Requirements`, add a line under `## Retired`. Create the file with frontmatter and `## Purpose` for a new capability.
3. Add one `## History` line per capability.
4. Append to `01-requirements.md`:
   ```markdown
   ## Spec sync
   - <date> · <files changed> · <ADDED/MODIFIED/REMOVED ids>   (or: "no spec changes" for a pure deviation bugfix)
   ```
The AL Delivery hook refuses `git push` for a dossier whose Workflow is not `do-it` while this section is missing.

## Traceability rules (who writes what)

| Artifact | Required link |
|----------|---------------|
| `02-design.md` | Object inventory has a column **REQ** listing the IDs each object serves. Every active requirement appears at least once. |
| `02b-contract.md` (contract-split) | Every public procedure, event, table/field and error label lists its REQ IDs. |
| `03-test-plan.md` | Each scenario has `**Maps to:** <ID>[, <ID>]`. The `## Coverage matrix` has one row per active requirement. A MODIFIED requirement needs a test for EVERY scenario of its new text, not only for the changed one. |
| AL test code | Each `[Test]` procedure starts with `// [SCENARIO <ID>] <short description>` (several IDs comma-separated). This is the BC test-tag convention, extended by the ID. |
| `06b-alignment.md` | One matrix row per active requirement. |

Tests without a `[SCENARIO <ID>]` tag are either helper-level tests the plan explicitly lists as such, or a gap the alignment review reports.

## Alignment review (AL Alignment Reviewer)

The only reviewer that sees spec, design, contract, production code and tests together. It answers "was the right thing built?", the Quality Reviewer answers "was it built right?".
- Mode `pre` (before the Implementation gate): 01, 02, (02b), 03 against each other and against `docs/specs/constitution.md`: requirements without design element or test scenario, design elements without requirement, contradictions, remaining clarification markers, constitution violations.
- Mode `post` (after the Quality Review): adds production code and tests: requirement → code → test, test → requirement (tests asserting behavior no requirement states = silent requirement), code → requirement (scope creep), semantic equality (spec says `> 0`, test checks `>= 0`, code lets 0 through), REMOVED requirements still implemented or tested.
- Status per row: `aligned`, `gap`, `conflict`, `accepted` (only after the user accepted the deviation at the gate).
- Fix routing: a code or test gap goes to the TDD Implementer (mode `fix`) or, in contract-split, through the Integration Triage handoffs; a spec gap goes to the Requirements Analyst first (delta updated), then the code/tests follow.
