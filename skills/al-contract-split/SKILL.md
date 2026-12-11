---
name: al-contract-split
description: 'Contract-split workflow for AL features: a contract (public API stubs, data contract, error labels, seams) is written first, then an AL Test Author and an AL Implementer work independently against it without seeing each other''s code, each output is reviewed independently, and an Integration Triage agent arbitrates failing tests against the spec. Use when: Workflow is contract-split, writing 02b-contract.md, test author or implementer in contract-split, integration triage, contract change request, deciding between standard TDD and contract-split at intake.'
user-invocable: false
---

# Contract-split workflow

Two agents build the same feature from the same spec and contract without seeing each other's work: one writes the tests, the other the production code. Because neither can adapt to the other's mistakes, a passing test proves that both read the spec the same way.

## When to choose it (Intake)
Recommend `contract-split` for new codeunits with a clear public API: interfaces, calculations, integrations, posting logic. Recommend `standard` (TDD Implementer red/green) for small changes, page/report work, event subscribers with a few guards, and anything where the "contract" would be most of the change. Record the choice in `00-overview.md` as `**Workflow:** contract-split`.

## Dossier files

| File | Writer | Hidden from |
|------|--------|-------------|
| `02b-contract.md` + stub code in the app folder | AL Contract Designer | - |
| `04a-test-log.md` | AL Test Author | Implementer |
| `04d-test-review.md` | AL Test Reviewer | Implementer |
| `04b-impl-log.md` | AL Implementer | Test Author, Test Reviewer |
| `04c-triage.md` | AL Integration Triage | Test Author, Implementer |
| `04c-to-implementer.md` | AL Integration Triage | Test Author, Test Reviewer |
| `04c-to-test-author.md` | AL Integration Triage | Implementer |

The Implementer additionally never reads `03-test-plan.md` or the test folder; the Test Author and Test Reviewer never read `02-design.md` or the app folder. Folders come from `00-overview.md` (`**App folder:**`, `**Test folder:**`, defaults `app/` and `test/`). The agents' PreToolUse hooks enforce this for file reads, searches, edits and common terminal read commands. VS Code may still attach an open editor file as context: keep test files closed while the Implementer runs and vice versa. For hard isolation run each agent in its own git worktree (sparse checkout without the other folder) and let AL Delivery merge.

## Sequence (orchestrator)

After the Implementation gate (01, 02, 03 approved, alignment `pre` done):
1. **AL Contract Designer** → stubs + `02b-contract.md`; the app compiles. Gate (short). AL Delivery `commit`: `feat(<US>): contract`.
2. **AL Test Author** (mode `red`) → tests from `03-test-plan.md` against the contract; publish the STUB app and run the tests: every test must fail for the right reason (the stubs are the first mutant). `04a-test-log.md`.
3. **AL Test Reviewer** → `04d-test-review.md`. Accepted findings go back to the Test Author (mode `fix`) in ONE batch. AL Delivery `commit`: `test(<US>): tests against contract`.
4. **AL Implementer** → production code behind the contract; build with analyzers and translations clean; it does NOT run tests. `04b-impl-log.md`. AL Delivery `commit`: `feat(<US>): implementation`.
5. **AL Integration Triage** → publishes both apps, runs the full suite, writes verdicts. If all green: continue with Documentation, Quality Review (scope: app folder only), Alignment `post`, spec sync, Delivery, Postmortem.
6. Otherwise route by verdict, all findings of one kind in ONE call:
   - `code-wrong` → AL Implementer (mode `fix`, reads `04c-to-implementer.md`)
   - `test-wrong` → AL Test Author (mode `fix`, reads `04c-to-test-author.md`)
   - `spec-ambiguous` → the user (gate question), then AL Requirements Analyst updates the delta, then both sides as needed
   - `contract-wrong` → contract change (below)
   Then Triage again. After 3 triage rounds without progress on the same requirement, apply the proportionality checkpoint (skill `al-feature-addendum`).

## Contract (`02b-contract.md`, AL Contract Designer)

The contract is real AL that compiles, plus a document that repeats every signature verbatim (the Test Author reads the document, not the app folder):
- **Public API**: interfaces and `procedure`s that tests may call, full signatures, `Access`/`internal` for everything else. Bodies are stubs: `Error(NotImplementedErr)` for procedures without return value, a default return value otherwise, so a test that runs against the stub fails at its assertion or with the not-implemented error.
- **Data contract**: tables, fields, keys, enums and enum values tests need to create data or read results.
- **Events**: publishers other apps or tests subscribe to, with parameters.
- **Error and message labels**: every user-facing error the spec mentions, as a named `Label` in the contract, so tests and code use the same text.
- **Seams**: interfaces or `SingleInstance` overrides tests use to replace HTTP, time, number series etc. (see skill `al-test-conventions`).
- **Object IDs**: all production IDs reserved via Object Ninja in this step.
- Every element lists its requirement IDs.

Sections the hook checks: `## Folders`, `## Public API`, `## Data contract`, `## Error labels`, `## Seams`.

## What the two builders may assume
- Only the spec (01), the contract (02b) and, for the Test Author, the test plan (03); for the Implementer, the design (02).
- **Never change a contract signature, table field, enum value or label text.** If the contract is wrong or insufficient, stop and report `CONTRACT CHANGE NEEDED: <what, why, which requirement>` as the first line. The orchestrator then invokes the Contract Designer in mode `amend`, gates the change with the user, and tells both builders to re-read `02b-contract.md`.

## Integration Triage
- The only agent besides the alignment reviewer that reads both sides. It judges against `01-requirements.md` and `02b-contract.md`, never against "what the code does".
- Verdict per failing test: `code-wrong`, `test-wrong`, `spec-ambiguous`, `contract-wrong`, `environment` (container, publish, flaky setup).
- Handoffs contain the requirement ID, the expected observable behavior in spec language and, for the Implementer, the failing test NAME only. Never code, never assertion text, never the other side's file names. Example for the implementer: "ZAV-54428-01: when the vendor has no bank account, creating the advice must raise the contract label `NoBankAccountErr` and store no record. Currently a record is stored. Failing test: `RejectAdviceWithoutBankAccount`."
