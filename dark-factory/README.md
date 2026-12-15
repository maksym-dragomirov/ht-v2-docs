# Dark Factory

Turn a redacted brief into one reviewed full-stack feature. A Python CLI runs separate model calls for analysis, architecture, tests, implementation and independent review. The target application supplies its language, framework and trusted check commands.

[Run a feature](orchestrator/workflow.md) · [Configure quality gates](quality-gates/contract.md) · [Connect Confluence, Jira and GitHub](integrations/README.md) · [Testing cycles](tests/README.md)

[Stack adapters](orchestrator/adapter.md) · [Story budgets](orchestrator/budgets.md) · [Review policy](orchestrator/review.md) · [Repair and resume](orchestrator/recovery.md)

## Try it offline

Copy just `dark-factory/` to your project, or run the CLI by absolute path. From this directory use Python 3.11+ with no third-party packages, model login or network access.

```sh
python factory.py --help
python -m unittest discover -s tests -v
python factory.py jira tests/story.json
```

The last command previews a synthetic test fixture locally. The [companion PR](https://github.com/maksym-dragomirov/ht-v2-docs/pull/4) contains the separate shuttle app, Docker example, Playwright evidence and optional live rehearsal.

## Who does what

```mermaid
flowchart TD
    A[Redacted brief] --> B[Analyst] --> C{Human Gate A}
    C -->|Approved| D[Architect] --> E{Human Gate B}
    E -->|Approved| F[Spec, tasks and story]
    F --> G[QA] --> H[Backend] --> I[Frontend] --> J[Nine checks]
    J -->|Pass| K[Independent security and code reviews]
    J -->|Fail| L{Repairs left?}
    K -->|Repair| L
    L -->|Yes| M[Assigned builders] --> J
    L -->|No| N[Stop for human review]
    K -->|Blocked| N
    K -->|Both pass| O[Evidence and draft for review]
```

The [dispatcher](orchestrator/dispatch.py) loads one role and only its assigned skills. Each call records role, model, skills and prompt size in `events.jsonl`. Role instructions cannot grant write permissions, raise budgets or publish work.

| Agent | Skills loaded | Handoff |
|---|---|---|
| [Business analyst](agents/business-analyst.md) | [Requirements to spec](skills/requirements-to-spec/SKILL.md) | Evidence, hypothesis and case definitions |
| [Architect](agents/architect.md) | [Architecture](skills/architecture/SKILL.md), [design patterns and anti-patterns](skills/design-patterns/SKILL.md) | Gate B decision and interfaces |
| [QA engineer](agents/qa-engineer.md) | [Test design](skills/generate-tests/SKILL.md), [Playwright](skills/playwright/SKILL.md) | Independent unit, API, UI and security tests |
| [Backend engineer](agents/backend-engineer.md) | [Implementation](skills/implement-story/SKILL.md), [coding practices](skills/coding-practices/SKILL.md), [patterns](skills/design-patterns/SKILL.md) | Server behavior and service contract |
| [Frontend engineer](agents/frontend-engineer.md) | [Implementation](skills/implement-story/SKILL.md), [coding practices](skills/coding-practices/SKILL.md), [patterns](skills/design-patterns/SKILL.md) | Accessible UI, errors and recovery |
| [Security reviewer](agents/security-reviewer.md) | [Verification](skills/verify-feature/SKILL.md), [secure design](skills/secure-design/SKILL.md) | Access and disclosure decision |
| [Code reviewer](agents/code-reviewer.md) | [Verification](skills/verify-feature/SKILL.md), [coding practices](skills/coding-practices/SKILL.md), [patterns](skills/design-patterns/SKILL.md) | Behavior and maintainability decision |

Two additional skills guide the authorized publisher through [Jira](skills/spec-to-jira/SKILL.md) and [PR preparation and demo](skills/create-pr/SKILL.md). Their commands run explicitly outside the model loop. This directory uses its own dispatcher and needs no host-specific agent registration.

## Operating limits

Use [model routing](orchestrator/model-routing.yaml) or the [economy profile](orchestrator/economy.yaml). The coordinator limits each invocation to the configured context and call budget and at most two repairs. Application checks execute code. Use an isolated environment, review generated changes, and keep production credentials out of reach. Read the [evidence policy](quality-gates/README.md) before publishing. Human reviewers own approvals, merge and deployment.
