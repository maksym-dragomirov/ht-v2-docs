# C4 level 3: Components of the Pipeline Core (main pipeline)

Status: DRAFT, part of the Technical Solution Overview (Gate B not approved; Gate A not recorded). Decisions: ADR-0002, ADR-0003, ADR-0004, ADR-0005, ADR-0008. The pipeline runs from source pages to a verified, printable card.

```mermaid
C4Component
  title Pipeline Core - main pipeline components

  Container(web, "Web App", "FastAPI, Jinja2", "Screens per role")
  Container(gateway, "LLM Gateway", "Python module", "Only egress, policy guard, off and replay modes")
  ContainerDb(db, "Studio DB", "SQLite", "Sources, cards, verifications, audit")
  Container(render, "Print Renderer", "Jinja2, print CSS", "Paper layout")

  Container_Boundary(core, "Pipeline Core") {
    Component(ingest, "Ingestor", "Python", "Loads page texts and index. Tags provenance. Replaces person names with a role placeholder")
    Component(norm, "Topic Normaliser", "Python rules", "Strips Copy of, DRAFT, v2 and similar. Groups pages by topic")
    Component(scorer, "Stale and Owner Scorer", "Python rules", "Owner status, last edited, do not use markers. Hints only, never a decision")
    Component(inj, "Injection Scanner", "Python rules", "Flags instruction-like text inside sources. Quarantines the page. Never executes it")
    Component(extract, "Claim Extractor", "Tier S via gateway", "One claim per instruction with a verbatim span. Rule-based fallback")
    Component(conflict, "Conflict Detector", "Python rules", "Opens a conflict when rules or model claims disagree. A model can only add conflicts. Abstains from drafting")
    Component(safety, "Safety Classifier", "Rules and Tier S", "Keyword floor overrides the model. Default is not a lookup")
    Component(draft, "Card Drafter", "Tier M via gateway", "Drafts only from the source the owner chose")
    Component(ground, "Grounding Validator", "Python, deterministic", "Spans verbatim. Numbers, codes, dates and content words from cited spans. Negation, step order and qualifiers kept. No links")
    Component(pii, "PII and Name Filter", "Python rules", "Blocks names and identifiers in prompts and outputs")
    Component(trans, "Translation Drafter", "Tier M via gateway", "Fixed safety glossary. Language identification check. Draft state only")
    Component(flow, "Verification Workflow", "State machine", "Role checks. Classify before draft. Quality review per safety list version. Valid-until date. No publish without records")
    Component(audit, "Audit Logger", "Python", "Role, action, model tier, prompt version, input hash")
  }

  Rel(web, flow, "Actions by role", "Function calls")
  Rel(ingest, db, "Stores sources", "SQL")
  Rel(ingest, norm, "Pages")
  Rel(norm, scorer, "Topic groups")
  Rel(scorer, inj, "Pages with hints")
  Rel(inj, extract, "Clean pages only")
  Rel(extract, gateway, "Extraction requests", "JSON schema")
  Rel(extract, conflict, "Claims")
  Rel(conflict, flow, "Conflict item or single source")
  Rel(flow, safety, "Items to classify")
  Rel(flow, draft, "Chosen source")
  Rel(draft, gateway, "Draft request", "JSON schema")
  Rel(draft, pii, "Draft text")
  Rel(pii, ground, "Filtered draft")
  Rel(ground, flow, "Pass or reject")
  Rel(flow, trans, "Verified original, language request")
  Rel(trans, gateway, "Translation request", "JSON schema")
  Rel(flow, db, "Card versions and verifications", "SQL")
  Rel(flow, audit, "Every action")
  Rel(gateway, audit, "Every model call")
  Rel(audit, db, "Audit events", "SQL")
  Rel(render, db, "Reads Verified or Published versions", "SQL")

  UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```

## Pipeline in words

1. **Ingest and normalise.** Pages become one topic group (for example "log a reject"). Names in text become `[person]`.
2. **Hints.** The scorer marks stale and ownerless pages and "do not use" markers. The injection scanner quarantines pages whose text tries to instruct the system. These are hints for people, never an automatic choice of source.
3. **Extract and detect.** Claims are extracted with verbatim spans. If claims within a topic are incompatible, a conflict item opens and the pipeline abstains.
4. **Human decision.** The owner role picks the source of truth or writes a note, and confirms the safety class. Only lookups continue.
5. **Draft and validate.** The drafter writes from the chosen span only. The PII filter and the grounding validator run; a failing draft is rejected, not shown.
6. **Verify and publish.** The owner verifies each line against its span; the state machine records role, date and valid-until; the renderer prints only Verified or Published versions.

## Component to requirement map

| Component | MVP item (see main document) | Failure scenario covered |
|---|---|---|
| Ingestor, PII and Name Filter | MVP-01 | F8 name reproduced |
| Topic Normaliser, Stale and Owner Scorer | MVP-01 | F2 stale, F6 missing owner |
| Injection Scanner | MVP-01 | F5 prompt injection |
| Claim Extractor, Conflict Detector | MVP-02 | F3 contradictory |
| Safety Classifier | MVP-03 | F10 misclassified safety |
| Card Drafter, Grounding Validator | MVP-04 | F1 hallucination |
| Verification Workflow | MVP-05 | F6, F9 hall stops reviewing |
| Translation Drafter | MVP-07 | F4 wrong language |
| LLM Gateway, Audit Logger | MVP-08 | F7 outage, F11 egress, F12 model drift |
