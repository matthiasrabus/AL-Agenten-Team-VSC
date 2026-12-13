# 01 · Requirements (delta spec) & AS-IS Analysis

## Requirement (refined)
Avise gehen heute nur per E-Mail an die Avis-Adresse. Einige Kreditoren wollen Avise über ihr Bankportal erhalten. Pro Kreditor soll ein Versandkanal hinterlegt werden; lehnt ein Kanal ab, soll das am Avis sichtbar sein, statt die Freigabe abzubrechen.

## Scope
- **In scope:** Versandkanal am Kreditor (E-Mail, Bankportal), Versand über den Kanal, Speichern einer Ablehnung, Fehler bei unbekanntem Kanal.
- **Out of scope:** erneuter Versand, Einrichtung des Bankportals beim Kreditor.

## Capabilities
| Capability | Prefix | Living spec | Status |
|------------|--------|-------------|--------|
| zahlungsavis | ZAV | docs/specs/zahlungsavis/spec.md | existing |

## ADDED Requirements
### ZAV-54611-01 – Abgelehnter Versand
Lehnt der Kanal den Versand ab, MUSS das System den Status "Versand fehlgeschlagen" und den Fehlertext des Kanals am Avis speichern. Die Freigabe zeigt dabei keinen Fehler.
- GEGEBEN ein Kanal, der mit "Portal nicht erreichbar" ablehnt WENN das Avis freigegeben wird DANN hat es den Status "Versand fehlgeschlagen" und den Versandfehler "Portal nicht erreichbar", und es erscheint kein Fehler

### ZAV-54611-02 – Unbekannter Kanal
Ist beim Kreditor ein Versandkanal hinterlegt, den es nicht mehr gibt, MUSS die Freigabe mit dem Fehler "Für Kreditor %1 ist kein gültiger Versandkanal hinterlegt." abbrechen.
- GEGEBEN ein Kreditor mit einem nicht mehr vorhandenen Versandkanal WENN sein Avis freigegeben wird DANN erscheint dieser Fehler und das Avis bleibt im Status "Offen"

## MODIFIED Requirements
### ZAV-52391-02 – Versand über den Kanal des Kreditors
Das System MUSS ein freigegebenes Avis genau einmal über den Versandkanal senden, der beim Kreditor hinterlegt ist (E-Mail oder Bankportal), und bei Erfolg den Status "Gesendet" setzen.
- GEGEBEN ein Avis und ein Kanal, der den Versand annimmt WENN das Avis freigegeben wird DANN wird es genau einmal über diesen Kanal gesendet und hat den Status "Gesendet"
- **Was:** bisher immer per E-Mail an die Avis-Adresse.

## AS-IS analysis
- **Relevant objects/files:** Codeunit 50100 "CPA Payment Advice Mgt." (Release sendet direkt per E-Mail), Table 50101 "CPA Payment Advice", TableExtension 50103 "CPA Vendor".
- **Extension points:** keine; der E-Mail-Versand ist fest im Code.
- **app.json facts:** IDs 50100–50149, Affix CPA, runtime 15.0 (Interfaces mit DefaultImplementation und UnknownValueImplementation verfügbar).
- **Current behavior:** `Release` sendet per E-Mail; ein Fehler beim Senden bricht die Freigabe ab.

## Gap analysis
| Desired (REQ) | Today | Gap / change needed |
|---------------|-------|---------------------|
| ZAV-52391-02 | nur E-Mail | Kanal je Kreditor |
| ZAV-54611-01 | Fehler bricht ab | Ablehnung speichern |
| ZAV-54611-02 | – | Fehler bei unbekanntem Kanal |

## Open questions & assumptions
- Assumption: ohne gesetzten Kanal gilt E-Mail (Enum-Standardwert).

## Spec sync
- 2026-12-12 · docs/specs/zahlungsavis/spec.md · ADDED ZAV-54611-01, ZAV-54611-02 · MODIFIED ZAV-52391-02
