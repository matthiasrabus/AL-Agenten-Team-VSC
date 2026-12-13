---
capability: zahlungsavis
prefix: ZAV
---
# Zahlungsavis

## Purpose
Die Kreditorenbuchhaltung erzeugt zu jeder Zahlung ein Zahlungsavis und schickt es dem Kreditor über den Versandkanal, den er bevorzugt, damit er die Zahlung seinen offenen Rechnungen zuordnen kann.

## Requirements
### ZAV-52391-01 – Avis aus Zahlungsjournalzeile
Das System MUSS beim Ausführen von "Avis erstellen" für jede Zahlungsjournalzeile eines Kreditors genau ein Zahlungsavis anlegen.
- GEGEBEN eine Zahlungsjournalzeile für Kreditor K WENN "Avis erstellen" ausgeführt wird DANN existiert genau ein Avis für K mit dem Betrag der Zeile

### ZAV-52391-02 – Versand über den Kanal des Kreditors
Das System MUSS ein freigegebenes Avis genau einmal über den Versandkanal senden, der beim Kreditor hinterlegt ist (E-Mail oder Bankportal), und bei Erfolg den Status "Gesendet" setzen.
- GEGEBEN ein Avis und ein Kanal, der den Versand annimmt WENN das Avis freigegeben wird DANN wird es genau einmal über diesen Kanal gesendet und hat den Status "Gesendet"

### ZAV-54611-01 – Abgelehnter Versand
Lehnt der Kanal den Versand ab, MUSS das System den Status "Versand fehlgeschlagen" und den Fehlertext des Kanals am Avis speichern. Die Freigabe zeigt dabei keinen Fehler.
- GEGEBEN ein Kanal, der mit "Portal nicht erreichbar" ablehnt WENN das Avis freigegeben wird DANN hat es den Status "Versand fehlgeschlagen" und den Versandfehler "Portal nicht erreichbar", und es erscheint kein Fehler

### ZAV-54611-02 – Unbekannter Kanal
Ist beim Kreditor ein Versandkanal hinterlegt, den es nicht mehr gibt, MUSS die Freigabe mit dem Fehler "Für Kreditor %1 ist kein gültiger Versandkanal hinterlegt." abbrechen.
- GEGEBEN ein Kreditor mit einem nicht mehr vorhandenen Versandkanal WENN sein Avis freigegeben wird DANN erscheint dieser Fehler und das Avis bleibt im Status "Offen"

## Retired

## History
- 2026-11-05 · US 52391 · ADDED ZAV-52391-01, ZAV-52391-02
- 2026-12-13 · US 54611 · ADDED ZAV-54611-01, ZAV-54611-02 · MODIFIED ZAV-52391-02
