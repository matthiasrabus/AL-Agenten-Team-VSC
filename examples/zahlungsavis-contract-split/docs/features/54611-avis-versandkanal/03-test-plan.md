# 03 · Test Plan

**Test codeunit:** 50150 "CPA Advice Dispatch Tests" · **Mock:** 50151 "CPA Advice Channel Mock" implements "CPA IAdvice Channel" (C-07).

## Scenarios
### T1 – Angenommener Versand
- **Maps to:** ZAV-52391-02
- GIVEN offenes Avis, Kanal nimmt an · WHEN Release mit Kanal · THEN genau ein Aufruf mit diesem Avis, Status Sent

### T2 – Abgelehnter Versand
- **Maps to:** ZAV-54611-01
- GIVEN offenes Avis, Kanal lehnt mit "Portal nicht erreichbar" ab · WHEN Release mit Kanal (ohne asserterror) · THEN Status "Send Failed", "Send Error" = Text

### T3 – Unbekannter Kanal
- **Maps to:** ZAV-54611-02
- GIVEN Kreditor mit Kanal-Ordinal ohne Implementierung · WHEN Release über den Kreditor · THEN Fehler = Errors.NoValidChannel(VendorNo), Avis bleibt Open

## Coverage matrix
| Requirement ID | Scenario(s) covered (incl. error case) | Test method(s) |
|----------------|----------------------------------------|----------------|
| ZAV-52391-02 | angenommen, genau einmal | ReleaseSendsOnceOverChannel |
| ZAV-54611-01 | abgelehnt, kein Fehler | FailedSendStoresChannelError |
| ZAV-54611-02 | unbekannter Kanal, Fehler | UnknownChannelStopsRelease |

## Manual checks
- M1: Bankportal-Kanal gegen die Testumgebung des Portals (kein automatischer Test, C-07).
