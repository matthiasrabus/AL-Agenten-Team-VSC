# Beispiel: Contract-Split mit Interfaces (fiktiv)

Ein Feature im Workflow `contract-split`: Zahlungsavise werden über einen austauschbaren Versandkanal (E-Mail oder Bankportal) gesendet. Firma, Work Items und Code sind erfunden (Contoso). Das Beispiel steht für sich; es teilt mit `examples/zahlungsavis` nur die Ausgangslage.

Es zeigt die AL-Muster aus dem Skill `al-contract-split`:

- **Interface** `CPA IAdvice Channel` als Vertrag für alles, was sich je Kanal unterscheidet
- **Enum** `CPA Advice Channel`, das das Interface implementiert, mit `DefaultImplementation` und `UnknownValueImplementation`
- **Fassade** `CPA Advice Dispatch` mit einer zweiten Überladung, die den Kanal als `Interface`-Parameter annimmt (der Seam für Tests)
- **Fehlertexte** über die öffentliche Codeunit `CPA Advice Errors`, damit Tests und Code denselben Text verwenden
- **Mock** im Test-App, der das Interface implementiert

Lesereihenfolge: `00-overview.md`, `02b-contract.md` (der Vertrag), `04a-test-log.md` (RED gegen die Stubs), `04d-test-review.md`, `04c-triage.md` mit den beiden Übergabe-Dateien, zuletzt `06b-alignment.md`.

Das Dossier zeigt eine echte Triage-Runde: Der Implementer hatte eine Ablehnung des Kanals als Fehler ausgelöst statt sie zu speichern. Die Triage hat das gegen die Spec entschieden und dem Implementer nur Anforderung, erwartetes Verhalten und Testnamen übergeben.

`scripts/test-hook.cjs` lässt alle Stop-Prüfungen des Contract-Split über dieses Beispiel laufen.
