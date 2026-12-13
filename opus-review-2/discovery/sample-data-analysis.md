# Sample-data analysis: Challenge F, Elf Onboarding

| | |
|---|---|
| Status | DRAFT for pod review. Not a gate deliverable. No approver yet (Gate A not reached). |
| Prepared | 2026-12-13, data analyst role (AI-drafted; a human must review before any figure is quoted outside the pod) |
| Data | `inputs/raw/hackathon-repo/sample_data/` (six synthetic CSVs, Season 2025) |
| Scope | Aggregate analysis only. No row-level or elf-level output. No join between datasets at elf level (Saga `SAG-42`, `EIR-26`: refused). Datasets share no key anyway. |
| Computed tables | `discovery/data-tables/*.csv` (aggregates; incident cells with 1 to 4 events shown as `<5`) |
| Scripts | Kept outside the repo (scratchpad `analysis/`), not committed. Every number below comes from those scripts. |

**Source IDs.** Registered 2026-12-13 in `evidence/source-index.md` (S-100 to S-106 for the files; this analysis itself is S-107). The `*` IDs below are the analyst's provisional IDs: S-101 to S-106 are unchanged; provisional S-107* (stakeholder claims cited as `SAG-02` etc.) is S-022 / S-023 / S-024 in the index.

| Proposed ID | File | Rows |
|---|---|---|
| S-101* | `elfhr_seasonal_extract.csv` (ElfHR extract) | 3,000 |
| S-102* | `exit_survey.csv` | 2,500 |
| S-103* | `workplace_incident_log.csv` | 190 |
| S-104* | `hollow_page_index.csv` | 9,000 |
| S-105* | `hollow_page_texts.csv` | 203 |
| S-106* | `onboarding_course_slides.csv` | 112 |
| S-107* | `knowledge-latest/` (numbers.md, constraints.md, findings.csv): stakeholder claims, cited by finding ID such as `SAG-02` | n/a |

**Labels.** FACT = computed from the cited file by the stated filter. AI INTERPRETATION = my reading of facts. ASSUMPTION = needs logging in `evidence/assumptions-register.md` (I did not edit it; see section 9). CUSTOMER OPINION is used only when quoting a stakeholder finding.

**What the sample is.** The brief calls these "synthetic samples ... realistic, so expect the same problems as the real data" (brief §6). Nothing here is a measurement of the real population. A "finding" is a property of the sample; it matters because the real extracts are expected to behave the same way.

---

## 0. Top findings (one screen)

| # | Finding | Label | Section |
|---|---|---|---|
| 1 | The 98% onboarding completion figure is reproduced only if the 437 one-day (late start) elves are left out: 2,511 of 2,563 three-day elves have `onboarding_completed = Y` (97.97%). Across all 3,000 rows `Y` is 86.5%. 269 rows are blank, all of them one-day elves. | FACT | 3.3 |
| 2 | Prepared "well" (score 4 or 5) is 36.4% overall, but **25.7% for first-season elves (n=843) against 42.0% for returners (n=1,551)**. Nobody had made this split (`SAG-30`). | FACT | 4.2 |
| 3 | Three of the stakeholder figures reproduce from the sample: same hall on return 45.0% (blanks excluded), early leaving 13.3% of first-season elves (from contract dates), 31.8% of first-season elves with a language other than English/German. | FACT | 2 |
| 4 | The `left_early` field hides leavers: it is blank in 518 rows (17.3%); 99 of those blank rows have a contract that ended before 23 December, while none of the 2,331 `N` rows did. First-season early leaving is 8.1% by flag but 13.3% by contract dates. | FACT | 3.2 |
| 5 | Late-start (1-day) versus 3-day first-season elves: early leaving by contract dates 14.4% vs 12.9% (p=0.57); by flag 12.7% vs 8.8% (p=0.09). The sample does not show a clear effect either way. | FACT | 3.4 |
| 6 | **`weeks_since_start` in the incident log is the calendar week since 6 October in 162 of 166 filled rows**, for first-season elves and returners alike. It is not time since the elf started in the hall. 61.1% of incidents fall in the first four calendar weeks against 34.8% of hall elf-days in the ElfHR sample. | FACT | 5.2 |
| 7 | The "two thirds of returner incidents are in a hall new to the elf" claim is not reproduced. Text tags mark 29 of 78 returner incidents (37.2%) as experienced elf new to the hall; two thirds would need at least 52. The text cannot confirm familiarity for the other 49. | FACT | 5.4 |
| 8 | First-season elves are over-represented in incidents: 112 observed (58.9%) vs 72.9 expected (38.4%) if incidents followed the calendar-matched mix of active hall elves (ratio 1.54). Exposure hours are unknown, so this is not an incident rate. | FACT + AI INTERPRETATION | 5.3 |
| 9 | Lathe (32) and soldering station (31) account for 33.2% of the 190 incidents. All 32 lathe incidents describe a guard, chuck or sleeve lapse. No slide mentions any of the 21 equipment types in the log. 56.8% of incidents (108) are on equipment with no wiki page title match. | FACT | 5.5, 8 |
| 10 | Hollow: 61.0% of pages not edited in 3 years, 15.8% (1,421) without an active owner, 32.1% with zero views, top 10 pages = 70.9% of all views. The 203 page texts contain three mutually contradictory instructions for logging a reject, and opposite statements on board revision D and on roster swaps. | FACT | 6 |
| 11 | All 112 slides were last revised between 2021-01-07 and 2022-09-25; 74 (66%) carry only their title as text; 0 mention equipment, guards, station cards, veterans or translation. Five slides contain facts that conflict with other sources. | FACT | 7 |
| 12 | `previous_hall_or_team` is blank for 626 of 1,763 returners (35.5%). Returners who went back to the same hall left early less often than moved returners (2.4% vs 4.8% by flag, p=0.085; no difference by contract dates). Inconclusive. | FACT | 3.5 |

---

## 1. Method notes

- Python 3.14, pandas, scipy, statsmodels. Wilson 95% intervals for proportions. Chi-square or Fisher tests; p-values are unadjusted and many cuts were run, so treat p between 0.01 and 0.1 as hints only.
- **Canonical labels (AI INTERPRETATION, my mapping).** ElfHR department: 18 raw values mapped to 5 (Workshops = Workshops, Workshop, WS, Production; Depot & Hubs = Inventory and Procurement, Inventory, Depot & Hubs, Logistics; Letters Office = Letters Office, LO, Letters; Family Relations = Family Relations, FR, Family Help Desk; Other = Other, IT, Quality, Facilities). Hall or team: 45 raw values mapped to 23 (six halls, Central Depot, Hubs 1 to 7, Seasonal Pools A to E kept separate, other teams). Mapping "Production" to Workshops and "Logistics" to Depot & Hubs is a guess.
- **Newness.** First-season = `seasons_worked == 1` (1,237); returner = `seasons_worked > 1` (1,763). ElfHR treats a returning contract as a new hire (`SAG-01`), so `seasons_worked` could understate returners. See 4.5.
- **Early leaving, three definitions.** (a) flag: `left_early` in {Y, yes}, rate over rows where the flag is not blank; (b) contract: `contract_end - contract_start <= 21 days`, over all rows (independent of the flag); (c) upper bound: flagged plus blank-flag rows whose `contract_end < 2025-12-23`.
- **Same hall.** Canonical `hall_or_team` equals canonical `previous_hall_or_team`, among returners with a non-blank previous hall. Seasonal Pools A to E are treated as distinct teams.
- **Hall subset.** "Six halls" = Woodcraft, Textiles, Electronics, Books & Games, Assembly & Wrapping, Repair & Refurbish after canonicalising (1,876 rows).
- **Small cells.** Saga's condition is "small cells suppressed" with no number (`SAG-42`). I show incident counts of 1 to 4 as `<5` (ASSUMPTION A-new-1).

---

## 2. Stakeholder and brief figures against the sample

[FACT] unless stated. Table saved as `data-tables/claims_reproduction.csv`.

| Claim (source) | Computation | Result | Verdict |
|---|---|---|---|
| New elves ~40% (brief §5) | S-101: `seasons_worked==1` / 3,000 | 1,237 = 41.2% | consistent |
| Completion 98% (brief §5; `SAG-03`) | S-101: `onboarding_completed==Y` among `course_attended==3-day` | 2,511/2,563 = 97.97% | reproduced only with 1-day elves excluded. All rows: 2,595/3,000 = 86.5%. Non-blank rows: 2,595/2,731 = 95.0% |
| About 900 late starters of ~9,500 = 9.5% (`SAG-15`, `SAG-47`) | S-101: `course_attended` = 1-day (late start) | 437/3,000 = 14.6% | sample share is higher than the stated population share; cannot say which is right |
| Same hall on return ~45% (`SAG-02`) | S-101: returners, non-blank previous hall, canonical match | 512/1,137 = 45.0% | reproduced when blanks are excluded. With blanks counted as "not same": 512/1,763 = 29.0% |
| Early leavers ~14% in first three weeks (`SAG-05`) | S-101: first-season, contract length <= 21 days | 164/1,237 = 13.3% | reproduced via contract dates. Flag only: 100/1,237 = 8.1% |
| ~30% first language neither English nor German (`SAG-07`) | S-101: first-season, `preferred_language` not English/German after expanding EN, DE etc. | 393/1,237 = 31.8% | reproduced. Returners 10.5% (185/1,763); all 19.3% |
| Prepared well 38% (brief §5) | S-102: `prepared_score >= 4` | 910/2,500 = 36.4% (95% CI 34.5 to 38.3) | not exactly reproduced. Share with score = 3 is 951/2,500 = 38.0%; a definition mix-up is possible but cannot be confirmed |
| 58% of ~190 incidents involve an elf in first three weeks in hall (`SAG-08`) | S-103: `seasons_worked==1` 112/190; `weeks_since_start<=3` 101/190 (60.8% of 166 filled) | 58.9% / 53.2% | nearest match is `seasons_worked==1`, a different construct from "first three weeks in the hall". See 5.2 |
| Two thirds of returner incidents in a hall new to the elf (`SAG-09`) | S-103: returners 78; description text says experienced/normally works elsewhere/returning first season in hall | 29/78 = 37.2% (lower bound) | not reproduced |
| Wiki 61% not edited in three years (`PIP-01`) | S-104: `last_edited < 2022-10-06` | 5,491/9,000 = 61.0% | reproduced (64.6% at reference date 2025-12-23) |
| Wiki ~1,400 pages without owner (`PIP-01`) | S-104: owner blank (1,223) or "(deactivated user)" (198) | 1,421 = 15.8% | reproduced |
| ~190 incidents (brief §5) | S-103 row count | 190 | reproduced |
| ~120 slides, revised 2022 (brief §6; `SAG-18`) | S-106 | 112 rows, 2021-01-07 to 2022-09-25 (19 dated 2021, 93 dated 2022) | consistent |

[AI INTERPRETATION] The 14%, 45%, 30% and 61% figures look like they were produced from the same kind of extract, which supports using this sample as a stand-in for the real one. It does not prove they were produced that way.

---

## 3. ElfHR seasonal extract (S-101*, n = 3,000)

### 3.1 Data quality

| Check | Result [FACT] |
|---|---|
| Duplicate `elf_key` | 0 |
| Rows identical on all columns except `elf_key` | 231. Not treated as duplicates: keys differ and the columns are low-cardinality, so coincidence is expected. Flagged only. |
| Department labels | 18 raw values for 5 canonical groups; 687 rows (22.9%) use a non-primary label (WS, Workshop, Production, LO, FR, ...) |
| Hall or team labels | 45 raw values for 23 canonical; 488 rows (16.3%) use a variant label. In the six-hall subset 26.0% of rows use a variant (A&W, WOOD, Hall 3 - Electronics, ...) |
| `previous_hall_or_team` blank | 1,863 rows overall: 1,237 first-season (correct, none has a previous hall) and 626 of 1,763 returners (35.5%). Blank share is flat across seasons bands (31% to 38%) and departments (28% to 38%) |
| `left_early` | Y 107, `yes` 44, N 2,331, blank 518 (17.3%). Two spellings for yes. Blank share is similar across new/returner (17.5% / 17.1%), course (17.2% / 17.4%) and department (12% to 18%) |
| `left_early` vs contract | No `N` row has a contract shorter than the standard end. 105 of 107 `Y` and all 44 `yes` rows have an early end. Of 518 blank rows, 99 (19.1%) ended before 2025-12-23. See 3.2 |
| `left_early = Y` but long contract | 2 rows (one ends 2026-01-03, one ends 2025-12-23) |
| `contract_end` | 2,727 rows (90.9%) end 2025-12-23; 25 end after it (23 on 2026-01-15, one 2026-01-03, one 2025-12-26); no end before start |
| `contract_start` | 2025-10-06: 2,563; 10-13: 90; 10-20: 179; 10-27: 90; 11-03: 78 |
| `onboarding_completed` | Y 2,595, N 136, blank 269. All 269 blanks are one-day elves (61.6% of the 437). No blanks among three-day elves |
| `course_attended` | 3-day 2,563 (exactly the 2025-10-06 starters); 1-day (late start) 437 (all later starters) |
| `seasons_worked` | 1 to 24; 89 rows above 10. ElfHR dates from 2016 (company §5), so values above 10 depend on pre-ElfHR history. Cannot check |

[AI INTERPRETATION] A blank `left_early` is not "no". The `N` value is clean (never contradicted by contract dates); blank is where unrecorded leavers sit. Any early-leaving metric based on the flag undercounts.

### 3.2 Early-leaving baselines

Definitions in section 1. Table `data-tables/hr_early_leaving_by_course_and_newness.csv`.

| Group | n | flag blank | flagged | flag rate (of non-blank) | 95% CI | contract <= 21 d (of all) |
|---|---|---|---|---|---|---|
| All | 3,000 | 518 | 151 | 6.1% | 5.2 to 7.1 | 6.1% (184) |
| First-season | 1,237 | 216 | 100 | 9.8% | 8.1 to 11.8 | 13.3% (164) |
| Returner | 1,763 | 302 | 51 | 3.5% | 2.7 to 4.6 | 1.1% (20) |

[FACT] In first-season rows all 100 flagged leavers had contracts of 21 days or less, and 64 more first-season rows have a blank flag with a contract of 21 days or less (5.2% of first-season). For returners 51 are flagged but only 20 have contracts of 21 days or less, so "left early" in returners often means later than three weeks.

### 3.3 Onboarding completion and course attended

[FACT]

| course_attended | n | onboarding_completed Y | N | blank |
|---|---|---|---|---|
| 3-day | 2,563 | 2,511 (98.0%) | 52 | 0 |
| 1-day (late start) | 437 | 84 (19.2%) | 84 | 269 |

[AI INTERPRETATION] "Completed" means attendance (`SAG-03`). The 98% in the brief is consistent with a denominator of three-day attendees only; late starters either fall outside it or are recorded differently. The pod should not reuse "98% completed" as if it covered all elves. Of the 437 one-day elves, 306 are first-season (24.7% of all first-season elves) and 131 are returners (7.4% of returners).

### 3.4 Course attended and early leaving (hypothesis from P-01, P-02)

[FACT] Table `hr_early_leaving_by_course_and_newness.csv`.

| Group | n | flagged / non-blank | flag rate (CI) | contract <= 21 d |
|---|---|---|---|---|
| First-season, 3-day | 931 | 68 / 770 | 8.8% (7.0 to 11.0) | 120 = 12.9% |
| First-season, 1-day | 306 | 32 / 251 | 12.7% (9.2 to 17.4) | 44 = 14.4% |
| Returner, 3-day | 1,632 | 46 / 1,351 | 3.4% (2.6 to 4.5) | 17 = 1.0% |
| Returner, 1-day | 131 | 5 / 110 | 4.5% (2.0 to 10.2) | 3 = 2.3% |

Tests among first-season: chi-square on contract <= 21 d, p = 0.57; on flag, p = 0.091. Logistic regression (first-season; one-day, Workshops dummy, language group): one-day coefficient 0.095 (p = 0.62) for contract <= 21 d; for the flag alone (one-day, Workshops), 0.400, odds ratio 1.49 (95% CI 0.95 to 2.34, p = 0.080).

[AI INTERPRETATION] The hypothesis "the one-day course raises early leaving" is neither supported nor ruled out. Direction is the same in both measures, the interval is wide, and the flag has 17% missing. Confounders: late starters have different start weeks, may differ in hall and language, and reaching 21 days is only possible for later-starting elves inside the season. Causation cannot be shown.

### 3.5 Returners: same hall versus moved (hypothesis from P-03)

Previous-hall state for the 1,763 returners [FACT]: blank 626 (35.5%), different 625 (35.5%), same 512 (29.0%). Same-hall share among non-blank: 45.0% (six halls only: 706 non-blank rows, 45.2%).

| Returner group | n | flagged / non-blank | flag rate | contract <= 21 d |
|---|---|---|---|---|
| Same hall or team | 512 | 10 / 414 | 2.4% | 5 = 1.0% |
| Different hall or team | 625 | 25 / 523 | 4.8% | 8 = 1.3% |
| Previous hall blank | 626 | 16 / 524 | 3.1% | 7 = 1.1% |

Chi-square same vs different: flag p = 0.085; contract <= 21 d p = 0.84. Table `hr_returners_early_leaving_by_previous_hall_state.csv`.

[AI INTERPRETATION] Moved returners are about twice as likely to be flagged as early leavers, but the numbers are small (35 flagged in total), the contract-based measure shows no difference, and a "hall change" is a mix of choices and placements. Saga said this comparison "could be new work at team level" (`SAG-40`); this is a first look, not a finding. A fix based on "put returners back in their hall" cannot lean on this.

### 3.6 Early leaving by seasons, department, hall, language (exploratory)

[FACT] Tables `hr_early_leaving_by_seasons_band.csv`, `..._by_dept_newness.csv`, `..._by_hall_newness.csv`, `..._by_language_group.csv`, `..._by_onboarding_completed.csv`.

| Cut | Result |
|---|---|
| Seasons band, flag rate | 1: 9.8% (n=1,237); 2: 2.9% (464); 3: 3.2% (378); 4 to 5: 5.3% (405); 6 to 10: 3.0% (427); 11+: 1.4% (89). Contract <= 21 d: 13.3%, 1.1%, 1.9%, 1.0%, 0.9%, 0.0% |
| First-season by department, contract <= 21 d | Family Relations 19.5% (n=87); Other 17.6% (51); Depot & Hubs 15.7% (178); Letters Office 13.5% (148); Workshops 11.6% (773). Chi-square p = 0.16 (flag p = 0.66): not distinguishable |
| First-season by hall, contract <= 21 d | Textiles 17.0% (106); Repair & Refurbish 14.5% (62); Electronics 14.1% (128); Books & Games 9.9% (142); Woodcraft 9.5% (126); Assembly & Wrapping 9.1% (209). p = 0.26 (flag p = 0.36): not distinguishable |
| First-season by language, contract <= 21 d | English 10.0% (508); German 16.7% (336); other 14.5% (393). p = 0.014 by contract dates but p = 0.40 by flag: inconsistent |
| First-season by `onboarding_completed`, contract <= 21 d | N 19.5% (n=77), Y 12.7% (968), blank 13.5% (192). Flag: N 16.9%, Y 8.8% (p = 0.055). Reverse causation is likely: an elf who left in week 2 may be recorded as not completing |

[AI INTERPRETATION] The one robust pattern is first-season versus returner: 13.3% vs 1.1% on contract dates (flag p < 1e-9). Department, hall and language differences are within noise at this sample size, so a hall-level early-leaving ranking would be unsafe.

### 3.7 Language (hypothesis from P-08)

[FACT] After expanding abbreviations (EN, DE, FR ...), 17 languages occur besides English (1,505 rows) and German (917); no other language exceeds 51 rows (French). Non-English/German share: first-season 31.8%, returners 10.5%. Saga said she has no list of languages (`SAG-36`): the extract has a `preferred_language` field with 30 raw spellings (11 abbreviations duplicate full names).

---

## 4. Exit survey (S-102*, n = 2,500)

### 4.1 Data quality

[FACT]

| Check | Result |
|---|---|
| Duplicate `response_id` | 0 |
| Rows identical on all other columns | 129 (expected because free text is drawn from a small phrase set) |
| `department` | 18 raw labels, 5 canonical; 25.4% of rows use a variant label |
| `seasons_worked` blank | 106 (4.2%) |
| Free text | `what_helped` has 18 distinct values, `what_was_missing` 22. 26.8% of "helped" and 24.1% of "missing" answers are blank, "-", "n/a", "ok", "nothing" or "nothing really"; both are non-informative in 5.9% of rows |
| Fields absent | No hall, no `course_attended`, no start date, no language, no `left_early` link |
| Coverage | Finishers only (brief §5, `SAG-04`). Response rate unknown |
| Respondent mix vs ElfHR extract | Department mix near identical (Workshops 62.5% in both). First-season share of respondents with known seasons 35.2% vs 41.2% in the extract |

### 4.2 Prepared score by seasons worked and department

[FACT] Tables `survey_prepared_by_newness.csv`, `survey_prepared_by_seasons_band.csv`, `survey_prepared_by_department.csv`, `survey_prepared_by_dept_newness.csv`.

| Group | n | Mean score | Score 4 or 5 (95% CI) | Score 1 or 2 |
|---|---|---|---|---|
| All | 2,500 | 3.15 | 36.4% (34.5 to 38.3) | 25.6% |
| First-season | 843 | 2.88 | 25.7% (22.9 to 28.8) | 35.8% |
| Returner | 1,551 | 3.30 | 42.0% (39.6 to 44.5) | 20.2% |
| Seasons blank | 106 | 3.23 | 38.7% | 22.6% |
| By seasons band | 1: 25.7% (843); 2: 43.0% (421); 3: 40.1% (289); 4 to 5: 43.8% (409); 6 to 10: 42.2% (334); 11+: 35.7% (98) | | | |

First-season vs returner: Mann-Whitney p = 1.5e-22; top-2 chi-square p = 3.4e-15; Spearman rho (seasons, score) = 0.17.

By department (top-2): Workshops 36.0% (1,562); Depot & Hubs 37.2% (371); Letters Office 39.3% (280); Family Relations 35.8% (215); Other 31.9% (72). Within each department first-season is lower than returners (Workshops 24.7% vs 42.1%; Depot & Hubs 24.4% vs 44.4%; Letters Office 31.1% vs 42.3%; Family Relations 29.4% vs 39.1%).

[AI INTERPRETATION] "38% prepared well" hides a large first-season/returner gap. Returners rate preparation higher, which is consistent with prior experience compensating for a generic course rather than the course doing the work. Differences between departments are small. The survey reaches finishers only, so first-season elves who left early (13.3% by contract dates) are missing from the 25.7%.

### 4.3 What helped: coded themes

[FACT] Free text coded to themes by exact phrase match (every phrase mapped; mapping in `survey_what_helped_phrase_counts.csv`). Coding is mine (AI INTERPRETATION); the free text is limited to 18 distinct strings.

| Theme (phrases) | n | % of 2,500 | First-season % | Returner % |
|---|---|---|---|---|
| People: veterans, buddy, lead, peers (old hands in my hall 151; my buddy at the station 143; my team lead 140; the people 139; asking the same veteran 100 times 135; a returner translated for me 135) | 843 | 33.7% | 33.8% | 33.3% |
| Non-informative (nothing really, n/a, ok, "-", blank) | 670 | 26.8% | 28.0% | 26.4% |
| Written aids at the hall (hall whiteboard 152; laminated cards at the station 142; Hollow page about rosters 143) | 437 | 17.5% | 16.1% | 18.2% |
| Prior experience (my previous seasons 157; being back in my old hall 125) | 282 | 11.3% | 11.2% | 11.5% |
| Time on the job (second week, when I finally knew where things are) | 135 | 5.4% | 5.6% | 5.4% |
| Classroom course (the safety video) | 133 | 5.3% | 5.3% | 5.3% |

[FACT] The only classroom item named as helpful is the safety video (133, 5.3%); no phrase mentions the Charter, ElfHR, payroll or the Hollow course content. Mean prepared score does not differ by helped-theme (Kruskal-Wallis p = 0.42).

### 4.4 What was missing: coded themes

[FACT] Mapping in `survey_what_was_missing_phrase_counts.csv`; table `survey_missing_themes.csv`.

| Theme (phrases) | n | % | Mean score | Score 4+ | First-season % | Returner % |
|---|---|---|---|---|---|---|
| Non-informative | 603 | 24.1% | 3.66 | 65.5% | 23.4% | 24.8% |
| Station or machine-specific training (safety for my machine, not a video 96; which board revision is which 89; how to use my station 84; how to log rejects in FORGE 84; anything about my actual job 76) | 429 | 17.2% | 2.86 | 20.3% | 22.9% | 13.8% |
| Hall-specific orientation (I know the job but not this hall 123; the hall's own rules 72; a map of the hall 72; where things are kept 54) | 321 | 12.8% | 2.92 | 19.6% | 11.0% | 13.3% |
| Veteran time, who to ask, feeling in the way (more time with the veteran 132; I felt I was in the way 94; who to ask when the veteran is busy 83) | 309 | 12.4% | 3.55 | 56.6% | 13.5% | 11.8% |
| Returners repeat the same 3 days | 232 | 9.3% | 3.09 | 31.5% | 4.6% | 11.7% |
| Placement: not put back in my old hall | 211 | 8.4% | 2.87 | 19.0% | 4.0% | 11.0% |
| Look-up access and wiki currency (can't look anything up on the floor 81; Hollow pages out of date 77) | 158 | 6.3% | 2.85 | 20.3% | 8.2% | 5.4% |
| Language (training in my language) | 92 | 3.7% | 2.64 | 21.7% | 4.9% | 3.2% |
| Other: more breaks | 73 | 2.9% | 2.73 | 17.8% | 4.0% | 2.5% |
| Late start, only one day | 72 | 2.9% | 2.79 | 16.7% | 3.4% | 2.6% |

Differences in mean score across missing-themes: Kruskal-Wallis p = 3e-71. The same pattern holds inside first-season and inside returners (`survey_prepared_by_missing_theme_within_newness.csv`).

Tests: station/machine theme first-season 22.9% vs returners 13.8% (p = 2e-8). Hall-specific orientation 11.0% vs 13.3% (p = 0.13).

Returners mentioning any of the three returner-specific gaps (same three days, not back in old hall, know the job but not this hall): 467 of 1,551 (30.1%); their mean score is 3.04 against 3.41 for other returners.

[AI INTERPRETATION]
- The largest informative gap is "what the elf needs at their own station": 17.2% overall, 22.9% of first-season. That is the content the classroom week cannot carry (section 7), and it is the place where the Hollow's contradictions bite (section 6): FORGE rejects (84 mentions) and board revisions (89 mentions) are exactly the topics with conflicting pages.
- A combined "veteran time" theme scores *high* (3.55): respondents who ask for more time with the veteran were already well served. It signals demand for veteran time, not failure. The `more time with the veteran` phrase alone averages 4.35, the highest of any missing-phrase.
- 3.7% mention language, against 31.8% of first-season elves in the extract with neither English nor German. Survey language is not recorded, so the two cannot be compared at elf level; the survey does not support or contradict language harm.
- Only 2.9% mention the late start while 14.6% of the ElfHR sample were late starters (9.5% by the ~900 claim). Late starters may answer less, may leave earlier, or may not link their gaps to the shorter course. Cannot tell.

### 4.5 Internal inconsistency worth knowing about

[FACT] 158 of 843 first-season respondents (18.7%) chose a phrase that only makes sense for a returner: "my previous seasons" or "being back in my old hall" as what helped (94), or "the same 3 days again - I've done it before", "being put back in my old hall" as missing (73; overlap 9). Among returners 38.0% use these phrases. By contrast "I know the job, but not this hall" appears 115 times for returners and 0 times for first-season.

[AI INTERPRETATION] Either `seasons_worked = 1` understates returners (consistent with ElfHR treating returners as new hires, `SAG-01`), or the free text is loosely tied to the respondent. If the first, the first-season vs returner gap in 4.2 is understated. Cannot distinguish. Raise with Saga before quoting 25.7% vs 42.0% externally.

### 4.6 What the survey cannot show

[FACT] No hall, no course version, no start week, no early-leaver link, no response-rate denominator. Preparedness by hall, by one-day vs three-day, or by same-hall vs moved returner cannot be computed from it.

---

## 5. Incident log (S-103*, n = 190)

### 5.1 Data quality

[FACT]

| Check | Result |
|---|---|
| Duplicate `incident_id` | 0; no repeated rows |
| Dates | 2025-10-06 to 2025-12-22 |
| `hall` | 18 raw labels, 6 canonical; 35 rows (18.4%) use a variant (ELEC, Hall 2 - Textiles, ...) |
| `weeks_since_start` blank | 24 (12.6%): 10 first-season, 14 returners |
| `weeks_since_start` meaning | Equals whole weeks since 2025-10-06 in 162 of 166 filled rows (correlation 0.999); the other 4 are 11 where 10 is the maximum possible. See 5.2 |
| `seasons_worked` | 1 to 18; 112 rows = 1 |
| Severity | minor 89, first aid 60, lost time 36, serious 5 |
| Free text | Each description is a base event plus an optional context sentence. 75 rows (39.5%) carry a context sentence, 115 (60.5%) none |
| Language | The log has no language field (`SAG-24`) |
| Exposure | No hours or headcount; no near-miss field |

### 5.2 Weeks since start is calendar time, not tenure

[FACT] For rows with a value, `weeks_since_start` = `floor((date - 2025-10-06)/7)` in 162 of 166 rows. This holds equally for first-season (100 of 102) and returner rows (62 of 64). After 3 November, none of the 65 filled rows has a value of 3 or lower, although 14.6% of ElfHR-sample elves started between 13 October and 3 November.

[AI INTERPRETATION] The field behaves as "weeks since the season opened", not "weeks since the elf started in this hall" (the brief's wording, `SAG-09`). So:
- "58% in the first three weeks" cannot be an elf-level tenure measure from this field. The nearest equivalent in the log is `seasons_worked == 1` (112 of 190, 58.9%), which counts a first season, not three weeks.
- Any analysis of "weeks since start by seasons worked" mostly reproduces the calendar.
- A fix: the real log must record the elf's start week in the hall. Needs Saga to check how the field is calculated.

Calendar distribution [FACT]: incidents by calendar week from 6 October: 22, 28, 31, 35, then 7, 10, 11, 8, 12, 6, 17, 3 (weeks 4 to 11). First four weeks hold 116 incidents (61.1%). In the ElfHR sample, 34.8% of active hall elf-days (contract dates, six halls) fall in those four weeks. Ratio 1.75; odds ratio 2.9. Table `incidents_by_calendar_week_vs_hr_exposure.csv`.

[AI INTERPRETATION] Incidents are concentrated in October when most elves are new to the season and to their hall. Hours worked would rise in December (410,000 overtime hours 1 to 15 December, ElfHR via brief §5), which would make the October excess larger, not smaller; but I cannot measure it.

### 5.3 By seasons worked, severity and context

[FACT] Tables `incidents_by_seasons_band.csv`, `incidents_severity_by_group.csv`, `incidents_description_context_tags.csv`.

| Seasons worked | Incidents | % | Lost time or serious | Median weeks field |
|---|---|---|---|---|
| 1 | 112 | 58.9% | 27 | 3 |
| 2 | 26 | 13.7% | 5 | 3.5 |
| 3 | 14 | 7.4% | <5 | 2.5 |
| 4 to 5 | 19 | 10.0% | 5 | 3 |
| 6+ | 19 | 10.0% | <5 | 3 |

Calendar-matched expectation [FACT]: using the ElfHR sample's mix of first-season and returner elves actively on contract in the six halls on each incident date, expected first-season incidents = 72.9 (38.4%); observed 112 (ratio 1.54, normal-approximation z = 5.8). Odds ratio of first-season, observed vs ElfHR hall population (41.2% first-season): 2.0.

[AI INTERPRETATION] First-season elves appear in incidents about 1.5 times as often as their share of elf-days. This assumes the incident log covers the same population as the ElfHR extract (seasonal elves in the halls); the log's `seasons_worked` up to 18 suggests it might include permanent elves too. Exposure per elf (hours at hazardous stations) is unknown.

Severity [FACT]: lost time or serious 27 of 112 first-season (24.1%) vs 14 of 78 returners (17.9%); Fisher p = 0.37. No severity difference is demonstrated. By weeks band the share is 19.8% for weeks 0 to 3, 25.8% for 4 to 7, 26.5% for 8+ (chi-square p = 0.63).

Context sentences [FACT]:

| Context in description | Incidents | % of 190 | Median seasons |
|---|---|---|---|
| New elf, shadowing | 21 | 11.1% | 1 |
| First week on the station | 13 | 6.8% | 1 |
| Veteran was with another new elf | 12 | 6.3% | 1 |
| Experienced elf, new to this hall | 11 | 5.8% | 6 |
| Normally works in <other hall> | 9 | 4.7% | 4 |
| Returning elf, first season in <hall> (usually <other hall>) | 9 | 4.7% | 3 |
| None | 115 | 60.5% | 1 |

[AI INTERPRETATION] 33 incidents (17.4%) are explicitly about shadowing or a veteran stretched across several new elves. This is the only direct trace of the veteran-capacity problem (P-07) in the data, and it is a floor: 115 rows have no context sentence.

### 5.4 Experienced elf new to the hall (hypothesis from P-03)

[FACT] Of the 78 returner incidents (`seasons_worked > 1`), 29 carry one of three "new to hall" phrases (11 "Experienced elf, new to this hall"; 9 "Normally works in <hall>", the stated hall always differs from the incident hall; 9 "Returning elf, first season in <hall> (usually <hall>)") = 37.2%. No first-season row carries these phrases. For the 29: 7 lost time (24.1%), 0 serious, weeks median 3; halls Woodcraft 8, Electronics 8, Assembly & Wrapping 5, others <5; spread over 16 equipment types, only the soldering station reaches 5. For the other 49 returner rows: 7 lost time or serious (14.3%).

Population comparison [FACT]: among ElfHR returners in the six halls with a known previous hall, 54.8% (387 of 706) were in a different hall from the previous one; counting blanks as unknown, 35.1% were different, 28.9% same, 36.0% blank.

[AI INTERPRETATION] The log gives no evidence that returners new to a hall are over-represented in incidents: 37.2% tagged (a lower bound) sits inside the range 35% to 55% of returners who were moved. But the lower bound cannot rule out Saga's two thirds: 52 of 78 would need 23 of the 49 untagged rows to be new-hall. The text was not designed to carry this. The incident log does not have a previous-hall field; Saga said so (`SAG-09`). The honest status: not reproducible, not refuted. A real fix needs a previous-hall field in the incident form, aggregated only.

### 5.5 Equipment, hall and theme

[FACT] Tables `incidents_by_equipment.csv`, `incidents_by_hall.csv`, `incidents_by_theme.csv`, `incidents_vs_hr_hall_headcount_share.csv`.

| Equipment | Incidents | % | First-season | Lost time or serious |
|---|---|---|---|---|
| Lathe | 32 | 16.8% | 16 | 6 |
| Soldering station | 31 | 16.3% | 18 | 9 |
| Tape gun | 13 | 6.8% | 9 | <5 |
| Sewing machine | 11 | 5.8% | 7 | <5 |
| Sander | 11 | 5.8% | 7 | <5 |
| Band saw | 10 | 5.3% | <5 | 5 |
| Pallet jack | 9 | 4.7% | 5 | <5 |
| Shrink wrapper | 9 | 4.7% | 5 | <5 |
| Conveyor | 8 | 4.2% | 6 | <5 |
| Guillotine | 8 | 4.2% | 6 | <5 |
| 11 further equipment types | 48 combined | 25.3% | n/a | n/a |

Equipment maps to exactly one hall each (e.g. lathe, sander, band saw: Woodcraft; soldering station, battery charger: Electronics).

Halls: incidents 54 Woodcraft (28.4%), 44 Electronics (23.2%), 39 Assembly & Wrapping (20.5%), 24 Textiles (12.6%), 15 Repair & Refurbish (7.9%), 14 Books & Games (7.4%). Against hall share of the ElfHR sample's hall elves: Woodcraft 1.62x, Electronics 1.40x, Repair & Refurbish 1.03x, Textiles 0.87x, Assembly & Wrapping 0.71x, Books & Games 0.49x.

Themes (my coding of the base description) [FACT counts, AI INTERPRETATION coding]: cut, needle, blade, abrasion 59 (31.1%); burn, hot tool, steam 49 (25.8%); guard or interlock 34 (17.9%); pinch, caught, run over 22 (11.6%); fume extraction 8; eye or goggles 6; battery 5; lifting 4; electric shock 3. A "safeguard not used or not known" reading (guard, interlock, extractor, goggles, iron left out of holder) covers 50 incidents (26.3%), of which 56% involve first-season elves; 5 say "Did not know guard interlock had to be reset". All 32 lathe incidents are in this group; for the soldering station it is 10 of 31.

Near misses [FACT]: 3 rows ("Near miss, hand under blade"), all guillotine in Books & Games, 1.6% of 190, consistent with Halvard's and Bram's view that near misses are not logged (`HAL-11`, `BRA-15`).

[AI INTERPRETATION] Woodcraft and Electronics over-index on incidents. Two stations (lathe and soldering) are one third of the log. A first-slice that targets those stations covers 63 of 190 incidents.

---

## 6. The Hollow (S-104* index n = 9,000; S-105* texts n = 203)

### 6.1 Data quality

[FACT]

| Check | Result |
|---|---|
| Duplicate `page_id` | 0 |
| Dates | Created 2013-01-01 to 2025-12-28; `last_edited` 2013-01-07 to 2025-12-28; none edited before created. 8 pages are dated 24 to 28 December 2025 (after the season end) |
| `created` credibility | 667 of 1,498 pages (44.5%) with a year in the title (Season YYYY retrospective, Rota YYYY, Meeting notes YYYY-...) were created before that year, e.g. a "Season 2023 retrospective" created 2014-10-06. Created and edited dates are unreliable for these pages |
| `owner` | blank 1,223 (13.6%), "(deactivated user)" 198 (2.2%), named id 7,579 (84.2%). `author` never blank. Named owner differs from author in 2,260 of 7,579 (29.8%) |
| Owner gap by page age | Share without active owner is flat: 13.4% to 18.8% for every creation year 2013 to 2025. No sign that the gap grows with age |
| Text pages | 203 rows; 200 match the index; HOL-90000, HOL-90001, HOL-90002 are not in the index (index ids run HOL-00001 to HOL-09000) so have no owner, date or views |
| Titles | 1,247 distinct titles for 9,000 pages |

### 6.2 Staleness, ownership, views

[FACT] Tables `hollow_views_by_owner_status.csv`.

| Metric | Value |
|---|---|
| Not edited in 1 / 2 / 3 / 5 years (ref 2025-10-06) | 83.3% / 72.1% / 61.0% / 36.8% |
| Edited since 2025-01-01 | 13.9% (1,255 pages edited in 2025) |
| No active owner (blank or deactivated) | 1,421 (15.8%); they hold 33.9% of all views; the deactivated-owner pages alone 9.9% |
| Not edited in 3 years and no active owner | 850 |
| `views_last_season` | total 420,294; median 2; mean 46.7; 75th percentile 6; 95th 38; 99th 180; max 39,134 |
| Zero views | 2,885 (32.1%); 5 or fewer: 72.4% |
| Concentration | top 7 pages = 50% of views; top 26 = 80%; top 320 = 90%; top 10 = 70.9%; Gini 0.96 |
| Views to pages not edited in 3 years | 293,476 of 420,294 (69.8%) |
| Space | Workshops 18.8%, Finance 17.0%, IT 16.8% of views; Archive 8.5%, Personal 5.3% (13.8% combined) |

Top 10 pages by views: 6 have a named owner, 3 blank, 1 deactivated; 7 not edited in 3 years. The single most viewed page (39,134 views) is a "Team page" in Finance with a deactivated owner. The lathe-guard page "Process: the lathe guard" (HOL-08577) has 30,074 views (7.2% of all) and sits in the Archive space, last edited 2022-08-21. Its text is not in the sample.

[AI INTERPRETATION] "Nobody looks" (brief §3) is not what the index says: a handful of pages are read heavily, most never. With 70% of views on pages not edited in three years, the pages elves do read are likely the stale ones. The brief says the floor cannot open the wiki (`PIP-04`, `HAL-10`), so the views come from somewhere other than the benches; views cannot be linked to elves or stations. "Many owners have left" (brief §6) can be shown only as 198 deactivated plus 1,223 blank; whether the other 7,579 named ids still work here is UNKNOWN (no staff roster joined, and it must not be joined to individuals).

### 6.3 Duplicates and near-duplicates

[FACT] Table `hollow_topic_groups_top40.csv`.

- 600 titles occur more than once, covering 8,353 pages (92.8%); 7,753 pages (86.1%) are extra copies of a title already in use.
- "Team page" appears 536 times and "Contacts list" 535 times. Seven "Station setup" titles (Solder bench 1-12, Glowbot test jig A and B, Press 2, Lathe row 3, Wrap line 7, Conveyor line 4) account for 510 pages: 61 to 83 pages for each station. For Lathe row 3: 70 pages, 15 without an active owner, 57% unedited for 3 years, 14 edited in 2025 (the three most recently edited have 0 views).
- Normalised topic (strip Copy of, DRAFT, (old), v2, FAQ, Policy, How to, Onboarding, user guide, checklist, troubleshooting): 578 topics. 24 equipment and process topics hold 210 to 290 pages each (e.g. the Glowbot test jig 290, the soldering station 272, board revisions 271, a reject in FORGE 242, the lathe guard 237, battery trays 236), plus Team page and Contacts list at about 535 each.
- Explicit duplicate/old markers in the title: 2,026 pages (22.5%): Copy of 528, DRAFT 502, (old) 517, v2 479.

Station-setup pages [FACT]: 510 pages; 81 without active owner; 57.5% not edited in 3 years; together 0.74% of all views. For each station several pages were edited in the last quarter (e.g. Solder bench 1-12: 17 pages edited in 2025), none of the sampled texts says which is current.

[AI INTERPRETATION] A newcomer searching for "Lathe row 3" meets dozens of pages with no signal of which one is current. Duplication, not absence, is the dominant defect in the index.

### 6.4 The 203 page texts

[FACT] Read in full. Classification of each text (table `hollow_page_text_classes.csv`):

| Class | n | % |
|---|---|---|
| Substantive text (more than a pointer or stub) | 29 | 14.3% |
| Generic stub "Step 1: log in. Step 2: open the menu..." | 33 | 16.3% |
| "Old page - do not use." | 23 | 11.3% |
| "Information correct as of YYYY" only | 23 | 11.3% |
| "This page is being updated." | 19 | 9.4% |
| "Contents moved to the team spreadsheet." | 18 | 8.9% |
| "See the newer page." | 18 | 8.9% |
| "Ask your team lead." | 16 | 7.9% |
| "TODO" | 11 | 5.4% |
| Meeting-notes boilerplate | 9 | 4.4% |
| "See Halvard." | 4 | 2.0% |

Only 20 of 203 (9.9%) hold an actionable instruction. Of those 20, 17 belong to topics with conflicting or inconsistent versions. Another 6 are retrospectives and 3 are the lathe-guard "old instructions do not apply" notes.

Contradictions and defects [FACT, page IDs]:

| # | Topic | Conflict | Pages |
|---|---|---|---|
| C1 | Log a reject | (a) "Open FORGE, go to Orders > Rejects, choose the reason code and press F9."; (b) "Rejects are logged on the paper sheet at the end of the line. The hall clerk types them into FORGE on Fridays."; (c) "Since 2021 rejects are logged in the hall spreadsheet, not FORGE." | (a) HOL-90000; (b) HOL-90001, HOL-01534 (last edited 2021-12-21, 22 views); (c) HOL-90002. 90000 to 90002 have no index metadata. 84 survey answers (3.4%) say "how to log rejects in FORGE" was missing |
| C2 | Board revisions | Three pages say "Glowbot boards: rev C has a blue dot, rev D has two dots" (edited 2018-11 to 2021-02); four pages say "Rev D boards are no longer used" (edited 2022-10 to 2025-06). Two pages titled "Process: board revisions" carry opposite statements | HOL-07675, HOL-02551, HOL-00239 vs HOL-02844, HOL-06021, HOL-02823, HOL-02883. 89 survey answers (3.6%): which board revision is which |
| C3 | Roster swap | "Use the swap sheet on the hall noticeboard." vs "Ask your hall lead. Swaps are entered in ElfHR." | HOL-08377, HOL-08679, HOL-01973 vs HOL-00837 |
| C4 | Battery trays | "Battery trays moved to the stores cage in 2023." (page last edited 2018-11-27, before the move it reports) vs "Spare battery trays are in cupboard E-14." (last edited 2018-06-29). 54 survey answers: "where things are kept (battery trays!)" | HOL-02079 vs HOL-05569 |
| C5 | Lathe guard | Three pages, titled "How to request the lathe guard" and similar, say only "Guards were upgraded in 2020. Old instructions do not apply." Two were last edited in 2017 and 2019, before the 2020 upgrade they describe. No page in the sample says what the current instruction is | HOL-04316, HOL-08043, HOL-05960 |
| C6 | Soldering | "Set the iron to 320C. Use the wet sponge." sits on a page titled "Copy of How to order the soldering station" (last edited 2019-06-29). Four soldering pages say only "See Halvard." | HOL-02691; HOL-03587, HOL-03914, HOL-04170, HOL-04015 |
| C7 | Safety incident reporting | "Report to the Safety Office in Building 2." on two pages; slide 2.56 says the same and its speaker note says "Building 2 closed in 2023? Check." Not contradicted inside the sample, but unverified | HOL-03545, HOL-04829; slide 2.56 |
| C8 | Retrospectives | "Action: write down station setups before the veterans retire. Owner: TBD." on four season retrospectives (2020, 2023, 2024, 2025). "Didn't go well: October onboarding, too many new elves at once." on both the Season 2014 and a Season 2025 retrospective | HOL-06518, HOL-03212, HOL-06577, HOL-08524; HOL-00071, HOL-06562. Index dates for these pages are implausible (see 6.1) |
| C9 | Self-dated pages | "Rota 2024" says "Information correct as of 2020" (page last edited 2020-04-06) | HOL-07911 |

"Old page - do not use" pages still have views: 15 of 23 have views above 0 (65 in total, max 15). The 200 matched texts hold 1,666 views, 0.4% of all views; the most viewed of them has 240 views, while the 26th most viewed page in the index has 636.

[AI INTERPRETATION]
- Contradiction is real for the processes that matter for stations (rejects, board revisions, battery storage, swaps): an elf who finds a page cannot tell which instruction is current, and the index offers no date or owner to decide. The 8 to 10-minute board revision identification Halvard described (`HAL-01`) fits this.
- C8 shows the veterans-retiring concern is written down in the wiki four times with "Owner: TBD". It cannot show that no one acted: owner and date fields on these pages are not credible.
- The 203 texts are not a representative sample of the index (mean views 8.3 against 46.7 across the index; none of the heavily read pages has a text here, and Pip could not say how they were chosen, `PIP-03`). I treat C1 to C9 as examples of defect classes, not as rates.

---

## 7. Onboarding course slides (S-106*, n = 112)

### 7.1 Facts

[FACT] Table `slides_by_section.csv`.

| Day | Section | Slides | Title-only text | With speaker notes | Revised |
|---|---|---|---|---|---|
| 1 | Welcome | 7 | 4 | 1 | 2021-09 to 2022-08 |
| 1 | Our story | 20 | 14 | 3 | 2021-08 to 2022-09 |
| 1 | Children's Data Charter | 19 | 12 | 2 | 2021-01 to 2022-09 |
| 2 | Safety | 11 | 6 | 3 | 2021-02 to 2022-09 |
| 2 | ElfHR and payroll | 27 | 19 | 1 | 2021-01 to 2022-09 |
| 3 | The Hollow | 21 | 15 | 5 | 2021-02 to 2022-09 |
| 3 | Wrap-up | 7 | 4 | 1 | 2021-04 to 2022-09 |
| | Total | 112 | 74 (66%) | 16 | 2021-01-07 to 2022-09-25 |

- All 112 slides were last revised more than three years before 6 October 2025 (age 3.03 to 4.74 years, mean 3.56).
- Safety is 11 slides (9.8%) against 27 for ElfHR and payroll (24.1%). Only 5 safety slides carry text beyond the title; fire safety, first aid, lifting, slips, evacuation and wardens are titles only. Slide 2.55 is a 45-minute 2019 general safety video "in English with German subtitles"; slide 2.57 (PPE) says each hall has its own rules and hands over to the hall.
- Keyword search over titles, text and notes: 0 hits for lathe, solder, guard, interlock, goggles, extractor, tape, sander, band saw, conveyor, guillotine, sewing, pallet, FORGE, revision, station, near miss, veteran, buddy, shadow, language, translat. One hit for "card" (slide 2.70, canteen card, not a station card).
- Slide 3.107: "Report to your hall or team at 07:00. Your lead will take it from there." (note: "Halls handle the rest").

### 7.2 Slides contradicted by other sources

[FACT]

| Slide | Says | Conflicts with |
|---|---|---|
| 1.26 Season calendar | "Wish cut-off 15 December" (note: "check with Letters Office") | company §3: wish cut-off 10 December; 15 December is the production freeze |
| 2.79 Your roster | "Find your roster on the ElfHR noticeboard" (note: "Rosters now go to halls as PDFs") | its own note and brief §3: rosters go to halls as PDFs |
| 3.105 The catalogue | "All gifts are in the Toybox catalogue" (note: "Toybox = GIFTBOOK now") | company §5: the catalogue is GIFTBOOK |
| 2.56 Reporting an incident | "Safety Office in Building 2" (note: "Building 2 closed in 2023? Check.") | unverified; same text on two Hollow pages |
| 3.102 Ask an Elf forum | "Post your questions in the Ask an Elf forum" (note: "Forum archived 2023?") | unverified |
| 1.24 The Night in numbers | "52 million children, 9 delivery regions, 7 hubs" (note: Season 2021 numbers) | consistent with brief figures (52M children, 9 regions, 7 hubs) |
| 1.42 How long we keep it | "Family data is kept for five seasons" (Charter v2, 2019) | UNKNOWN: no current Charter text in the packet |

Also, slide 3.95 states the Hollow is "not on the hall floor", agreeing with the survey (81 mentions: "can't look anything up on the floor").

[AI INTERPRETATION] The sample's slide text is thin: two thirds is title only, which may be a property of the synthetic sample rather than the real deck. What can be said from the facts is that no part of the sample tells an elf about the equipment where incidents happen, and that three dates or names are out of date by the deck's own notes. Whether the real deck has more detail under the titles is UNKNOWN: needs the actual slide files and speaker notes from Saga's team.

---

## 8. Cross-dataset coverage (aggregate only)

[FACT] Table `incident_equipment_vs_wiki_titles_vs_slides.csv`. No elf-level join was made (no common key exists).

| Question | Result |
|---|---|
| Incident equipment types with any mention in slide text or notes | 0 of 21 (0 of 190 incidents) |
| Incident equipment types with the equipment name in a Hollow page title | 4 of 21: lathe, soldering station, sewing machine, conveyor. They account for 82 incidents (43.2%). The other 17 types (108 incidents, 56.8%) have no title match, including tape gun (13), sander (11), band saw (10), pallet jack (9), shrink wrapper (9), guillotine (8) |
| Lathe and soldering (63 incidents) | Wiki has 310 and 360 titles naming them, yet the only lathe texts available say "Old instructions do not apply" (3 pages) and the only soldering texts say "See Halvard" (4) or give one temperature (1). Slides: none |
| Survey "what was missing" vs slides | "Safety for my machine, not a video" 96, "how to use my station" 84, "board revisions" 89, "FORGE rejects" 84, "who to ask when the veteran is busy" 83: no slide covers any of these |
| Survey "can't look up on floor" (81) vs slide 3.95 "Hollow mobile (not on the hall floor)" | The course teaches the Hollow on day 3 and states it is not reachable on the floor |
| Course day 3 teaches the Hollow (21 slides, 15 title-only) vs wiki defects (section 6) | Search results show oldest first (slide 3.86 note) |

[AI INTERPRETATION] Content gaps line up in three places: (1) hazards (guards, hot tools, blades) with no slide and no usable wiki page; (2) station-level know-how (board revisions, reject logging) where the wiki contradicts itself; (3) hall orientation, deferred by the slides to the lead ("Halls handle the rest"). Whether adding content would reduce incidents is UNKNOWN: there is no experiment and no exposure data.

Caveat: title matching is crude. A wiki page about a tape gun may exist under another name. The slides search covers only the 112 sample rows.

---

## 9. Hypotheses from problems.md: what the data allows

| Problem | Hypothesis | What the sample shows | Can it be tested? |
|---|---|---|---|
| P-01 late starters | Late starters (one-day course) leave early more or are less ready | Early leaving 14.4% vs 12.9% (contract) and 12.7% vs 8.8% (flag), both non-significant (3.4). Readiness: UNKNOWN, the survey has no course field | Partly. Needs the full extract, hall breakdown and a survey link by group |
| P-02 classroom cannot prepare for the hall | Slides carry nothing hall-specific; returners repeat; survey shows gaps | 0 equipment mentions in slides; 9.3% of respondents (11.7% of returners) say they repeated three days; station and hall gaps are 17.2% and 12.8% of respondents; 98% is attendance, reproduced only for the three-day group | Descriptively yes; causally no |
| P-03 returners placed regardless of hall | 45% same hall; moved returners fare worse | 45.0% reproduced; 35.5% blank; moved returners flagged 4.8% vs 2.4% (p = 0.085), no contract-date difference; 11.0% of returners say not put back in old hall | Inconclusive |
| P-05/P-06 guidance hard to find, outdated, no owner | Wiki stale, ownerless, duplicated, contradictory | 61.0% stale, 15.8% no active owner, 92.8% of pages in repeated-title groups, contradictions C1 to C4 | Yes, descriptively. Accuracy of the pages in force is UNKNOWN |
| P-07 teaching burden on veterans | Veteran time is stretched | 33 incidents (17.4%) mention shadowing or a veteran with another new elf; 12.4% of survey answers concern veteran time or who to ask. 30% output loss: UNKNOWN | No |
| P-08 language | About 30% read neither English nor German | 31.8% of first-season elves; early leaving by language inconsistent between measures; 3.7% of survey answers mention language | Prevalence yes; effect no |
| P-09 early leavers not heard | Early leaving is material and under-recorded | 13.3% of first-season by contract; flag misses 64 of 164 (39%) | Yes for under-recording |
| P-10 no incident review or near-miss record | Near misses not logged | 3 near misses of 190 (1.6%); field `weeks_since_start` unusable for tenure | Partly |
| P-11 time to work alone | Unknown | No field in any dataset | No: UNKNOWN |
| P-12 retiring veterans, no successors | Know-how held by few | Wiki retrospectives show "Owner: TBD" four times; the ElfHR extract has no age, retirement or role-criticality field; 89 rows (3.0%) have more than 10 seasons | No: UNKNOWN |
| P-13 non-hall onboarding has no owner | Non-hall elves are less well prepared | Survey top-2 by department: Depot & Hubs 37.2%, Letters Office 39.3%, Family Relations 35.8%, Other 31.9% vs Workshops 36.0%; first-season gaps similar | No difference seen; the survey does not ask about post-classroom onboarding |
| P-14 FORGE reject logging | Contradictory instruction | C1: three versions; 3.4% of survey answers | Yes (descriptive) |

---

## 10. Data-quality caveats

1. **Synthetic.** Counts describe the sample. Relationships between fields in the synthetic data may be generated rather than natural (for example, survey free-text is drawn from 18 and 22 fixed phrases, and "helped" phrases have no relation to the score).
2. **Survivorship and selection.** The survey reaches finishers only (`SAG-04`); early leavers are absent, so 25.7% (first-season) is an upper-bound-flavoured estimate. Incident log covers reportable incidents only (`SAG-24`).
3. **Missing denominators.** No hours, no headcount per hall per week, no response rate, no invitation count. All incident figures are shares, not rates. Calendar-matched expectations use the ElfHR sample as a proxy for the population, and contract dates as a proxy for presence.
4. **Field semantics.** `weeks_since_start` is calendar weeks since 6 October (5.2); `onboarding_completed` is attendance; `left_early` blank is not "no"; `seasons_worked` may undercount returners (4.5); `course_attended` coincides exactly with start date.
5. **Label inconsistency.** Departments, halls, previous halls and survey/incident department/hall labels needed mapping. My mapping of Production and Logistics is a guess.
6. **Dates in the Hollow.** `created` is before the year in the title for 44.5% of titled-year pages; 8 pages are dated after the season; conclusions based on last-edited are approximate.
7. **Page texts are not a random sample** of the index, and 3 text pages are absent from the index.
8. **Multiple testing.** More than 40 comparisons; results with p > 0.01 are hints.
9. **Small cells.** Incident cells below 5 are suppressed in CSVs and this report. No aggregate by an individual-identifying slice (for example hall x equipment x seasons) is published.
10. **Privacy.** No personal data is reproduced. `elf_key`, wiki user ids and survey ids are not listed. `preferred_language` is aggregated; Saga does not want a per-elf language record (`SAG-36`).
11. **Approval status.** Saga said hall-level cuts with small groups combined are within what the Council and Elf People approved (`SAG-40`, `SAG-44`). The team has not seen the approval text, and Saga wants the Council to see the planned cuts (constraints.md). The cuts in this report have not been shown to the Council. They should be cleared before leaving the pod.

---

## 11. Candidate metrics and baselines

### 11.1 Computable now (sample baselines, Season 2025)

| Metric | Definition | Baseline from the sample | Source and caveat |
|---|---|---|---|
| Prepared well, top-2 | Share scoring 4 or 5 | All 36.4%; first-season 25.7%; returners 42.0% | S-102; finishers only; seasons blank for 4.2% |
| Mean prepared score | 1 to 5 | 3.15; first-season 2.88; returners 3.30 | S-102 |
| Early leaving by contract dates | First-season, contract <= 21 days | 13.3% (164/1,237); returners 1.1% | S-101; independent of `left_early` |
| Early leaving by flag | Flagged / non-blank | First-season 9.8%; returners 3.5% | S-101; 17.3% blank |
| Unrecorded early leavers | Blank flag and contract ends before 23 Dec (all rows: 99, 3.3%); blank flag and contract <= 21 days, first-season (64, 5.2% of first-season) | 99 of 3,000; 64 of 1,237 | S-101 |
| One-day (late start) share | `course_attended` = 1-day | 14.6% (24.7% of first-season) | S-101; the ~900 claim implies 9.5% |
| Attendance completion | `Y` among three-day | 98.0%; all rows 86.5% | S-101; attendance, not readiness |
| Same-hall return | Returners with known previous hall in same hall | 45.0%; blank previous hall 35.5% | S-101 |
| Returner flag by hall change | Flag rate same vs moved | 2.4% vs 4.8% (p=0.085) | S-101; inconclusive |
| Non-English/German share | First-season | 31.8% | S-101; proxy only |
| Incidents total / lost-time or serious | Count, share | 190; 41 (21.6%) | S-103; no exposure |
| First-season incident share vs expected | Observed / calendar-matched expected | 112 vs 72.9 (1.54) | S-103 + S-101 proxy |
| Incident share in first four calendar weeks | 6 Oct to 2 Nov | 61.1% vs 34.8% of elf-days | S-103 + S-101 proxy |
| Incidents on lathe + soldering | Share | 33.2% (63) | S-103 |
| Safeguard-lapse incidents | Guard, interlock, extractor, goggles, iron left out | 26.3% (50) | S-103; my coding |
| Near misses logged | Rows with "Near miss" | 3 (1.6%) | S-103 |
| Incidents with shadowing/veteran-capacity context | Rows | 33 (17.4%) | S-103; floor |
| Wiki not edited 3 years | `last_edited` < 2022-10-06 | 61.0% | S-104; dates doubtful for 44.5% of titled-year pages |
| Wiki without active owner | Blank or deactivated | 15.8% | S-104 |
| Wiki zero views / top-10 concentration | Share | 32.1% / 70.9% | S-104 |
| Wiki repeated-title pages | Pages in a repeated-title group | 92.8% | S-104 |
| Wiki pages with a conflicting instruction | Count among 203 texts | 17 of 20 actionable | S-105; not a rate |
| Slides older than three years | `last_revised` | 100% (112) | S-106 |
| Slides with only a title as text | Share | 66% (74) | S-106; may be a sample artefact |
| Equipment in log with a slide or wiki-title mention | Types | 0 of 21 / 4 of 21 | S-103, S-104, S-106; crude title match |
| Survey: station or machine gap | Share of answers | 17.2% (first-season 22.9%) | S-102; my coding |
| Survey: returner gaps | Returners naming same days, old hall, hall unknown | 30.1% | S-102; my coding |

### 11.2 UNKNOWN: needs

| Metric | Why it matters | UNKNOWN: needs |
|---|---|---|
| Time for an elf to work alone (the target outcome) | Brief §9; nobody measures it | UNKNOWN: needs a definition agreed with Bram, Halvard and the Works Council (team-level, not individual timing, `EIR-04`, `EIR-21`) and a new, consulted data capture; no field exists in any of the six files |
| Veteran time spent teaching and its cost | P-07 | UNKNOWN: needs rostered or logged teaching hours by hall (`BRA-24`, `HAL-48`) and a Finance rate (`EDW-02`) |
| Link between teaching and December overtime | Edwin calls it a claim | UNKNOWN: needs overtime split by hall and by seasonal/permanent (`SAG-45`), a new request for the Council |
| Incident rate per exposure hour | Rate, not share | UNKNOWN: needs hours worked by hall by week (ElfHR roster or FORGE), plus the incident log's hall and start week in the same period |
| Elf start week in hall | Fixes `weeks_since_start` | UNKNOWN: needs Saga to say how the field is computed and whether a start-in-hall date exists |
| Returner incidents in a hall new to the elf | Saga's two thirds | UNKNOWN: needs a previous-hall field in the incident form or an aggregate count from Saga's team under her conditions (`SAG-42`) |
| Near-miss rate | Early-warning | UNKNOWN: needs a near-miss form (`HAL-24`) |
| Survey response rate among finishers | Bias | UNKNOWN: needs the invitation count (`SAG-04`) |
| Readiness by one-day vs three-day, hall, same/moved returner | P-01 to P-03 | UNKNOWN: needs survey responses linked at group level to course, hall and start week; not in the sample |
| Early leaving by hall for the real population | Saga said she could not compare (`SAG-17`) | UNKNOWN: needs the full extract run at team level with small groups combined |
| Time between rostering and first shift | P-04 | UNKNOWN: needs roster dates (`SAG-32`) |
| What the one-day course drops | P-01 | UNKNOWN: needs the real one-day agenda (`SAG-47`) |
| Correctness of wiki pages | P-05 | UNKNOWN: needs a station-by-station review by veterans (`PIP-27`) |
| Eligible retirees, successors and knowledge held | P-12 | UNKNOWN: needs ElfHR eligibility and a named list (`SAG-10`, `BRA-12`); the sample has no such field |
| Whether a fix improves anything | Gate B | UNKNOWN: needs a pilot design with agreed metric, baseline, target, timeframe, method (AGENTS rule 6) |

---

## 12. Assumptions to register (not yet logged; I did not edit `evidence/`)

| Proposed | Assumption | Risk if wrong | How to validate |
|---|---|---|---|
| A-new-1 | Cells below 5 should be suppressed in anything leaving the pod | Medium: Saga gave no number (`SAG-42`) | Ask Saga and Eira for a minimum group size (`EIR-05`) |
| A-new-2 | The ElfHR sample is a fair stand-in for the population of seasonal elves in the six halls, for calendar-matched expectations | High for the 1.54 and 1.75 ratios | Compare with a Saga-produced hall-by-week headcount |
| A-new-3 | The incident log covers the same seasonal population as the ElfHR extract (not permanent elves) | High | Ask Saga whether permanent elves are logged |
| A-new-4 | The department and hall mappings in section 1 are right (Production = Workshops; Logistics grouped with Depot & Hubs) | Low to medium | Saga or an ElfHR data steward |
| A-new-5 | A blank `left_early` with a contract ending before 23 December is an unrecorded early leaver | Medium | Saga's team to check the blank rows |

---

## 13. Table index (`discovery/data-tables/`)

`claims_reproduction.csv`; `hr_early_leaving_by_course_and_newness.csv`; `hr_early_leaving_by_seasons_band.csv`; `hr_early_leaving_by_dept_newness.csv`; `hr_early_leaving_by_hall_newness.csv`; `hr_early_leaving_by_language_group.csv`; `hr_early_leaving_by_onboarding_completed.csv`; `hr_returners_early_leaving_by_previous_hall_state.csv`; `survey_prepared_by_newness.csv`; `survey_prepared_by_seasons_band.csv`; `survey_prepared_by_department.csv`; `survey_prepared_by_dept_newness.csv`; `survey_vs_hr_department_mix.csv`; `survey_what_helped_phrase_counts.csv`; `survey_what_was_missing_phrase_counts.csv`; `survey_helped_themes.csv`; `survey_missing_themes.csv`; `survey_helped_themes_by_newness.csv`; `survey_missing_themes_by_newness.csv`; `survey_prepared_by_missing_phrase.csv`; `survey_prepared_by_helped_phrase.csv`; `survey_prepared_by_missing_theme_within_newness.csv`; `incidents_by_equipment.csv`; `incidents_by_hall.csv`; `incidents_by_seasons_band.csv`; `incidents_by_weeks_since_start.csv`; `incidents_by_calendar_week_vs_hr_exposure.csv`; `incidents_severity_by_group.csv`; `incidents_by_theme.csv`; `incidents_description_context_tags.csv`; `incidents_vs_hr_hall_headcount_share.csv`; `incident_equipment_vs_wiki_titles_vs_slides.csv`; `hollow_page_text_classes.csv`; `hollow_substantive_text_pages_metadata.csv`; `hollow_station_setup_pages_by_station.csv`; `hollow_topic_groups_top40.csv`; `hollow_views_by_owner_status.csv`; `slides_by_section.csv`.
