# 04b · Implementation log (contract-split)

## BUILD
| REQ | Implemented in (file:procedure) | Note |
|-----|--------------------------------|------|
| ZAV-52391-02 | AdviceDispatch.Codeunit.al:Release (beide Überladungen) | Auflösung über Kreditor, Status Sent |
| ZAV-54611-01 | AdviceDispatch.Codeunit.al:Release (Interface-Überladung) | Status Send Failed, Text gespeichert |
| ZAV-54611-02 | UnknownAdviceChannel.Codeunit.al:Send | Error(Errors.NoValidChannel) |
| ZAV-52391-02 | EmailAdviceChannel.Codeunit.al:Send, BankPortalChannel.Codeunit.al:Send | Kanäle, Ablehnung als false + Text |

## Build & analyzers
al_build scope=all: 0 errors, 0 warnings (CodeCop, UICop, PerTenantExtensionCop, LinterCop).

## Translations
DEU-XLF: Captions von Enum 50104, Wert "Send Failed", Feld "Send Error", "Advice Channel", Labels der Kanäle und der Errors-Codeunit.

## Assumptions
- Ohne gesetzten Kanal gilt E-Mail (Enum-Standardwert 0), wie in 01 angenommen.

## FIX 2026-12-12
Übergabe 04c-to-implementer.md Runde 1 (ZAV-54611-01): Ablehnung löste `Error(ErrorText)` aus; jetzt Status "Send Failed" und Text speichern, kein Fehler. al_build 0 errors, 0 warnings.
