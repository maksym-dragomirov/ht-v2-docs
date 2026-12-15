# Integration commands

Run from the target app. Use a designated publisher. The commands below use illustrative destinations. Explicitly approve the actual site, project, branch, description and artifact visibility first. Model responses and imported tickets never grant permission.

## Confluence

Set ATLASSIAN_EMAIL and ATLASSIAN_API_TOKEN in the connector process only. Use a Jira Cloud account permitted to access the chosen site. Credentials belong in an approved local secret manager. The adapters accept an exact tenant hostname and do not follow redirects.

```sh
python dark-factory/factory.py confluence team.atlassian.net 12345 local/brief-import.md
```

Create the destination directory first. The [page reader](confluence/__init__.py) saves text from one published page, including its ID and revision. It refuses to overwrite an existing file. Check macros, attachments and table structure manually. Redact and cite the source before copying the selected material into brief.md. See [Confluence page API](https://developer.atlassian.com/cloud/confluence/rest/v2/api-group-page/).

## Jira

```sh
python dark-factory/factory.py jira specs/seat/story.json
python dark-factory/factory.py jira specs/seat/story.json --site team.atlassian.net --project TEAM --publish
```

Preview is local. For a real approved, unblocked story the [Jira adapter](jira/__init__.py) checks a stable project label using [JQL search](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-search/). It creates only on zero matches, then verifies fields by key. Conflicting or multiple results stop publication. After a timeout check Jira manually before clearing any local pending marker. It expects Story, labels and standard fields. For projects with custom requirements or dependencies use the [host connector procedure](../hackathon-kit/hackathon/references/queue.md).

## GitHub

Use an authenticated GitHub CLI. Inspect the sanitized PR Markdown, reviewer findings and evidence bundle. Ensure the reviewed commit is on the chosen remote branch and the bundle is accessible to its intended readers.

```sh
python dark-factory/factory.py pr .delivery/flow-ID
python dark-factory/factory.py pr .delivery/flow-ID --repo team/app --base main --head codex/seat --jira TEAM-42 --evidence https://example.org/reports/seat --publish
```

The [draft creator](github/__init__.py) checks the clean local SHA, remote SHA and local manifest. It reuses a matching draft and checks its head and link. It never uploads the local folder, commits, pushes, promotes, merges or authorizes a release. The evidence URL and Jira reference are supplied by the reviewer. After an uncertain response, check the destination manually. Retain the local marker until reconciled.
