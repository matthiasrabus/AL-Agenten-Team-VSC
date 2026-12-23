# 02b · Contract

## Folders
- **App folder:** app/
- **Test folder:** test/

## Public API
### Interface "CPA IAdvice Channel" · REQ: ZAV-52391-02, ZAV-54611-01
```al
procedure Send(PaymentAdvice: Record "CPA Payment Advice"; var ErrorText: Text): Boolean
```
- **Meaning:** true = Kanal hat angenommen. false = Kanal hat abgelehnt, ErrorText enthält den Grund. Eine Ablehnung löst nie einen Fehler aus.

### Enum 50104 "CPA Advice Channel" implements "CPA IAdvice Channel" · REQ: ZAV-52391-02, ZAV-54611-02
```al
Extensible = true;
DefaultImplementation = "CPA IAdvice Channel" = "CPA Email Advice Channel";
UnknownValueImplementation = "CPA IAdvice Channel" = "CPA Unknown Advice Channel";
value(0; Email)  value(1; "Bank Portal")
```
- **Meaning:** Kanal des Kreditors. Ein Wert ohne Implementierung (z. B. nach Deinstallation einer Erweiterung) führt zum Vertragsfehler `NoValidChannel`.

### Codeunit 50105 "CPA Advice Dispatch" (Fassade) · REQ: ZAV-52391-02, ZAV-54611-01, ZAV-54611-02
```al
procedure Release(var PaymentAdvice: Record "CPA Payment Advice")
procedure Release(var PaymentAdvice: Record "CPA Payment Advice"; Channel: Interface "CPA IAdvice Channel")
```
- **Meaning:** Die erste Überladung löst den Kanal über `Vendor."CPA Advice Channel"` auf und ruft die zweite. Die zweite sendet genau einmal über den übergebenen Kanal; angenommen → Status Sent, "Send Error" leer; abgelehnt → Status "Send Failed", "Send Error" = Text des Kanals. Danach `Modify`.

### Codeunit 50106 "CPA Advice Errors" · REQ: ZAV-54611-02
```al
procedure NoValidChannel(VendorNo: Code[20]): Text
```
- **Meaning:** Text des Fehlers bei unbekanntem Kanal. Diese Codeunit ist schon im Contract vollständig, nicht nur ein Stub.

### Stubs (bis zur Implementierung)
Fassade 50105 und Kanäle 50107, 50108, 50109 bestehen nur aus `Error(NotImplementedErr)` als erster Anweisung; `NotImplementedErr: Label 'Not implemented.', Locked = true;`. Erwartete Analyzer-Hinweise der Stubs: keine.

## Data contract
| Object | Field / value | Type | REQ | Meaning |
|--------|---------------|------|-----|---------|
| Table 50101 CPA Payment Advice | Status | Enum 50102 | ZAV-52391-02, ZAV-54611-01 | Open, Sent, Send Failed |
| Table 50101 CPA Payment Advice | 11 "Send Error" | Text[250] | ZAV-54611-01 | Text der Ablehnung, abgeschnitten auf 250 |
| Enum 50102 CPA Advice Status | 2 "Send Failed" | value | ZAV-54611-01 | Caption "Send Failed" / DEU "Versand fehlgeschlagen" |
| TableExtension 50103 CPA Vendor | 50101 "CPA Advice Channel" | Enum 50104 | ZAV-52391-02, ZAV-54611-02 | Kanal des Kreditors, Standard Email |

## Events
keine

## Error labels
| Procedure (errors codeunit) | Text (ENU) | DEU | REQ |
|-----------------------------|-----------|-----|-----|
| CPA Advice Errors.NoValidChannel(VendorNo) | No valid advice channel is set up for vendor %1. | Für Kreditor %1 ist kein gültiger Versandkanal hinterlegt. | ZAV-54611-02 |

## Seams
- **Kanal:** Interface "CPA IAdvice Channel". Tests übergeben einen Mock an `Release(PaymentAdvice, Channel)`. Der Mock muss setzen lassen: annehmen oder mit Text ablehnen; und lesen lassen: Anzahl Aufrufe, zuletzt gesendetes Avis.
- Kein `SingleInstance`, keine Event-Subscriber im Test nötig.

## Reserved object IDs
| Object | Type | ID | App |
|--------|------|----|-----|
| CPA Advice Channel | Enum | 50104 | app |
| CPA Advice Dispatch | Codeunit | 50105 | app |
| CPA Advice Errors | Codeunit | 50106 | app |
| CPA Email Advice Channel | Codeunit | 50107 | app |
| CPA Bank Portal Channel | Codeunit | 50108 | app |
| CPA Unknown Advice Channel | Codeunit | 50109 | app |
| CPA Advice Setup | Table | 50110 | app |

## Build
al_build scope=current (app): 0 errors, 0 warnings.

## Amendments
keine
