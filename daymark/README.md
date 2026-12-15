# Daymark

A synthetic to-do app for exercising the [factory](../dark-factory/README.md). Run from this directory with Node 24, npm and Python 3.11+.

```sh
npm ci --ignore-scripts --no-audit
npx playwright install chromium
npm start
```

Open [Daymark](http://127.0.0.1:43283). Stop the server before running checks. Each browser session gets its own list. There is no login, database or sync. The server clears data after one idle hour or on restart. The demo caps each list at 100 tasks and accepts up to 256 sessions. Use synthetic data only.

## Run a story

Choose a folder in [stories](stories/). Each includes a brief, two draft notes, a local Jira-compatible story, scoped flow and model event logs. For example, from this directory run the following.

```sh
python ../dark-factory/factory.py jira stories/capture/story.json
python ../dark-factory/quality-gates/run.py verify stories/capture/story.json checks.json
```

The verifier runs every test while checking the chosen story's coverage. To include independent model reviews use the command below on a clean commit. This requires a signed-in Claude CLI and consumes quota.

```sh
python ../dark-factory/factory.py review stories/capture/flow.json --rehearsal --routing ../dark-factory/orchestrator/economy.yaml
```

Open the run's `pr.md` and `ui-html/index.html` under `.delivery/`. Logs and full reports remain local. The committed evidence is a sanitized subset. The sample secret and static checks illustrate wiring and do not establish production security.

## How the rehearsal works

The coordinator dispatched the analyst and architect for candidate notes, then the QA, backend and frontend roles for isolated feature files. Codex wrote the briefs, case mapping, app shell, HTTP routing, styling and runner configuration, inspected the proposed files and integrated them. Planning and building used the factory's Python role functions with staged outputs. The CLI runs verification and independent reviews on the resulting code. There is no human gate approval, Jira issue, release or production deployment in this synthetic exercise.
