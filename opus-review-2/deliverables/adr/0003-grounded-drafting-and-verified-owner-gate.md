---
artifact: adr
version: "1.0"
created: 2026-12-13
status: proposed
---

# ADR-0003: Grounded drafting with citations, abstain on conflict, and a verified-owner gate before anything prints

## Status

Proposed — awaiting Gate B human approval (not approved; Gate A is also unrecorded).

**Date:** 2026-12-13
**Deciders:** Pending. Drafted by the AI architect (Winston); the Tech Lead and PM decide at Gate B.

## Context

- **FACT (sample):** Three different ways to log a reject (HOL-90000: FORGE Orders > Rejects; HOL-90001 and HOL-01534: paper sheet typed in on Fridays; HOL-90002: hall spreadsheet since 2021); three pages say Glowbot "rev C has a blue dot, rev D has two dots" and four say "Rev D boards are no longer used"; two answers on roster swaps and two on battery trays (E-211, `discovery/sample-data-analysis.md` §6.4).
- **FACT (sample):** `last_edited` cannot arbitrate: the page saying battery trays "moved to the stores cage in 2023" was last edited 2018-11-27, before the move it reports; 44.5% of pages with a year in the title were created before that year (analysis §6.1). 15.8% of pages have no active owner (E-210). HOL-90000 to HOL-90002 have no index metadata at all.
- **FACT:** Nobody owns station cards today; Halvard will say when something changed but will not own "a pile of pages"; Bram wants a role with real hours; Pip likes "a role plus a last-verified date" but wants a named person behind it [S-022: findings.csv, PIP-30, HAL-42, BRA-23] E-085.
- **FACT:** Halvard would never put what a board revision means on a card; a card can say which revision is which by the board's markings, but his four accounts do not agree on where the line sits [S-022: findings.csv, HAL-37, HAL-47] E-065.
- **CUSTOMER OPINION:** Cards that get read hang at the exact spot and carry an answer that does not change; "Anything with a 'but' in it, they come and ask me" [S-022: findings.csv, HAL-38].

## Decision

1. **Every line on a card or sheet carries a source reference**: either a Hollow page id plus character span (quoted verbatim in the review screen) or an owner-typed note. No reference, no line.
2. **Deterministic grounding validator** (not an LLM judge) runs on every draft. A rejected draft is not shown as a card. Rules: (a) each cited span exists verbatim in the stored source text; (b) every number, unit, product or station code, revision label and date in the output also appears in a cited span; (c) every content word of a line appears in its cited span (function words and glossary terms excepted), so an invented step with no number is also caught; (d) negation words ("not", "never", "no", "nicht", and the glossary's equivalents) appear in the line if and only if they appear in the span, and numbered steps keep the source order; (e) no URL, QR payload, email address or file path; (f) **qualifier rule:** a span containing a qualifier ("but", "unless", "except", "only if", "only when") must be quoted whole or the item is treated as not a lookup and gets the fixed line (Halvard: "Anything with a 'but' in it, they come and ask me"). The seeded-error set covers each rule (T-GND). What the validator cannot see is stated under Consequences.
3. **Abstain on conflict.** When claim extraction finds two or more incompatible instructions for the same topic, or the only instruction sits on a page marked "Old page - do not use", "being updated", "See Halvard" or similar, the Studio does not draft. It shows the conflicting spans side by side with page metadata (owner status, last edited, views) as hints only. The owner either picks one source as the source of truth (recorded with role and date) or types their own note. "Newest wins" is explicitly not a rule.
4. **Safety class per item** (lookup, hands-on, safety-critical) is confirmed by the owner role **before** drafting; the safety-critical list is reviewed by a quality reviewer role **once per list version** (a card records the list version it was classified against; a change to the list flags older cards for a re-check at their next verification). This keeps Quality's load to reviewing a list, not every card (A-048, Q-05). Items that are not lookups print only the fixed line "Ask a qualified person". Board-revision meaning, iron settings, guard procedures and "is this a reject" are on the deterministic never-on-a-card list until Halvard and Quality say otherwise (A-022, Q-11).
5. **Verified-owner gate.** A card can be printed only with a `Verification` record: verifying role, date, source-of-truth decision, and a valid-until date (default 60 days, A-034). A card with a source page lacking an active owner may still be verified, but the screen states it and the card prints "source page had no owner". After the valid-until date the Studio marks the card expired and the print button is disabled.
6. The printed card shows, large: last-verified date, valid-until date, verifying role (never a name), hall and station, and the line "If this looks wrong, say so now."

## Consequences

### Positive

- Hallucinated values cannot reach paper silently: the validator is deterministic and testable with property tests and a seeded-error set (EXP-08).
- Contradictions become a visible work item for the owner instead of something the model silently resolves.
- Gives the card owner role (SOL-12) something concrete to do and to be audited on (H-03).

### Negative

- Verbatim-span grounding makes drafts less fluent and rejects some correct paraphrases; the owner may have to retype. Accepted: safety over polish.
- The validator catches invented values, invented content words, flipped negation, reordered steps and truncated qualifiers. It does not catch a recombination of true words that changes meaning in a way rules (c) to (f) do not see; that depends on the owner reading each line against its quote (A-049, catch rate UNKNOWN, measured in rehearsal as counts only).
- The system proves grounding, not truth. A faithfully quoted wrong page, verified by a tired owner, is still wrong. Mitigations: abstain-on-conflict, spot audits (EXP-06), Quality review of the safety-critical list; residual risk stays with humans.
- A role in a small hall can identify one person (Eira, [S-022: findings.csv, EIR-33]); the Council must say whether role plus date plus station is acceptable (Q-06).
- Validity of 60 days is a proposal (A-034), not an evidenced interval.

### Neutral

- A revision change at the station is not detected by software; Halvard hears it first. The expiry and audit are a backstop, not a detector.

## Alternatives Considered

### LLM-as-judge faithfulness check only
Non-deterministic and itself a model failure mode; kept only as an optional offline evaluator, never as the gate.

### Newest-edited page wins
Rejected on the sample evidence above: dates are unreliable and the wrong page can be the newest.

### Majority vote among duplicate pages
Rejected: duplicates are copies of copies (86.1% of pages are extra copies of a title already in use, analysis §6.3); votes would measure copying, not truth.

### Free generation with retrieval, review afterwards
Rejected: the reviewer would be asked to find invented details; grounding has to be mechanical first.

## References

- Assumptions: A-003, A-013, A-022, A-034, A-042, A-043, A-044, A-048, A-049.
- Hypotheses: H-02, H-03, H-06; opportunities O-02; SOL-02, SOL-12, SOL-03. Kill criteria 1 and 2.
- Related: ADR-0002, ADR-0004, ADR-0008; sequence diagram `deliverables/c4/05-sequence-ai-failure-path.md`.
