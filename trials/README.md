# Factory handoff for a new session

Check out **codex/factory-trials**. It includes the factory from [#3](https://github.com/maksym-dragomirov/ht-v2-docs/pull/3), [#8](https://github.com/maksym-dragomirov/ht-v2-docs/pull/8), [#9](https://github.com/maksym-dragomirov/ht-v2-docs/pull/9) and [#10](https://github.com/maksym-dragomirov/ht-v2-docs/pull/10). Only this PR adds the trial applications and their evidence. Copy just [dark-factory](../dark-factory/README.md) to use the kit elsewhere.

## Paste into a new session

> Work from codex/factory-trials in a fresh checkout. Read trials/README.md, dark-factory/AGENTS.md and dark-factory/orchestrator/workflow.md. Run the offline suite and verify the evidence first. For my next synthetic challenge, keep baseline files untouched, isolate the application, freeze acceptance tests outside model control and report calls, token usage, operator interventions, proof hashes and every failed attempt. Use the economy profile unless I ask otherwise. Keep all runs local unless I explicitly request publication. Do not merge or deploy.

## Start here

Use Git and Python 3.11+ at repository root. No model quota, Node or network is needed for these three commands.

```sh
python -B -m unittest discover -s dark-factory/tests
python -B trials/failures/benchmark.py
python -B trials/verify.py
```

The first command exercises factory policy, approval, checkpoint and connector tests. The [fault benchmark](failures/README.md) injects seven scripted scenarios. The third checks the three recorded result sets and the reviewer challenge. It verifies recorded counters and JUnit coverage, without executing application code.

## Choose a different test

| Goal | How to run | What to measure |
|---|---|---|
| Inspect or extend the finished quote app | [Print Desk instructions](blind/README.md) | Compare independent oracle outcomes with the generated tests |
| Re-run a clean three-story build | `python trials/clean.py --live --name repeat1` | Starts at the empty feature scaffold. Stops on the first failure. Never reuse a previous name |
| Exercise the two reviewers | `cd trials` then `python calibration.py --live` | Both reviewers should spot the seeded ownership mistake despite a weak passing assertion |
| Try a different stack or domain | Use [init and adapter conventions](../dark-factory/orchestrator/adapter.md) in a separate disposable application | Measure how much wiring the adapter supplies and how often the operator intervenes |
| Add recovery challenges | Extend a copy of [the scripted benchmark](failures/benchmark.py) and its model and check doubles | Include a blocked result when safe repair is impossible |
| Compare the original todo stories | [Recreate Daymark](#recreate-daymark) | Use the frozen tests as an independent regression suite |

Live commands require a signed-in Claude CLI and consume quota. Application runs need Node 24.2+, npm, Chromium installed for the pinned Playwright version, registry access for the audit, and free loopback ports 43283 and 43284. From `trials/blind`, run `npm ci --ignore-scripts --no-audit` and `npx playwright install chromium` first. Use an isolated environment with no production credentials. Generated application and test code executes locally. Provider isolation does not sandbox test commands.

A named run stores its files in `trials/.delivery/<name>`. Inspect its own `.delivery/flow-*/pr.md`, `events.jsonl`, reports and checkpoints. Inspect per-story costs from that app directory using the [usage command](../dark-factory/orchestrator/budgets.md). Use [resume](../dark-factory/orchestrator/recovery.md) on interruptions, preserving the ledger. Any manual change to code, configuration, budgets or routing counts as an intervention. A rerun with a fresh budget is a separate experiment.

## Recreate Daymark

Use a fresh checkout with the full history for [#5](https://github.com/maksym-dragomirov/ht-v2-docs/pull/5), [#6](https://github.com/maksym-dragomirov/ht-v2-docs/pull/6) and [#7](https://github.com/maksym-dragomirov/ht-v2-docs/pull/7). Fetch the original branch if the commit objects are absent. Run these commands from repository root.

```sh
git fetch origin codex/todo-focus
mkdir trials/daymark
cd trials/daymark
python ../replay.py capture --recorded
npm ci --ignore-scripts --no-audit
npx playwright install chromium
python ../holdout.py capture
python ../replay.py progress --recorded
python ../holdout.py progress
python ../replay.py focus --recorded
python ../holdout.py focus
python ../../dark-factory/quality-gates/run.py verify stories/focus/story.json checks.json
```

The [holdout](holdout.md) loads the original tests from immutable Git objects and compares test names as well as counts. The recorded modules and tests are under [replayed](replayed/). For a new live run omit `--recorded` and before each holdout run `python ../plan.py capture` followed by `python ../../dark-factory/factory.py run stories/capture/flow.json --rehearsal --routing ../replay-routing.json`, substituting the current stage for capture. Advance only after both verification and holdout pass. The original interface contracts, shared server, shell and CSS are supplied. This measures feature generation and integration into a known application.

## Results and limitations

| Synthetic trial | Haiku calls | Reported output | Unit | API | UI | Security | Independent checks |
|---|---:|---:|---:|---:|---:|---:|---|
| Original Daymark | 27 | 212,198 | 27 | 11 | 11 | 13 | Reference from #5–#7 |
| [Daymark replay](results/daymark.json) | 33 | 137,050 | 20 | 8 | 13 | 13 | Original tests passed at 27, 43 and 62 cumulatively |
| [Print Desk initial](results/blind.json) | 28 | 78,613 | 16 | 10 | 5 | 30 | 28 HTTP and 9 browser checks |
| [Print Desk clean repeat](results/fresh.json) | 27 | 72,022 | 10 | 8 | 5 | 29 | 28 HTTP and 9 browser checks |

All nine gates and both reviewers passed on the final state of each recorded story. Daymark covered 12 cases and 28 required case/suite pairs. Each Print Desk run covered six cases and 12 pairs. Totals in the table are cumulative within each project. Avoid adding overlapping suites. [Redacted JUnit and Playwright evidence](results/) includes [Daymark mobile](results/daymark-AC-24.png), [Print Desk](results/blind-AC-31.png) and the [clean repeat](results/fresh-AC-31.png).

**Efficiency.** Daymark output fell 35.4%. This misses both targets of 127,000 output tokens and 24 calls. Code and security review together fell from 137,696 to 52,315 output tokens. QA rose from 51,829 to 67,515, including one rejected 20,193-token response. Usage includes planning, repairs and stopped attempts in the same workspace. It excludes Codex, two independent Sonnet assessments and the separate [two-call Haiku calibration](results/calibration.json). Provider cost fields are estimates. Model output counts alone cannot determine total cost.

**Interventions.** Capture exceeded its initial QA allowance and resumed with a higher benchmark profile. Progress and Focus needed ESLint declarations for the Node and browser globals used by tests. The Progress configuration error first consumed four misrouted builder calls. The factory now stops when lint identifies a locked QA file. Focus also exhausted its initial 12-call allowance before the second final reviewer. The replay profile allowed two more calls, keeping prior usage. The post-trial guard now checks both slots together. The original Print Desk run stopped when a model proposed rewriting a locked test. We changed QA repairs to append-only suffixes and resumed. The final clean repeat completed all three stories through a single command without operator edits or restarts. Two stories required automated coverage repairs.

**What this proves.** The clean repeat used prepared stories, known interfaces, generic harness code and an independent oracle held outside model context. It ran the adapter initializer, builders, gates, reviewers and targeted repairs. The analyst and architect drafted notes separately. They did not set the acceptance oracle. This is a bounded demonstration of autonomous delivery. Full L5 operation from arbitrary business input remains unproven. No live Jira write, hosted CI, customer approval, product deployment or production security claim is included.

**Independent review.** Sonnet flagged potential cross-run budget gaps. The normal CLI already shares a feature ledger. Legacy profiles now also inherit a cumulative call ceiling. Missing token counts stop token-budgeted calls. A single response can exceed its allowance. We kept optional coverage suggestions advisory and required mandatory gaps to block. Both Haiku reviewers independently detected the single seeded disclosure in [calibration](calibration.py). Sonnet found the Print Desk arithmetic consistent and noted that labels and error shapes are specified in the flows. Adding more below-threshold nonbinding examples would improve the oracle.

**Evidence scope.** The live runs were local synthetic rehearsals during development. Their reports describe modified checkouts. The final capacity guard has offline regression coverage. [score.py](score.py) validates local artifact hashes, removes absolute source paths and reporter streams from JUnit, and checks the exported screenshots against Playwright report hashes. Private run folders and noisy HTML reports stay local. The committed Print Desk implementation comes from the initial live trial. The clean repeat has separate evidence and is independently regenerable, with model-dependent results.
