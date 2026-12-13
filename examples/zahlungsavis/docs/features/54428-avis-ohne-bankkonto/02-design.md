# 02 · Solution Design

## Approach
Die Prüfung und das Datum kommen in `CreateFromJournalLine`, der Status in `Release` (C-03: Logik in der Codeunit). Der Fehlertext wird ein Label (C-04). Der Versand läuft weiter über das Interface `CPA Advice Sender`, damit Tests keine E-Mails senden (C-07).

## Object inventory
| Action | Type | Name (with affix) | File / folder | Responsibility | REQ |
|--------|------|-------------------|---------------|----------------|-----|
| extend | Codeunit 50100 | CPA Payment Advice Mgt. | app/src/PaymentAdviceMgt.Codeunit.al | Bankkonto prüfen, Datum setzen, Status ohne Adresse | ZAV-54428-01, ZAV-54428-02, ZAV-52391-02 |
| extend | Table 50101 | CPA Payment Advice | app/src/PaymentAdvice.Table.al | Feld "Posting Date" | ZAV-54428-02 |
| extend | Enum 50102 | CPA Advice Status | app/src/AdviceStatus.Enum.al | Wert "Print Required" | ZAV-52391-02 |
| unchanged | TableExtension 50103 | CPA Vendor | app/src/Vendor.TableExt.al | Feld "CPA Remittance E-Mail" (Avis-Adresse) | ZAV-52391-02 |
| unchanged | Interface | CPA Advice Sender | app/src/AdviceSender.Interface.al | Versand, in Tests ersetzbar | plumbing |

## Data model
- Table 50101: neues Feld 10 "Posting Date" (Date).
- Enum 50102: neuer Wert 2 "Print Required" (Caption "Druck erforderlich").

## Translations
Neue Captions und das Label `NoBankAccountErr` in DEU über das Translation Center.

## Risks
Bestehende Avise haben kein Buchungsdatum; das ist in Ordnung, die Anforderung gilt für neu erstellte Avise.

## Implementation brief
1. `CreateFromJournalLine`: vor `Insert` `VendorBankAccount.SetRange("Vendor No.", ...)`, bei `IsEmpty` `Error(NoBankAccountErr, VendorNo)`; `"Posting Date" := GenJnlLine."Posting Date"`.
2. `Release`: ohne `CPA Remittance E-Mail` Status `"Print Required"` setzen und `Modify`, sonst wie bisher senden.
3. IDs nur über Object Ninja (C-02); Permission Set unverändert, keine neue Tabelle.
