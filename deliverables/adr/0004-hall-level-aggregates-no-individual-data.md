---
artifact: adr
version: "1.0"
created: 2026-12-13
status: proposed
---

# ADR-0004: Hall-level aggregates only; no individual data; role-only sign-off records

## Status

Proposed — awaiting Gate B human approval (not approved; Gate A is also unrecorded).

**Date:** 2026-12-13
**Deciders:** Pending. Drafted by the AI architect (Winston); the Tech Lead and PM decide at Gate B. The Works Council has not seen this design.

## Context

- **FACT (rule):** "Nothing may track or rank individual elves' productivity"; hall- and team-level measures are fine; ElfHR, the exit survey and the incident log are employee personal data, and any use that could identify or assess an individual needs Elf People and the Council (E-006, E-136). Per-elf trackers were rejected (SOL-14, SOL-19, SOL-20).
- **FACT:** Eira's conditions for any figure: hall or intake level, nothing to contracts, rehiring or pay, no side-by-side marking of one lead or hall against another, small groups protected, the Council sees the design first; no minimum group size has been set [S-022: findings.csv, EIR-05, EIR-19, EIR-20, EIR-30] E-137.
- **FACT:** A tool that keeps the name of the elf who confirmed an answer "isn't anonymous"; a role "is often one person" [S-022: findings.csv, EIR-31, EIR-33]. Individual IT logins are "in effect, a record of who was where on which shift", while Pip pushes back on shared role sign-ins [S-022: findings.csv, EIR-39, PIP-33] E-142.
- **FACT:** Free-text incident descriptions, call notes and survey comments may contain colleagues' names and are not to be handled outside Elf People (E-147); a program reading free-text comments "is a different use" (E-148).
- **FACT:** Halvard rejected numbered card copies; nobody registers cards (E-094). Eira flagged copy serials tied to a station one elf uses as a trail [S-016: 13-december-bench-guide-checks.md, §3 T1].
- **FACT (sample):** The files are synthetic ([S-002: brief.md, §6]); the ElfHR extract has a pseudonymous `elf_key`, the survey has no hall field (E-202), the incident log has free-text descriptions.

## Decision

1. **Allowed data in the Studio database:** source page text and index metadata (synthetic in the hackathon), topics, claims, card versions and blocks, verification records, audit events, and `hall_aggregate` rows (hall, metric, period, n, value or `suppressed`). The Hollow index fields `author` and `owner` are staff user ids; at import they are reduced to `owner_status` (active, blank, deactivated) and the ids are dropped.
2. **Forbidden, and tested for:** any elf identifier (including `elf_key`), name, login of an elf, shift timestamp, reader telemetry, copy serial, language-per-person, returner flag, free-text from incident logs or surveys, and any join of ElfHR, survey and incident data at person level. A schema test fails the build if a column or table name matches a deny-list; a data-flow test asserts the importer accepts only the aggregate file format.
3. **Row-level files never enter the application. No entry form for a weekly cohort count is built before the Council has read the design (EXP-03):** that count rests on the lead's judgement of each starter, which Eira may read as an individual assessment (E-136, E-140). The hall view reads imported aggregates only. The aggregate importer reads precomputed hall-level tables (in the hackathon, the analyst's `discovery/data-tables/*.csv`, derived from the synthetic sample; in production, aggregates produced by Elf People from the approved extract after the Council has seen the request, E-148). ElfHR, exit-survey and incident rows stay outside.
4. **Small-cell suppression at write and read:** a cell with n below 5 is stored and shown as `suppressed` (working rule until the Council sets a minimum, A-021). Two halls' figures are not shown side by side; the view is one hall at a time, with the all-halls figure as a separate reference row, until the Council names the audience (EIR-30).
5. **Sign-off and audit records carry a role code, not a person**: `verified_by_role`, date, hall, station, card version. Role-bearing records store the date and a sequence number, not a time of day, so they cannot be read as a shift trail. The Studio keeps **no per-reviewer timing, no time-per-line and no per-role activity statistics**; a card-level "reviewed unusually fast" flag is shown to the Quality reviewer and is not aggregated by role. The audit log is used for card provenance and QA only, never to assess a person, and any other use goes to the Council first (EIR-18, EIR-39). Individual authentication, if any, is done by IT at the door; the Studio never receives or stores the identity (open: Q-02, A-047).
6. **Names in source text** (for example "See Halvard" on four soldering pages) are replaced by the role placeholder `[person]` at ingest and may not be reproduced in drafts; a PII filter also runs on every model output (ADR-0005).
7. **Retention:** no retention period is invented here. Default for the hackathon: the database is rebuilt from fixtures and dropped after the demo. Production retention: UNKNOWN — needs the Council and Helga Vinter.

## Consequences

### Positive

- The Studio cannot be turned into a tracking tool without a visible schema change and a failing test; easier to explain to the Council in two pages.
- No row-level employee data to protect, breach or approve in the Studio.
- Supports H-04 (hall-level cohort signal) without a per-elf record.

### Negative

- No drill-down: if a hall figure looks odd, the Studio cannot explain it; someone must go back to Elf People.
- Suppression hides small halls and weeks; the pilot hall's cells may be below the minimum (a hall of about 8 can point at one elf, EIR-39). The measurement may be unusable in the smallest cells.
- Role-only sign-off weakens accountability and may still identify a person in a one-person role (EIR-33): unresolved.
- Name redaction is pattern-based and can miss names; real Hollow text needs a human spot check (A-043).

### Neutral

- Aggregates are only as good as the source definitions (for example `left_early` flag vs contract-date rule, E-195); the Studio displays the definition beside each metric.

## Alternatives Considered

### Pseudonymous per-elf station history or readiness record
Rejected (SOL-14): "an individual record" even if pseudonymous [S-022: findings.csv, EIR-23] E-140.

### Store the verifier's name for accountability
Rejected: "isn't anonymous" (EIR-31); role-only instead.

### Numbered card copies and a registry of copies
Rejected (SOL-17): nobody registers cards, spares in aprons; creates a trail (E-094).

### Load the ElfHR extract into the Studio for richer hall views
Rejected: row-level data, wider data protection scope, new use needing Elf People and the Council.

## References

- Assumptions: A-014, A-020, A-021, A-034, A-043, A-036, A-047.
- Hypotheses: H-04 (primary), H-03, H-01; opportunities O-06; SOL-09.
- Related: ADR-0001, ADR-0005; kill criterion 3 in `deliverables/01-business-statement.md`.
