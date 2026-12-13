---
artifact: adr
version: "1.0"
created: 2026-12-13
status: proposed
---

# ADR-0002: AI drafts and checks inside the pod's workflow; a human decides; AI is never elf-facing and never decides safety-critical content

## Status

Proposed — awaiting Gate B human approval (not approved; Gate A is also unrecorded).

**Date:** 2026-12-13
**Deciders:** Pending. Drafted by the AI architect (Winston); the Tech Lead and PM decide at Gate B.

## Context

- **FACT:** "Safety comes first, and that's not a close call. Nobody gets hurt so that someone can be useful a week sooner." (Santa, E-125). Bram would stop a pilot if one card at a bench were wrong or out of date [S-022: findings.csv, BRA-22].
- **FACT:** Halvard separates lookups a current card can settle (where the battery trays are, the steps to log a reject if right on the day) from tasks that need a qualified person (setting up a soldering station, deciding a board is a reject) (E-065). He would keep off any "is this right?" question such as iron temperature or how a joint looks [S-022: findings.csv, HAL-37].
- **FACT (sample):** Of 203 Hollow page texts only 20 hold an actionable instruction and 17 of those sit in conflicting topics (E-211). An AI that "reads the wiki" meets contradictions, not answers.
- **FACT:** The judges' rule: a project cannot win with an obvious responsible-AI risk or if the team cannot explain or test its important AI failure scenarios (E-012, [S-019: slide 7]). "AI-first execution" means AI across the whole lifecycle (A-028).
- **FACT:** Anything sent to an external AI provider needs Helga Vinter's written approval, even with no names (E-164, [S-022: findings.csv, PIP-31]).

## Decision

1. AI has **three jobs only**, all inside the Studio and all advisory: (a) extract claims from source pages and flag conflicts, staleness and missing owners; (b) draft card or sheet wording **from a source the human has chosen**; (c) draft a translation for a qualified reviewer.
2. AI **never**: chooses which of two conflicting sources is right; confirms an item as a lookup (it may only suggest a class, and a person confirms); writes or edits safety-critical content; publishes; talks to an elf; or runs with tools, browsing or file access (it receives text and returns JSON, nothing else). **Monotone rule:** model output may add a conflict, a quarantine, a flag or a stricter safety class; it can never remove a flag or conflict found by a deterministic rule, or relax a class set by the keyword floor. Any code path where model output lowers a gate is a defect and has a test.
3. **Three human decisions are mandatory state transitions in code**, not conventions: (i) choose the source of truth or write an owner note (Setup Technician role); (ii) confirm the safety class of every item, with Quality reviewing the safety-critical list; (iii) verify the final card text (owner role), plus a language reviewer for any translation. There is no code path from `Draft` to `Published` without those records (state machine in `deliverables/c4/06-card-lifecycle.md`).
4. The classifier's default is conservative: anything not clearly a lookup is `safety-critical or hands-on` and receives only the fixed line "Ask a qualified person". A deterministic keyword floor (for example soldering iron settings, guards, blades, voltage, "is this a reject", "what this revision means") overrides the model.
5. Every AI contribution is labelled on screen ("AI draft") and recorded in the audit trail with model tier, prompt version and input hash (ADR-0005).

## Consequences

### Positive

- Humans keep the decisions the sponsor and the Council care about; the AI only removes typing and cross-reading.
- The AI failure scenarios in `deliverables/02-technical-solution-overview.md` each have a place where they are caught that is not "the model behaves".
- Matches the lifecycle rule: AI is how the pod becomes more capable (drafting, review, tests), not the thing the elf meets.

### Negative

- The value is unproven: H-06 says drafting is faster than writing and that a human check catches AI errors; if checking takes as long as writing, the aid is not worth keeping (falsifier in H-06).
- Review fatigue and over-trust are real risks (a hall that stops reviewing); mitigated by per-span tick-offs and sampled audits, not eliminated.
- More friction than a free-form assistant; the demo must show why the friction is the point.

### Neutral

- Which model does the drafting is a separate, replaceable decision (ADR-0006).

## Alternatives Considered

### AI answers elves' questions (chat or voice at the bench)
Rejected (SOL-15): no screens, safety risk, no owner of the underlying pages, Council logging issues.

### AI publishes automatically when a validator passes
Rejected: validators prove grounding, not correctness; a card can be faithfully copied from a wrong page. A named qualified person must verify (Gate G1).

### No AI in the product (templates only)
Possible and cheaper, and it is the model-off fallback (ADR-0005). Not chosen as the primary because conflict-flagging across about 9,000 pages and drafting in several languages are where the pod's time goes, and H-06 needs a test of exactly that.

## References

- Assumptions: A-019 (drafting aid works), A-022 (nothing safety-critical on a lookup card; human verifies AI text), A-028 (stance accepted), A-038 (no in-data-centre model), A-049 (a reviewer with the quote beside each line catches what the validator misses).
- Hypotheses: H-06 (primary), H-02; opportunities O-02, O-01; SOL-03.
- Related: ADR-0003, ADR-0005, ADR-0006; kill criteria 1 and 2 in `deliverables/01-business-statement.md`.
