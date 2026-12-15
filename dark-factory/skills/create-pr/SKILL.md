---
name: create-pr
description: Prepare an evidence-backed draft PR for human review and a short hackathon demonstration.
---

# PR and judging

Follow [the publishing procedure](../../integrations/README.md#github). Start with the latest successful run's pr.md. Verify it belongs to the reviewed revision. Replace relative evidence links in the PR with accessible, redacted CI artifact links. Keep the matrix in the body. Add the Jira key/link or pending status, changed components, API/data changes, trade-off, setup, rollback, review verdict and residual risks. Distinguish observed test results from expected business benefit. Include a short AI decision log excerpt and each human approval reference.

With explicit scope for commit, push and PR, stage only reviewed paths, use a feature branch, rerun checks on its final revision, push and open a draft PR via the host connector or CLI. Locate an existing PR for this branch before creating one. Verify its URL, head, evidence links and CI results. Update the same PR within authorization. Otherwise leave the local draft. Do not merge or deploy.

## Live demo rehearsal

| Time | Show |
|---|---|
| 0–20 s | Affected user, cited problem, baseline or gap, desired change and measurement plan |
| 20–65 s | Reset synthetic data. Perform the real task, trigger a failure and recover. Point out the business outcome. |
| 65–90 s | Trace one requirement through Jira, a failing check, implementation, passing test and screenshot. Show the architecture decision and security control. |
| 90–110 s | Show how AI contributed from input to PR, what humans changed and what remains uncertain. |
| 110–120 s | Explain the pilot, guardrail and decision rule. |

Rehearse startup and reset on the demo machine. Keep a sanitized screenshot or recording available and identify it if live execution fails. After an authorized pilot, compare actual measurements to the baseline and target, with sample size, window and limitations. Never infer measured benefit from passing tests.
