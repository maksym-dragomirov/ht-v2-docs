# C4 diagrams

Mermaid diagrams for the Technical Solution Overview (`../02-technical-solution-overview.md`). **Status: DRAFT; Gate B is not approved and Gate A is not recorded.** Levels 1 and 2 must stay in sync with the main document; decisions are in `../adr/`.

| File | Level | Content |
|---|---|---|
| [01-context.md](01-context.md) | C4 level 1, System context | Who and what surrounds the Starter Kit Studio; the elf receives paper only |
| [02-container.md](02-container.md) | C4 level 2, Containers | Web App, Pipeline Core, LLM Gateway, Print Renderer, Aggregate Importer, Studio DB, Evaluation Harness |
| [03-component-pipeline.md](03-component-pipeline.md) | C4 level 3, Components | The main pipeline from source page to verified card |
| [04-sequence-main-journey.md](04-sequence-main-journey.md) | Dynamic | Main journey: conflicting sources to a printed bench card |
| [05-sequence-ai-failure-path.md](05-sequence-ai-failure-path.md) | Dynamic | AI failure path: injection, outage, hallucination, wrong language, missing owner |
| [06-card-lifecycle.md](06-card-lifecycle.md) | State | Card lifecycle and the rules the state machine enforces |

## Notes

- Syntax: `C4Context`, `C4Container` and `C4Component` are Mermaid's experimental C4 diagrams; the sequence and state diagrams use standard Mermaid. Quoted strings avoid parentheses, semicolons and ampersands on purpose. If a viewer cannot draw C4, the tables under each diagram carry the same information.
- Colours and layout are left to the renderer. Do not rely on colour to read a diagram.
- Terms: **role** means a role code (setup technician, quality reviewer, language reviewer, hall lead, content editor), never a person; **Tier S / Tier M** are model tiers in ADR-0006; **provenance** is the synthetic-data tag in ADR-0005.
- IDs: `MVP-##` and `F#` (failure scenarios) are defined in the main document; `Q-##` are its open technical questions.
