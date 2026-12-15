# Three independent test cycles

Run each cycle in a fresh copy of the same commit with a separate agent. Start in `dark-factory/`. Give each agent only its inputs and access. Record the commit, agent and model if used, UTC time, commands, exit codes, failed cases, evidence links and verdict. Mark steps that were skipped or blocked explicitly. Keep credentials, raw inputs and local paths out of shared artifacts.

## 1. Onboarding and approvals

**Owner** · A teammate or agent with no prior context, tokens, Node installation or model login. Extract only the factory and use Python 3.11+.

```sh
python factory.py --help
python -m unittest discover -s tests -v
python factory.py jira tests/story.json
```

**Pass** · All commands exit zero. The local Jira preview contains AC-01 and AC-02. The dispatcher test checks the actual prompt and event log for every role. It limits each role plus skill bundle to under 5,000 characters before project data. The [offline tests](test_factory.py) demonstrate separate approval stops, file boundaries, context and call limits, independent reviews and bounded repairs. Confirm the checkout stays clean. Save the test summary and redacted preview. Stop if anything requires credentials or publishes data.

The [fixture worker](fixture_worker.py) simulates model and check responses. Its XML cannot serve as application evidence.

## 2. Delivery and recovery

**Owner** · A separate delivery agent in a disposable checkout of [PR #4](https://github.com/maksym-dragomirov/ht-v2-docs/pull/4), which includes the app and harness. Run the [demo checks](https://github.com/maksym-dragomirov/ht-v2-docs/blob/codex/factory-verification/dark-factory/demo/README.md) first. Require all nine commands to pass and inspect the four cases in JUnit and Playwright. Manually try a second recovery sequence, such as 5 → 4 → 5. Expect decline, accept, decline without changing availability.

**Optional model run** · With an authorized quota, Chromium and a signed-in Claude CLI, run `python tests/live_rehearsal.py` from the factory root. The [harness](https://github.com/maksym-dragomirov/ht-v2-docs/blob/codex/factory-verification/dark-factory/tests/live_rehearsal.py) introduces a strict comparison so a group of four fails AC-01. It uses the [economy profile](../orchestrator/economy.yaml) and compares all assigned files to the trusted fixture before executing changes.

**Pass** · Observe the initial failure, only `app/rule.mjs` edited, all checks green and two independent reviewer passes. Save the clean demo's report separately from the model receipt at `.delivery/flow-*/trial.json`. The temporary model workspace is discarded. Stop on unexpected writes, exhausted repairs, missing proof or a blocked review. Never relax the guard. This tests a bounded repair.

## 3. Integrations and publication

**Owner** · An independent integration agent. First run the offline suite from cycle 1. Inspect the Confluence overwrite refusal, Jira create/readback/reuse, uncertain-write stop and GitHub artifact and revision checks in [test_factory.py](test_factory.py).

**Optional live sandbox** · Follow the [connector guide](../integrations/README.md) only with explicit authorization for the destination and content. Import one versioned page into a fresh path, verify its ID and version, redact the brief and obtain written Gates A and B. Use an approved, unblocked real test project story. Synthetic rehearsal results cannot be published.

**Pass** · Two authorized Jira syncs return one key. After clean verification and independent reviews, two authorized draft requests return one PR with the correct local and remote SHA and evidence hashes. Retain the page revision, issue key, draft URL and hashes. Stop on ambiguity, duplicate matches or a timeout. Reconcile manually before retrying. Leave merging and deployment to the team.
