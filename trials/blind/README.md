# Print Desk • blind rehearsal

This is a synthetic delivery benchmark. [The brief](brief.md) and its three prepared stories specify new pricing behaviour. A small Node 24.2+ loopback harness is supplied, along with the project configuration. The harness registers each backend and form pair without editing a central route table. Pricing, field definitions and story tests belong to the builders.

| Order | Story | Demo | Independent HTTP / browser checks |
|---|---|---|---|
| 1 | [Page charge](stories/pages/story.json) | [/pages](http://127.0.0.1:43284/pages) | 11 / 2 |
| 2 | [Binding](stories/binding/story.json) | [/binding](http://127.0.0.1:43284/binding) | 7 / 2 |
| 3 | [Member discount](stories/discount/story.json) | [/discount](http://127.0.0.1:43284/discount) | 10 / 5 |

## Inspect the delivered app

The checked-in modules and tests come from the first Haiku rehearsal. For a local review run these commands from this folder. The oracle starts and stops its own server. Stop the demo before running the verifier.

```sh
npm ci --ignore-scripts --no-audit
npx playwright install chromium
node oracle.mjs discount
python ../../dark-factory/quality-gates/run.py verify stories/discount/story.json checks.json
npm start
```

Open [the complete form](http://127.0.0.1:43284/discount). Enter 80, select Binding and Member, then request the quote. The expected total is $9.00. Change to 79 pages for $9.90. Form labels, response shapes and paths appear in the story flow contracts. The oracle independently defines its expected values.

## Repeat the experiment

From the repository root run `python trials/clean.py --live` for the one-command repeat. A new named run with `--name another` starts a separate experiment and budget. The driver copies only the harness, story inputs and checks, generates short draft notes, initializes each contract and runs verification and the oracle in order. It stops on the first failure. The following manual commands are for an isolated, scaffold-only copy.


From this directory use Python 3.11+, Node 24.2+ and npm in a disposable checkout. Run generated code without production access or credentials. Start with only `app/index.html`, `app/shell.mjs`, `app/server.mjs` in the app folder, no generated tests, and a fresh checkout for independent trials. Keep the same checkout and ledger for retries. Each run uses live Claude quota. Dependency auditing needs registry access.

```sh
npm ci --ignore-scripts --no-audit
npx playwright install chromium
python ../../dark-factory/factory.py run stories/pages/flow.json --rehearsal --routing ../../dark-factory/orchestrator/economy.yaml
node oracle.mjs pages
```

Repeat the last two commands with `binding` and then `discount`, advancing only after a pass. The later flows declare the previous story resolved. Verify that prerequisite independently before invoking each flow. Existing modules and tests remain in place. The factory checks are cumulative. Run `npm start` for the demo only and stop it before testing.

## Score independently

[The oracle](oracle.mjs) probes the running service with fixed expected cents, rejected payloads and rendered dollar totals at a 390px viewport. It checks every story through the named stage and exits nonzero on the first failure. It is intentionally outside model context, generated tests and reviewer input. Preserve the first failure and count any operator edit to a solution or test as an intervention. Report blocked runs alongside successful ones.

This tests delivery from prepared contracts in a shared harness. Planning, approval, blank-project scaffolding, publication and deployment are outside the measurement. The sample secret scan and ESLint rules are limited checks. Passing them does not establish production security.
