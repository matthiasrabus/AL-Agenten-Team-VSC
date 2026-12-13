# Constitution · Contoso Payment Advice

Version 3 · last amended 2026-12-13 · applies to: app/ (Contoso Payment Advice), test/ (Contoso Payment Advice Tests)

## Scope
Eine Extension für Zahlungsavise an Kreditoren. `app/` enthält die Logik, `test/` die Tests. Abhängigkeit nur auf die Base App.

## Principles

## Naming & IDs
### C-01 – Affix
Alle Objekte und Felder tragen das Präfix `CPA`. · Source: .vscode/settings.json (CRS)
### C-02 – ID-Bereiche
Produktiv 50100–50149, Tests 50150–50199, Reservierung nur über Object Ninja. · Source: app.json, test/app.json

## Architecture
### C-03 – Logik in Codeunits
Tabellen- und Page-Trigger rufen eine Codeunit-Prozedur auf; keine Geschäftslogik direkt in Triggern. · Source: Bestand (PaymentAdviceMgt)
### C-04 – Fehlertexte als Labels
Jeder Fehler an den Anwender ist ein `Label` mit `Comment`, nie ein String-Literal in `Error()`. · Source: Anwenderentscheidung 2026-11-03

### C-09 – Austauschbares Verhalten über Interfaces
Verhalten, das je Kanal, Anbieter oder Einstellung variiert, steht hinter einem Interface mit einem Enum, das es implementiert, und einer Fassade mit Injektions-Überladung. Keine `case`-Verzweigung über Anbieter in der Geschäftslogik. · Source: Anwenderentscheidung 2026-12-13

## Security & permissions
### C-05 – Permission Set
Jede neue Tabelle bekommt RIMD-Einträge im Permission Set `CPA ALL`. · Source: Bestand

## Testing
### C-06 – Eine Anforderung, mindestens ein Test
Jede aktive Anforderung hat mindestens einen Test mit `// [SCENARIO <ID>]`, der auch den Fehlerfall prüft, wenn die Anforderung einen nennt. · Source: Anwenderentscheidung 2026-11-03
### C-07 – Kein Mail-Versand in Tests
Tests ersetzen den Versand über das Interface `CPA IAdvice Channel` durch einen Mock; echte E-Mails und HTTP-Aufrufe sind in Tests verboten. · Source: Postmortem US 52391

## Forbidden patterns
### C-08 – Kein COMMIT in Buchungslogik
`Commit()` ist in Codeunits der App verboten. · Source: Anwenderentscheidung 2026-11-03

## Dependencies
Base App 27.x, keine weiteren.

## Glossary
| Fachbegriff | AL-Name |
|-------------|---------|
| Zahlungsavis | Table `CPA Payment Advice` |
| Avis-Adresse (E-Mail) | Field `CPA Remittance E-Mail` auf Vendor |

## Amendment log
- 2026-11-03 · v1 · erste Fassung
- 2026-12-10 · v2 · C-07 aus Harvest 2026-12-10 ergänzt
- 2026-12-13 · v3 · C-09 ergänzt, C-07 auf Versandkanäle erweitert
