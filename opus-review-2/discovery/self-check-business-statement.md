# Self-check: `deliverables/01-business-statement.md` (v0.2)

Prepared 2026-12-13 by the analyst (AI). Checked against the seven evidence rules in `AGENTS.md`, the gate rule, and the template. PASS = met in the document; PARTIAL = met with a stated limit; FAIL = not met. This is an AI self-check, not an independent review (run `utility-pm-critic` or a human review before Gate A).

| # | Rule (AGENTS.md) | Result | Notes |
|---|---|---|---|
| 1 | Every material finding cites its source `[S-###: file, location]` or E-### | PASS | Evidence table, impact table and metrics cite S- or E- IDs. Own computations are named (25.7% and 42.0% from S-102; Electronics 44 incidents from S-103). |
| 2 | Each statement labelled FACT / CUSTOMER OPINION / AI INTERPRETATION / ASSUMPTION | PARTIAL | Labelled per row and per section; the Current state paragraph carries one FACT tag for the whole block with E-IDs rather than per sentence. |
| 3 | Contradictory feedback surfaced | PASS | Dedicated table: paper vs people, speed vs safety, disputed numbers (C-14, C-27 to C-30, C-33), obvious fixes inconclusive, the 25.7%/42.0% caveat (E-202), one hall as proof, individual records. |
| 4 | Count distinct customers, not mentions | PASS | Counts are distinct stakeholders (13; 8 and 7 per gap), with the limit that only one seasonal elf and one technician in one hall were heard. |
| 5 | No invented quotes, baselines, metrics or impact; unknown written `UNKNOWN — needs ...` | PASS | Quotes are verbatim from the register rows (E-066, E-037, E-125, E-082, E-098). No euro value is stated. Time to work alone, tally per week, pilot-hall survey baseline, veteran output are UNKNOWN. The "about 560 elves" is arithmetic (14% x about 4,000), labelled AI INTERPRETATION. The power figures are labelled AI INTERPRETATION with A-035. |
| 6 | Every proposed feature maps to an OST node; every hypothesis testable (metric, baseline, target, timeframe, method) | PASS | H-01 to H-07 map to O-## and SOL-##; each has a row in the metrics table with a falsification condition. Targets are flagged PROPOSED TARGET. |
| 7 | Customer data confidential; no secrets; PII redacted | PASS | Only aggregates; no elf-level rows; persona first names only (as in the registers); the confidential personal disclosure in S-005 §8 T14 and the withheld-name attribution (E-151) are not used (Electronics retirement fact cited to E-150). No external upload. |
| G | Gate A not skipped; approver and date recorded by a human | PASS | Header status "DRAFT — awaiting GATE A human approval"; Approver and Date approved left empty with the note "NOT approved — a human must record approver + date". Nothing was committed. |
| T | Template sections and closing Statement format | PASS | All ten template sections present in order (extra sections: Executive summary, Chosen focus, Gate A decisions). Statement follows "We believe that ... By providing ... we expect to improve ... from ... to ... within ... We will validate this through ...". |

## Spot-checks against raw sources (2026-12-13)

| Figure | Raw source | Result |
|---|---|---|
| 38% prepared well, 98%, 410,000, about 190 incidents, 40/60 new/returning, "half the time" target | `inputs/raw/hackathon-repo/sources/organisers/brief.md` §1, §3, §5, §9 | Match |
| 45% same hall; 14% early leaving; 1,900 retire-eligible, Electronics 9 of 14; tally 1,100 marks, 25 questions about 70% | `sources/transcripts/before-round-1.md` (Saga, Halvard) | Match |
| First-season prepared 25.7% (217/843); returners 42.0% (652/1,551); 106 rows without seasons value | `sample_data/exit_survey.csv` (recomputed) | Match; Wilson 95% intervals 22.9 to 28.8 and 39.5 to 44.4 computed here |
| First-season early leaving 164/1,237; 1-day 437 and 3-day 2,563 | `sample_data/elfhr_seasonal_extract.csv` (recomputed) | Match |
| Incidents 190; first-season 112; severity 89/60/36/5; Electronics 44 (27 first-season), soldering 31 | `sample_data/workplace_incident_log.csv` (recomputed with variant hall labels grouped) | Match |
| Electronics first-season early leaving 18/128 (14.1%) | `discovery/data-tables/hr_early_leaving_by_hall_newness.csv` | Taken from the analyst's table; hall labels mapped by the analyst (A-030); not recomputed from the raw file |

## Open items for humans (not resolvable by the analyst)

1. A-032 to A-035 are introduced in the document but are not yet in `evidence/assumptions-register.md` (only `deliverables/` and `discovery/` were to be touched). Log them before Gate A.
2. All proposed targets and thresholds are AI-set (A-032 to A-035); a human must set or reject them.
3. Document length is about 5,000 words, longer than the 3 to 5 page aim, because the metrics, contradiction and decision tables are required for Gate A. The Executive summary (five lines) is the short form.
4. Persona evidence (A-001), one seasonal elf, one technician in one hall, unseen tally, and synthetic data remain unresolved weaknesses (see Confidence section).
5. Not read in full by the analyst: persona profiles S-028 to S-040, proposals S-049 to S-053 (derived, not evidence).
