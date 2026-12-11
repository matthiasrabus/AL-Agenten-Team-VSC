# AL Agenten-Team (VS Code)

Agent Plugin für GitHub Copilot in VS Code: ein Team von Agenten, das eine Business-Central-AL-Anforderung von der Analyse bis zum Pull Request führt. Zu jedem Feature entsteht ein schriftliches Dossier (`docs/features/<US>-<slug>/`), nach jeder Phase fragt der Orchestrator nach "go / anpassen / stopp".

Das Team arbeitet **spec-driven**: Jede Anforderung hat eine feste ID, Design, Tests und Code verweisen darauf, und nach der Auslieferung steht das Verhalten in einer lebenden Spezifikation pro fachlicher Fähigkeit (`docs/specs/`). Details im Abschnitt [Spec Driven Development](#spec-driven-development).

## Agenten

| Agent                    | Aufgabe                                                                           | Artefakt                   |
| ------------------------ | --------------------------------------------------------------------------------- | -------------------------- |
| AL Orchestrator          | Einstiegspunkt, steuert Phasen und Gates, hält `00-overview.md`                   | `00-overview.md`           |
| AL Requirements Analyst  | Delta-Spec mit Anforderungs-IDs gegen `docs/specs/`, Ist-Analyse im Code; Modus `bugfix` (Reproduktion, Spec-Auswirkung), Modus `sync` (Delta in die lebende Spec übernehmen) | `01-requirements.md`, `docs/specs/<capability>/spec.md` |
| AL Solution Architect    | Technisches Design (Objekte, Events, Datenmodell, Übersetzungen) mit REQ-Spalte; Modus `constitution` | `02-design.md`, `docs/specs/constitution.md` |
| AL Test Planner          | Testplan (GIVEN/WHEN/THEN, Seams, Ausführungsvoraussetzungen)                     | `03-test-plan.md`          |
| AL TDD Implementer       | Test-first in drei getrennten Modi `red`, `green`, `refactor`                     | `04-implementation-log.md` |
| AL Documentation Writer  | Anwenderdokumentation, Release Note, Testliste                                    | `05-user-documentation.md` |
| AL Quality Reviewer      | Review mit BCQuality und AL Performance Analyzer, Verstöße gegen die Constitution | `06-quality-review.md`     |
| AL Alignment Reviewer    | Prüft, ob Spec, Design, (Contract,) Code und Tests dieselben Anforderungen mit derselben Bedeutung umsetzen; Modus `pre` vor der Implementierung, `post` nach dem Quality Review | `06b-alignment.md`         |
| AL Delivery              | Branch (Basis immer master/main, PR-Ziel kann ein Release-Branch sein), Commits, Squash, Push und Azure-DevOps-PR (`branch`, `commit`, `deliver`) | `07-delivery.md`           |
| AL Container Provisioner | BC-Sandbox-Container über COSMO Alpaca prüfen, starten, anlegen                   | -                          |
| AL Docker Provisioner    | Lokalen BC-Container mit BcContainerHelper aus `.devops/cosmo.json` anlegen (fehlt die Datei, fragt er BC-Version, Länderversion und die Apps aus den Artifact-Feeds als Auswahl ab), Azure-DevOps-Abhängigkeiten installieren, `launch.json` von app und test umstellen, Container-Bestand prüfen und Überflüssiges nach Rückfrage löschen | -                          |
| AL Code Explainer        | Eigenständig, nicht im Ablauf: Standard-Code und Anpassungen für Anwender und Entwickler erklären (Text, Mermaid) | `docs/code-analysis/<thema>/` |
| AL Contract Designer     | Contract-Split: öffentliche API als kompilierende Stubs, Datenvertrag, Fehler-Labels, Seams, reservierte IDs | `02b-contract.md`          |
| AL Test Author           | Contract-Split: Tests nur aus Spec, Contract und Testplan, ohne den Produktivcode zu sehen; RED gegen die Stubs | `04a-test-log.md`          |
| AL Test Reviewer         | Contract-Split: Review der Tests gegen Spec und Contract, ohne den Produktivcode zu sehen | `04d-test-review.md`       |
| AL Implementer           | Contract-Split: Produktivcode hinter dem Contract, ohne Tests und Testplan zu sehen; führt keine Tests aus | `04b-impl-log.md`          |
| AL Integration Triage    | Contract-Split: führt alles zusammen, lässt die Suite laufen und entscheidet pro rotem Test gegen die Spec, wer falsch liegt | `04c-triage.md`, `04c-to-*.md` |
| AL Judge                 | Entscheidet offene Punkte, die umkehrbar und innerhalb von Spec und Constitution sind (Klasse A), eskaliert den Rest | Einträge im Gate-Log       |
| AL Retrospective         | Postmortem eines Dossiers, Harvest über alle Postmortems und neue Anforderungen | `08-postmortem.md`, `docs/lessons/` |

Ablauf (Workflow `standard`): Requirements (Delta-Spec), Design, Test Plan, Alignment `pre`, Implementierung (RED, GREEN, optional Refactor), Dokumentation, Quality Review, Alignment `post`, Spec-Sync, Delivery, optional Postmortem. Im Workflow `contract-split` ersetzen Contract Designer, Test Author, Test Reviewer, Implementer und Integration Triage die Implementierungsphase. Zwei Gates werden nie übersprungen: vor der Implementierung und vor dem Push/PR. Einzige Ausnahme: das Implementierungs-Gate unter `/al-autopilot`, wenn der Alignment-Check sauber ist (siehe unten). Beim Intake fragt der Orchestrator einmal, ob ein COSMO-Alpaca- oder ein lokaler Docker-Container verwendet wird, trägt die Antwort in `00-overview.md` ein und ruft danach den passenden Provisioner auf.

Modelle pro Rolle (erstes verfügbares Modell der Liste gilt, `model:` im Frontmatter):

| Agent | Modell | Fallback | Warum |
| --- | --- | --- | --- |
| Orchestrator, Requirements Analyst, Test Planner | Claude Sonnet 5.5 | Sonnet 5 / Opus 5.5 | Koordination und strukturierte Analyse |
| Solution Architect | Claude Opus 5.5 | Sonnet 5.5 | Designfehler sind später am teuersten |
| TDD Implementer | Claude Sonnet 5.5 | GPT-5.3-Codex | Viele Tool-Schleifen, gutes AL-Coding |
| Quality Reviewer | GPT-6.2 Sol | Claude Opus 5.5 | Anderes Modell als der Implementer findet mehr Fehler |
| Documentation Writer, Delivery, Container Provisioner | Claude Haiku 5.5 | Sonnet 5.5 | Regelbasierte Abarbeitung, schnell und günstig |
| Code Explainer | Claude Sonnet 5.5 | Opus 5.5 | Viel Code lesen und verständlich zusammenfassen |
| Alignment Reviewer, Contract Designer, Test Reviewer, Integration Triage | Claude Opus 5.5 | GPT-6.2 Sol / Sonnet 5.5 | Genaues Lesen über mehrere Artefakte, Fehler hier sind teuer |
| Test Author | GPT-5.3-Codex | Sonnet 5.5 | Bewusst ein anderer Anbieter als der Implementer: andere Fehler, mehr gefunden |
| Implementer | Claude Sonnet 5.5 | GPT-5.3-Codex | Wie der TDD Implementer |
| Judge | GPT-6.2 Sol | Opus 5.5 | Anderes Modell als der Orchestrator, der die Optionen formuliert |
| Retrospective | Claude Sonnet 5.5 | Opus 5.5 | Viel lesen, wenig schreiben |
| Docker Provisioner | Claude Sonnet 5.5 | Haiku 5.5 | Mehrere Schritte mit Bewertung (Versionen, Container-Bestand, Abhängigkeiten) |

Die Modellnamen müssen exakt den Namen in der Modellauswahl entsprechen. Ist ein Modell in eurer Copilot-Policy nicht freigegeben, die Liste in der Agent-Datei anpassen.

## Skills

Detailregeln liegen in Skills und werden von den Agenten erst an der passenden Stelle gelesen. Das hält die Agent-Dateien klein. Rollen, Modi, Ausgabe-Templates und die harten Sicherheitsregeln (kein Push im `commit`-Modus, die zwei Gates) bleiben in den Agent-Dateien.

| Skill                        | Inhalt                                                                             | Genutzt von                           |
| ---------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------- |
| `al-test-conventions`        | Testdesign, Testbudget, False-RED-Klassifikation, Handler, Runner, Setup-Pitfalls  | Test Planner, TDD Implementer (`red`) |
| `al-coding-conventions`      | CRS-Namen, Object Ninja, Übersetzungen, Page-DRYness, AL-Patterns                  | TDD Implementer (`green`, `refactor`) |
| `al-build-publish-pipeline`  | Build, Analyzer, Fallbacks, Publish-Reihenfolge, Sandbox-Probleme, BC < 28         | TDD Implementer                       |
| `al-test-debugging-playbook` | Hartnäckige Testfehler, Recherche vor Trial-and-Error, Rundenbudget, Regressionen  | TDD Implementer, Orchestrator         |
| `al-design-heuristics`       | Symbole prüfen, No.-Series-Umleitung, Schlüsselkollision, Event-Contracts          | Solution Architect, Quality Reviewer  |
| `al-feature-addendum`        | Folgeänderung an ausgeliefertem Feature, Branch-Wiederverwendung, Proportionalität | Orchestrator                          |
| `al-prism-analysis`          | Prism-for-AL-MCP: Graph-Fragen statt grep, Aufrufregeln, Lizenz-Fallback           | Analyst, Architect, Implementer (`red`), Reviewer |
| `al-delivery-deliver`        | Zielbranch prüfen, Squash, Multi-Repo, PR und Auto-Complete                        | Delivery (`deliver`)                  |
| `feature-pr-workflow`        | Branch-Namen, Git-Identität, PR-Erstellung                                         | Delivery                              |
| `al-spec-driven`             | Anforderungs-IDs, Delta-Spec, lebende Specs, Spec-Sync, Nachverfolgbarkeit, Alignment-Review | alle Agenten im Ablauf          |
| `al-contract-split`          | Contract-Split: Contract, Isolation, Reihenfolge, Triage, Contract-Änderungen      | Orchestrator, Contract-Split-Agenten |
| `al-intake`                  | Work Item lesen, Intake-Prüfungen (WIP, Ordner, Multi-Repo, Testort, Basis/Ziel, Container, Workflow), Overview-Vorlage, Container im Hintergrund, lange Sitzungen | Orchestrator |
| `al-gates`                   | Gate-Format, automatische Nicht-Antworten, Commit-Bündelung, Ablauf des Implementierungs-Gates, Evidenz-Checkliste des Delivery-Gates | Orchestrator |
| `al-docker-container-definition` | Container-Definition erfragen, wenn `.devops/cosmo.json` fehlt                  | Docker Provisioner                    |

### Slash-Befehle

Diese Skills ruft der Anwender im Chat mit **AL Orchestrator** als ausgewähltem Agenten auf:

| Befehl | Zweck |
| --- | --- |
| `/al-do-it` | Kurzer Ablauf ohne Spec für triviale Änderungen (Caption, ToolTip, Übersetzung, Analyzer-Warnung). Der Stop-Hook bricht ab, wenn neue Objekte, Felder, Enum-Werte, öffentliche Signaturen oder Events entstehen |
| `/al-bugfix` | Wie der Spec-Ablauf, beginnt aber mit einem Reproduktionstest, der auf dem aktuellen Code rot sein muss, und klärt: Abweichung von der Spec oder Lücke in der Spec |
| `/al-autopilot` | Unbeaufsichtigter Durchlauf bis zum Delivery-Gate; der Judge entscheidet Klasse-A-Fragen, alles andere hält den Lauf an. Push und PR gibt immer ein Mensch frei |
| `/al-judge` | Die offenen Entscheidungen des aktuellen Gates vom AL Judge entscheiden lassen (nur Klasse A) |
| `/al-postmortem` | Ein Dossier auswerten und Lessons Learned mit Belegen und Ziel (Constitution, Skill, Agent) festhalten |
| `/al-harvest` | Postmortems und neue Anforderungen seit dem letzten Harvest sammeln, wiederkehrende Muster finden, Vorschläge für Constitution und Plugin schreiben |
| `/al-constitution` | Die Constitution des Repos anlegen oder ändern |

## Spec Driven Development

**Dateien im App-Repo:**

```
docs/specs/
  constitution.md                 # Regeln, die nur in diesem Repo gelten (C-01, C-02, ...)
  <capability>/spec.md            # lebende Spec: wie die Fähigkeit HEUTE funktioniert
docs/features/<US>-<slug>/
  00-overview.md                  # u. a. Workflow, Run mode, App folder, Test folder
  01-requirements.md              # Delta-Spec: ADDED / MODIFIED / REMOVED Requirements
  02-design.md, 02b-contract.md, 03-test-plan.md, 04*.md, 05-06b, 07-delivery.md, 08-postmortem.md
docs/lessons/                     # Harvest-Ergebnisse und Harvest-Log
```

- **Anforderungs-IDs** haben die Form `<PREFIX>-<WORKITEM>-<NN>`, z. B. `ZAV-54428-01`. Die Work-Item-Nummer macht sie über parallele Feature-Branches hinweg eindeutig. Eine geänderte Anforderung behält ihre ID.
- **Nachverfolgbarkeit:** Objekt-Tabelle im Design mit REQ-Spalte, Coverage-Matrix im Testplan pro ID, jeder AL-Test beginnt mit `// [SCENARIO <ID>]`, Alignment-Matrix pro ID.
- **Lebende Specs** ändert nur der Spec-Sync (Requirements Analyst, Modus `sync`) nach dem Alignment-Gate. Er prüft vorher, ob der Default-Branch dieselbe Anforderung inzwischen geändert hat.
- **Folgeänderungen** an ausgelieferten Features bekommen ein neues Dossier mit einem Delta gegen die lebende Spec. Das Addendum-Verfahren gilt nur noch für alte Dossiers ohne `**Workflow:**`-Zeile.
- **Bestehende Apps** bekommen ihre Specs nach und nach, Feature für Feature. Eine vollständige Rückwärtsdokumentation ist nicht vorgesehen.
- **Rückwärtskompatibel:** Alle neuen Hook-Prüfungen gelten nur für Dossiers, deren `00-overview.md` eine Zeile `**Workflow:**` hat. Laufende Dossiers ohne diese Zeile laufen wie bisher.

**Contract-Split:** Test Author und Implementer sehen den Code des anderen nicht. Die Hooks sperren für sie Lesen, Suchen, Bearbeiten und gängige Terminal-Lesebefehle (`cat`, `Get-Content`, `git show/diff/log`) auf dem Ordner und den Dossier-Dateien der Gegenseite, ebenso Prism. Der Implementer darf keine Tests ausführen, weil die Testausgabe die Tests verrät. Die Integration Triage gibt jeder Seite nur Anforderungs-ID und erwartetes Verhalten weiter. Ändert sich der Contract, geht das über den Contract Designer (Modus `amend`) und ein Gate.

## Hooks (Preview)

Ein Skript ([scripts/al-hook.cjs](scripts/al-hook.cjs), benötigt Node.js) erzwingt Regeln, die vorher nur als Prompt-Text standen. Zwei Stellen definieren die Hooks:

- **Plugin-weit** in [com.github.copilot/hooks/hooks.json](com.github.copilot/hooks/hooks.json): gilt für alle Agenten und Sitzungen, solange das Plugin aktiv ist.
- **Pro Agent** im Frontmatter (`hooks:`) der Agent-Datei: läuft nur, solange dieser Agent aktiv ist (auch als Unter-Agent).

Die Hooks laufen im neuen Copilot-Harness (Copilot CLI/SDK, auch in VS Code) und im bisherigen VS-Code-Harness. Sie brauchen einen vertrauenswürdigen Workspace. `hooks.json` nutzt die PascalCase-Ereignisnamen, daher liefert der Harness das VS-Code-kompatible Payload (`tool_name`, `tool_input`) mit Claude-Toolnamen (`Bash`, `Edit`, `Write`). Das Skript versteht zusätzlich das camelCase-Payload (`toolName`, `toolArgs`).

Wichtig im neuen Harness:

- `preToolUse`-Command-Hooks sind **fail-closed**: Bricht der Hook-Befehl ab (Exit ≠ 0), wird das Tool verweigert. Nur Timeouts lassen den Aufruf durch.
- `${PLUGIN_ROOT}` wird nur in `hooks.json` ersetzt, nicht in Agent-Frontmatter-Hooks. Deren Pfade lösen sich vom Repository-Root auf. Ein Frontmatter-Befehl `node ${PLUGIN_ROOT}/scripts/al-hook.cjs …` endet unter Windows in `Cannot find module 'C:\scripts\al-hook.cjs'` und sperrt damit **jeden** Tool-Aufruf des Agenten, auch `task_complete`. Der `SessionStart`-Hook in `hooks.json` schreibt deshalb den Plugin-Pfad nach `%TEMP%\al-agent-team-root.txt`. Die Agent-Hooks starten das Skript über einen kurzen `node -e`-Aufruf, der es über `PLUGIN_ROOT`, diese Datei oder die Plugin-Ordner unter `%USERPROFILE%\.vscode\agent-plugins` bzw. `.copilot\installed-plugins` findet. Erst wenn alles fehlschlägt, wird der Aufruf mit einer klaren Meldung verweigert.
- Agent-Profile gelten nur für den eigenen Agenten: Tool-Aufrufe von Unter-Agenten (erkannt an `agent_type`) prüft das Orchestrator-Profil nicht mehr.
- `ask` wird im Autopilot-Modus als `deny` behandelt (z. B. bei `git push`).
- Fehler der Hook-Befehle stehen im Harness-Log unter `%USERPROFILE%\.copilot\logs` (`[rust:hooks] Error in preToolUse hook from "agent" (fail-closed)`).

| Wo                                    | Hook           | Wirkung                                                                                                                                                    |
| ------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hooks.json` (alle)                   | `PreToolUse`   | `git push` fragt immer nach, Force-Push und `--no-verify` werden blockiert, `git add *.app` ebenfalls                                                      |
| `hooks.json` (Unter-Agenten)          | `SubagentStop` | Requirements, Architect, Test Planner, Doc Writer und Quality Reviewer: Artefakt (`01`, `02`, `03`, `05`, `06`) muss existieren und die Pflichtabschnitte enthalten. TDD Implementer: der GREEN-Abschnitt braucht Evidenz, und im geänderten AL-Code darf kein `Assert.IsTrue(true` stehen. Der Agent wird über `agent_type` erkannt. **Spec-driven** (nur Dossiers mit `**Workflow:**`): jede Anforderung in 01 hat eine gültige ID und ein GIVEN/WHEN/THEN; jede aktive ID steht im Design, in der Coverage-Matrix, im Contract, im Test-Review und in `06b-alignment.md`; nach RED trägt für jede aktive ID mindestens ein Test `// [SCENARIO <ID>]`; Contract-Split-Artefakte (`02b`, `04a`–`04d`) haben ihre Pflichtabschnitte; bei `do-it` keine neuen Objekte, Felder, Enum-Werte, öffentlichen Signaturen oder Events im Arbeitsverzeichnis |
| AL Delivery                           | `PreToolUse`   | zusätzlich: `az`-CLI blockiert, pauschales `git add` und `reset --hard` fragen nach, keine `.al`-Bearbeitung                                               |
| AL Orchestrator                       | `PreToolUse`   | darf nur `00-overview.md` bearbeiten, kein schreibendes Git                                                                                                |
| AL Quality Reviewer                   | `PreToolUse`   | kein `fix_al_file`/`fix_al_workspace`, nur `06-quality-review.md` bearbeiten                                                                               |
| AL Container Provisioner              | `PreToolUse`   | nur `launch.json` bearbeiten, kein schreibendes Git, kein `docker run`                                                                                     |
| AL Docker Provisioner                 | `PreToolUse`   | nur `launch.json` bearbeiten, kein schreibendes Git, kein `docker run`/`compose` und kein `prune`; `Remove-BcContainer` und `docker rm` fragen nach |
| AL Code Explainer                     | `PreToolUse`   | nur Markdown unter `docs/code-analysis/` bearbeiten                                                                                                        |
| AL Orchestrator (zusätzlich)          | `PreToolUse`   | kein Aufruf von TDD Implementer, Implementer, Contract Designer oder Test Author, solange `01-requirements.md` noch `[NEEDS CLARIFICATION]` enthält |
| AL Delivery (zusätzlich)              | `PreToolUse`   | `git push` wird verweigert, wenn `01-requirements.md` keinen Abschnitt `## Spec sync` hat (nicht bei Workflow `do-it`) |
| AL Test Author, AL Test Reviewer      | `PreToolUse`   | kein Lesen/Suchen im App-Ordner und in `02-design.md`, `04b-*`, `04c-triage.md`, `04c-to-implementer.md`, `06b-*`; keine Suche ohne Pfad; kein `git diff/show/log`; kein Prism; bearbeiten nur Test-Ordner + `04a` bzw. `04d` |
| AL Implementer                        | `PreToolUse`   | kein Lesen/Suchen im Test-Ordner und in `03-test-plan.md`, `04a-*`, `04d-*`, `04c-triage.md`, `04c-to-test-author.md`, `06b-*`; keine Testläufe; bearbeiten nur App-Ordner + `04b` |
| AL Contract Designer                  | `PreToolUse`   | bearbeiten nur App-Ordner + `02b-contract.md`, kein schreibendes Git                                                                                        |
| AL Integration Triage, AL Alignment Reviewer, AL Judge, AL Retrospective | `PreToolUse` | nur die eigenen Artefakte bearbeiten (Judge: gar nichts), kein schreibendes Git |

Der Stop-Check blockiert pro Beendigung höchstens einmal (`stop_hook_active`). Das Skript läuft bei internen Fehlern ohne Blockade weiter. Entscheidungen stehen in `%TEMP%\al-agent-team-hooks.log`. Mit der Umgebungsvariable `AL_HOOK_DEBUG=1` wird jeder Aufruf protokolliert, so lassen sich echte Tool-Namen und Eingaben prüfen.

## Installation

1. In den VS-Code-Einstellungen `chat.plugins.enabled` aktivieren.
2. Befehlspalette: **Chat: Install Plugin From Source**, Repo-URL `https://github.com/matthiasrabus/AL-Agenten-Team-VSC` eingeben.
   Alternativ lokal klonen und in den Einstellungen eintragen:
   ```jsonc
   "chat.pluginLocations": { "C:\\Pfad\\zu\\AL-Agenten-Team-VSC": true }
   ```
3. Prüfen: Chat, Zahnrad, Plugins. Danach im Agent-Auswahlmenü **AL Orchestrator** wählen.

Wenn dieselben Agenten schon als Benutzer-Agenten unter `%APPDATA%\Code\User\prompts` liegen, erscheinen sie doppelt. Eine der beiden Quellen deaktivieren.

## Benutzung

Dem **AL Orchestrator** die Anforderung oder die Work-Item-Nummer nennen. Er legt das Dossier an, erzeugt den Feature-Branch und ruft die anderen Agenten als Unter-Agenten auf. Jede Phase endet mit einer Zusammenfassung, den offenen Entscheidungen samt Vorschlag und der Frage nach "go / anpassen / stopp".

## Voraussetzungen

Die Agenten nutzen Werkzeuge, die dieses Plugin **nicht** mitbringt:

- **AL Language Extension** (`al_build`, `al_publish`, `al_downloadsymbols`, `al_symbolsearch`, Translation Center)
- **AL Tool** (`al`, NuGet-Paket `Microsoft.Dynamics.BusinessCentral.Development.Tools`, `dotnet tool install --global ...`) als Compile-Fallback außerhalb des Workspaces; `al runtests` und `--errorlogdirectory` gibt es erst ab BC 28
- **AL Object ID Ninja** (Objekt-IDs reservieren)
- **COSMO Alpaca** (Container-Werkzeuge, nur für den Container Provisioner)
- Für den **Docker Provisioner**: Docker mit Windows-Containern, PowerShell-Modul **BcContainerHelper**, VS Code als Administrator (Hosts-Datei), Azure CLI mit Erweiterung `azure-devops` und `az login`, die Credential-Datei `%USERPROFILE%\.bc-test-cred.xml` (`Get-Credential | Export-Clixml ...`) und `.devops/cosmo.json` im Repo
- **Azure DevOps MCP** (`microsoft/azure-devops-mcp`) für Work Items und Pull Requests
- **BCQuality** (Agent-Plugin) und der **AL Performance Analyzer** (MCP `al-performance`) für den Quality Reviewer
- Optional: die `bc-*`-Skills der AL Copilot Skills Collection (VS-Code-Erweiterung von Fernando Artigas Alfonso, MIT-Lizenz). Sie sind **nicht** im Plugin enthalten, die Agenten nennen sie nur, wenn sie installiert sind.

## Enthaltene Skills

| Skill                 | Zweck                                                                                                                                                   |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `feature-pr-workflow` | Feature-Branch, Commit unter der korrekten Git-Identität, Push und Azure-DevOps-PR mit wählbarem Zielbranch und Auto-Complete (vom AL Delivery genutzt) |

Das Skill enthält Beispiele mit B.i.Team-Organisation, Projekt und Repo-Namen. Für andere Teams die Standardwerte im Skill anpassen.

## Bekannte Einschränkungen

- **Tests ausführen:** Auf BC unter Version 28 steht `runTests` oft nicht zur Verfügung. Dann führt der Anwender den AL Test Tool selbst aus, und die Agenten liefern pro Test eine RED/GREEN-Erwartung. Die COSMO-Alpaca-Erweiterung (v1.29.0) hat kein Werkzeug zum Ausführen von Tests und deployt keine lokale `.app`.
- **Nur VS Code:** Die Agenten verwenden VS-Code-spezifische Werkzeuge und Frontmatter-Felder. Für die Copilot CLI wäre eine eigene, schlankere Fassung nötig.
- **Größe der Agenten:** `node scripts/check-agent-size.cjs` zeigt den Prompt-Text jedes Agenten und Skills. Über 15.000 Zeichen gibt es eine Warnung, über 30.000 (die Grenze, die GitHub für Agenten nennt) einen Fehler. Die GitHub Action `Agent size` führt die Prüfung bei jedem PR aus, der Agenten oder Skills ändert. Neue Regeln gehören in Skills; in den Agent-Dateien bleiben Rolle, Modi, Ausgabe-Vorlage und harte Sicherheitsregeln.
- **Isolation im Contract-Split ist "best effort":** Die Hooks sperren Werkzeugaufrufe, aber VS Code kann eine geöffnete Editor-Datei als Kontext anhängen. Während der Implementer läuft, keine Testdateien geöffnet lassen, und umgekehrt. Harte Trennung bieten nur getrennte git worktrees (Sparse Checkout ohne den Ordner der Gegenseite).
- **Hook-Payload für Unter-Agenten-Aufrufe:** Die Sperre bei offenen `[NEEDS CLARIFICATION]` erkennt den Aufruf am Tool-Namen (`runSubagent`, `agent`, `task`) und am Agentennamen im Payload. Mit `AL_HOOK_DEBUG=1` prüfen, ob euer Harness diese Werte liefert.
- **Work-Item-Nummern** in Skills (z. B. "US 54523", "Bug 52511") verweisen auf die Features, aus denen eine Regel stammt. In den Agent-Dateien stehen nur noch die Regeln selbst.

## Aktualisieren

Version in `plugin.json` erhöhen, pushen, dann in VS Code **Extensions: Check for Extension Updates** ausführen.
