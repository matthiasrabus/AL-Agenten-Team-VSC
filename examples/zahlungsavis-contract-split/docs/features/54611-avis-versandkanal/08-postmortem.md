# 08 · Postmortem

## Summary
Ausgeliefert: Versand über austauschbare Kanäle (ZAV-52391-02 geändert, ZAV-54611-01 und -02 neu), PR #845. Workflow contract-split, Run mode gated.

| Gates | Adjust answers | Fix rounds | Test runs by the user | Triage rounds | Judge decisions (A / B) |
|-------|----------------|------------|-----------------------|---------------|-------------------------|
| 11 | 0 | 2 | 0 | 2 | 0 / 0 |

## What went well
- Das Interface machte den Seam überflüssig: Tests übergeben einen Mock, kein SingleInstance-Zustand, kein Reset (04a, 02b Seams).
- Die Triage fand den Fehler in Runde 1 und übergab ihn ohne Code; der Implementer behob ihn in einer Runde (04c-to-implementer.md).
- Das Test-Review fand einen Test, der eine doppelte Sendung nicht bemerkt hätte (04d T-R1).

## Friction
| # | What happened | Cost (rounds/turns/user round trips) | Root cause | Phase |
|---|---------------|--------------------------------------|------------|-------|
| F1 | Implementer löste bei Ablehnung einen Fehler aus | 1 triage round | Interface-Kommentar sagte es, die Fassade im Contract nicht noch einmal | 4d |

## Spec quality
Keine Anforderung nach dem Implementierungs-Gate geändert, keine stillen Anforderungen, kein spec-ambiguous.

## Lessons
- [L1] Der Contract Designer schreibt Fehlerverhalten („nie ein Fehler bei Ablehnung“) in den `///`-Kommentar des Interfaces UND in die Meaning-Zeile der Fassade in `02b-contract.md`. → target: skill:al-contract-split · evidence: 04c-triage.md Round 1, 02b-contract.md Public API

## Not lessons
- keine
