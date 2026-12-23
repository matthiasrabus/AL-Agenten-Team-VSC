# 02 · Solution Design

## Approach
Der Versand wird ein Interface `CPA IAdvice Channel` (C-09). Ein erweiterbares Enum am Kreditor wählt die Implementierung; `DefaultImplementation` ist E-Mail, `UnknownValueImplementation` löst den Vertragsfehler für einen verschwundenen Kanal aus. Die Fassade `CPA Advice Dispatch` hat zwei Überladungen: eine löst den Kanal über den Kreditor auf, die andere nimmt ihn als Interface-Parameter (Seam für Tests, C-07). Die bisherige Release-Logik in Codeunit 50100 ruft künftig die Fassade auf.

## Object inventory
| Action | Type | Name (with affix) | File / folder | Responsibility | REQ |
|--------|------|-------------------|---------------|----------------|-----|
| create | Interface | CPA IAdvice Channel | app/src/AdviceChannel.Interface.al | Vertrag eines Kanals | ZAV-52391-02, ZAV-54611-01 |
| create | Enum 50104 | CPA Advice Channel | app/src/AdviceChannel.Enum.al | Kanalwahl, Default, Unknown | ZAV-52391-02, ZAV-54611-02 |
| create | Codeunit 50105 | CPA Advice Dispatch | app/src/AdviceDispatch.Codeunit.al | Fassade, Status setzen | ZAV-52391-02, ZAV-54611-01 |
| create | Codeunit 50106 | CPA Advice Errors | app/src/AdviceErrors.Codeunit.al | Fehlertexte des Vertrags | ZAV-54611-02 |
| create | Codeunit 50107 | CPA Email Advice Channel | app/src/EmailAdviceChannel.Codeunit.al | E-Mail-Kanal (Internal) | ZAV-52391-02 |
| create | Codeunit 50108 | CPA Bank Portal Channel | app/src/BankPortalChannel.Codeunit.al | Bankportal-Kanal (Internal) | ZAV-52391-02 |
| create | Codeunit 50109 | CPA Unknown Advice Channel | app/src/UnknownAdviceChannel.Codeunit.al | Fehler für unbekannte Werte (Internal) | ZAV-54611-02 |
| create | Table 50110 | CPA Advice Setup | app/src/AdviceSetup.Table.al | URL des Bankportals | plumbing |
| extend | Table 50101 | CPA Payment Advice | app/src/PaymentAdvice.Table.al | Feld "Send Error" | ZAV-54611-01 |
| extend | Enum 50102 | CPA Advice Status | app/src/AdviceStatus.Enum.al | Wert "Send Failed" | ZAV-54611-01 |
| extend | TableExtension 50103 | CPA Vendor | app/src/Vendor.TableExt.al | Feld "CPA Advice Channel" | ZAV-52391-02 |

## Data model
Feld 11 "Send Error" (Text[250]) am Avis; Enum-Wert 2 "Send Failed"; Feld 50101 "CPA Advice Channel" am Kreditor; neue Setup-Tabelle mit "Bank Portal URL".

## Implementation brief
1. Fassade: Ergebnis von `Channel.Send` entscheidet über Sent oder Send Failed; eine Ablehnung löst nie einen Fehler aus.
2. Kanäle sind `Access = Internal`; Tests erreichen sie nur über die Fassade.
3. Bankportal per `HttpClient.Post` an die URL aus dem Setup; nicht erfolgreicher Status ist eine Ablehnung mit Text.
