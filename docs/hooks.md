# Hooks (Preview)

Zurück zur [README](../README.md).

Ein Skript ([scripts/al-hook.cjs](../scripts/al-hook.cjs), benötigt Node.js) erzwingt Regeln, die vorher nur als Prompt-Text standen. Zwei Stellen definieren die Hooks:

- **Plugin-weit** in [com.github.copilot/hooks/hooks.json](../com.github.copilot/hooks/hooks.json): gilt für alle Agenten und Sitzungen, solange das Plugin aktiv ist.
- **Pro Agent über `agent_type`:** `hooks.json` ruft zusätzlich `guard auto` auf. Das Skript wählt das Profil anhand des Agentennamens im Feld `agent_type`, das bei Tool-Aufrufen von Unter-Agenten mitkommt. So brauchen Agenten, die nur als Unter-Agent laufen, keinen eigenen Hook.
- **Pro Agent im Frontmatter** (`hooks:`): nur noch bei Agenten, die man direkt im Agent-Menü auswählen kann (Orchestrator, Code Explainer, Container Provisioner, Docker Provisioner). Ruft man sie direkt auf, fehlt `agent_type`; deshalb brauchen sie den Hook in der eigenen Datei. `guard auto` überspringt sie, damit ihre Regeln nicht doppelt laufen.

Prüfen, ob `agent_type` ankommt: Umgebungsvariable `AL_HOOK_DEBUG=1` setzen, einen Unter-Agenten etwas bearbeiten lassen und in `%TEMP%\al-agent-team-hooks.log` nachsehen, ob `agent_type` mit dem Agentennamen protokolliert ist. Fehlt es, greifen die Regeln der reinen Unter-Agenten (Delivery, Quality Reviewer, Contract-Split-Agenten, Alignment Reviewer, Judge, Retrospective) nicht. Dann den Commit "central guard dispatch" zurücknehmen, der die Frontmatter-Hooks wiederherstellt.

Die Hooks laufen im neuen Copilot-Harness (Copilot CLI/SDK, auch in VS Code) und im bisherigen VS-Code-Harness. Sie brauchen einen vertrauenswürdigen Workspace. `hooks.json` nutzt die PascalCase-Ereignisnamen, daher liefert der Harness das VS-Code-kompatible Payload (`tool_name`, `tool_input`) mit Claude-Toolnamen (`Bash`, `Edit`, `Write`). Das Skript versteht zusätzlich das camelCase-Payload (`toolName`, `toolArgs`).

Wichtig im neuen Harness:

- `preToolUse`-Command-Hooks sind **fail-closed**: Bricht der Hook-Befehl ab (Exit ≠ 0), wird das Tool verweigert. Nur Timeouts lassen den Aufruf durch.
- `${PLUGIN_ROOT}` wird nur in `hooks.json` ersetzt, nicht in Agent-Frontmatter-Hooks. Deren Pfade lösen sich vom Repository-Root auf. Ein Frontmatter-Befehl `node ${PLUGIN_ROOT}/scripts/al-hook.cjs …` endet unter Windows in `Cannot find module 'C:\scripts\al-hook.cjs'` und sperrt damit **jeden** Tool-Aufruf des Agenten, auch `task_complete`. Der `SessionStart`-Hook in `hooks.json` schreibt deshalb den Plugin-Pfad nach `%TEMP%\al-agent-team-root.txt`. Die Frontmatter-Hooks starten das Skript über einen kurzen `node -e`-Aufruf, der es über `PLUGIN_ROOT`, diese Datei oder die Plugin-Ordner unter `%USERPROFILE%\.vscode\agent-plugins` bzw. `.copilot\installed-plugins` findet. Erst wenn alles fehlschlägt, wird der Aufruf mit einer klaren Meldung verweigert.
- Agent-Profile gelten nur für den eigenen Agenten: Tool-Aufrufe von Unter-Agenten (erkannt an `agent_type`) prüft das Orchestrator-Profil nicht mehr.
- `ask` wird im Autopilot-Modus als `deny` behandelt (z. B. bei `git push`).
- Fehler der Hook-Befehle stehen im Harness-Log unter `%USERPROFILE%\.copilot\logs` (`[rust:hooks] Error in preToolUse hook from "agent" (fail-closed)`).

| Wo                                    | Hook           | Wirkung                                                                                                                                                    |
| ------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hooks.json` (`guard global`, alle)   | `PreToolUse`   | `git push` fragt immer nach, Force-Push und `--no-verify` werden blockiert, `git add *.app` ebenfalls                                                      |
| `hooks.json` (Unter-Agenten)          | `SubagentStop` | Requirements, Architect, Test Planner, Doc Writer und Quality Reviewer: Artefakt (`01`, `02`, `03`, `05`, `06`) muss existieren und die Pflichtabschnitte enthalten. TDD Implementer: der GREEN-Abschnitt braucht Evidenz, und im geänderten AL-Code darf kein `Assert.IsTrue(true` stehen. Der Agent wird über `agent_type` erkannt. **Spec-driven** (nur Dossiers mit `**Workflow:**`): jede Anforderung in 01 hat eine gültige ID und ein GIVEN/WHEN/THEN; jede aktive ID steht im Design, in der Coverage-Matrix, im Contract, im Test-Review und in `06b-alignment.md`; nach RED trägt für jede aktive ID mindestens ein Test `// [SCENARIO <ID>]`; Contract-Split-Artefakte (`02b`, `04a`–`04d`) haben ihre Pflichtabschnitte; bei `do-it` keine neuen Objekte, Felder, Enum-Werte, öffentlichen Signaturen oder Events im Arbeitsverzeichnis |
| AL Delivery (`guard auto`)            | `PreToolUse`   | zusätzlich: `az`-CLI blockiert, pauschales `git add` und `reset --hard` fragen nach, keine `.al`-Bearbeitung                                               |
| AL Orchestrator (Frontmatter)         | `PreToolUse`   | darf nur `00-overview.md` bearbeiten, kein schreibendes Git                                                                                                |
| AL Quality Reviewer (`guard auto`)    | `PreToolUse`   | kein `fix_al_file`/`fix_al_workspace`, nur `06-quality-review.md` bearbeiten                                                                               |
| AL Container Provisioner (Frontmatter)| `PreToolUse`   | nur `launch.json` bearbeiten, kein schreibendes Git, kein `docker run`                                                                                     |
| AL Docker Provisioner (Frontmatter)   | `PreToolUse`   | nur `launch.json` bearbeiten, kein schreibendes Git, kein `docker run`/`compose` und kein `prune`; `Remove-BcContainer` und `docker rm` fragen nach |
| AL Code Explainer (Frontmatter)       | `PreToolUse`   | nur Markdown unter `docs/code-analysis/` bearbeiten                                                                                                        |
| AL Orchestrator (zusätzlich)          | `PreToolUse`   | kein Aufruf von TDD Implementer, Implementer, Contract Designer oder Test Author, solange `01-requirements.md` noch `[NEEDS CLARIFICATION]` enthält |
| AL Delivery (zusätzlich)              | `PreToolUse`   | `git push` wird verweigert, wenn `01-requirements.md` keinen Abschnitt `## Spec sync` hat (nicht bei Workflow `do-it`) |
| AL Test Author, AL Test Reviewer (`guard auto`) | `PreToolUse`   | kein Lesen/Suchen im App-Ordner und in `02-design.md`, `04b-*`, `04c-triage.md`, `04c-to-implementer.md`, `06b-*`; keine Suche ohne Pfad; kein `git diff/show/log`; kein Prism; bearbeiten nur Test-Ordner + `04a` bzw. `04d` |
| AL Implementer (`guard auto`)         | `PreToolUse`   | kein Lesen/Suchen im Test-Ordner und in `03-test-plan.md`, `04a-*`, `04d-*`, `04c-triage.md`, `04c-to-test-author.md`, `06b-*`; keine Testläufe; bearbeiten nur App-Ordner + `04b` |
| AL Contract Designer (`guard auto`)   | `PreToolUse`   | bearbeiten nur App-Ordner + `02b-contract.md`, kein schreibendes Git                                                                                        |
| AL Integration Triage, AL Alignment Reviewer, AL Judge, AL Retrospective (`guard auto`) | `PreToolUse` | nur die eigenen Artefakte bearbeiten (Judge: gar nichts), kein schreibendes Git |

Der Stop-Check blockiert pro Beendigung höchstens einmal (`stop_hook_active`). Das Skript läuft bei internen Fehlern ohne Blockade weiter. Entscheidungen stehen in `%TEMP%\al-agent-team-hooks.log`. Mit der Umgebungsvariable `AL_HOOK_DEBUG=1` wird jeder Aufruf protokolliert, so lassen sich echte Tool-Namen und Eingaben prüfen.

## Tests

`node scripts/test-hook.cjs` baut ein Wegwerf-Repo mit Dossier, schickt dem Skript simulierte Tool-Aufrufe und prüft jede Entscheidung (Isolation im Contract-Split, `guard auto`, globale Regeln, Spec-Sync vor dem Push, Stop-Prüfungen, `do-it`, alte Dossiers). Zusätzlich laufen alle Stop-Prüfungen über die Beispiele unter `examples/`. Die GitHub Action „Checks“ führt die Tests bei jedem PR aus. Wer eine Regel ändert, ergänzt dort einen Fall.
