# AL Agenten-Team (VS Code)

Agent Plugin für GitHub Copilot in VS Code: ein Team von Agenten, das eine Business-Central-AL-Anforderung von der Analyse bis zum Pull Request führt. Zu jedem Feature entsteht ein schriftliches Dossier (`docs/features/<US>-<slug>/`), nach jeder Phase fragt der Orchestrator nach "go / anpassen / stopp".

Das Team arbeitet **spec-driven**: Jede Anforderung hat eine feste ID, Design, Tests und Code verweisen darauf, und nach der Auslieferung steht das Verhalten in einer lebenden Spezifikation pro fachlicher Fähigkeit (`docs/specs/`).

**Inhalt:** [Installation](#installation) · [Schnellstart](#schnellstart) · [Ersteinrichtung im App-Repo](#ersteinrichtung-im-app-repo) · [Workflows und Slash-Befehle](#workflows-und-slash-befehle) · [Am Gate antworten](#am-gate-antworten) · [Weiterarbeiten in einem neuen Chat](#weiterarbeiten-in-einem-neuen-chat) · [Fehlerbehebung](#fehlerbehebung) · [Umstieg von 1.x](#umstieg-von-1x) · [Referenz](#referenz) · [Bekannte Einschränkungen](#bekannte-einschränkungen) · [Für Maintainer](#für-maintainer)

Zwei vollständige Beispiel-Features: [examples/zahlungsavis](examples/zahlungsavis/README.md) im Workflow `standard` und [examples/zahlungsavis-contract-split](examples/zahlungsavis-contract-split/README.md) im Workflow `contract-split` mit Interfaces, Mock und einer Triage-Runde.

## Installation

1. In den VS-Code-Einstellungen `chat.plugins.enabled` aktivieren.
2. Befehlspalette: **Chat: Install Plugin From Source**, Repo-URL `https://github.com/matthiasrabus/AL-Agenten-Team-VSC` eingeben.
   Alternativ lokal klonen und in den Einstellungen eintragen:
   ```jsonc
   "chat.pluginLocations": { "C:\\Pfad\\zu\\AL-Agenten-Team-VSC": true }
   ```
3. Prüfen: Chat, Zahnrad, Plugins. Danach im Agent-Auswahlmenü **AL Orchestrator** wählen.

Wenn dieselben Agenten schon als Benutzer-Agenten unter `%APPDATA%\Code\User\prompts` liegen, erscheinen sie doppelt. Eine der beiden Quellen deaktivieren.

### Voraussetzungen

Die Agenten nutzen Werkzeuge, die dieses Plugin **nicht** mitbringt:

- **AL Language Extension** (`al_build`, `al_publish`, `al_downloadsymbols`, `al_symbolsearch`, Translation Center)
- **AL Tool** (`al`, NuGet-Paket `Microsoft.Dynamics.BusinessCentral.Development.Tools`, `dotnet tool install --global ...`) als Compile-Fallback außerhalb des Workspaces; `al runtests` und `--errorlogdirectory` gibt es erst ab BC 28
- **AL Object ID Ninja** (Objekt-IDs reservieren)
- **COSMO Alpaca** (Container-Werkzeuge, nur für den Container Provisioner)
- Für den **Docker Provisioner**: Docker mit Windows-Containern, PowerShell-Modul **BcContainerHelper**, VS Code als Administrator (Hosts-Datei), Azure CLI mit Erweiterung `azure-devops` und `az login`, die Credential-Datei `%USERPROFILE%\.bc-test-cred.xml` (`Get-Credential | Export-Clixml ...`) und optional `.devops/cosmo.json` im Repo (fehlt sie, fragt der Provisioner die Definition ab)
- **Azure DevOps MCP** (`microsoft/azure-devops-mcp`) für Work Items und Pull Requests
- **BCQuality** (Agent-Plugin) und der **AL Performance Analyzer** (MCP `al-performance`) für den Quality Reviewer
- Optional: die `bc-*`-Skills der AL Copilot Skills Collection (VS-Code-Erweiterung von Fernando Artigas Alfonso, MIT-Lizenz). Sie sind **nicht** im Plugin enthalten, die Agenten nennen sie nur, wenn sie installiert sind.

## Schnellstart

1. Das App-Repo in VS Code öffnen (App- und Test-Ordner als Workspace-Ordner, sonst funktionieren `al_build`, Object Ninja und das Translation Center nicht).
2. Im Chat den Agenten **AL Orchestrator** wählen und die Anforderung nennen:
   ```text
   Setze US 54428 um.
   ```
   oder ohne Work Item:
   ```text
   Beim Erstellen von Zahlungsavisen sollen Kreditoren ohne Bankkonto abgelehnt werden.
   ```
3. **Intake:** Der Orchestrator liest das Work Item, legt das Dossier `docs/features/54428-<slug>/` an und stellt seine Fragen in einer einzigen Nachricht: offene Änderungen im Arbeitsverzeichnis, PR-Ziel, Container (COSMO Alpaca oder Docker, falls nicht in `.al-agent-team.json`), wo die Tests laufen, Workflow (`standard` oder `contract-split`). Danach legt AL Delivery den Feature-Branch an, immer auf Basis von `main`/`master`; der Container wird im Hintergrund vorbereitet.
4. **Phasen:** Anforderungen, Design und Testplan entstehen nacheinander. Nach jeder Phase kommt ein Gate mit Zusammenfassung, nummerierten offenen Punkten samt Vorschlag und der Frage "go / anpassen / stopp".
5. **Implementierungs-Gate:** Vorher prüft der Alignment Reviewer, ob Anforderungen, Design und Testplan zusammenpassen. Erst nach deinem ausdrücklichen "go" schreibt der TDD Implementer die Tests (RED), dann den Code (GREEN). Jeder Schritt wird lokal committet.
6. **Abschluss:** Dokumentation, Quality Review, Alignment-Prüfung, Spec-Sync. Dann das **Delivery-Gate** mit Build- und Testnachweis. Nach deinem "go" werden die Commits zu einem zusammengefasst, gepusht und der PR in Azure DevOps angelegt.
7. Optional `/al-postmortem`, um Lehren aus dem Feature festzuhalten.

Gepusht wird nie ohne dein ausdrückliches "go" am Delivery-Gate.

## Ersteinrichtung im App-Repo

Nichts davon ist Pflicht; was fehlt, fragt der Orchestrator beim ersten Feature ab.

- **`.al-agent-team.json`** im Repo-Root: Azure-DevOps-Organisation und -Projekt, Container-Modus, Länderversion, App- und Test-Ordner, Sprache. Felder und Schema: Skill [al-team-config](skills/al-team-config/SKILL.md), Beispiel: [examples/zahlungsavis/.al-agent-team.json](examples/zahlungsavis/.al-agent-team.json). Fehlt die Datei, fragt der Orchestrator die nötigen Werte einmal ab und AL Delivery legt sie an.
- **Constitution:** `/al-constitution` leitet die Regeln des Repos (Affix, ID-Bereiche, Permission Sets, Testregeln, verbotene Muster) aus `app.json`, Einstellungen und vorhandenem Code ab und fragt nur, was sich nicht ableiten lässt. Ergebnis: `docs/specs/constitution.md`.
- **Lebende Specs** unter `docs/specs/` entstehen Feature für Feature beim Spec-Sync. Eine nachträgliche Komplettbeschreibung der App ist nicht nötig.
- **Credential-Datei** für `al publishapp`/`al runtests` und den Docker Provisioner: einmal im eigenen Terminal `Get-Credential | Export-Clixml "$env:USERPROFILE\.bc-test-cred.xml"`. Ohne sie führt der Anwender die Tests im AL Test Tool selbst aus.

## Workflows und Slash-Befehle

| Situation | Was eingeben | Ablauf |
| --- | --- | --- |
| Neues Feature, kleine bis mittlere Änderung | Anforderung oder Work-Item-Nummer an den AL Orchestrator | Workflow `standard`: Requirements, Design, Testplan, TDD (RED, GREEN), Doku, Reviews, Spec-Sync, Delivery |
| Neues Feature mit klarer öffentlicher API (Schnittstellen, Berechnungen, Integrationen) | wie oben; beim Intake `contract-split` wählen | Contract zuerst, dann schreiben Test Author und Implementer unabhängig voneinander; Integration Triage entscheidet bei roten Tests gegen die Spec |
| Fehler in ausgeliefertem Verhalten | `/al-bugfix 54501` | Reproduktionstest muss auf dem aktuellen Code rot sein; Abweichung von der Spec → Code fixen, Lücke in der Spec → erst Spec ergänzen |
| Triviale Änderung (Caption, ToolTip, Übersetzung, Analyzer-Warnung) | `/al-do-it ToolTip von Feld X korrigieren 54510` | Branch, Änderung, Build, Delivery-Gate. Bricht ab, wenn neue Objekte, Felder oder öffentliche Signaturen entstehen |
| Feature unbeaufsichtigt bauen lassen | `/al-autopilot 54428` | Intake-Fragen am Anfang, danach entscheidet der AL Judge umkehrbare Punkte; hält bei allem anderen an und immer vor dem Push |
| Offene Punkte an einem Gate nicht selbst entscheiden | `/al-judge` | Der Judge entscheidet nur Klasse-A-Punkte (umkehrbar, innerhalb von Spec und Constitution), der Rest bleibt bei dir |
| Nach einem Feature | `/al-postmortem` | Lehren mit Belegen in `08-postmortem.md` |
| Nach mehreren Features | `/al-harvest` | Wiederkehrende Muster, Vorschläge für Constitution und Plugin unter `docs/lessons/` |
| Regeln des Repos festlegen oder ändern | `/al-constitution` bzw. `/al-constitution amend Testapp darf ...` | `docs/specs/constitution.md` mit Gate |
| Code verstehen, ohne etwas zu ändern | Agent **AL Code Explainer** wählen | Erklärung für Anwender und Entwickler unter `docs/code-analysis/` |

Slash-Befehle immer mit **AL Orchestrator** als ausgewähltem Agenten verwenden.

Zwei Gates werden nie übersprungen: vor der Implementierung und vor dem Push. Einzige Ausnahme ist das Implementierungs-Gate unter `/al-autopilot`, wenn die Alignment-Prüfung sauber ist, keine Klärung offen ist und der Container läuft.

## Am Gate antworten

- **go** (oder "weiter", "ja"): die Phase ist abgenommen, die offenen Punkte gelten mit den vorgeschlagenen Standardwerten.
- **anpassen** mit Bezug auf die Nummern: `anpassen: 2 bitte Buchungsdatum statt Belegdatum, 3 ok`. Der zuständige Agent überarbeitet sein Artefakt, danach kommt das Gate erneut.
- **stopp**: der Orchestrator hält an; das Dossier bleibt, du kannst später weitermachen.
- Fragen zum Inhalt sind jederzeit möglich; sie sind kein "go".

Eine automatische Antwort des Frage-Werkzeugs ("user not available") zählt nie als "go". Dann entscheidet der AL Judge nur die umkehrbaren Punkte, und der Orchestrator wartet trotzdem auf dich.

## Weiterarbeiten in einem neuen Chat

Das Dossier ist der vollständige Stand. Nach jedem Gate mit Commit ist ein guter Zeitpunkt für einen neuen Chat oder `/compact`. Weiter geht es mit:

```text
Weiter mit docs/features/54428-avis-ohne-bankkonto/
```

Der Orchestrator liest `00-overview.md` (Phasenstatus, Kennzahlen, Gate-Log) und die Artefakte und macht an der offenen Phase weiter.

## Fehlerbehebung

| Symptom | Ursache und Lösung |
| --- | --- |
| Ein Agent meldet, ein Hook habe eine Aktion verweigert | Gewollt, die Meldung nennt die Regel. Entscheidungen stehen in `%TEMP%\al-agent-team-hooks.log`. Mit `AL_HOOK_DEBUG=1` wird jeder Aufruf protokolliert. Details: [docs/hooks.md](docs/hooks.md) |
| Jeder Tool-Aufruf eines Agenten wird verweigert, im Harness-Log steht `Cannot find module` | Der Frontmatter-Hook findet das Skript nicht. VS Code neu laden (der `SessionStart`-Hook schreibt den Plugin-Pfad nach `%TEMP%\al-agent-team-root.txt`) und prüfen, ob das Plugin unter Chat → Zahnrad → Plugins aktiv ist |
| "not allowed by current agent" beim Aufruf eines Unter-Agenten | Die Sitzung hat den Agenten nicht registriert. VS Code neu laden; der Orchestrator macht bis dahin ohne den Agenten weiter und sagt, was fehlt |
| `al_build`, Object Ninja oder Translation Center reagieren nicht auf ein Repo | Der Ordner ist nicht im Workspace geöffnet. Ordner hinzufügen oder den Compile-Fallback (`al workspace compile`) akzeptieren |
| Tests laufen nicht, der Implementer übergibt an dich | Credential-Datei fehlt, Container nicht erreichbar oder BC < 28. Tests im AL Test Tool ausführen und die Ergebnistabelle in den Chat kopieren |
| Push wird verweigert: `has no "## Spec sync" section` | Der Spec-Sync fehlt. Den Orchestrator bitten, den Requirements Analyst im Modus `sync` laufen zu lassen |
| Implementierung startet nicht: "NEEDS CLARIFICATION" | In `01-requirements.md` ist noch eine Frage offen. Am Gate beantworten |
| Agenten erscheinen doppelt im Menü | Dieselben Agenten liegen zusätzlich unter `%APPDATA%\Code\User\prompts`. Eine Quelle deaktivieren |

## Umstieg von 1.x

Nichts zu tun. Laufende Dossiers ohne `**Workflow:**`-Zeile in `00-overview.md` laufen wie bisher weiter; alle neuen Prüfungen greifen erst bei neuen Dossiers. `.al-agent-team.json`, die Constitution und `docs/specs/` entstehen bei Bedarf. Was sich geändert hat, steht im [CHANGELOG](CHANGELOG.md).

## Referenz

### Agenten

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
| AL Docker Provisioner    | Lokalen BC-Container mit BcContainerHelper anlegen (Definition aus `.devops/cosmo.json` oder per Abfrage), Abhängigkeiten aus den Artifact-Feeds installieren, `launch.json` umstellen, überflüssige Container nach Rückfrage löschen | -                          |
| AL Code Explainer        | Eigenständig, nicht im Ablauf: Standard-Code und Anpassungen für Anwender und Entwickler erklären (Text, Mermaid) | `docs/code-analysis/<thema>/` |
| AL Contract Designer     | Contract-Split: öffentliche API als kompilierende Stubs, Datenvertrag, Fehler-Labels, Seams, reservierte IDs | `02b-contract.md`          |
| AL Test Author           | Contract-Split: Tests nur aus Spec, Contract und Testplan, ohne den Produktivcode zu sehen; RED gegen die Stubs | `04a-test-log.md`          |
| AL Test Reviewer         | Contract-Split: Review der Tests gegen Spec und Contract, ohne den Produktivcode zu sehen | `04d-test-review.md`       |
| AL Implementer           | Contract-Split: Produktivcode hinter dem Contract, ohne Tests und Testplan zu sehen; führt keine Tests aus | `04b-impl-log.md`          |
| AL Integration Triage    | Contract-Split: führt alles zusammen, lässt die Suite laufen und entscheidet pro rotem Test gegen die Spec, wer falsch liegt | `04c-triage.md`, `04c-to-*.md` |
| AL Judge                 | Entscheidet offene Punkte, die umkehrbar und innerhalb von Spec und Constitution sind (Klasse A), eskaliert den Rest | Einträge im Gate-Log       |
| AL Retrospective         | Postmortem eines Dossiers, Harvest über alle Postmortems und neue Anforderungen | `08-postmortem.md`, `docs/lessons/` |

### Modelle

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

### Skills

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
| `al-team-config`             | Team-Einstellungen aus `.al-agent-team.json`, Reihenfolge beim Nachschlagen        | Orchestrator, Delivery, Docker Provisioner, Doc Writer |
| `al-do-it`, `al-bugfix`, `al-autopilot`, `al-judge`, `al-postmortem`, `al-harvest`, `al-constitution` | Abläufe der Slash-Befehle (siehe oben) | Orchestrator, Judge, Retrospective, Architect |

### Spec-Format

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

### Hooks

Ein Node-Skript setzt Regeln durch, die vorher nur als Prompt-Text standen: kein Push ohne Rückfrage, keine Code-Änderungen durch Reviewer oder Orchestrator, Isolation im Contract-Split, Pflichtabschnitte und Anforderungs-IDs in den Artefakten, kein Push vor dem Spec-Sync. Aufbau, alle Regeln und Fehlersuche: [docs/hooks.md](docs/hooks.md).

## Bekannte Einschränkungen

- **Tests ausführen:** Auf BC unter Version 28 steht `runTests` oft nicht zur Verfügung. Dann führt der Anwender den AL Test Tool selbst aus, und die Agenten liefern pro Test eine RED/GREEN-Erwartung. Die COSMO-Alpaca-Erweiterung (v1.29.0) hat kein Werkzeug zum Ausführen von Tests und deployt keine lokale `.app`.
- **Nur VS Code:** Die Agenten verwenden VS-Code-spezifische Werkzeuge und Frontmatter-Felder. Für die Copilot CLI wäre eine eigene, schlankere Fassung nötig.
- **Isolation im Contract-Split ist "best effort":** Die Hooks sperren Werkzeugaufrufe, aber VS Code kann eine geöffnete Editor-Datei als Kontext anhängen. Während der Implementer läuft, keine Testdateien geöffnet lassen, und umgekehrt. Harte Trennung bieten nur getrennte git worktrees (Sparse Checkout ohne den Ordner der Gegenseite).
- **Hook-Payload:** Die Regeln der reinen Unter-Agenten hängen davon ab, dass der Harness `agent_type` mitliefert; die Sperre bei offenen `[NEEDS CLARIFICATION]` erkennt den Unter-Agenten-Aufruf am Tool-Namen (`runSubagent`, `agent`, `task`). Beides mit `AL_HOOK_DEBUG=1` prüfen, siehe [docs/hooks.md](docs/hooks.md).

## Für Maintainer

- **Prüfungen:** `node scripts/test-hook.cjs` (Hook-Tests, auch über `examples/`) und `node scripts/check-agent-size.cjs` (Prompt-Text pro Agent und Skill: Warnung über 15.000 Zeichen, Fehler über 30.000, die Grenze, die GitHub für Agenten nennt). Die GitHub Action „Checks“ führt beide bei jedem PR aus, der Agenten, Skills, Skripte oder Beispiele ändert.
- **Wo neue Regeln hingehören:** in Skills. In den Agent-Dateien bleiben Rolle, Modi, Ausgabe-Vorlage und harte Sicherheitsregeln. `/al-harvest` schlägt Änderungen in genau dieser Form vor.
- **Release:** `version` in `plugin.json` erhöhen, Eintrag im [CHANGELOG](CHANGELOG.md), pushen. Anwender holen die neue Version in VS Code mit **Extensions: Check for Extension Updates**.
