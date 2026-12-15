# Dark Factory

A portable delivery workflow for one full-stack story at a time. Seven role prompts run in separate model processes. A Python coordinator controls file ownership, approval checkpoints, verification, up to two repairs and a local PR draft. Publishing is explicit.

**[How to use it](orchestrator/workflow.md)** · **[Agent prompts](agents/)** · **[Skills](skills/)** · [Model routing](orchestrator/model-routing.yaml) · [Verification](quality-gates/README.md) · [Shuttle demo](demo/README.md)

```mermaid
flowchart TD
    C[Confluence snapshot or local brief] --> A[Business analyst]
    A --> GA{Human Gate A}
    GA -->|Approved| B[Architect]
    B --> GB{Human Gate B}
    GB -->|Approved| S[Story, spec, plan, tasks]
    S --> J[Local ticket or authorized Jira sync]
    J --> Q[QA writes tests]
    Q --> BE[Backend]
    BE --> FE[Frontend]
    FE --> V[Nine automated checks]
    V -->|Pass| R[Security reviewer and code reviewer]
    V -->|Failure| X{Budget remains?}
    R -->|Specific repair| X
    X -->|Yes| T[Assigned owner repairs the issue]
    T --> V
    X -->|No| H[Human review]
    R -->|Both pass| P[Hashed proof and PR draft]
    P --> H
```

## Try the workflow

Keep the entire `dark-factory/` directory together. Run these commands from that directory with Python 3.11+. No credentials, model or browser are needed for the offline tests.

```sh
python factory.py --help
python -m unittest discover -s tests -v
python factory.py jira demo/story.json
```

The offline suite includes a deterministic multi-process repair exercise with simulated checks and external services. The final command previews a Jira story without creating anything.

### Live five-agent rehearsal

Use Node 24, npm, Chromium and a signed-in Claude CLI. This optional exercise makes paid or quota-consuming Haiku calls on synthetic data. It installs the locked demo dependencies in a temporary folder, introduces an exact-capacity defect, checks for a failing unit test and delegates the repair. Before running generated code it requires the owned files to match the trusted fixture. It runs both reviewers and saves a short event record under `.delivery/`. Model output can vary.

```sh
cd demo
npm ci --ignore-scripts --no-audit
npx playwright install chromium
cd ..
python tests/live_rehearsal.py
```

### Use a real story

From a disposable app checkout, point the [coordinator](factory.py) at a redacted brief. Follow the [setup, approvals and command examples](orchestrator/workflow.md). Existing applications supply their own trusted commands and paths. Keep any credentials outside model context. Review application code and tests in isolation before trusting their execution.

| Component | Purpose |
|---|---|
| [AGENTS.md](AGENTS.md) and [CLAUDE.md](CLAUDE.md) | Host guidance for this directory |
| [orchestrator](orchestrator/) | Dispatch, model selection, call budgets, evidence and repair decisions |
| [agents](agents/) and [skills](skills/) | Seven role prompts and six reusable tasks. Only the assigned instructions are loaded. |
| [integrations](integrations/README.md) | Confluence import, Jira publication and GitHub draft creation |
| [quality-gates](quality-gates/README.md) | Verification policy and artifact integrity |
| [demo](demo/README.md) | Synthetic shuttle app, native unit tests, Playwright and optional CI example |
| [tests](tests/README.md) | Three test cycles, pass criteria and evidence to collect |

The CLI dispatches these files directly. Host-specific agent registration is optional. No background service, shared model history, scheduled task, real customer inputs or credential store is bundled.

## Demo and review

Follow the [brief](demo/brief.md) through [four acceptance cases](demo/story.json) and [nine checks](demo/checks.json). The [companion PR](https://github.com/maksym-dragomirov/ht-v2-docs/pull/4) holds the test reports and screenshots. Use the [two-minute demo outline](skills/create-pr/present.md) to show a failure, recovery and business outcome.

For a new feature, use the [feature templates](skills/requirements-to-spec/templates.md), [story and checks contract](quality-gates/contract.md) and [Jira handoff](skills/spec-to-jira/queue.md).

## Optional Docker rehearsal for the standalone verifier

Use a Linux container engine from the factory directory. The build downloads Node packages and Chromium and runs the runner's regression tests. The image omits model providers and publication adapters. The default container command runs the nine demo checks. The advisory check needs network access. The build context excludes customer inputs and Git history. Use the container with this trusted sample only. See [Playwright's Docker guidance](https://playwright.dev/docs/docker).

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


## Evidence and limits

The [research notes](docs/research.md) explain the automation level. The [test instructions](tests/README.md) describe what the current checks establish. Application language is independent of the Python coordinator. The example uses Node. The full-stack profile currently requires four test suites. A clean rehearsal does not establish production security, real-world business benefit or human identity.
