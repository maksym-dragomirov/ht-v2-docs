# Source Index

Status: DRAFT. IDs `S-###` are assigned once per raw file (or per group of identical or related files). Paths are relative to the repo root. `inputs/raw/` is git-ignored; these files are not in version control.

## Warnings

- **Confidentiality.** [S-005: before-round-1.md, §8 T14] contains a personal disclosure made in confidence by a stakeholder ("keep that here for now"); the same stakeholder later asked that the write-up leave their name and plans out ([S-005, §8 T15]). It is NOT extracted into the evidence register or interview summaries. The hall-level retirement facts that the speaker said may be shared are recorded without naming the speaker. Anyone reading S-005 §8 T14-T15 directly must not repeat it. [S-031] (persona profile) was not read and may contain the same material.
- **AI personas.** All stakeholders in S-005 to S-017 are AI-played ([S-004]); organisers read every conversation. Answers are persona statements, not records of real people.
- **Our own questions** (marked CCC in transcripts) are not evidence; several carried figures or stories to the answerer (see evidence row E-176).
- **Derived files** (S-021 to S-056) are team or AI products and are NOT primary evidence. S-021 `problems.md` is verified in section 4 of the evidence register. S-048 to S-053 are AI-drafted proposals.
- **Sample data** (`inputs/raw/hackathon-repo/sample_data/*.csv`: ElfHR extract, exit survey, Hollow page index and texts, onboarding slides, incident log) is registered as S-100 to S-106 below (IDs S-100 to S-199 are reserved for sample data). The files are synthetic ([S-002: brief.md, §6]); a finding about them is a property of the sample, not a measurement of the real population. They contain employee-level rows (anonymised keys): use aggregates only and never join across files at elf level.

## Citation legend

`[S-005: before-round-1.md, §8 T4]` = section 8, 4th stakeholder answer. `[S-006: round-1.md, Q19]` = answer(s) to question 19. `[S-022: findings.csv, MIR-17]` = findings row (secondary; used only where no transcript exists in Git). Document sections as `§n`.

## Sources

| S-ID | Path | Description | Date / captured | Class | Extraction status | Notes |
|---|---|---|---|---|---|---|
| S-001 | `inputs/raw/hackathon-repo/challenge-brief.txt` | Organiser slide deck (text extraction) | December 2026 (undated) | Organiser document | Full | Not valid UTF-8 (Windows-1252 text); readable. Duplicate: challenge-brief.pdf (not separately read). |
| S-002 | `inputs/raw/hackathon-repo/sources/organisers/brief.md` | Challenge F brief (organisers) | 2026-12-10 | Organiser document | Full | Cite as section numbers (brief section 1-10). Byte-identical copy in inputs/raw/organisers/brief.md. |
| S-003 | `inputs/raw/hackathon-repo/sources/organisers/company.md` | NPE company context (organisers) | 2026-12-10 | Organiser document | Full | Shared by all challenges. Byte-identical copy in inputs/raw/organisers/company.md. |
| S-004 | `inputs/raw/hackathon-repo/sources/organisers/welcome.md` | Welcome page and chat guide (organisers) | 2026-12-10 | Organiser document | Full | States that all stakeholders are AI personas with no cross-conversation memory. Identical copy in inputs/raw/organisers/. |
| S-005 | `inputs/raw/hackathon-repo/sources/transcripts/before-round-1.md` | Transcript: 11 early team conversations (sessions ROSTER-1, HELLO-1, SAN-1, MIX-1, SAG-1, PIP-1, EIR-1, HAL-1, MIR-1, BRA-1, HOST-1) | 2026-12-10 | Primary (verbatim) | Full | Cited as section and answer turn, e.g. section 8 turn 4 = "§8 T4". CONFIDENTIALITY WARNING: §8 T14 contains a personal disclosure made in confidence; NOT extracted or reproduced anywhere in this repo derived set (see warning below). |
| S-006 | `inputs/raw/hackathon-repo/sources/transcripts/round-1.md` | Transcript: ROUND-1 group conversation, 60 questions (Santa, Saga, Bram, Halvard, Mira, Pip, Eira) | 2026-12-10 | Primary (verbatim) | Full | Cited as Qn = the answer(s) to question n. Questions marked CCC are our team's, not evidence. |
| S-007 | `inputs/raw/hackathon-repo/sources/transcripts/round-2.md` | Transcript: ROUND-2 group conversation, 60 questions (adds Juno, Tove, Helga, Greta) | 2026-12-10 | Primary (verbatim) | Full | Heads of department answered in a group round only. |
| S-008 | `inputs/raw/hackathon-repo/sources/transcripts/round-3.md` | Transcript: ROUND-3 group conversation, 30 questions (adds Edwin, Mrs. Claus; Tove) | 2026-12-10 | Primary (verbatim) | Full |  |
| S-009 | `inputs/raw/hackathon-repo/sources/transcripts/11-december-afternoon.md` | Transcript: 4 conversations (EIR-5, MIX-3, HOST-3, MIX-2) | 2026-12-11 12:36-13:34 | Primary (verbatim) | Full | Section 3 is a host refusal (Mrs. Claus). |
| S-010 | `inputs/raw/hackathon-repo/sources/transcripts/11-december-open-questions.md` | Transcript: 7 solo conversations (EIR-6, HOST-4, BRA-5, SAG-5, SAN-3, HAL-5, PIP-4) | 2026-12-11 15:49-16:05 | Primary (verbatim) | Full | Section 2 is a host refusal (Edwin). |
| S-011 | `inputs/raw/hackathon-repo/sources/transcripts/11-december-open-questions-2.md` | Transcript: 6 solo conversations (MIR-5, EIR-7, HAL-6, PIP-5, SAN-4, SAG-6) | 2026-12-11 16:50-16:57 | Primary (verbatim) | Full |  |
| S-012 | `inputs/raw/hackathon-repo/sources/transcripts/11-december-card-ownership-split.md` | Transcript: 4 solo conversations testing a three-way card-ownership split (PIP-6, BRA-6, HAL-7, EIR-8) | 2026-12-11 19:38-19:42 | Primary (verbatim); answers react to a team-described design | Full | Reactions to design S-013, not independent facts. |
| S-013 | `inputs/raw/hackathon-repo/sources/transcripts/card-ownership-split-description.md` | Design wording shown to stakeholders on 11 December (card ownership split) | 2026-12-11 | Team-authored description (not evidence) | Full | Context for S-012. |
| S-014 | `inputs/raw/hackathon-repo/sources/transcripts/design-review-description.md` | Wording of an earlier proposal shown to eight people on 11 December; answers not in Git | compiled 2026-12-11 | Team-authored description (not evidence) | Full | Answers to this proposal exist only as rows in S-022 (no transcript). |
| S-015 | `inputs/raw/hackathon-repo/sources/transcripts/12-december-team-round.md` | Transcript: 7 solo conversations, all seven core stakeholders (HAL-8, MIR-6, BRA-7, PIP-7, SAN-5, SAG-7, EIR-9) | 2026-12-12 21:00-21:07 (captured 2026-12-13) | Primary (verbatim); reactions to team-described designs | Full | Not present in inputs/raw/transcripts/. |
| S-016 | `inputs/raw/hackathon-repo/sources/transcripts/13-december-bench-guide-checks.md` | Transcript: 4 solo conversations (HAL-9, BRA-8, EIR-10, SAG-8) | 2026-12-13 11:30-11:35 | Primary (verbatim); reactions to team-described designs | Full | Not present in inputs/raw/transcripts/. |
| S-017 | `inputs/raw/hackathon-repo/sources/transcripts/bench-guide-checks-description.md` | Design wording shown to Halvard (HAL-9) and Eira (EIR-10) on 13 December | 2026-12-13 | Team-authored description (not evidence) | Full | Context for S-016. |
| S-018 | `inputs/raw/hackathon-repo/sources/README.md` | Capture manifest for sources and transcripts | 2026-12-13 | Organiser/team document | Full | Lists what is missing (20 sessions without transcript; datasets; Halvard tally transcription). |
| S-019 | `inputs/raw/organisers/hackathon-slides-2026-12-10.md` | Hackathon slides (AI transcription of 7 slides) | 2026-12-10 | Organiser document (AI transcription) | Full | No copy under hackathon-repo/. |
| S-020 | `inputs/raw/organisers/_sources-readme.md` | Older copy of the sources README | before 2026-12-12 | Superseded copy of S-018 | Indexed only | Omits the 12-13 December transcripts. |
| S-021 | `inputs/raw/hackathon-repo/problems.md` | Problems P-01..P-15 (team synthesis) | 2026-12-13 | DERIVED (AI/team interpretation) | Read (used for verification only) | Identical to knowledge-latest/problems.md and knowledge-base/problems.md. Not evidence; verified in the P-01..P-15 table. |
| S-022 | `inputs/raw/hackathon-repo/knowledge-latest/findings.csv` | Findings table (294 rows) keyed to sessions | 2026-12-13 | DERIVED (secondary) | Partial | Used only for sessions with no transcript in Git (HAL-2..4, SAG-2..4, MIR-2..4, BRA-2..4, PIP-2/3, EIR-2..4, SAN-2, HELGA-1, HOST-2) and rows on group-round-only heads. Cited as findings row ID. |
| S-023 | `inputs/raw/hackathon-repo/knowledge-latest/numbers.md` | Numbers register (team) | 2026-12-13 | DERIVED | Read | Cross-check for figures; origin of each figure verified against primary files where possible. |
| S-024 | `inputs/raw/hackathon-repo/knowledge-latest/constraints.md` | Constraints register (team) | 2026-12-13 | DERIVED | Indexed only | Headings only; constraints cited from primary sources instead. |
| S-025 | `inputs/raw/hackathon-repo/knowledge-latest/open-questions.md` | Open questions (team) | 2026-12-13 | DERIVED | Indexed only | Headings only. |
| S-026 | `inputs/raw/hackathon-repo/knowledge-latest/sessions.csv` | Session index (team) | 2026-12-13 | DERIVED | Indexed only | Head only. |
| S-027 | `inputs/raw/hackathon-repo/knowledge-latest/stakeholders/README.md` | Stakeholder index (team) | 2026-12-13 | DERIVED | Read |  |
| S-028 | `inputs/raw/hackathon-repo/knowledge-latest/stakeholders/santa.md` | Persona profile (team) | 2026-12-13 | DERIVED | Indexed only | Not read; transcripts used instead. |
| S-029 | `inputs/raw/hackathon-repo/knowledge-latest/stakeholders/saga-mistel.md` | Persona profile (team) | 2026-12-13 | DERIVED | Indexed only |  |
| S-030 | `inputs/raw/hackathon-repo/knowledge-latest/stakeholders/bram-tinselwood.md` | Persona profile (team) | 2026-12-13 | DERIVED | Indexed only |  |
| S-031 | `inputs/raw/hackathon-repo/knowledge-latest/stakeholders/halvard-pine.md` | Persona profile (team) | 2026-12-13 | DERIVED | Indexed only | May contain confidentiality-flagged content; not read. |
| S-032 | `inputs/raw/hackathon-repo/knowledge-latest/stakeholders/mira-tallow.md` | Persona profile (team) | 2026-12-13 | DERIVED | Indexed only |  |
| S-033 | `inputs/raw/hackathon-repo/knowledge-latest/stakeholders/pip-kettleby.md` | Persona profile (team) | 2026-12-13 | DERIVED | Indexed only |  |
| S-034 | `inputs/raw/hackathon-repo/knowledge-latest/stakeholders/eira-lund.md` | Persona profile (team) | 2026-12-13 | DERIVED | Indexed only |  |
| S-035 | `inputs/raw/hackathon-repo/knowledge-latest/stakeholders/mrs-claus.md` | Persona profile (team) | 2026-12-13 | DERIVED | Indexed only |  |
| S-036 | `inputs/raw/hackathon-repo/knowledge-latest/stakeholders/edwin-ledgerwood.md` | Persona profile (team) | 2026-12-13 | DERIVED | Indexed only |  |
| S-037 | `inputs/raw/hackathon-repo/knowledge-latest/stakeholders/tove-ambersmith.md` | Persona profile (team) | 2026-12-13 | DERIVED | Indexed only |  |
| S-038 | `inputs/raw/hackathon-repo/knowledge-latest/stakeholders/helga-vinter.md` | Persona profile (team) | 2026-12-13 | DERIVED | Indexed only |  |
| S-039 | `inputs/raw/hackathon-repo/knowledge-latest/stakeholders/juno-brightwater.md` | Persona profile (team) | 2026-12-13 | DERIVED | Indexed only |  |
| S-040 | `inputs/raw/hackathon-repo/knowledge-latest/stakeholders/greta-nordberg.md` | Persona profile (team) | 2026-12-13 | DERIVED | Indexed only |  |
| S-041 | `inputs/raw/hackathon-repo/knowledge-latest/stakeholders/not-yet-heard.md` | People not yet heard (team) | 2026-12-13 | DERIVED | Read | Basis for coverage gaps. |
| S-042 | `inputs/raw/hackathon-repo/knowledge-latest/README.md` | Knowledge base readme (team) | 2026-12-13 | DERIVED | Read | Identical to knowledge-base/README.md. |
| S-043 | `inputs/raw/hackathon-repo/knowledge-latest/glossary.md` | Glossary (team) | 2026-12-13 | DERIVED | Indexed only | Head only. Identical to knowledge-base/glossary.md. |
| S-044 | `inputs/raw/hackathon-repo/knowledge-latest/topics.csv` | Topic list (team) | 2026-12-13 | DERIVED | Indexed only | Identical to knowledge-base/topics.csv. |
| S-045 | `inputs/raw/process-prior/deliverables.md` | Prior process note on deliverables/deadline | December 2026 | DERIVED (process note) | Read | Marks facts that rest on the slides (S-019). |
| S-046 | `inputs/raw/process-prior/interviewing.md` | Prior interviewing guidance (team) | December 2026 | DERIVED (process note) | Partial | Notes that personas hold stable positions and may improvise details when pushed. |
| S-047 | `inputs/raw/process-prior/posting-with-an-agent.md` | Prior note on posting questions with an agent | December 2026 | DERIVED (process note) | Indexed only |  |
| S-048 | `inputs/raw/proposals-prior/README.md` | Index of prior AI-drafted proposals | December 2026 | DERIVED (AI-drafted proposals; NOT evidence) | Read |  |
| S-049 | `inputs/raw/proposals-prior/budget-tiers.md` | AI-drafted proposal | December 2026 | DERIVED (not evidence) | Indexed only |  |
| S-050 | `inputs/raw/proposals-prior/earlier-options.md` | AI-drafted proposal | December 2026 | DERIVED (not evidence) | Indexed only |  |
| S-051 | `inputs/raw/proposals-prior/gate-1-decision-proposal.md` | AI-drafted proposal | December 2026 | DERIVED (not evidence) | Indexed only |  |
| S-052 | `inputs/raw/proposals-prior/station-coverage-hub.md` | AI-drafted proposal | December 2026 | DERIVED (not evidence) | Indexed only |  |
| S-053 | `inputs/raw/proposals-prior/by-stakeholder/README.md` | Index of per-stakeholder AI-drafted proposals | December 2026 | DERIVED (not evidence) | Indexed only | Plus 13 per-stakeholder files in the same folder (santa, saga-mistel, bram-tinselwood, halvard-pine, mira-tallow, pip-kettleby, eira-lund, mrs-claus, edwin-ledgerwood, tove-ambersmith, helga-vinter, juno-brightwater, greta-nordberg), all grouped under this ID; not read. |
| S-054 | `inputs/raw/knowledge-base/ (older snapshot)` | Older snapshot of the team knowledge base | before 2026-12-12 | SUPERSEDED DERIVED | Indexed only | Byte-identical to knowledge-latest: README, glossary, numbers, problems, topics.csv, and stakeholder profiles for edwin, greta, helga, juno, mrs-claus, not-yet-heard, tove. DIFFERENT (older, fewer rows): findings.csv (261 vs 294 rows), sessions.csv, constraints.md, open-questions.md, stakeholders README/bram/eira/halvard/mira/pip/saga/santa. Also _repo-AGENTS.md and _repo-README.md (copies of another repo's files). Not cited separately. |
| S-055 | `inputs/raw/hackathon-repo/challenge-brief.pdf` | PDF of the organiser slide deck | December 2026 | Duplicate of S-001 | Indexed only | Not read; S-001 text is the extraction used. |
| S-056 | `inputs/raw/README.md` | Folder readme (repo) | - | Repo document | Read | Says inputs/raw contents are git-ignored. |
| S-100 | `inputs/raw/hackathon-repo/sample_data/` (folder) | Synthetic sample datasets for Challenge F (six CSV files) | Present in repo 2026-12-13 | Organiser dataset (synthetic) | Full (via S-101 to S-106) | Folder-level ID. Cite the file-level IDs below. Brief §6 describes the datasets and their known problems. |
| S-101 | `inputs/raw/hackathon-repo/sample_data/elfhr_seasonal_extract.csv` | ElfHR seasonal extract (anonymised): 3,000 rows; elf_key, department, hall_or_team, role, seasons_worked, previous_hall_or_team, contract_start, contract_end, left_early, onboarding_completed, course_attended, preferred_language | Season 2025 sample | Organiser dataset (synthetic) | Full (aggregate only) | Labels inconsistent (18 department and 45 hall values); `left_early` blank in 518 rows; previous hall blank for 626 of 1,763 returners. Never output or join at elf level. |
| S-102 | `inputs/raw/hackathon-repo/sample_data/exit_survey.csv` | Exit survey: 2,500 responses; response_id, department, seasons_worked, prepared_score (1-5), what_helped, what_was_missing | Season 2025 sample | Organiser dataset (synthetic) | Full (aggregate only) | Finishers only; no hall, course, start date or language field; free text drawn from 18 and 22 distinct phrases. |
| S-103 | `inputs/raw/hackathon-repo/sample_data/workplace_incident_log.csv` | Workplace incident log (halls): 190 rows; incident_id, date, hall, equipment, seasons_worked, weeks_since_start, severity, description | 2025-10-06 to 2025-12-22 | Organiser dataset (synthetic) | Full (aggregate only; cells of 1 to 4 shown as `<5`) | `weeks_since_start` is calendar weeks since 6 October in 162 of 166 filled rows (E-205). No exposure hours, language or near-miss field. |
| S-104 | `inputs/raw/hackathon-repo/sample_data/hollow_page_index.csv` | The Hollow page index: 9,000 rows; page_id, title, space, author, owner, created, last_edited, views_last_season | to 2025-12-28 | Organiser dataset (synthetic) | Full | Created dates not credible for 44.5% of pages with a year in the title; owner blank or deactivated for 1,421 pages. |
| S-105 | `inputs/raw/hackathon-repo/sample_data/hollow_page_texts.csv` | Text of 203 Hollow pages (200 match the index; three, HOL-90000 to HOL-90002, do not) | to 2025-12-28 | Organiser dataset (synthetic) | Full (read in full by the data analyst) | Not a random sample of the index (mean views 8.3 against 46.7). |
| S-106 | `inputs/raw/hackathon-repo/sample_data/onboarding_course_slides.csv` | Three-day course slides: 112 rows; day, slide_no, section, title, slide_text, speaker_notes, last_revised | revised 2021-01-07 to 2022-09-25 | Organiser dataset (synthetic) | Full | 74 slides carry only a title as text. |
| S-107 | `discovery/sample-data-analysis.md` and `discovery/data-tables/*.csv` | Sample-data analysis and computed aggregate tables (data analyst, AI) | 2026-12-13 | DERIVED (AI analysis; not primary evidence) | Read; key figures spot-checked against S-101 to S-106 by the discovery lead (see E-190) | Cite the primary file (S-101 to S-106) plus the computation, and this ID for the table. The analysis used provisional IDs S-101* to S-107*: S-101 to S-106 are unchanged; the provisional S-107* (stakeholder claims, cited as `SAG-02` etc.) is S-022 (findings.csv), S-023 and S-024. |

Extraction status: **Full** = read completely and all material findings extracted; **Partial** = only the rows or parts needed were used; **Read** = read for context/verification, not an evidence source; **Indexed only** = listed, not read in detail.

## Duplicates and versions

| File | Same as | Treatment |
|---|---|---|
| `inputs/raw/transcripts/*` (10 files) | `hackathon-repo/sources/transcripts/*` (byte-identical) | Cited via hackathon-repo (S-005 to S-014) |
| `inputs/raw/organisers/{brief,company,welcome}.md` | `hackathon-repo/sources/organisers/*` (byte-identical) | S-002 to S-004 |
| `knowledge-base/` older snapshot | `hackathon-repo/knowledge-latest/` | Latest preferred (S-054 lists the differences) |
| `hackathon-repo/problems.md`, `knowledge-latest/problems.md`, `knowledge-base/problems.md` | identical | S-021 |
| `challenge-brief.pdf` | `challenge-brief.txt` | S-001 text used; PDF is S-055 |
| `12-december-team-round.md`, `13-december-bench-guide-checks.md`, `bench-guide-checks-description.md` | exist only under `hackathon-repo/sources/transcripts/` | S-015, S-016, S-017 |

## Known gaps in the source set

- Twenty short sessions of 10 December (evening) and 11 December (morning) have no transcript in Git; only rows in `findings.csv` (S-022) exist. Evidence from them is marked secondary.
- The transcription of Halvard Pine's question tally had still not been received at capture time ([S-018: sources/README.md]) and is not in `inputs/raw/`. The six synthetic datasets are now present and registered as S-100 to S-106 (they were listed as missing in S-018, which pre-dates their arrival).
- Tove, Mrs. Claus, Edwin, Helga, Juno and Greta appear only in group-round answers ([S-007], [S-008]) or untranscribed sessions; the host stated Mrs. Claus and Edwin could not be interviewed alone ([S-009 §3], [S-010 §2]).
- Not read in full: stakeholder profiles S-028 to S-040, `constraints.md`, `open-questions.md`, proposals S-049 to S-053.
