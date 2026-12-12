# 01 · Requirements (delta spec) & AS-IS Analysis

## Requirement (refined)
Die Kreditorenbuchhaltung erzeugt heute auch für Kreditoren ohne Bankkonto ein Avis; die Zahlung scheitert später bei der Bank. Avise sollen für solche Kreditoren gar nicht erst entstehen. Zusätzlich braucht das Avis das Buchungsdatum der Zahlung, und Kreditoren ohne Avis-Adresse sollen nicht mehr stillschweigend übergangen werden.

## Scope
- **In scope:** Prüfung auf Bankkonto beim Erstellen, Buchungsdatum im Avis, Status "Druck erforderlich" ohne Avis-Adresse.
- **Out of scope:** Druck des Avis selbst, Prüfung der IBAN auf Gültigkeit.

## Capabilities
| Capability | Prefix | Living spec | Status |
|------------|--------|-------------|--------|
| zahlungsavis | ZAV | docs/specs/zahlungsavis/spec.md | existing |

## ADDED Requirements
### ZAV-54428-01 – Kein Avis ohne Bankkonto
Das System MUSS das Erstellen eines Avis ablehnen, wenn für den Kreditor kein Bankkonto hinterlegt ist.
- GEGEBEN ein Kreditor ohne Bankkonto WENN "Avis erstellen" ausgeführt wird DANN erscheint der Fehler "Für Kreditor %1 ist kein Bankkonto hinterlegt." und es wird kein Avis angelegt

### ZAV-54428-02 – Buchungsdatum im Avis
Das System MUSS im Avis das Buchungsdatum der Zahlungsjournalzeile speichern.
- GEGEBEN eine Zahlungsjournalzeile mit Buchungsdatum 15.12.2026 WENN das Avis erstellt wird DANN hat das Avis das Buchungsdatum 15.12.2026

## MODIFIED Requirements
### ZAV-52391-02 – Versand an die Avis-Adresse
Das System MUSS ein freigegebenes Avis per E-Mail an die Avis-Adresse des Kreditors senden. Hat der Kreditor keine Avis-Adresse, MUSS das Avis den Status "Druck erforderlich" bekommen und es wird keine E-Mail gesendet.
- GEGEBEN ein Avis für einen Kreditor mit Avis-Adresse WENN es freigegeben wird DANN wird genau eine E-Mail an diese Adresse gesendet
- GEGEBEN ein Avis für einen Kreditor ohne Avis-Adresse WENN es freigegeben wird DANN hat das Avis den Status "Druck erforderlich" und es wird keine E-Mail gesendet
- **Was:** ohne Avis-Adresse wurde bisher nichts getan; jetzt Status "Druck erforderlich".

## AS-IS analysis
- **Relevant objects/files:** Codeunit 50100 "CPA Payment Advice Mgt." — app/src/PaymentAdviceMgt.Codeunit.al — erstellt und versendet Avise; Table 50101 "CPA Payment Advice" — app/src/PaymentAdvice.Table.al
- **Extension points:** eigene Codeunit, kein Event nötig.
- **app.json facts:** IDs 50100–50149, Affix CPA.
- **Current behavior:** `CreateFromJournalLine` legt ohne Prüfung an; `Release` sendet nur, wenn eine Avis-Adresse existiert, sonst passiert nichts.

## Gap analysis
| Desired (REQ) | Today | Gap / change needed |
|---------------|-------|---------------------|
| ZAV-54428-01 | keine Prüfung | Prüfung auf Bankkonto vor dem Anlegen |
| ZAV-54428-02 | kein Datumsfeld | neues Feld, beim Anlegen füllen |
| ZAV-52391-02 | ohne Adresse passiert nichts | Status setzen |

## Open questions & assumptions
- Q (geklärt am Gate): Buchungsdatum oder Belegdatum? → Buchungsdatum.
- Assumption: "Bankkonto hinterlegt" heißt mindestens ein Datensatz in "Vendor Bank Account".

## Spec sync
- 2026-12-11 · docs/specs/zahlungsavis/spec.md · ADDED ZAV-54428-01, ZAV-54428-02 · MODIFIED ZAV-52391-02
