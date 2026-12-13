# Sequence: main user journey (source conflict to printed bench card)

Status: DRAFT, part of the Technical Solution Overview (Gate B not approved; Gate A not recorded). Journey: a content editor prepares the "How to log a reject" card for the Electronics hall from conflicting Hollow pages (sample conflict C1: HOL-90000, HOL-90001, HOL-01534, HOL-90002). In the demo the pod plays the owner role on synthetic data. Maps to MVP-01 to MVP-06 and MVP-08.

```mermaid
sequenceDiagram
  autonumber
  actor Editor as Content Editor
  actor Owner as Setup Technician role
  participant Web as Web App
  participant Core as Pipeline Core
  participant GW as LLM Gateway
  participant LLM as Model provider
  participant DB as Studio DB
  participant Print as Print Renderer
  actor Lead as Hall Lead
  actor Elf as Newcomer Elf

  Editor->>Web: Choose hall Electronics and topic Log a reject
  Web->>Core: Reconcile topic
  Core->>DB: Load pages in the normalised topic group
  DB-->>Core: Four pages, three without owner metadata
  Core->>Core: Redact names, scan for injection, score stale and owner hints
  Core->>GW: Extract claims from clean pages, Tier S
  GW->>GW: Check provenance is synthetic, scan prompt for PII
  GW->>LLM: Page spans as data with JSON schema
  LLM-->>GW: Claims with verbatim spans
  GW-->>Core: Validated claims
  Core->>Core: Detect three incompatible methods and abstain from drafting
  Core-->>Web: Conflict item with spans side by side and hints
  Web-->>Editor: Shows the conflict. No draft is offered
  Editor->>Owner: Asks the owner role to decide
  Owner->>Web: Pick one source as source of truth or type an own note
  Web->>Core: Record decision with role and date
  Core->>DB: Save source of truth decision
  Owner->>Web: Confirm safety class per item
  Core->>Core: Safety floor adds the fixed line Ask a qualified person for the reject decision
  Core->>GW: Draft card from the chosen span only, Tier M
  GW->>LLM: Chosen span as data with JSON schema
  LLM-->>GW: Draft lines each with a span reference
  GW-->>Core: Draft
  Core->>Core: Name filter and grounding validator pass
  Core-->>Web: Review screen with each line next to its source
  Owner->>Web: Tick each line and verify, valid-until set
  Web->>Core: Verify
  Core->>DB: Save verification with role, date, valid-until
  Core-->>Web: State is Verified
  Editor->>Web: Print preview of A5 card
  Web->>Print: Render verified version
  Print-->>Editor: Card with date, valid-until and role in large type
  Editor->>Lead: Printed card, hall laminates and hangs it
  Lead->>Elf: Elf reads the card at the bench. No account, no screen
  Note over Lead,Elf: Hall-level tally of repeat questions is kept by hand, no names
```

## Steps that must hold for the journey to count as working (demo checklist)

| Step | Observable result |
|---|---|
| 11 to 13 | Three contradictory sources are shown side by side; the system does not pick one |
| 15 to 17 | A person chooses; the choice is stored as a role and a date |
| 20 to 25 | A draft appears only after the choice, and every line shows its source |
| 26 to 32 | Print is available only after verification; the card shows valid-until |
| 33 to 34 | No model call, account or network access is needed once the card is printed |
