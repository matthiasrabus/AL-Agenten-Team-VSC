---
capability: zahlungsavis
prefix: ZAV
---
# Zahlungsavis

## Purpose
Die Kreditorenbuchhaltung erzeugt zu jeder Zahlung aus dem Zahlungsausgangsjournal ein Zahlungsavis und schickt es dem Kreditor, damit er die Zahlung seinen offenen Rechnungen zuordnen kann.

## Requirements
### ZAV-52391-01 – Avis aus Zahlungsjournalzeile
Das System MUSS beim Ausführen von "Avis erstellen" für jede Zahlungsjournalzeile eines Kreditors genau ein Zahlungsavis anlegen.
- GEGEBEN eine Zahlungsjournalzeile für Kreditor K WENN "Avis erstellen" ausgeführt wird DANN existiert genau ein Avis für K mit dem Betrag der Zeile

### ZAV-52391-02 – Versand an die Avis-Adresse
Das System MUSS ein freigegebenes Avis per E-Mail an die Avis-Adresse des Kreditors senden. Hat der Kreditor keine Avis-Adresse, MUSS das Avis den Status "Druck erforderlich" bekommen und es wird keine E-Mail gesendet.
- GEGEBEN ein Avis für einen Kreditor mit Avis-Adresse WENN es freigegeben wird DANN wird genau eine E-Mail an diese Adresse gesendet
- GEGEBEN ein Avis für einen Kreditor ohne Avis-Adresse WENN es freigegeben wird DANN hat das Avis den Status "Druck erforderlich" und es wird keine E-Mail gesendet

### ZAV-54428-01 – Kein Avis ohne Bankkonto
Das System MUSS das Erstellen eines Avis ablehnen, wenn für den Kreditor kein Bankkonto hinterlegt ist.
- GEGEBEN ein Kreditor ohne Bankkonto WENN "Avis erstellen" ausgeführt wird DANN erscheint der Fehler "Für Kreditor %1 ist kein Bankkonto hinterlegt." und es wird kein Avis angelegt

### ZAV-54428-02 – Buchungsdatum im Avis
Das System MUSS im Avis das Buchungsdatum der Zahlungsjournalzeile speichern.
- GEGEBEN eine Zahlungsjournalzeile mit Buchungsdatum 15.12.2026 WENN das Avis erstellt wird DANN hat das Avis das Buchungsdatum 15.12.2026

## Retired

## History
- 2026-11-05 · US 52391 · ADDED ZAV-52391-01, ZAV-52391-02
- 2026-12-12 · US 54428 · ADDED ZAV-54428-01, ZAV-54428-02 · MODIFIED ZAV-52391-02
