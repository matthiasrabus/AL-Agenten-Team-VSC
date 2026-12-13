# 04d · Test review
**Tests reviewed:** 50150 CPA Advice Dispatch Tests, 3 Tests, Mock 50151 · **Requirements:** 3 active

## Coverage
| REQ | Tests | Error case covered? | Boundary covered? |
|-----|-------|---------------------|-------------------|
| ZAV-52391-02 | ReleaseSendsOnceOverChannel | – (Anforderung hat keinen) | „genau einmal“ nach Fix geprüft |
| ZAV-54611-01 | FailedSendStoresChannelError | ja, Ablehnung ohne Fehler | – |
| ZAV-54611-02 | UnknownChannelStopsRelease | ja, Vertragsfehler + Status bleibt Open | – |

## Findings
| # | Severity | Test | REQ | Finding | Suggestion |
|---|----------|------|-----|---------|------------|
| T-R1 | should-fix | ReleaseSendsOnceOverChannel | ZAV-52391-02 | Prüft nur den Status. Eine Implementierung, die zweimal sendet oder ein anderes Avis sendet, bestünde den Test. | Anzahl der Aufrufe und Entry No. aus dem Mock prüfen |

## Discrimination
- FailedSendStoresChannelError scheitert an einer Implementierung, die bei Ablehnung einen Fehler auslöst (kein asserterror im Test).
- UnknownChannelStopsRelease scheitert an einer Implementierung, die auf E-Mail zurückfällt.

## Outcome
Nach T-R1 akzeptiert. Tests nutzen nur Fassade, Errors-Codeunit und Datenvertrag; kein Zugriff auf Implementierungen.
