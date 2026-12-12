# 08 · Postmortem

## Summary
Ausgeliefert: zwei neue und eine geänderte Anforderung der Fähigkeit Zahlungsavis, PR #812. Workflow standard, Run mode gated.

| Gates | Adjust answers | Fix rounds | Test runs by the user | Triage rounds | Judge decisions (A / B) |
|-------|----------------|------------|-----------------------|---------------|-------------------------|
| 10 | 1 | 1 | 0 | 0 | 0 / 0 |

## What went well
- Die Klärung Buchungs- vs. Belegdatum kam schon am Requirements-Gate, nicht erst im Review (01, Open questions).
- RED zeigte bei allen drei neuen Tests den richtigen Grund; keine False REDs (04, RED).

## Friction
| # | What happened | Cost (rounds/turns/user round trips) | Root cause | Phase |
|---|---------------|--------------------------------------|------------|-------|
| F1 | Test für "mit Avis-Adresse, kein Status" fehlte im ersten Testplan | 1 adjust answer | Testplaner prüfte bei MODIFIED-Anforderungen nur das geänderte Szenario | 3 |
| F2 | Label ohne `Comment` | 1 fix round | Implementer kannte C-04 nicht, las die Constitution nicht | 4 |

## Spec quality
Keine Anforderung nach dem Implementierungs-Gate geändert, keine stillen Anforderungen in Tests.

## Lessons
- [L1] Bei MODIFIED-Anforderungen plant der Test Planner einen Test für JEDES Szenario der neuen Fassung, auch für unveränderte. → target: skill:al-test-conventions · evidence: 00-overview.md Gate log 10:40, 03-test-plan.md T5
- [L2] Der TDD Implementer liest in `green` die Constitution, wenn eine existiert. → target: agent:al-tdd-implementer · evidence: 06-quality-review.md Q1

## Not lessons
- keine
