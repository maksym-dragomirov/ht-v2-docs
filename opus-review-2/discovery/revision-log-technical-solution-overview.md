# Revision log: `deliverables/02-technical-solution-overview.md` v0.2 to v0.3

Date: 2026-12-13. Trigger: independent adversarial critique, [`critique-technical-solution-overview.md`](critique-technical-solution-overview.md) (1 P0, 8 P1, 13 P2, 8 P3). Header unchanged in substance: Status `DRAFT — awaiting GATE B human approval`; Approver (GATE B) and Date approved empty; the ADRs remain `Proposed`; nothing committed. The review is an AI review in a separate context and is not a human approval.

## Changes made

| Finding | Change |
|---|---|
| P0-01 scope and minimum slice | Main document: MVP table now has tiers (Must, Should, Stretch) and a "minimum cut" per item; a stated minimum demo slice; cut order MVP-07, MVP-11, MVP-09, A4 sheet, Should-level gateway parts; checkpoints Tue 18:00 and Wed 12:00; delivery plan rewritten with three work streams; R-2 impact High; Executive summary items 4 to 6; PRD scope, user-story tiers and timeline; solution brief risk row |
| P1-01 state machine | `c4/06-card-lifecycle.md` redrawn (classify before draft; `AskQualified` only when every item is non-lookup or no draft survives) and rules table rewritten; `c4/03` component descriptions aligned; Mermaid re-parsed |
| P1-02 validator | ADR-0003 decision 2 (rules a to f), Consequences (what the validator cannot see), references; main document F1; PRD FR-08 and AB-6 (14 seeded errors); C4-03 validator description; A-049 |
| P1-03 role assertion | ADR-0007 decision 8 and Consequences; main document data table ("Role assertion"), Security row, R-11, Gate B decision 6; C4-01 note and C4-02 Web App description; A-047 |
| P1-04 review timing | Main document F9 and Works Council row; ADR-0004 decision 5; C4-02 "must not" for the DB; C4-05 F9 branch and table; C4-06 rule; ADR-0003 references |
| P1-05 weekly count form | Out-of-scope table row; MVP-09 redefined (read-only); ADR-0004 decision 3; PRD FR-17 and AC-09.4; UX notes (hall lead row, S6); solution brief feature 5; C4-01 (Hall Lead and relation text); traceability note |
| P1-06 replay mode | ADR-0005 decision 2 (new mode) and Consequences; ADR index; main document executive summary, data table, Demo backup, F7, testing; C4-02, C4-03, C4-05; UX S7; PRD AC-08.6 and T-GW cases |
| P1-07 deadline | R-10; delivery plan paragraph and M0; Gate B decision 7; PRD timeline |
| P1-08 testable pass rules | Main document Responsible AI intro (properties at the system boundary, "contained" outcome), F3, F5, Golden set row, Release gates; PRD AB-4 |
| P2-01 label collision | Must / Should / Stretch everywhere |
| P2-02 ADR-0002 wording | Decision 2 reworded; monotone rule added (also in main document and C4-06) |
| P2-03 Quality per list version | ADR-0003 decision 4; C4-06 rule; PRD AC-03.4; A-048 |
| P2-04 SOL-03 versus SOL-01 | New paragraph in Proposed solution |
| P2-05 register | A-037 to A-050 added to `evidence/assumptions-register.md` in its eight columns (status line updated); R-6 re-linked to A-049; main document table now says "registered"; ADR references drop "proposed"; ADR index updated; A-044 citation corrected |
| P2-07 audit log | Date and sequence number only on role-bearing records; purpose limitation; retention left UNKNOWN (Q-06) |
| P2-08 disclosure | UX paragraph, ADR-0001 decision 4, A-050, Gate B decision 8, R-12 |
| P2-09 demo | Demo table retimed; hall view optional; seeded fixture labelled; rehearsal rule |
| P2-10 latency | "slowest of N runs" |
| P2-12 H-01 without MVP-07 | Hypothesis table note |
| P2-13 AI contribution log | Path named, marked as not yet existing |
| P3-01, P3-03, P3-04, P3-05, P3-06 | C4 note; Q&A line; C9 added; CSV and parser line; PIP-32 in Q-06 and the data table |
| P3-02 | Reading guide in the header and Executive summary item 5; the document was not shortened (about 7,300 words) |

Other: the document version is 0.3. Tooling check: the six Mermaid diagrams were parsed with Mermaid 12.4.1 after the edits (`mermaid.parse`, all valid). Files edited: `deliverables/02-technical-solution-overview.md`, `deliverables/adr/0001` to `0005`, `0006` to `0008` (reference lines), `adr/README.md`, `deliverables/c4/01` to `06`, `discovery/prd-lite.md`, `discovery/ux-notes.md`, `discovery/solution-brief.md`, `evidence/assumptions-register.md`. New files: this log and the critique. `deliverables/01-business-statement.md` was not edited.

## Findings deliberately not fixed

| Finding | Why |
|---|---|
| P2-06 Business Statement H-06 says "inside the data centre" | The Business Statement is a Gate A document; changing a hypothesis is a human decision. The technical overview states how H-06 is tested instead (hosted sandbox or replay, synthetic only; A-038) |
| P2-11 Pictogram production and icon licensing | Cannot be resolved by the pod in two days; the demo uses in-pod placeholders marked as such; real art and testing with real people are pilot work (EXP-07) |
| P3-02 Length of the main document | Approvers sign the reference sections; the Executive summary and reading guide are the short form |
| P3-07 Pod headcount | Needs a human to count the pod; A-039 stays open |
| P3-08 Visual rendering of the C4 diagrams | Parsed by Mermaid but not rendered visually; a human should open them before Gate B |
| Safety-class model suggestion remains optional, not removed | It supports drafting speed (H-06) and can only make a gate stricter (monotone rule); removing it would not change the safety design |
| Whether to push unapproved documents as DRAFT before 18:00 | A human decision (Gate B decision 7); the document recommends but does not decide |
| `evidence/ai-contribution-log.md` not created | Its content must be what humans actually corrected; an AI-written stub would be invented evidence |

## Residual risks to carry into Gate B

Persona evidence unconfirmed (A-001) and Gate A unrecorded; deadline (R-10); the verified-owner gate is a process control until IT, the Council and Helga Vinter agree a role-assertion route (A-047); no route for real data to any model (A-038), and the hosted-model question for the synthetic sample is unanswered (Q-10); Quality has not accepted the list review (A-048); the validator proves grounding, not truth, so a tired owner can verify a faithful quote of a wrong page (A-049); the Council has seen nothing (EXP-03).
