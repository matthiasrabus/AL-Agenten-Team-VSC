# 04 · Implementation Log

## Reserved object IDs
| Object | Type | ID | App |
|--------|------|----|-----|
| CPA Payment Advice Tests | Codeunit | 50150 | test |
| CPA Advice Sender Mock | Codeunit | 50151 | test |

## RED
`al runtests` gegen den unveränderten Code: 5 run / 3 failed / 2 passed.
- RejectAdviceWithoutBankAccount: rot, Avis wird angelegt statt Fehler (richtiger Grund).
- AdviceStoresPostingDate: rot, Feld fehlte → nach Anlegen des Feldes (leer) rot mit 0D statt 15.12.2026 (richtiger Grund).
- ReleaseWithoutAddressSetsPrintRequired: rot, Status bleibt "Open" (richtiger Grund).
- CreateAdviceWithBankAccount, ReleaseWithAddressSendsOneMail: grün; sie sichern bestehendes Verhalten ab und waren so geplant.

## GREEN
al_build scope=all: 0 errors, 0 warnings. `al runtests`: 5 run / 5 passed / 0 failed.

## FIX 2026-12-11
Quality-Review-Fund Q1: `NoBankAccountErr` bekam einen `Comment` für %1. al_build 0 errors, 5/5 passed.

## Build & analyzers
CodeCop, UICop, PerTenantExtensionCop, LinterCop: 0 Warnungen.

## Translations
DEU-XLF aktualisiert: Feld "Posting Date" → "Buchungsdatum", Enum-Wert → "Druck erforderlich", Label übersetzt.

## Deviations from design/test plan
keine
