---
name: al-docker-container-definition
description: 'How the AL Docker Provisioner asks for a container definition when the repository has no .devops/cosmo.json: propose BC version, country and artifact apps from app.json, list available BC artifact versions and Azure DevOps Universal Packages, ask in one question form, and turn the answers into the definition. Use when: no cosmo.json was found, the user wants a local Docker container for a repo without container definition.'
user-invocable: false
---

# No cosmo.json: ask for the container definition (AL Docker Provisioner)

Prepare real choices first (terminal), then ask in ONE question form (`vscode/askQuestions`; each question under 200 characters, details in the message). If that tool is unavailable, ask the same questions as a short numbered list in your answer and stop until the user replies.

1. **Proposals from app.json:** BC major from `application` (e.g. `29.0.0.0` → 29); non-Microsoft `dependencies` of all app.json files (name, publisher, version).
2. **Available BC versions** for the proposed major and country (`container.country` from `.al-agent-team.json`, else `de`):

   ```powershell
   Get-BCArtifactUrl -type sandbox -country de -version <major> -select All | ForEach-Object { (($_ -split '/')[-2] -split '\.')[0..1] -join '.' } | Sort-Object -Unique
   ```

   Verified: for `de`/29 this returns `29.0`, `29.1`.
3. **Available artifact apps** (Universal Packages). The Azure DevOps organization comes from `azureDevOps.organization` in `.al-agent-team.json` (skill `al-team-config`), else from `git remote -v` (`dev.azure.com/<org>/...`). If `container.feeds` is set, use only those feeds. Otherwise list the feeds and keep those relevant to the app (feed names of the publisher or its product families; skip versioned legacy feeds like `<Product>_BC18` whose BC number differs from the target major), then list their packages:

   ```powershell
   $r = '499b84ac-1321-427f-aa17-267ca6975798'
   $feeds = (az rest --resource $r --uri "https://feeds.dev.azure.com/<org>/_apis/packaging/feeds" --url-parameters api-version=7.1 | Out-String | ConvertFrom-Json).value
   $feeds | ForEach-Object { '{0} | project={1}' -f $_.name, $_.project.id }
   $pk = (az rest --resource $r --uri "https://feeds.dev.azure.com/<org>/<projectId>/_apis/packaging/feeds/<feed>/packages" --url-parameters protocolType=upack api-version=7.1 | Out-String | ConvertFrom-Json).value
   $pk | ForEach-Object { '{0} {1}' -f $_.name, $_.versions[0].version }
   ```

   Always use `--url-parameters` instead of `?a=b&c=d` in the URI: `az.cmd` splits the command at `&` on Windows. A feed without `project` is organization-scoped (`scope organization`, no `--project`). A feed typically lists packages like `general 29.0.88`, `connector 29.0.1`, ...
4. **Ask** (recommended defaults pre-selected):
   - **BC version** (single choice from step 2, default: newest minor of the app.json major, e.g. `29.1`).
   - **Country/localization** (single choice: `de`, `at`, `ch`, `w1`, `us`, `gb`, `nl`, free text allowed; default `container.country` from `.al-agent-team.json`, else `de`).
   - **Artifact type** (`sandbox` default, `onprem`).
   - **Apps from the artifacts feeds** (multi-select, label `<feed>/<package> (<latest version>)`). Pre-select every package whose name matches a non-Microsoft app.json dependency (compare normalized names, e.g. `Rest Client OAuth` ↔ `restclient_oauth`, `General` ↔ `general`) and say which dependency it covers. Offer at most ~25 entries: the matches first, then the other packages of the same feeds. Packages whose major differs from the BC major go last, marked "(other BC version)".
   - **Memory in GB** (default 8) and **Test toolkit** (yes if the test app depends on Microsoft test libraries, else no).
5. Use the answers as the definition: `version` = the chosen `major.minor` (pass it to `Get-BCArtifactUrl -version`), `country`, `type`, `dockerMemoryGb`, `auth NavUserPassword`, no premium plan unless the user asks, and the chosen packages as `devopsArtifacts` (`organization`, `feed`, `name`, `scope`, `project`). Name in the report that the definition came from the user, list it compactly, and recommend committing it as `.devops/cosmo.json` so the next run needs no questions (do not create that file yourself; it is outside your allowed files).
6. A non-Microsoft app.json dependency that none of the selected packages covers: warn before creating the container (symbol download and publish will fail without it).
