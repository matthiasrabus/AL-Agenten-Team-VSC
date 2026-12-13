# Changelog

Alle nennenswerten Änderungen am AL Agenten-Team. Versionsnummer = `version` in `plugin.json`.

## 2.0.0 – unveröffentlicht (Branch `feature/spec-driven-development`)

### Neu
- **Spec Driven Development:** Anforderungen mit festen IDs (`ZAV-54428-01`), Delta-Spec in `01-requirements.md` (ADDED / MODIFIED / REMOVED), lebende Specs unter `docs/specs/<capability>/spec.md`, Spec-Sync vor der Auslieferung. Skill `al-spec-driven`.
- **Constitution** `docs/specs/constitution.md` mit Regeln dieses Repos, `/al-constitution`.
- **AL Alignment Reviewer:** prüft vor und nach der Implementierung, ob Spec, Design, (Contract,) Code und Tests dieselben Anforderungen meinen.
- **Contract-Split** als zweiter Workflow: AL Contract Designer, AL Test Author, AL Test Reviewer, AL Implementer, AL Integration Triage. Test Author und Implementer sehen den Code des anderen nicht (per Hook durchgesetzt).
- **Slash-Befehle:** `/al-do-it`, `/al-bugfix`, `/al-autopilot`, `/al-judge`, `/al-postmortem`, `/al-harvest`, `/al-constitution`. Neue Agenten AL Judge und AL Retrospective.
- **Team-Einstellungen** in `.al-agent-team.json` (Skill `al-team-config`, JSON-Schema unter `schemas/`). Das Plugin enthält keine teamspezifischen Werte mehr.
- **Kennzahlen** in `00-overview.md` (Gates, „anpassen“-Antworten, Fix-Runden, Testläufe durch den Anwender, Triage-Runden, Judge-Entscheidungen), ausgewertet von Postmortem und Harvest.
- **Beispiel-Dossiers** unter `examples/zahlungsavis/` (Workflow `standard`) und `examples/zahlungsavis-contract-split/` (Interface, Enum mit Default- und Unknown-Implementierung, Fassade mit Injektions-Überladung, Mock im Test-App, Triage-Runde).
- **AL-Muster für den Contract-Split** im Skill `al-contract-split`: Interfaces für alles, was variiert oder in Tests ersetzt wird; Stubs; Mocks im Test-App; Fehlertexte über eine öffentliche Errors-Codeunit; Access; Versionsgrenzen; wer im Container publiziert.
- **Prüfungen:** `scripts/test-hook.cjs` (Hook-Tests, auch über das Beispiel) und `scripts/check-agent-size.cjs`, beide in der GitHub Action „Checks“.

### Geändert
- **Agenten verkleinert:** Intake- und Gate-Abläufe in die Skills `al-intake` und `al-gates`, Docker-Definition ohne `cosmo.json` in `al-docker-container-definition`. Orchestrator 27.500 → rund 6.800 Zeichen Prompt-Text.
- **Hooks:** `hooks.json` wählt das Profil über `agent_type` (`guard auto`). Nur Agenten, die man direkt auswählen kann (Orchestrator, Code Explainer, beide Provisioner), haben noch einen Hook im Frontmatter.
- `/al-autopilot` darf das Implementierungs-Gate passieren, wenn der Alignment-Check sauber ist. Das Delivery-Gate bleibt ohne Ausnahme.
- Folgeänderungen an ausgelieferten Features bekommen ein neues Dossier mit Delta gegen die lebende Spec; das Addendum-Verfahren gilt nur noch für alte Dossiers.
- Herkunftsvermerke mit Work-Item-Nummern aus Agenten und Skills entfernt.

### Umstieg von 1.x
Laufende Dossiers ohne `**Workflow:**`-Zeile in `00-overview.md` laufen unverändert weiter; alle neuen Prüfungen greifen erst bei neuen Dossiers. `.al-agent-team.json` und `docs/specs/` sind optional und entstehen beim ersten Feature.

## 1.7.1 – 2026-12-09
- AL Docker Provisioner fragt die Container-Definition ab, wenn `.devops/cosmo.json` fehlt.

## 1.7.0 – 2026-12-08
- Neuer Agent AL Docker Provisioner für lokale Container mit BcContainerHelper.

## 1.6.5 – 2026-12-08
- Modell pro Rolle festgelegt.

## 1.6.4 – 2026-12-08
- Hooks auf den Copilot-Runtime-Harness umgestellt (Bootstrap über `node -e`, Plugin-Pfad aus `SessionStart`).

## 1.6.3 – 2026-12-03
- Publish über `al publishapp` mit Timeout und 3-Minuten-Regel.

## 1.6.2 – 2026-11-25
- Tests laufen über `al runtests` im Terminal; das Werkzeug `runTests` entfällt.

## 1.6.1 – 2026-10-23
- Requirements Analyst bekommt AL-Symbol- und Prism-Werkzeuge.
- TDD Implementer führt Tests selbst aus und meldet Probleme sofort (2026-11-02).

## 1.5.0 – 2026-10-14
- Neuer Agent AL Code Explainer.
- Regel: Feature-Branch immer auf dem Default-Branch, PR-Ziel getrennt.

## 1.4.0 – 2026-10-11
- Skill `al-prism-analysis` für den Prism-for-AL-MCP.

## 1.3.1 – 2026-10-07
- Plugin-weites `hooks.json` (Push-Schutz, Artefakt-Prüfung beim Beenden von Unter-Agenten).

## 1.3.0 – 2026-10-07
- Detailregeln in Skills ausgelagert, Guard-Hooks pro Agent.

## 1.1.x – 2026-10-06
- Eigener Skill `feature-pr-workflow`; AL Tool (`al workspace compile`) als Compile-Fallback.

## 1.0.0 – 2026-10-05
- Erste Version: Orchestrator, Requirements, Design, Test Plan, TDD, Dokumentation, Quality Review, Delivery, Container Provisioner.
