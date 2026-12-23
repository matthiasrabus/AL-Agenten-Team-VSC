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
- **Public API**: interfaces, enums implementing them, and the facade procedures tests may call, full signatures; implementing codeunits `Access = Internal`. Bodies are stubs that raise `Error(NotImplementedErr)` as their first statement (pattern 2 below), so a test that runs against the stub fails with the not-implemented error or at its assertion.
- **Data contract**: tables, fields, keys, enums and enum values tests need to create data or read results.
- **Events**: publishers other apps or tests subscribe to, with parameters.
- **Error texts**: every user-facing error the spec mentions, returned by a public procedure of an errors codeunit (pattern 4 below), so tests and code use the same text.
- **Seams**: an interface per replaceable dependency (HTTP, time, number series, channels) and an injected overload in the facade (patterns 1 and 3 below). `SingleInstance` overrides only where an interface is impossible (an existing standard-code path), with a reason in `02b-contract.md`.
- **Object IDs**: all production IDs reserved via Object Ninja in this step.
- Every element lists its requirement IDs and a **Meaning** line in spec language that states the failure behavior too ("a refusal returns false and never raises an error"), on the interface method AND on every facade procedure that calls it. The Implementer reads the facade, not only the interface.

Sections the hook checks: `## Folders`, `## Public API`, `## Data contract`, `## Error labels`, `## Seams`.

## AL patterns (use interfaces wherever a behavior can vary or must be replaced in tests)

An AL interface contains only procedure signatures and no code; codeunits implement it with `implements` and the compiler checks that they match. That makes interfaces the natural form of a contract: the Contract Designer writes them, the Test Author mocks them, the Implementer fills them.

### 1. Interface + enum + facade (the standard shape)

```al
interface "CPA IAdvice Channel"
{
    /// Sends the advice. Returns false and sets ErrorText when the channel refuses it; never raises an error for a refusal.
    procedure Send(PaymentAdvice: Record "CPA Payment Advice"; var ErrorText: Text): Boolean
}

enum 50104 "CPA Advice Channel" implements "CPA IAdvice Channel"
{
    Extensible = true;
    DefaultImplementation = "CPA IAdvice Channel" = "CPA Email Advice Channel";
    UnknownValueImplementation = "CPA IAdvice Channel" = "CPA Unknown Advice Channel";

    value(0; Email) { Caption = 'E-Mail'; Implementation = "CPA IAdvice Channel" = "CPA Email Advice Channel"; }
    value(1; "Bank Portal") { Caption = 'Bank Portal'; Implementation = "CPA IAdvice Channel" = "CPA Bank Portal Channel"; }
}

codeunit 50105 "CPA Advice Dispatch"
{
    procedure Dispatch(var PaymentAdvice: Record "CPA Payment Advice")          // production entry: resolves the channel
    procedure Dispatch(var PaymentAdvice: Record "CPA Payment Advice"; Channel: Interface "CPA IAdvice Channel")   // seam: tests inject a mock
}
```

- **Interface** = one capability that can vary (channel, bank API, clock, number source). One interface per capability, few methods; document the expected behavior of every method in a `///` comment, including what it does on failure.
- **Enum implements the interface** = the switch users or setup pick. Extensible enums get `DefaultImplementation` (so a later interface added to the enum is not breaking) and `UnknownValueImplementation` (a clear error when an uninstalled extension left an unknown value behind).
- **Facade codeunit** = what tests call. Every public procedure that needs a dependency has an overload that takes the dependency as an `Interface` parameter. The production overload resolves the implementation (from the enum, setup or a default) and calls the injected overload. This is the seam: no `SingleInstance` state, no `BindSubscription`, no setup records to fake.

### 2. Stubs in the contract
- Implementing codeunits exist from the start, so the enum compiles: each method `Error(NotImplementedErr)`, `NotImplementedErr: Label 'Not implemented.', Locked = true;`.
- Facade procedures: `Error(NotImplementedErr)` as the first statement; with a return value the stub is the same (the error ends the call). Do not assign `var` parameters.
- Mark the stub objects in `02b-contract.md`; analyzer warnings caused by stubs are listed there and are expected to disappear with the implementation.

### 3. Mocks belong to the test app
- The Test Author writes one mock codeunit per interface in the test app: `codeunit 50152 "CPA Advice Channel Mock" implements "CPA IAdvice Channel"` with procedures to set the answer (`SetResult(Ok: Boolean; ErrorText: Text)`) and to read what happened (`CallCount()`, `LastAdviceNo()`).
- A mock is a local variable of the test, passed to the facade's injected overload. No shared state between tests, no reset needed.
- The real implementations (e-mail, HTTP) get their own tests only where their behavior is specified; HTTP is never called for real in tests (`al-test-conventions`).

### 4. Errors tests compare
Tests run in another module and cannot see labels declared inside the app's codeunits. Every error text the spec names is returned by a public procedure of an errors codeunit in the contract, e.g. `procedure NoChannel(VendorNo: Code[20]): Text`. Code raises `Error(Errors.NoChannel(VendorNo))`, tests assert `Assert.ExpectedError(Errors.NoChannel(VendorNo))`. Same text, one place.

### 5. Access
- Public: the interfaces, the enums, the facade, the errors codeunit, the tables and fields of the data contract. These are the contract.
- `Access = Internal`: implementing codeunits and helper codeunits. Tests reach behavior only through the facade, never through an implementation. Do not use `internalsVisibleTo` for the test app; if a test needs an internal, the contract is missing something.
- The `Access` property also applies to interfaces and enums; keep both public when tests or partners use them.

### 6. Version limits (check `runtime` in `app.json` before using)
| Feature | Available from |
| --- | --- |
| Interfaces, `implements`, enum `Implementation` | BC 2020 release wave 1 |
| `DefaultImplementation` | runtime 5.0 |
| `UnknownValueImplementation` | runtime 7.0 |
| `extends` for interfaces, `is` / `as` | BC 2024 release wave 2 |
| `List of [Interface …]`, `Dictionary of […, Interface …]` | BC 2025 release wave 1, runtime 15.0 |
| Interface methods with a default body, `[RequiredPending]` | BC 2026 release wave 2, runtime 18.0 |

Do not use default method bodies in a contract: a default body is behavior, and the contract has none.

### 7. Publishing during the split (one container)
Only two agents publish: the Test Author once in mode `red` (stub app + test app), and the Integration Triage in every round (implementation + test app). The Implementer only builds. So the container never holds a half-written implementation while the Test Author runs RED, and the two builders never publish over each other.

## What the two builders may assume
- Only the spec (01), the contract (02b) and, for the Test Author, the test plan (03); for the Implementer, the design (02).
- **Never change a contract signature, table field, enum value or label text.** If the contract is wrong or insufficient, stop and report `CONTRACT CHANGE NEEDED: <what, why, which requirement>` as the first line. The orchestrator then invokes the Contract Designer in mode `amend`, gates the change with the user, and tells both builders to re-read `02b-contract.md`.

## Integration Triage
- The only agent besides the alignment reviewer that reads both sides. It judges against `01-requirements.md` and `02b-contract.md`, never against "what the code does".
- Verdict per failing test: `code-wrong`, `test-wrong`, `spec-ambiguous`, `contract-wrong`, `environment` (container, publish, flaky setup).
- Handoffs contain the requirement ID, the expected observable behavior in spec language and, for the Implementer, the failing test NAME only. Never code, never assertion text, never the other side's file names. Example for the implementer: "ZAV-54428-01: when the vendor has no bank account, creating the advice must raise the contract label `NoBankAccountErr` and store no record. Currently a record is stored. Failing test: `RejectAdviceWithoutBankAccount`."
