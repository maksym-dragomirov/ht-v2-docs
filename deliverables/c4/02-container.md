# C4 level 2: Containers

Status: DRAFT, part of the Technical Solution Overview (Gate B not approved; Gate A not recorded). Decisions: ADR-0001, ADR-0004, ADR-0005, ADR-0007. "Container" is used in the C4 sense: these are in-process modules and one database file inside a single deployable image, not separate Docker containers.

```mermaid
C4Container
  title Starter Kit Studio - Containers

  Person(staff, "Staff roles", "Content editor, setup technician, quality reviewer, language reviewer, hall lead, Elf People analyst")
  System_Ext(hollow, "The Hollow export", "Read-only page texts and index. Synthetic sample in the hackathon")
  System_Ext(hrfiles, "Elf People aggregate files", "Hall-level figures only")
  System_Ext(llm, "Language model provider", "Hackathon only. Synthetic text only")
  System_Ext(printer, "Hall office printer", "A5 cards and A4 sheet")

  System_Boundary(studio, "Starter Kit Studio - one container image inside the data centre") {
    Container(web, "Web App", "Python, FastAPI, Jinja2, HTMX", "Screens per role. Role checks with a labelled demo role switcher in the hackathon. Review with sources. Print preview. Mode banner LIVE, REPLAY or OFF")
    Container(core, "Pipeline Core", "Python package, in process", "Ingest, reconcile, draft orchestration, validators, verification state machine")
    Container(gateway, "LLM Gateway", "Python module, in process", "The only egress. Policy guard, tiering, retries, circuit breaker, modes off and replay and sandbox-synthetic, audit")
    Container(render, "Print Renderer", "Jinja2 and print CSS", "A5 cards and A4 sheet. The same HTML for preview and for paper")
    Container(importer, "Aggregate Importer", "Python command line", "Reads hall-level files. Suppresses cells below 5. Rejects row-level files")
    ContainerDb(db, "Studio DB", "SQLite in WAL mode", "Sources, claims, cards, verifications, audit events, hall aggregates. No elf data")
    Container(evalh, "Evaluation Harness", "pytest, Hypothesis, Playwright", "Golden set, safety, injection, fault injection, end to end. Uses a fake and a replay provider. Runs in CI and before release")
  }

  Rel(staff, web, "Uses", "HTTPS inside the network")
  Rel(web, core, "Calls", "Function calls")
  Rel(web, render, "Requests print view", "Function calls")
  Rel(core, gateway, "Extract, draft, translate requests", "Typed requests with JSON schema")
  Rel(gateway, llm, "Synthetic text only", "HTTPS")
  Rel(core, db, "Reads and writes", "SQL")
  Rel(render, db, "Reads verified card versions", "SQL")
  Rel(importer, db, "Writes hall aggregates", "SQL")
  Rel(hollow, core, "Page texts and index", "File import")
  Rel(hrfiles, importer, "Hall-level files", "CSV")
  Rel(web, printer, "Print job", "Browser print")
  Rel(evalh, core, "Runs golden cases", "pytest")
  Rel(evalh, gateway, "Injects faults with a fake provider", "pytest")

  UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```

## Container responsibilities and boundaries

| Container | Responsibility | Must not |
|---|---|---|
| Web App | Role-based screens, side-by-side conflict view, review with per-line sources, print preview | Call a model directly; store a person's identity |
| Pipeline Core | All domain rules: ingest, reconcile, safety floor, grounding validator, state machine | Publish without a verification record |
| LLM Gateway | Single egress; provenance check, PII scan, JSON-schema I/O, tiers, retries, breaker, modes off, replay and sandbox-synthetic, audit | Allow a mode that sends real text to an external provider; present a replayed response as live |
| Print Renderer | Paper layout, valid-until and role printed large | Call the model or the network |
| Aggregate Importer | Import hall-level files with suppression | Accept elf identifiers or free text |
| Studio DB | Persistence of the allowed entities only | Hold any column on the ADR-0004 deny-list; store a time of day or a duration against a role |
| Evaluation Harness | Prove the AI failure scenarios and the data rules on every change | Share state with production data |

## Deployment view (target)

One container image, run inside the NPE data centre, internal network only, no inbound exposure, running beside and touching none of the frozen systems (ADR-0007). Hosting owner and support arrangement in writing before any pilot (Q-01). For the hackathon: the pod's machines or the provided environment.
