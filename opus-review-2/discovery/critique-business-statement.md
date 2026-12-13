# Independent critique: `deliverables/01-business-statement.md` (reviewed at v0.2)

| | |
|---|---|
| Reviewer | Independent adversarial reviewer (AI, separate context from the author). Not a human approval. |
| Date | 2026-12-13 |
| Method | `utility-pm-critic` rubric performed inline (the `pm-critic` sub-agent is not installed in this repo and could not be spawned) plus the adversarial lens of `bmad-review`. Checked against every rule in `AGENTS.md`, `evidence/`, `discovery/`, and 17 numbers or quotes recomputed or re-read in `inputs/raw/` (script: `C:\Users\maksy\AppData\Local\Temp\claude\s\380028212676\scratchpad\recompute.py`, `power.py`). |
| Verdict | **Not ready for Gate A as written; ready after the P0 and P1 fixes.** The evidence discipline is unusually good (no invented quotes, no euro figures, contradictions surfaced). The weaknesses are in what the headline metric can prove, how counts are presented, and the missing business case. All P0 and P1 items were fixed in v0.3 (see `revision-log-business-statement.md`). |

## Summary of findings

| Grade | Count | Meaning |
|---|---|---|
| P0 | 1 | Breaks an evidence or testability rule in the headline claim |
| P1 | 7 | A judge or the Council would attack it; fix before Gate A |
| P2 | 9 | Real weakness, cheap or local fix |
| P3 | 4 | Polish |

## Spot-check table (raw source against the document)

| # | Claim in the document | Raw source | Result |
|---|---|---|---|
| 1 | First-season prepared 4 or 5: 217 of 843 = 25.7%; returners 652 of 1,551 = 42.0% | `exit_survey.csv` | Match. Wilson interval for returners recomputes to 39.6 to 44.5 (document said 39.5 to 44.4): P3 |
| 2 | All respondents 36.4% (910 of 2,500); 38.0% scored 3 | `exit_survey.csv` | Match (the "38%" may be a 3-versus-4-or-5 mix-up, already logged as C-33) |
| 3 | First-season early leaving 164 of 1,237 = 13.3%; returners 20 of 1,763 = 1.1% (contract of 21 days or less) | `elfhr_seasonal_extract.csv` | Match |
| 4 | Flag shows 8.1% (100 of 1,237), 17.3% blank | same | Match (17.3% is all rows, 518 of 3,000; first-season blank is 17.5%): P3 |
| 5 | Electronics first-season early leaving 18 of 128 = 14.1% | same, canonical hall labels grouped | Match. But it ranks third of six halls (Textiles 17.0%, Repair 14.5%): P2 |
| 6 | One-day 14.4% (44 of 306) against three-day 12.9% (120 of 931) | same | Match |
| 7 | 190 incidents; 112 first-season; 41 lost time or serious (36 + 5); 3 near misses | `workplace_incident_log.csv` | Match |
| 8 | Electronics 44 incidents, 27 first-season, 31 soldering, 10 lost time or serious; lathe + soldering 63 = 33.2% | same, hall labels grouped | Match |
| 9 | 33 incidents mention shadowing or a stretched veteran (21 + 12) | same | 21 reproduced by keyword; 12 not re-run (analyst's tag) |
| 10 | 61.0% of 9,000 Hollow pages unedited in three years | `hollow_page_index.csv` | Match only with cutoff 2022-10-06 (5,491 pages); the cutoff is stated in E-190 but not in the document: P3 |
| 11 | "Missing, per first-season respondents": station 22.9%, hall orientation 12.8%, veteran time 12.4% | `discovery/data-tables/survey_missing_themes_by_newness.csv` | **Mismatch.** 22.9% is first-season; 12.8% and 12.4% are shares of all 2,500 answers. First-season values are 11.0% and 13.5% (P1-02) |
| 12 | Quotes "Mostly nobody, if I'm honest", "turn my back and the board still comes out right", "nobody plans the teaching hours at all", "Nobody has asked me where I'd like to work", "Safety comes first, and that's not a close call", "One hall would tell me something, but I wouldn't call it done" | `transcripts/` (round-2, before-round-1, 11-december-open-questions, round-1, 12-december-team-round) | All verbatim |
| 13 | 38%, 98%, 410,000, about 190, about 9,500, about 5,900, "half the time" target | `sources/organisers/brief.md` | Match |
| 14 | Electronics 9 of 14 setup technicians, 1,900 (14%) retire-eligible | `before-round-1.md` (Saga) | Match; the withheld-name request is respected (E-150 cites Saga) |
| 15 | Tally about 1,100 marks, 25 questions about 70% | `before-round-1.md` | Match (stakeholder-reported, tally unseen) |
| 16 | Power: detectable change about 7 / 9 points (prepared) and 5.6 (leaving) | recomputed (`power.py`) | Understated: 7.6 / 10.0 and 6.3 for the document's own assumptions (P2-01) |
| 17 | Incident tripwire "above 55 = one-sided 95% Poisson bound" | recomputed | Correct (P(X >= 56 given mean 44) = 4.6%) |

## Findings

### P0

**P0-01. The headline hypothesis H-01 (prepared-well 25.7% to 34%) cannot be tested as written.** Location: Success metrics (H-01 row), Validation plan "Design", Statement.
- Evidence: the survey has no hall field, so the pilot-hall baseline is UNKNOWN (E-202; the document admits it) yet the Design compares the pilot hall to "its prior season", which cannot exist for this metric. The survey goes out in the last week of December, so the 2026 survey (the only chance for a baseline) will pass before any change. The survey is finishers only, response rate UNKNOWN. By my recomputation (`power.py`) the smallest detectable change at 400 pilot against 1,000 comparison elves is 7.6 points at full response and 10.0 at a 60% response, against a proposed +8.3 points; the document said "about 7" and "about 9" and called the target "at the edge", which understates the problem. Clustering by hall lead and bench is ignored, which only widens the interval. The Statement nevertheless promises 25.7% to 34%.
- AGENTS.md rule 6: baseline and method are not defined for the pilot hall.
- Fix: (a) remove "prior season" for the survey metric (keep it for early leaving, where ElfHR has a hall field); (b) add a Gate A decision to ask Saga now to add a hall field to the December 2026 survey (aggregate only, Council view) to create a pilot-hall baseline, and say what happens if not (cross-sectional comparison only, hall effects not separable); (c) correct the detectable-change numbers; (d) restate the target as a direction reported with its interval, not a pass/fail; (e) make "Win" depend on more than this one survey item. Done in v0.3.

### P1

**P1-01. The headline gap (25.7% against 42.0%, 13.3% against 1.1%) is read as an onboarding failure without a survivorship or selection caveat.** Location: Executive summary 2, Business impact, Statement.
- Evidence: returners are by construction people who stayed and came back (early leavers are far less likely to return) and who bring experience; some of the gap would exist under any onboarding. The document caveats only that `seasons_worked` may misclassify returners (E-202). A-032 sets the target at "half the gap to returners", which treats the returner level as attainable by a paper kit with no basis.
- Fix: add a contradiction row on selection and survivorship; reword the Exec summary ("first-season elves are worse off on both measures; part of the gap is expected"); reword A-032. Done.

**P1-02. A survey figure is attributed to the wrong population, and a disconfirming split is not surfaced.** Location: Customer evidence row 3.
- Evidence: row 3 says "per first-season respondents: station 22.9%; hall orientation 12.8%; veteran time 12.4%". Only 22.9% is first-season. First-season values are 11.0% and 13.5%; returners are higher on hall orientation (13.3% against 11.0%). So the survey does not show a first-season-specific first-morning gap; the first-season-specific signal is station-level know-how (22.9% against 13.8% of returners). This weakens the "first morning" half of the focus (O-01) as stated.
- Fix: correct the row; state both populations; add the disconfirming point to the contradiction table. Done.

**P1-03. Stakeholder counts are inflated or misaligned with the rows they sit beside (AGENTS.md rule 4).** Location: Customer evidence rows 4 to 9, Executive summary 2.
- Evidence: row 4 shows "8" but cites E-061, E-064, E-079 (three speakers) and the synthesis puts that theme (TH-1) at 5; the 8 is the union of TH-1 and TH-2 (card ownership). Rows 6, 7 and 9 show 7 while citing three to four speakers each. The counts are theme totals from `discovery/synthesis.md`, and most are executives and managers speaking about the floor second-hand; the only first-hand floor voices are one technician and one seasonal elf.
- Fix: rename the column to "Distinct stakeholders in theme (first-hand floor voices)", set row 4 to 5 and keep 8 only as the labelled union for O-02; rewrite Exec summary 2. Done.

**P1-04. There is no quantified business case, and the arithmetic that exists is not shown.** Location: Business impact, Executive summary, Statement.
- Evidence: judges score business outcome at 25%. The document says "no euro figure can be evidenced", which is correct under rule 5, but it stops there. Arithmetic that needs no invention is available: 1 point of three-week early leaving is about 40 elves a season company-wide, about 25 in the halls, about 4 in the pilot hall; a single-hall pilot therefore cannot pay for itself on early leaving alone at any spend near the CFO threshold, and the case rests on scale and on veteran time (UNKNOWN). A judge will ask "what is it worth and when does it pay back".
- Fix: add a labelled break-even formula and unit sensitivity (placeholder unit cost explicitly not evidence), name the inputs Finance must supply, and state plainly that the pilot proves direction, not payback. Done.

**P1-05. Reach is overstated: 4,000 elves in the Statement, but the build is halls-only and the pilot is one hall.** Location: Executive summary 1, Target customer, Statement.
- Evidence: "about 5,900 of about 9,500" in Target customer is all seasonal elves in the halls, not first-season. In the sample 773 of 1,237 first-season rows (62.5%) are in the six halls, so about 2,500 a year, and Electronics is 128 (about 410 a year). The 3,600 outside the halls are explicitly out of scope (A-006), yet the Statement opens with "about 4,000 a year". Early leavers in the halls are about 350, not 560.
- Fix: state 4,000 / 2,500 / 400 side by side, labelled AI INTERPRETATION from the sample share. Done.

**P1-06. Safety entry gate is missing; the kill criteria are reactive.** Location: Validation plan, Kill criteria, Guardrails.
- Evidence: the pilot hall is the one with the most safety-critical paper (soldering; all 31 soldering incidents are in Electronics; a recollected near miss from a stale card, E-083, E-084). Kill criterion 1 triggers after a lost-time incident or near miss. The sign-off rule exists only as A-022 and in EXP-04, and Quality (Tove) was heard in a group round only and has not been asked (E-087). Judges disqualify an obvious responsible-AI or safety risk.
- Fix: add an entry gate: no card or sheet is posted until a named qualified person has signed it and the safety-critical list has been reviewed by Quality; AI-drafted or translated text gets the same sign-off; add a decision to ask Tove. Done.

**P1-07. The Gate A ask is 12 items with no priority; a human cannot tell what blocks approval.** Location: Gate A table, Executive summary 5.
- Evidence: decisions 1, 2, 4 and 7 are needed to approve the evidence and the hypotheses; items 5, 9 to 12 can follow. Judges and approvers read the first page only.
- Fix: mark blocking decisions, add the survey-hall-field decision, and state the count in the Exec summary. Done.

### P2

**P2-01. Power numbers are understated and the comparison size is not derived.** Location: Validation plan, Sample and duration. Recomputed: prepared-well 7.6 points (400 against 1,000), 10.0 (60% response), 7.1 to 9.2 if the comparison is 2,000 or 1,200; early leaving 6.3 points. The 1,000 comparison elves is unexplained (the other five halls hold about 2,100 first-season elves a year by the same scaling, but the survey reaches fewer). Clustering is ignored. Fix: corrected numbers, comparison range, clustering caveat. Done.

**P2-02. Retention and prepared-well can move against each other.** If the kit keeps marginal elves who would otherwise have left, the finishers-only survey gains less-prepared respondents and prepared-well can fall while the intervention works. Fix: read the two jointly; state the rule in the Design. Done.

**P2-03. Why Electronics is weaker than it reads.** Electronics first-season early leaving (14.1%, 18 of 128) is third of six halls (Textiles 17.0%, Repair and Refurbish 14.5%) and statistically indistinguishable from 13.3%. The real reasons are access (bench-level evidence, a cooperative technician) and retirement exposure, and the risk is highest there. Fix: say so and state the alternative-hall comparison. Done.

**P2-04. The proof arrives after the sponsor's date.** Santa asks for the outcome "by next October"; the pilot runs in October 2027 and reads in January 2028; the Council answer (proposed end of February 2027) arrives after the February budget decision. Fix: state it in the Sponsor's outcome row, in the Executive summary, and in new decision 13. Done.

**P2-05. H-02 treatment assignment is not randomised.** "Subset of benches first" lets the technician pick benches. Fix: alternate benches by a fixed rule (for example odd and even bench numbers) agreed before the season, same rule for the hall check-in. Done.

**P2-06. The weekly hall cohort count rests on a lead's per-elf judgement.** Eira calls a count that can point at a person "individual tracking by another name" and a veteran declaring a successor ready "an individual assessment" (E-136, E-140, E-157). Counts are aggregated, but the input is a per-elf judgement made by the lead. Fix: name the risk under H-04 and keep the Council read as the gate (kill criterion 3). Done (noted; the design is unchanged).

**P2-07. The AI aid test could be read as sending data to an external model.** EXP-08 runs on 15 to 16 December on sample pages; real Hollow text and survey comments must not go to an external model without Helga Vinter's written approval, and Eira said a program reading free text is a different use (E-147, E-148). Fix: state that the test runs on the synthetic sample only. Done.

**P2-08. Incident tripwire is lax and built on a synthetic baseline.** Above 55 is a 25% rise on 44 sample incidents; the real hall baseline will differ. Fix: tripwire is recomputed from the real Elf People log for the pilot hall before October (aggregate), kill criterion 1 stays the primary stop. Done.

**P2-09. New assumptions A-032 to A-035 were referenced but missing from the register.** Fix: logged (plus A-036 for the survey hall field). Done.

### P3

- **P3-01.** Interval for returners recomputes to 39.6 to 44.5. Fixed.
- **P3-02.** Hollow cutoff date (2022-10-06) not stated next to 61.0%. Fixed.
- **P3-03.** The closing Statement is one very long sentence (about 190 words at v0.2). Not fixed: the template's required form is kept and the added scope and caveats made it longer; the Executive summary carries the short form.
- **P3-04.** Persona first names appear in a derived document. They are fictional AI personas (A-001); if a human confirms they map to real people, redact. Not changed; the retirement fact stays attributed to Saga's figure (E-150) and not to the technician who asked for his name to be left out.

## What a business-outcome judge would still attack (residual after fixes)

1. The sponsor's actual outcome (time to work alone, half) is not measured by anything in the first season; the document says so, but the proxies are survey and HR rates on synthetic data.
2. No euro figure exists; the document shows the arithmetic and the unknowns, which is honest but not a payback.
3. One hall, about 400 first-season elves, cannot detect a modest effect on early leaving.
4. All evidence is AI personas and synthetic data; no human has confirmed a key figure (A-001, decision 7).
5. The cards depend on a hall role nobody has agreed to fill (A-013).

## Evidence rules check (AGENTS.md)

| # | Rule | Result at v0.2 | After v0.3 |
|---|---|---|---|
| 1 | Every material finding cites a source | PASS | PASS |
| 2 | Each statement labelled | PARTIAL (Current state block carries one tag) | PARTIAL (unchanged, P3) |
| 3 | Contradictions surfaced | PASS, with two gaps (P1-01, P1-02) | PASS |
| 4 | Count distinct customers | FAIL on row 4 and misaligned rows 6, 7, 9 (P1-03) | PASS |
| 5 | No invented quotes, baselines, impact | PASS (all quotes verbatim); business case missing (P1-04) | PASS |
| 6 | Features map to OST; hypotheses testable | FAIL for H-01 (P0-01); H-02 assignment (P2-05) | PASS with stated limits |
| 7 | Confidential data, PII redacted | PASS with a clarification (P2-07, P3-04) | PASS |
| Gate | Approver and date empty; status DRAFT | PASS | PASS |

## Status

```yaml
artifact: deliverables/01-business-statement.md
reviewed_version: "0.2"
reviewer: independent-ai-adversarial
date: 2026-12-13
findings:
  P0: 1
  P1: 7
  P2: 9
  P3: 4
fixed_in_v0_3:
  P0: 1
  P1: 7
  P2: 9
  P3: 2
not_fixed:
  - id: P3-03
    reason: template-required single-sentence form kept; Executive summary is the short form
  - id: P3-04
    reason: persona names are fictional; redact only if a human confirms they map to real people
residual_blockers_for_human_gate:
  - A-001 persona evidence not confirmed by a human (decision 7)
  - Santa's evidence bar unset (decision 2)
  - proposed targets A-032 to A-035 are AI-set (decision 4)
  - survey hall field for a pilot-hall baseline (decision 13)
gate_a_status: NOT APPROVED (approver and date empty; a human must approve)
recommendation: ready for human Gate A review after v0.3
```
