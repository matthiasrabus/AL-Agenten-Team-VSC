# 04a · Test log (contract-split)

## Reserved object IDs
| Object | Type | ID |
|--------|------|----|
| CPA Advice Dispatch Tests | Codeunit | 50150 |
| CPA Advice Channel Mock | Codeunit | 50151 |

## RED against contract
Stub-App und Test-App veröffentlicht, `al runtests`: 3 run / 0 passed / 3 failed.

| Test | REQ | Failure against stubs | Right reason? |
|------|-----|-----------------------|---------------|
| ReleaseSendsOnceOverChannel | ZAV-52391-02 | Not implemented. (Fassade) | ja, Verhalten fehlt |
| FailedSendStoresChannelError | ZAV-54611-01 | Not implemented. (Fassade) | ja, Verhalten fehlt |
| UnknownChannelStopsRelease | ZAV-54611-02 | erwarteter Fehler „Für Kreditor … kein gültiger Versandkanal …“, tatsächlich „Not implemented.“ | ja, Unknown-Kanal ist noch Stub |

## FIX 2026-12-12
Test-Review T-R1: ReleaseSendsOnceOverChannel prüft jetzt auch Anzahl der Aufrufe und das gesendete Avis über den Mock. Test-App gebaut, 0 errors.
