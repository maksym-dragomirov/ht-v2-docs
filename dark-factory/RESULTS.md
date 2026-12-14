# Factory evaluation · 14 December 2026

**AI INTERPRETATION** The synthetic workflow is ready for a team rehearsal. Before a live project, connect its approved scanners, data and tracker, and verify CI on the actual revision. [S-804: sample-proof/pr.md, automated checks]

## Results matrix

| Round | Method | Result | Evidence |
|---|---|---|---|
| 1 · Baseline | Clean worktree at `9f9589e`, npm ci, runner tests and full verify | **FACT** 8/8 runner tests and 8/8 app tests passed. Two independent Sonnet reviews were conditional. | [S-801: baseline run pickup-001-1682be393fd7, console and reviewer notes below] |
| 2 · Failure handling | Simulate missing evidence, bad XML status, wrong suite, nonzero exits, stale approvals and changed revisions | **FACT** 11/11 runner tests passed after updating a security fixture for the second security case. | [S-802: [runner tests](hackathon-kit/tests/test_runner.py), unittest discovery] |
| 2 · Negative controls | Omit approval records from a real-mode fixture. Add a required UI case with no matching test in a synthetic fixture. | **FACT** Both commands exited nonzero as intended. All nine demo tests passed in the second run, yet AC-90/ui was marked missing. | [S-803: [negative run](hackathon-kit/sample-proof/negative.md), status and case matrix] |
| 3 · Regression | Final clean checkout `5e6c716`, full verify and visual artifacts | **FACT** 12/12 runner tests and all 9 commands passed. 3 unit, 2 API, 2 UI and 2 security tests passed. All four cases had their required suite coverage. | [S-804: [PR evidence](hackathon-kit/sample-proof/pr.md), [HTML](hackathon-kit/sample-proof/ui-html/index.html)] |
| External checks | Container, hosted CI, Jira writes, remote PR creation and real pilot | **FACT** Unverified. No Docker CLI or Ubuntu Docker socket was available. No external publication was requested. | [S-805: environment preflight, Docker lookup and local run scope] |

## Round 1 · Independent Sonnet reviews

**FACT** Two read-only Claude Code sessions reported model `claude-sonnet-5-5`. Each reviewed selected synthetic text against the empty root `2bfbb51`. They had no runtime tools. [S-806: Claude Code reviews of 9f9589e, standards and spec responses]

### Standards

**AI INTERPRETATION** Conditional. The first PR report omitted the Git revision. Retry and focused-test policy relied on the adapter. The security checks had narrow coverage. Both reviewers lacked some files in their selected diff, including the lockfile and HTML report. Those files were present in the commit. [S-806: standards response, hard violations and judgement calls]

### Spec

**AI INTERPRETATION** Conditional. Review identified manual-only approvals, no example decision log, gaps in media-type and request-size tests, and an unclear boundary between agent instructions and implemented tooling. The reviewer also flagged the full-stack suite requirement and unmeasured business outcomes. [S-806: spec response, findings 1–8]

## AI decision log

| Actor | Input | Action and result | Proof |
|---|---|---|---|
| Delivery agent | Synthetic brief | Mapped the seat check, refusal and invalid requests to testable cases. No customer benefit was inferred. | [S-807: [story](hackathon-kit/demo/story.json), cases and metric] |
| Sonnet reviewers | Baseline text | Flagged unbound evidence and incomplete rejection tests. | [S-806: reviews, standards and spec] |
| Delivery agent | Reviewer findings | Added Git revision recording, gate record checks, stricter Playwright reporting and AC-04. | [S-808: commit 67eeac8, run.py and security.spec.mjs] |
| Test runner | Altered story | Refused green status for a required case without proof. | [S-803: negative report, AC-90] |

## Round 3 · Independent Sonnet follow-up

**FACT** Two fresh restricted Claude Code sessions with the same model reviewed the text at `073d25e`. Neither reviewer could run commands. The separate local inventory check confirmed both ignore files and the negative report mentioned as missing from the review packet. [S-809: Sonnet follow-up, standards and spec responses] [S-810: git ls-files and local link validation]

| Axis | Verdict | What changed or remains |
|---|---|---|
| Standards | **AI INTERPRETATION** Conditional for rehearsal | The report now records a revision. The reviewer found a mixed-date comparison bug and a missing red-to-green example. A regression test confirmed the bug. Both are addressed below. Demo scanner scope, shared constants and CI action pinning remain concerns for production. [S-809: standards follow-up] |
| Requirements | **AI INTERPRETATION** Conditional for rehearsal | Test mapping, the demo and the small router were usable. The reviewer requested spec templates and highlighted that Jira, PR publication and independent QA need a connected assistant. The [compact templates](hackathon-kit/hackathon/references/templates.md) and [workflow boundaries](README.md#boundaries) document this. Other stacks must provide commands. Business impact remains unmeasured. [S-809: spec follow-up] |

### Regression after review

**FACT** The new `test_gate_requires_calendar_date` failed with “ValueError not raised” on the previous runner. A compact date like `20250102` parsed successfully even though the contract requires YYYY-MM-DD. The runner now rejects compact dates and compares parsed calendar dates. All 12 runner tests passed at `5e6c716`. The two follow-up verdicts predate that fix. [S-811: [runner regression](hackathon-kit/tests/test_runner.py), test_gate_requires_calendar_date and unittest run]

**AI INTERPRETATION** Proceed with the synthetic rehearsal. Hold production release until an independent reviewer confirms the real requirements, controls, CI proof and deployment plan. The four Sonnet sessions are two perspectives repeated on two snapshots using the same model. Their opinions are not independent measurements of product quality. [S-806: baseline reviews] [S-809: follow-up reviews]

## Reproduce the rounds

Run the [local rehearsal](README.md#run-locally) from a clean checkout. Use `python -m unittest discover -s hackathon-kit/tests -v` at the branch root. For the negative controls, copy demo/story.json to an ignored scratch folder. Set synthetic to false without providing approvals and expect an immediate stop. Separately duplicate AC-01 as AC-90 in the synthetic story, requiring only ui. Run verify from demo with the scratch story path and the original checks.json. Expect a nonzero exit and a missing UI row. Use a fresh ordinary story for the final run.

For a real pilot, independently confirm role holders, scanner scope, actual Git SHA, access to the Jira project, a draft PR's artifact links and demo recovery. Business impact remains UNKNOWN — needs a baseline and pilot measurements.
