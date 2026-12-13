# Architecture Decision Records

One file per decision: `NNNN-title.md` (Nygard format: status, context, decision, consequences, alternatives; model-choice subsection where a model is chosen). Written with the `develop-adr` skill. Assumption IDs `A-001` to `A-050` are in `evidence/assumptions-register.md` (`A-037` to `A-050` were introduced by the Technical Solution Overview and registered with its independent review, `discovery/critique-technical-solution-overview.md`).

**All ADRs are `Proposed`: they become `Accepted` only when a human (Tech Lead and PM) approves Gate B. Gate A (Business Statement) is also not yet recorded as approved.**

| ADR | Decision | Hypotheses | Key assumptions |
|---|---|---|---|
| [0001](0001-paper-first-output-staff-only-app.md) | Paper-first output; the app is a staff-only authoring tool, no elf-facing screen | H-01, H-02 | A-007, A-012, A-028, A-040, A-050 |
| [0002](0002-ai-inside-the-pod-human-in-the-loop.md) | AI drafts and checks inside the pod; a human decides; never elf-facing, never decides safety-critical content | H-06, H-02 | A-019, A-022, A-028, A-038, A-049 |
| [0003](0003-grounded-drafting-and-verified-owner-gate.md) | Grounded drafting with citations, abstain on conflict, verified-owner gate before print | H-02, H-03, H-06 | A-003, A-013, A-022, A-034, A-042 to A-044, A-048, A-049 |
| [0004](0004-hall-level-aggregates-no-individual-data.md) | Hall-level aggregates only; no individual data; role-only sign-off records | H-04, H-03 | A-014, A-020, A-021, A-036, A-043, A-047 |
| [0005](0005-llm-gateway-data-boundary-and-model-off-fallback.md) | One LLM gateway that enforces the data boundary; model-off fallback always works; labelled `replay` mode for CI and the demo backup | H-06 | A-019, A-037, A-038 |
| [0006](0006-model-tiering-and-cost-envelope.md) | Tier models by task (deterministic, small, mid, offline large) behind configuration | H-06 | A-015, A-019, A-041 |
| [0007](0007-technology-stack-and-hosting.md) | Python, FastAPI, SQLite, server-rendered HTML with print CSS, inside the data centre | H-02, H-03, H-06 | A-015, A-039, A-040, A-047 |
| [0008](0008-visual-first-sheet-and-reviewed-translation.md) | Visual-first sheets; machine translation only as a draft for a language-and-station reviewer; no per-elf language record | H-01, H-06 | A-005, A-011, A-034 |

## Conventions

- Status values: Proposed, Accepted, Deprecated, Superseded by ADR-NNNN. Change status in the file and in this table.
- Labels as in `AGENTS.md`: FACT, CUSTOMER OPINION, AI INTERPRETATION, ASSUMPTION; unknowns are written `UNKNOWN — needs <how to find out>`.
- A new ADR is needed to add any run mode that sends real data to an external model (see ADR-0005).
