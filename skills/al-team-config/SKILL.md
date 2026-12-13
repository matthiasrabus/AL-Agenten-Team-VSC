---
name: al-team-config
description: 'Team and repository settings of the AL agent team in .al-agent-team.json at the root of the app repository: Azure DevOps organization/project/repository, generic git author names to reject, PR merge strategy and source-branch deletion, container mode, country, credential file, app/test folders. Lookup order and how to create the file. Use when: a value like organization, project, feed, country or container mode is needed; at Intake; before creating a PR; before provisioning a container.'
user-invocable: false
---

# `.al-agent-team.json` — team and repository settings

The plugin contains no team-specific values. Everything that differs between teams or repositories lives in `.al-agent-team.json` at the root of the app repository (next to the workspace's `.vscode/`), committed with the code.

## Lookup order (every agent that needs a value)
1. `.al-agent-team.json` in the repository root.
2. Derivable facts: `git remote -v` (`dev.azure.com/<organization>/<project>/_git/<repository>`), `app.json`, `.devops/cosmo.json`.
3. Ask the user, and offer to write the answer into the file (see "Creating the file").
Never invent a value and never take one from an example in a skill.

## Fields (all optional)

```jsonc
{
  "$schema": "https://raw.githubusercontent.com/matthiasrabus/AL-Agenten-Team-VSC/main/schemas/al-agent-team.schema.json",
  "azureDevOps": {
    "organization": "contoso",          // dev.azure.com/<organization>
    "project": "ERP",
    "repository": "PaymentAdvice"       // default: derived from git remote
  },
  "git": {
    "genericAuthorNames": ["Dev Team", "Developer"]   // commits under these names are refused; ask for the real name
  },
  "pullRequest": {
    "mergeStrategy": "squash",          // squash | noFastForward | rebase | rebaseMerge
    "deleteSourceBranch": "defaultTargetOnly",   // always | never | defaultTargetOnly
    "workItemLinkType": "Related"
  },
  "container": {
    "mode": "docker",                   // docker | alpaca; preselects intake check (f)
    "country": "de",
    "credentialFile": "%USERPROFILE%\\.bc-test-cred.xml",
    "feeds": ["Apps"]                   // Universal Package feeds to offer when cosmo.json is missing
  },
  "folders": {
    "app": "app",                       // default for **App folder** in 00-overview.md
    "test": "test"
  },
  "language": "de"                      // language of PR texts and user documentation
}
```

## Who reads what
- **AL Orchestrator** (Intake, skill `al-intake`): `container.mode` answers check (f) without asking; `folders` prefill App/Test folder; missing file → offer to create it once.
- **AL Delivery** (skill `feature-pr-workflow`): `azureDevOps`, `git.genericAuthorNames`, `pullRequest`, `language`.
- **AL Docker Provisioner** (and skill `al-docker-container-definition`): `container.country`, `container.credentialFile`, `container.feeds`.
- **AL Documentation Writer**: `language`.

## Creating the file
The orchestrator collects the values at Intake (only those that cannot be derived) and passes them to **AL Delivery** in mode `branch`, which writes `.al-agent-team.json` and commits it with dossier batch 1. A JSON schema for editor completion is in the plugin under `schemas/al-agent-team.schema.json`.
