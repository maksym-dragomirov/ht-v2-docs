# Daymark regression holdout

Run **before** advancing to the next story. Each stage's server and client must match that story's schema. Stop other processes on loopback port 43283 first. The Daymark installation needs Node 24, its locked dependencies and Playwright Chromium. The Git checkout must include the baseline commit objects from [#5](https://github.com/maksym-dragomirov/ht-v2-docs/pull/5), [#6](https://github.com/maksym-dragomirov/ht-v2-docs/pull/6) and [#7](https://github.com/maksym-dragomirov/ht-v2-docs/pull/7) for the corresponding stages.

| Stage | Command from repository root | Unit | API | UI | Security |
|---|---|---:|---:|---:|---:|
| Capture | `python trials/holdout.py capture` | 11 | 7 | 3 | 6 |
| Progress | `python trials/holdout.py progress` | 18 | 9 | 7 | 9 |
| Focus | `python trials/holdout.py focus` | 27 | 11 | 11 | 13 |

The script copies the current `trials/daymark/app` files into a unique directory under `trials/daymark/.delivery`. It reads the pinned tests, Playwright configuration, strict reporter and expected test names directly from Git. It does not use regenerated tests. The printed folder retains the snapshot, summary with per-file hashes, logs, JUnit XML and Playwright reports locally. A missing, skipped, failed or unexpected test fails the run. Counts are cumulative across stories. Use a disposable environment without credentials because the snapshot runs executable code.
