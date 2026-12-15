---
name: spec-to-jira
description: Preview or publish an approved Jira story and reconcile duplicate or uncertain writes using the designated publisher.
---

# Backlog and Jira

Use [the story format](../../quality-gates/contract.md). From the application root run `python <factory>/quality-gates/run.py plan <story.json>` for each slice. Keep the generated Markdown locally until its content and destination are authorized. Order by dependencies, reject cycles or missing blockers, then pick the smallest unblocked, unclaimed end-to-end demo. A local story works offline.

## Jira Cloud

Never publish synthetic data. Use the [connector commands](../../integrations/README.md#jira) or the host connector for custom projects. For other MCP clients, configure [Atlassian MCP](https://support.atlassian.com/atlassian-ai-gateway/docs/how-to-upgrade-from-atlassian-mcp-v1-to-atlassian-mcp-v2/) at `https://mcp.atlassian.com/v2/mcp` and complete individual sign-in. Never store credentials here.

1. Read accessible sites and confirm the intended site and project from team instructions. Discover issue types, required fields and allowed labels. Check browse and create access. Never infer the project from the first site.
2. For existing work, fetch by key, reconcile criteria against approved scope and stop on conflicts. For new work, use one designated publisher. Search JQL `project = ABC AND labels = "kit-status-check"` substituting the verified project and generated label. Match the exact stable ID and scope. On multiple matches or ambiguity stop for reconciliation. On one match reuse its key. If labels are unavailable, reconcile manually before creating.
3. Only on zero matches and explicit publish authorization, call createJiraIssue for the approved Story type with title, label and redacted Markdown description. Resolve blocked-by IDs to keys first. Include required fields from metadata. Never auto-retry an uncertain create. Search and reconcile first.
4. Read the issue back, verify its criteria and save site, project, ID, key and URL in the local handoff. Check current status and assignee before starting. Use permitted transitions only with authorization. Link approved evidence and PR after verification. Leave Done to the team.

If unavailable, preserve the draft and say “Jira pending”. Continue local work if authorized.
