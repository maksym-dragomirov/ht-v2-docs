# State diagram: card lifecycle

Status: DRAFT, part of the Technical Solution Overview (Gate B not approved; Gate A not recorded). The state machine is the code-level enforcement of ADR-0002 and ADR-0003: there is no transition from a draft to a printable state without the human records.

```mermaid
stateDiagram-v2
  [*] --> Sourced : topic selected
  Sourced --> ConflictOpen : rules or model find incompatible claims
  Sourced --> SourceChosen : single source confirmed by owner role
  ConflictOpen --> SourceChosen : owner role picks a source or writes a note
  ConflictOpen --> AskQualified : no usable source
  SourceChosen --> Classified : owner role confirms safety class per item
  Classified --> Draft : lookup items drafted from the chosen span
  Classified --> AskQualified : every item is hands-on or safety-critical
  Draft --> Draft : validator rejects, retry once or assist off
  Draft --> AskQualified : validator rejects twice, no draft offered
  Draft --> Verified : owner ticks every line, safety list version reviewed
  AskQualified --> Verified : owner verifies the fixed line
  Verified --> Published : printed for the hall
  Published --> Expired : valid-until date reached
  Published --> Withdrawn : owner role withdraws
  Expired --> Sourced : refresh
  Withdrawn --> Sourced : refresh
  Verified --> Expired : valid-until date reached
```

## Rules the state machine enforces

Order of the main path: source chosen, then **classify**, then draft, then verify (the same order as the pipeline in [03](03-component-pipeline.md) and the journey in [04](04-sequence-main-journey.md)). A model is never asked to draft an item before its class is confirmed.

| Rule | Why |
|---|---|
| Only an owner role can move a card out of `ConflictOpen` | The model never chooses between sources (ADR-0002) |
| `Classified` can only come from `SourceChosen`, and `Draft` only from `Classified` | Drafting is always from a human-chosen source and only for confirmed lookup items (ADR-0002, ADR-0003) |
| A model can add a conflict or make a class stricter; it cannot clear a conflict or relax a class set by the keyword floor | Monotone rule (ADR-0002) |
| An item classed hands-on or safety-critical prints as the fixed line only; on a mixed card the lookup lines and the fixed line print together | Kill criterion 2 |
| `Verified` needs role, date, valid-until and a quality review of the safety-list **version** the card was classified against (one review covers all cards on that version; a newer list version flags older cards at their next verification) | Entry gate in the Business Statement; Quality reviews a list, not every card (ADR-0003, A-048) |
| `Published` and `Verified` cards are immutable; a change creates a new version | Paper copies must match a known version |
| `Expired` cards cannot be printed | A card left up looks the same as a current one; the date is the backstop (E-093) |
| A translation is a separate card version linked to the original and needs a language reviewer | ADR-0008 |
| Role-bearing records hold a date and a sequence number, never a time of day, a duration or a name | ADR-0004 |
