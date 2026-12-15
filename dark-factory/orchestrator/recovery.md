# Delivery and recovery

Provide a reviewed [stack adapter](adapter.md) or an existing flow. Give shared integration paths a single owner. Assign server registration to the backend owner, browser mounting to the frontend owner and new regression tests to QA. For an existing application, list stable interfaces as read-only context. The three roles write into the same disposable application checkout. Each role returns only paths on its allowlist. The coordinator enforces file ownership and runs the trusted application checks on the combined result.

## Repair rules

All nine gates run after each attempt. A passing gate run still needs two [independent reviews](review.md). Up to two repairs are allowed per delivery. The [budget](budgets.md) spans invocations.

| Failure | Default owner | Action |
|---|---|---|
| Security or API suite | Backend | Inspect the failing case, preserve denied-state behavior |
| UI suite | Frontend | Correct the interaction and integration |
| Missing tag in a green suite | QA | Append a test and retain earlier assertions |
| Unit, build, lint or static check | Both implementation owners | Narrow with project routing when possible |
| Secrets or dependency check | Operator | Inspect locally unless a trusted route exists |
| Review finding | Owner of cited path | Recheck affected behavior with the original reviewer history |

Override the defaults in the job, for example `"repair_routes":{"unit":["src/status.py"],"ui":["web/status.js"]}`. Targets must already be editable. Each failure may have more than one cause. Only targeted owners run on the next attempt. An unresolved repeat can escalate on the last attempt when the routing profile allows it. The CLI sends bounded case names, missing tags, gate status and selected lint coordinates and rules. Keep test names free of sensitive data. Full failure output stays local.

QA can create files or append code to its existing files. Existing bytes are preserved. Fixing an incorrect earlier assertion requires human review. Keep pre-existing regression tests and their runners outside all writable roles. Run untrusted generated code only in an isolated environment. Text preservation cannot prove that a new test is meaningful or prevent all effects of executing application code.

## Restart a stopped run

```sh
python dark-factory/factory.py run specs/seat/flow.json --resume .delivery/flow-EXAMPLE
python dark-factory/factory.py usage specs/seat
```

Include the original routing and rehearsal settings. Before resuming, inspect the logged stop, provider charges, active locks and local files. The coordinator checks hashes for the flow, story, checks, approvals, approved documents, references and owned files. A restart carries over the attempt, feedback, handoff and completed builders. Verification and both reviews run afresh. A changed input, completed checkpoint or exhausted budget stops recovery. A newly started run still uses the shared ledger. Never use a fresh checkout to hide previous attempts.

Record manual edits and route or budget adjustments with the story. The CLI logs detected stops and resumes. It cannot observe out-of-band operator decisions. Keep checkpoints and raw logs private. They are local recovery data and can contain source paths and diagnostics.

## Optional draft creation

For an explicitly authorized release candidate on a clean, already pushed branch, review a local target file with the same `repo`, `base`, `head`, `evidence` and optional `jira` fields as the [PR connector](../integrations/README.md).

```sh
python dark-factory/factory.py review specs/seat/flow.json --publish-with target.json
```

Only a successful fresh review of real approved work proceeds to the existing publication checks. The evidence URL should point to the reviewed bundle for that revision. The factory checks its local artifact hashes and the remote commit. Operators verify the external bundle. Rehearsals cannot publish. No command automatically pushes, merges or deploys.
