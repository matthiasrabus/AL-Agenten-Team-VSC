---
name: al-do-it
description: 'Short spec-less flow for trivial AL changes: caption, tooltip, translation, label text, analyzer warning, comment, small refactoring without behavior change. Branch, change, build with analyzers, commit, Delivery gate, deliver. Use when: /al-do-it, the user asks for a quick small change that changes no specified behavior.'
argument-hint: "<what to change> [work item number]"
---

# /al-do-it — trivial changes without spec

Run this with the **AL Orchestrator** selected. It replaces phases 1-3, the alignment review and the spec sync, nothing else: the Delivery gate stays.

## Is it trivial? (check BEFORE starting)
Trivial means ALL of these hold:
- no new object, no new table field, no new enum value
- no change to a non-local procedure signature, no new event publisher
- no change of behavior that a requirement in `docs/specs/` or an acceptance criterion describes
- the change fits into one sentence

Typical: Caption/ToolTip/label wording, a missing translation, an analyzer warning, a typo, renaming a local variable, removing dead code that nothing references.

If one condition fails, say so in one sentence and offer `/al-bugfix` (it is a defect) or the standard workflow (it is a feature). Do not stretch the definition. The TDD Implementer's stop hook checks the working tree for new objects, new fields and changed public signatures when `Workflow: do-it` and blocks once.

## Flow
1. Create a minimal dossier: `docs/features/<US|NA>-<slug>/00-overview.md` with header lines `**Workflow:** do-it`, `**Run mode:** gated`, and a phase table with only: Change, Delivery.
2. AL Delivery `branch` (same base/target rules as always).
3. AL TDD Implementer, mode `trivial`, with the one-sentence change.
4. AL Delivery `commit`.
5. **Delivery gate** as always (build evidence: `al_build` 0 errors / 0 warnings; existing tests touched by the change still pass, or "no test touches this").
6. AL Delivery `deliver`.

No postmortem unless the user asks.
