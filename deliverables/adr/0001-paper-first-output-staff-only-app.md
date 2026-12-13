---
artifact: adr
version: "1.0"
created: 2026-12-13
status: proposed
---

# ADR-0001: Paper-first output; the application is a staff-only authoring tool, not an elf-facing app

## Status

Proposed — awaiting Gate B human approval (not approved; Gate A is also unrecorded).

**Date:** 2026-12-13
**Deciders:** Pending. Drafted by the AI architect (Winston); the Tech Lead and PM decide at Gate B.

## Context

- **FACT:** There are no screens at the benches and phones stay in lockers; "Nobody's checking a wiki at the bench" [S-005: before-round-1.md, §8 T2, T11] E-079. Santa: "I'm not asking you for an app." [S-019: slide 3].
- **FACT:** The Works Council treats anything that logs who read what, or when, as a record of elves; a voluntary page needs nothing logged, and the same text on paper at the bench is what makes it optional [S-022: findings.csv, EIR-17, EIR-18] E-142.
- **FACT:** IT's "one no" is an app with no named owner; a small internal app that touches no frozen system is "normal in principle" [S-022: findings.csv, PIP-17, PIP-18] E-164.
- **CUSTOMER OPINION:** A first-morning sheet is worth reading only if it is practical and on two sides of paper with safety at the top; once one answer is wrong "I trust none of them" [S-022: findings.csv, MIR-19].
- **FACT (rejected earlier):** QR codes or phone guides (SOL-16), an AI Q&A over The Hollow (SOL-15), Stop Cards with numbered slips (SOL-17, Halvard: "A station that's wrong is wrong now, not when the paperwork clears", E-094) (`discovery/ost.md`).
- The hackathon judges a working end-to-end scenario, so something must run; but "AI is not the deliverable" and the elf must not meet an app.

## Decision

1. The deliverable the elf touches is **paper**: an A4 first-hour sheet per hall and A5 bench cards (SOL-01, SOL-02), printed in the hall office, laminated by the hall as today.
2. The software, **Starter Kit Studio**, is an internal authoring, verification and print tool for staff roles (content editor, setup technician, quality reviewer, language reviewer, hall lead, Elf People analyst). **No elf has an account or a screen.** No QR codes, no links on the paper, no reader analytics.
3. A published card has **no runtime dependency** on the Studio or on any model: if both are down, every printed card still works and the hall can reprint from the last published version.
4. The paper carries its own freshness: last-verified date, valid-until date and the verifying role, printed large (see ADR-0003), and a one-line disclosure "Drafted with AI help, checked by <role>" where AI wrote any text (A-050; the Council and the hall may remove it).

## Consequences

### Positive

- No data about any elf is created by the product (Works Council gate G2, `discovery/ost.md`); nothing for Helga Vinter's gate on family data.
- Works through an outage of the Studio, the network or the model (reliability by construction).
- Fits Pip's condition for a zero-elf internal app and keeps the freeze sign-off question small (Pip's own view, not a decision).
- Demo-able end to end: conflicting sources in, a printable card out.

### Negative

- No usage telemetry exists, so effect must be measured with hall-level human counts (H-02 tally, H-04 cohort count), which are slower and rely on the lead's time (A-012, A-020).
- A paper card out of date looks exactly like a current one (Halvard, E-093); the printed valid-until date and a monthly spot audit (H-03) only reduce this. There is no withdrawal-by-system path (Stop Cards were rejected).
- Printing, lamination and distribution logistics become part of the product (A-040, UNKNOWN).

### Neutral

- A digital-for-elves channel stays possible later only if the Council, IT and Helga Vinter agree (Eira: page optional, nothing logged). It is out of scope now.

## Alternatives Considered

### Elf-facing mobile web page or PWA
Rejected: phones are in lockers (E-079), and any sign-in or log is a record of who was where (E-142). Would need Council review before anything starts.

### QR codes on cards linking to the Studio (SOL-16)
Rejected: same phone problem; adds a reader log; the card would depend on the system being up.

### AI question-and-answer assistant over The Hollow (SOL-15)
Rejected: no screen at the bench; 17 of 20 actionable page texts sit in conflicting topics (E-211), so it would answer from contradictions; a wrong answer about a revision or a guard is a safety risk; external transfer needs Helga's written approval (E-164).

### No software: Word templates plus a chat assistant used by the pod
The honest cheap baseline. Not chosen because the safety rules (no publish without verified owner, grounding check, small-cell suppression) cannot be enforced in a document, and the hackathon needs a testable working slice. Reopen if the pilot shows the Studio is not used.

## References

- Assumptions: A-007 (paper at the point of use is used), A-012 (leads hand out the sheet), A-028 (paper plus AI-in-the-pod is accepted), A-040 (print and lamination capacity), A-050 (the AI disclosure line is acceptable).
- Hypotheses: H-01, H-02; opportunities O-01, O-02; SOL-01, SOL-02.
- Related: ADR-0002, ADR-0003, ADR-0004; `deliverables/c4/`.
