# Workflow and gates

| Stage | Skill / agent | Output | Gate |
|---|---|---|---|
| 1 Ingest | `bmad-ingest` | `evidence/evidence-register.md` (S-/E- IDs, source refs) | — |
| 2 Synthesize | `summarize-interview` → `discover-interview-synthesis` → `define-jtbd-canvas` → `opportunity-solution-tree` | `discovery/*` | — |
| 3 Business definition | `define-problem-statement` → `define-hypothesis` → `measure-experiment-design` | `deliverables/01-business-statement.md` | **GATE A** — PM and a customer-facing human approve evidence & hypothesis |
| 4 Solution design | `bmad-agent-analyst` / `-pm` / `-ux-designer` / `-architect`, `develop-solution-brief`, `deliver-prd`, `develop-adr`, C4 | `deliverables/02-technical-solution-overview.md`, ADRs, C4 | **GATE B** — Tech lead + PM approve scope & architecture |
| 5 Build | Spec Kit `/speckit-*`, `bmad-agent-dev` | `specs/*`, code | PR review |
| 6 Verify | `bmad-code-review`, `bmad-qa-generate-e2e-tests` (independent reviewer, separate context) | tests, review notes | QA release gate |
| 7 Pilot & measure | `measure-experiment-design` | results vs success metrics | Product decision |

## Who does what

| Pod role | AI | Human |
|---|---|---|
| Product Manager | Research synthesis, hypotheses, requirements | Business priorities, customer validation |
| Designer | Journey maps, prototypes, UX alternatives | Customer experience and usability decisions |
| Tech Lead | Architecture alternatives, technical analysis | Architecture approval, accountability |
| Engineer | Implementation, refactoring, documentation | Code quality, integration |
| QA | Test generation, edge cases, regression analysis | Release readiness, quality approval |

## Reusable workflows
1. **Customer Intelligence** — raw documents → structured, traceable evidence (stages 1–2).
2. **Business Definition** — evidence → Business Statement (stage 3).
3. **Technical Solution & Delivery** — approved Business Statement → Technical Solution Overview → implementation-ready backlog (stages 4–5).
