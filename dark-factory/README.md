# Dark Factory · Hackathon edition

Turn a brief into a demoable, tested feature. One AI delivery lead loads six short guides as needed. People approve the business case, the design and the release. A local runner gathers proof for the reviewer.

**[Start here](hackathon-kit/README.md)** · [Skill](hackathon-kit/hackathon/SKILL.md) · [Research](hackathon-kit/research.md) · [Testing and reviewer matrix](RESULTS.md)

```mermaid
flowchart LR
  I[Business inputs] --> A{Gate A}
  A -->|PM + customer representative| T[Technical plan]
  T --> B{Gate B}
  B -->|Tech lead + PM| S[Spec and cases]
  S --> J[Local story or Jira]
  J --> F[Backend + frontend]
  F --> Q[QA + security]
  Q -->|Repair twice at most| F
  Q -->|Evidence| P[Draft PR]
  P --> H[Human review and demo]
```

## See what the judges see

| Working example | Traceability |
|---|---|
| ![Shuttle demo with a successful capacity check](hackathon-kit/sample-proof/ui-results/ui--AC-01-whole-group-fits/test-finished-1.png) | [Synthetic brief](hackathon-kit/demo/brief.md) → [story and cases](hackathon-kit/demo/story.json) → [Jira draft](hackathon-kit/sample-proof/jira.md) → [PR and case matrix](hackathon-kit/sample-proof/pr.md) → [Playwright report](hackathon-kit/sample-proof/ui-html/index.html). Extract the whole folder to view the HTML with screenshots. |

To try your own project, copy `hackathon-kit/hackathon/` into the assistant's skills folder or point it at SKILL.md. Give it redacted inputs. Use the [starter prompt](hackathon-kit/README.md#start-with-your-own-idea) and [approval format](hackathon-kit/hackathon/references/contract.md#recorded-approvals-for-real-stories). The demo uses Node, the proof collector uses Python and your application uses your team's stack.

## Run locally

In this repository run `cd dark-factory` first. The commands below use the factory directory as their working directory.

With Node 24, Python 3.11+ and npm installed, run the following in a terminal. The test command starts and stops the application. Start the server yourself only after testing.

```sh
cd hackathon-kit/demo
npm ci --ignore-scripts --no-audit
npx playwright install chromium
python ../hackathon/run.py verify story.json checks.json
npm start
```

Open [the live demo](http://127.0.0.1:43179). Enter 4, then 5, then 2. Compare the retry to AC-02. Stop with Ctrl+C. The demo has no persistent state. Use [the two-minute presentation guide](hackathon-kit/hackathon/references/present.md).

## Optional Docker rehearsal

Use a Linux container engine from the factory directory. The build downloads Node packages and Chromium and runs the runner's regression tests. The default container command runs the nine demo checks. The advisory check needs network access. The build context excludes customer inputs and Git history. Use the container with this trusted sample only. See [Playwright's Docker guidance](https://playwright.dev/docs/docker).

```sh
docker build -t hackathon-factory:local .
docker run --init --shm-size=1g --name factory-check hackathon-factory:local
docker cp factory-check:/opt/kit/demo/.delivery/. ./proof
docker rm factory-check
```

Inspect the exit status of the test container and open the newest `proof/<run>/pr.md`. A failed run can still leave diagnostic files. The container lacks Git metadata, so its output is local rehearsal evidence. For an interactive demo use a separate invocation.

```sh
docker run --rm --init -e DEMO_CONTAINER=1 -p 127.0.0.1:43179:43179 hackathon-factory:local node app/server.mjs
```

## Boundaries

| Automated | Assistant and team |
|---|---|
| Validate story fields, approval records for real stories and document hashes | Confirm actual written consent, scope, user evidence and complete business case coverage |
| Run nine checks, parse fresh JUnit, map passing cases, require browser HTML | Select meaningful assertions, real security scanners and independent scenarios |
| Prepare local Jira and PR Markdown | Configure the [Jira connector](hackathon-kit/hackathon/references/queue.md), authorize publication and verify remote links |
| Record Git revision when available | Require clean CI proof at the reviewed revision and human release approval |

Only the kit and its synthetic example belong on this branch. Use a separate app checkout for customer work. No shared API keys, real Jira projects or deployment credentials are included.
