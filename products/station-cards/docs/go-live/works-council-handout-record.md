# Works Council design hand-over record (US-806, NFR-11)

Status: TEMPLATE, draft for human review (prepared 2026-12-15). Not filled in. Nothing is sent. The date of hand-over must fall outside October to December (NFR-09, NFR-11): January to September. A record dated in October, November or December does not satisfy US-806 AC2.

What is handed over: `works-council-design-summary.md` (one page) together with `ARCHITECTURE.md` and `decisions.md` of the same version, and `logging-and-retention.md`. The Council's answers are out of scope here (ROQ-12, ROQ-16, ROQ-17).

## Record (US-806 AC1)

| Field | Value |
|---|---|
| Documents and version handed over (file names and git commit) | UNKNOWN — needs the person handing over |
| Date handed over (YYYY-MM-DD, January to September) | UNKNOWN — needs the person handing over |
| Date check: month is not 10, 11 or 12 | UNKNOWN — tick when the date is entered |
| Handed over by (name, role) | UNKNOWN — needs the named person |
| Received by (Council contact; Eira Lund or the person she names) | UNKNOWN — needs the Council |
| How it was handed over (paper, e-mail, meeting) and where the evidence is kept | UNKNOWN — needs the person handing over (Saga was named for how a written design reaches the Council, `EIR-29`) |
| Receipt confirmed by the Council (date and how) | UNKNOWN — needs the Council |
| Expected time for the Council's answer | UNKNOWN — Eira could give no form or period (`EIR-04`, `EIR-29`) |

## What the Council asked to see, and where the design answers it

The Council's written conditions (`EIR-39` a to e, `EIR-07`, `EIR-17`, `EIR-18`, `EIR-20`). "Design answer" quotes the repository; "Open" is what the Council or IT must still settle.

| Council need | Design answer (FACT) | Open |
|---|---|---|
| (a) Who accesses IT logs, purpose, retention | The tool keeps no log (`logging-and-retention.md`). IT's own logs are outside the tool. | IT security log: UNKNOWN — needs IT (ROQ-21) |
| (b) Logs never joined with app data, never used for rostering, performance, contracts or rehiring | No identity reaches the tool; counts are by hall and month only (`sign-in-seam.md`). Nothing feeds contracts, rehiring or pay. | Written promise from IT: UNKNOWN |
| (c) Secondary use goes to the Council first | Not a feature of the tool. | Owner's written undertaking: UNKNOWN — needs the content owner |
| (d) Minimum group size for any report cell | `config.min_group_size` exists and is empty. | UNKNOWN — the Council sets it (ROQ-16) |
| (e) The Council sees the design before it starts | This hand-over. | Date: see record |
| Free text and coaching time can identify someone (`EIR-07`) | Notes keep card, month and text only; a note naming a time or shift is refused by the notes epic (ARCHITECTURE section 8; verified when E5 is merged). | Small stations (ROQ-12): UNKNOWN — the Council |
| Nothing is logged, page analytics included, and who writes the text (`EIR-17`) | No analytics; owner named in the operating record. | Owner: UNKNOWN (`operating-record.md`) |
| Who sees two halls side by side (`EIR-30`) | Report is Santa only (PERM-04). | UNKNOWN — the Council (ROQ-17) |

## Done when

- [ ] The record above is complete and the date is between 1 January and 30 September.
- [ ] The Council has confirmed receipt.
- [ ] The summary handed over still matches `ARCHITECTURE.md` and `decisions.md` at the recorded commit (regenerate it if either changed).
