# Beispiel: Zahlungsavis (fiktiv)

Ein vollständiges, kleines Feature im Workflow `standard`, so wie es das AL Agenten-Team ablegt. Firma, Work Items und Code sind erfunden (Contoso). Das Beispiel zeigt:

- `.al-agent-team.json` – Team-Einstellungen
- `docs/specs/constitution.md` – Regeln dieses Repos
- `docs/specs/zahlungsavis/spec.md` – lebende Spec **nach** dem Spec-Sync
- `docs/features/54428-avis-ohne-bankkonto/` – das Dossier von `00-overview.md` bis `08-postmortem.md`
- `app/` und `test/` – der dazugehörige Code, auf das Nötigste gekürzt

Lesereihenfolge für den Einstieg: `00-overview.md` (Phasen, Kennzahlen, Gate-Log), dann `01-requirements.md` (Delta-Spec), dann `06b-alignment.md` (wie Spec, Code und Tests zusammenhängen), zuletzt die lebende Spec.

`scripts/test-hook.cjs` lässt alle Stop-Prüfungen über dieses Beispiel laufen. Wer das Spec-Format ändert, sieht dort sofort, ob das Beispiel noch passt.
