# Compact feature files

Use one folder per approved feature. Reuse existing project equivalents. Keep the executable case list in the story JSON.

## spec.md

- **Outcome** — affected user, job, evidence IDs and conflicting evidence.
- **Trace** — opportunity → hypothesis → MVP → story ID → acceptance case IDs.
- **Scope** — included journey, exclusions, failure states and security boundaries.
- **Success** — measurement, source, baseline, target, timeframe, method and guardrail.
- **Approvals** — links to dated Gate A and B headers. Note material changes.

## plan.md

- **Decision** — selected approach, rejected alternative and reason.
- **Contracts** — input, output, schema, errors, permission checks and UI states.
- **Reliability** — reset, timeout, rollback and recovery behavior.
- **Verification** — per-case observables, suite ownership, fixtures, applicable scanners and reviewer.

## tasks.md

| Task | Owner | Depends on | Completion evidence |
|---|---|---|---|
| Write the failing case | QA engineer | Approved spec | Failure and expected reason |
| Implement the smallest working path | Builder | Failing case | Green unit, API and UI checks |
| Challenge the path independently | Reviewer | Working path | New scenario, security findings, resolved gaps |
| Rehearse and prepare PR | Delivery lead | Clean verification | Case matrix, screenshot and rollback |

## decisions.md

| Date | Actor | Input or case | Action | Observed result | Evidence path |
|---|---|---|---|---|---|

Log real test failures before fixes and rerun outcomes afterward. Keep unknown metrics explicit. Never infer approvals or outcomes from this template.
