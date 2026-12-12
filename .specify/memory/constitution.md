# <PROJECT NAME> Constitution

## Core Principles

### I. Code Quality
Code is small, readable and reviewable. Changes ship as small, focused increments. Every change passes lint, formatting and type checks before review. Complexity must be justified in the plan; prefer the simplest design that satisfies the spec.

### II. Testing (NON-NEGOTIABLE)
Every acceptance criterion in a spec has at least one automated test that fails before implementation and passes after. Unit tests cover logic; integration or e2e tests cover each user-facing flow in the MVP. No task is "done" with failing or skipped tests. Test data is synthetic or anonymised, never real customer data.

### III. Evidence Traceability
Every spec links to a Business Statement hypothesis (`deliverables/01-business-statement.md`) and to a documented Opportunity Solution Tree node. A feature with no linked hypothesis is not built. Every hypothesis is testable: metric, baseline, target, timeframe, method. Unknown baselines are written as `UNKNOWN — needs <how to find out>`, never invented. Specs and plans cite sources (`S-###`, `E-###`) and label assumptions (`A-###`).

### IV. Security & Privacy of Customer Data
Customer data is confidential. No customer data in prompts to external services, commits, logs, fixtures or screenshots. No secrets in the repository; use environment variables or a secret manager. PII is redacted in all derived documents. Dependencies are reviewed before adoption; third-party skills and tools are treated as code.

### V. Human Gates
Humans own decisions. Work stops at GATE A (Business Statement) and GATE B (Technical Solution Overview) until a human approves in writing, recording approver and date. Significant technical decisions are recorded as ADRs in `deliverables/adr/`.

## Additional Constraints

- Canonical agent instructions live in `AGENTS.md`; this constitution must not contradict it.
- Tech stack is decided in the Technical Solution Overview (GATE B). Until then, do not pick a stack in specs.
- Documentation is Markdown; diagrams are Mermaid (C4 in `deliverables/c4/`).
- Do not commit or push unless a human asks.

## Development Workflow

1. Spec (`/speckit-specify`) → Plan (`/speckit-plan`) → Tasks (`/speckit-tasks`) → Implement (`/speckit-implement`).
2. Each plan includes a Constitution Check against the principles above.
3. Review by an independent context (`bmad-code-review`, `utility-pm-critic`) before a change is considered complete.
4. E2E tests are generated and run for each MVP flow (`bmad-qa-generate-e2e-tests`).

## Governance

This constitution supersedes other practices where they conflict. Amendments require a written rationale, human approval, and a version bump. All reviews verify compliance with the principles, and any deviation is justified in the plan's Complexity Tracking.

**Version**: 1.0.0 | **Ratified**: 2026-12-12 | **Last Amended**: 2026-12-12
