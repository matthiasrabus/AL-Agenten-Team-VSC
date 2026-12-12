# 03 · Test Plan

**Test codeunit:** 50150 "CPA Payment Advice Tests" (test/src/PaymentAdviceTests.Codeunit.al) · **Seam:** `CPA Advice Sender` wird durch einen Zähler-Mock ersetzt (C-07).

## Scenarios
### T1 – Kein Avis ohne Bankkonto
- **Maps to:** ZAV-54428-01
- GIVEN Kreditor ohne Bankkonto, Journalzeile · WHEN CreateFromJournalLine · THEN Fehler = NoBankAccountErr, kein Avis

### T2 – Avis mit Bankkonto wird angelegt
- **Maps to:** ZAV-54428-01
- GIVEN Kreditor mit Bankkonto · WHEN CreateFromJournalLine · THEN genau ein Avis

### T3 – Buchungsdatum übernommen
- **Maps to:** ZAV-54428-02
- GIVEN Journalzeile mit Buchungsdatum 15.12.2026 · WHEN CreateFromJournalLine · THEN Avis."Posting Date" = 15.12.2026

### T4 – Ohne Avis-Adresse: Druck erforderlich
- **Maps to:** ZAV-52391-02
- GIVEN Avis, Kreditor ohne Avis-Adresse · WHEN Release · THEN Status "Print Required", Mock zählt 0 Sendungen

### T5 – Mit Avis-Adresse: genau eine E-Mail
- **Maps to:** ZAV-52391-02
- GIVEN Avis, Kreditor mit Avis-Adresse · WHEN Release · THEN Mock zählt 1 Sendung an diese Adresse, Status nicht "Print Required"

## Coverage matrix
| Requirement ID | Scenario(s) covered (incl. error case) | Test method(s) |
|----------------|----------------------------------------|----------------|
| ZAV-54428-01 | Fehlerfall und Gutfall | RejectAdviceWithoutBankAccount, CreateAdviceWithBankAccount |
| ZAV-54428-02 | Datum übernommen | AdviceStoresPostingDate |
| ZAV-52391-02 | ohne und mit Adresse | ReleaseWithoutAddressSetsPrintRequired, ReleaseWithAddressSendsOneMail |

## Test budget
5 Tests für 3 Anforderungen und 2 geänderte Prozeduren; verhältnismäßig.
