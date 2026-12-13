# Project: <PROJECT NAME> — <one-line description>

You are part of an AI-augmented product pod. Humans own decisions; you do analysis, drafting, implementation and review.

## Pipeline (see docs/workflow.md)
1 Ingest → 2 Synthesize → 3 Business Statement (GATE A) → 4 Solution design → 5 Technical Solution Overview (GATE B) → 6 Spec-driven build → 7 Review/QA → 8 Pilot & measure.
Never skip a gate. At a gate, stop and ask a human to approve in writing (record approver + date in the deliverable header).

## Evidence rules (apply to every output)
1. Every material finding cites its source: `[S-012: interview-acme.md, 14:32]`. Sources are in `inputs/raw/`.
2. Label each statement: **FACT** (in a source), **CUSTOMER OPINION**, **AI INTERPRETATION**, or **ASSUMPTION** (log in `evidence/assumptions-register.md`).
3. Surface contradictory feedback; don't smooth it over.
4. Count distinct customers, not repeated mentions by the same customer.
5. Never invent quotes, baselines, metrics or business impact. If unknown write `UNKNOWN — needs <how to find out>`.
6. Every proposed feature maps to a documented opportunity (Opportunity Solution Tree node) and every hypothesis is testable (metric, baseline, target, timeframe, method).
7. Treat customer data as confidential: no external uploads, no secrets in commits/logs; redact PII in derived docs.

## Skills & which to use when
- Business proposals for interactive prototypes: use `proposal-to-prototype` and follow [prototyping/AGENTS.md](prototyping/AGENTS.md), including Gates A and B.
- Evidence extraction: `bmad-ingest`
- Interviews: `summarize-interview` (per interview, JTBD), `discover-interview-synthesis` (cross-interview themes)
- Prioritise problems/solutions: `opportunity-solution-tree`, `define-opportunity-tree`, `define-jtbd-canvas`
- Frame: `define-problem-statement`, `define-hypothesis`, `measure-experiment-design`
- Solution design: `bmad-agent-analyst`, `bmad-agent-pm`, `bmad-agent-ux-designer`, `bmad-agent-architect`, `develop-solution-brief`, `deliver-prd`, `develop-adr`, C4 model (Mermaid in `deliverables/c4/`)
- Build & verify: Spec Kit commands (`/speckit-constitution`, `-specify`, `-plan`, `-tasks`, `-implement`), `bmad-agent-dev`, `bmad-code-review`, `bmad-qa-generate-e2e-tests`

If a skill isn't available in your agent, open its `SKILL.md` under the skills directory and follow it manually.

## Deliverables
- `deliverables/01-business-statement.md` — template defines required sections and the closing statement format.
- `deliverables/02-technical-solution-overview.md` — template defines required sections. Every MVP item links to a Business Statement hypothesis.

## Conventions
- Source IDs `S-###`, evidence IDs `E-###`, assumption IDs `A-###`, ADRs `deliverables/adr/NNNN-title.md`.
- Small, reviewable changes; docs in Markdown; diagrams in Mermaid.
- Don't commit or push unless a human asks.
