# 04c · Integration triage

## Round 1 — 2026-12-12 12:55
### Test run
al_build scope=all: 0 errors. App und Test-App veröffentlicht. `al runtests`: 3 run / 2 passed / 1 failed.
- ReleaseSendsOnceOverChannel: passed
- FailedSendStoresChannelError: failed — Fehler „Portal nicht erreichbar“ beim Aufruf von Release
- UnknownChannelStopsRelease: passed
### Verdicts
| Test | REQ | Verdict | Evidence (spec ↔ test ↔ code) |
|------|-----|---------|-------------------------------|
| FailedSendStoresChannelError | ZAV-54611-01 | code-wrong | Spec: Ablehnung speichern, „es erscheint kein Fehler“. Test erwartet genau das. Code: AdviceDispatch.Codeunit.al Release löst bei `Send = false` `Error(ErrorText)` aus. |
### Outcome
1 code-wrong, 0 test-wrong, 0 spec-ambiguous, 0 contract-wrong, 0 environment.

## Round 2 — 2026-12-12 13:15
### Test run
al_build scope=all: 0 errors. `al runtests`: 3 run / 3 passed / 0 failed.
### Verdicts
keine roten Tests
### Outcome
all green
