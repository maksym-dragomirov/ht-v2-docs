---
artifact: assumptions-prioritized
version: "1.0"
created: 2026-12-13
status: draft
---

# Assumptions, prioritised: Challenge F, Elf Onboarding

| | |
|---|---|
| Status | DRAFT for human review. AI-prepared (discovery lead). Impact, confidence and effort values are AI INTERPRETATION (judgement from the evidence cited in the register), to be re-rated by humans at Gate A. |
| Date | 2026-12-13 |
| Skills followed | `identify-assumptions-new`, then `prioritize-assumptions` (SKILL.md under `.claude/skills/`) |
| Register | [`../evidence/assumptions-register.md`](../evidence/assumptions-register.md): A-001 to A-006 (earlier), A-007 to A-031 (added here), columns id, assumption, category, impact, risk/uncertainty, how to test, owner, status |
| Related | [`ost.md`](ost.md) (opportunities O-##, solutions SOL-##, experiments EXP-##), [`synthesis.md`](synthesis.md), `../evidence/evidence-register.md` |

## 1. Which identification skill, and why

**Chosen: `identify-assumptions-new`** (eight risk categories), not `identify-assumptions-existing` (four).

- There is no existing product with users, usage data or a roadmap. The pod is defining a new capability (a hall-level onboarding layer and a way to measure it) inside an organisation's processes, not adding a feature to a product (AI INTERPRETATION).
- The four core risks (Value, Usability, Viability, Feasibility) would miss the categories that carry most of the risk here: **Ethics** (the Works Council precedents, safety, individual identifiability: E-136, E-139, E-125), **Go-to-Market** (adoption across six halls that work differently, E-134, and the Council and Elf People as gatekeepers), **Strategy** (Santa declined to rank problems, E-135; the evidence base is AI personas and synthetic data, E-173) and **Team** (hard Gate 1 deadline, disqualification if missed, E-012).
- The skill's three perspectives were applied: PM (is this the right problem, who pays, will the sponsor accept the proof), Designer (will an elf on the first morning, in her own language, use it; will a lead hand it out), Engineer (what can be built by 16 December, what must run inside the data centre, what an AI aid can and cannot be trusted with).

Result: 25 new assumptions (A-007 to A-031) across all eight categories, plus A-001 to A-006: 31 in total.

| Category | Count | IDs |
|---|---|---|
| Value | 7 | A-002, A-003, A-004, A-007, A-008, A-009, A-010 |
| Usability | 3 | A-005, A-011, A-012 |
| Viability | 5 | A-013, A-014, A-015, A-016, A-017 |
| Feasibility | 4 | A-018, A-019, A-020, A-030 |
| Ethics | 3 | A-021, A-022, A-023 |
| Go-to-Market | 3 | A-024, A-025, A-026 |
| Strategy | 5 | A-001, A-006, A-027, A-028, A-029 |
| Team | 1 | A-031 |

## 2. Method (`prioritize-assumptions`)

For each assumption:

- **Impact (1 to 5):** the value created by learning the truth times the number of customers affected (the skill's ICE form: opportunity score times customers). 5 = decides a whole opportunity or affects most elves; 3 = affects one solution or a subset; 1 = minor.
- **Confidence (0 to 1):** how likely the assumption is to hold, from the evidence rows cited; AI INTERPRETATION.
- **Effort (1 to 5):** effort to recover if the assumption is wrong (1 = trivial, 5 = redo the solution or a pilot, or a safety or Council consequence that cannot be undone).
- **Risk = (1 minus Confidence) times Effort** (0 to 5), as the skill defines it.
- **Quadrants (skill):** Impact high and Risk high = design an experiment; Impact high and Risk low = proceed; Impact low and Risk high = reject or re-scope; both low = defer. Thresholds used: Impact high at 4 or more; Risk high at 2.0 or more. Because our confidence values are judgements, a "watch" band (Risk 1.5 to 1.99) is marked: proceed, but build the cheap check into the plan.
- **Ranking within the test group:** Impact times Risk.

## 3. Impact x Risk matrix

| | Risk below 2.0 | Risk 2.0 or more |
|---|---|---|
| **Impact 4 to 5** | **Proceed, with a cheap check where marked (watch)**: A-009 (watch), A-025 (watch), A-011 (watch), A-020 (watch), A-024 (watch), A-023 (watch), A-027 (watch), A-029 (watch), A-012, A-031 | **Design an experiment**: A-013, A-014, A-003, A-022, A-007, A-021, A-001, A-002, A-008, A-016, A-017 |
| **Impact 1 to 3** | **Defer**: A-018, A-015, A-019, A-006, A-010, A-026, A-005, A-028, A-004, A-030 | **Reject or re-scope**: none (no low-impact assumption is high risk) |

AI INTERPRETATION: eleven assumptions need experiments. Seven of them gate the recommended direction (A-003, A-007, A-013, A-014, A-021, A-022 and A-008); A-001, A-002, A-016 and A-017 gate scope or the returner and veteran-time tracks.

## 4. Ranked list (all 31)

| Rank | ID | Assumption (short) | Impact | Confidence | Effort | Risk | Impact x Risk | Quadrant |
|---|---|---|---|---|---|---|---|---|
| 1 | A-013 | A hall role will keep cards current outside October | 5 | 0.30 | 4 | 2.80 | 14.0 | High impact, high risk: test |
| 2 | A-014 | The Council accepts a hall-level design in time, with a group size | 5 | 0.45 | 5 | 2.75 | 13.8 | High impact, high risk: test |
| 3 | A-003 | A large share of the top-25 repeat questions can be settled by a card | 5 | 0.35 | 4 | 2.60 | 13.0 | High impact, high risk: test |
| 4 | A-022 | Paper does not displace qualified-person tasks; AI text is verified | 5 | 0.50 | 5 | 2.50 | 12.5 | High impact, high risk: test |
| 5 | A-007 | Point-of-use paper makes elves stop asking the veteran | 5 | 0.40 | 4 | 2.40 | 12.0 | High impact, high risk: test |
| 6 | A-021 | Hall-level cells cannot identify an elf at the sizes used | 5 | 0.40 | 4 | 2.40 | 12.0 | High impact, high risk: test |
| 7 | A-001 | Persona evidence is usable as primary evidence | 5 | 0.60 | 5 | 2.00 | 10.0 | High impact, high risk: test |
| 8 | A-002 | Electronics patterns hold in the other halls and nights | 4 | 0.40 | 4 | 2.40 | 9.6 | High impact, high risk: test |
| 9 | A-008 | Fewer questions means independence, not silence | 4 | 0.40 | 4 | 2.40 | 9.6 | High impact, high risk: test |
| 10 | A-009 | Recognising returners shortens their time to independence | 5 | 0.40 | 3 | 1.80 | 9.0 | High impact, watch (risk 1.5 to 1.99): proceed with a cheap check |
| 11 | A-025 | Santa and the Council accept one-hall, partly qualitative proof | 5 | 0.40 | 3 | 1.80 | 9.0 | High impact, watch (risk 1.5 to 1.99): proceed with a cheap check |
| 12 | A-016 | Charter and safety repetition is not required for returners | 4 | 0.30 | 3 | 2.10 | 8.4 | High impact, high risk: test |
| 13 | A-017 | Veteran time exists Jan to Aug; rostered hours are not new spend | 4 | 0.30 | 3 | 2.10 | 8.4 | High impact, high risk: test |
| 14 | A-011 | Visual-first sheet works across 17 languages with reviewers | 4 | 0.35 | 3 | 1.95 | 7.8 | High impact, watch (risk 1.5 to 1.99): proceed with a cheap check |
| 15 | A-020 | Weekly hall cohort count is usable and not ranking | 4 | 0.40 | 3 | 1.80 | 7.2 | High impact, watch (risk 1.5 to 1.99): proceed with a cheap check |
| 16 | A-024 | A one or two hall result transfers to other halls | 4 | 0.40 | 3 | 1.80 | 7.2 | High impact, watch (risk 1.5 to 1.99): proceed with a cheap check |
| 17 | A-023 | Veterans take part in conversations without feeling mined | 4 | 0.50 | 3 | 1.50 | 6.0 | High impact, watch (risk 1.5 to 1.99): proceed with a cheap check |
| 18 | A-027 | O-01 and O-02 are the right first focus | 4 | 0.50 | 3 | 1.50 | 6.0 | High impact, watch (risk 1.5 to 1.99): proceed with a cheap check |
| 19 | A-029 | Sample and incident log represent the same seasonal population | 4 | 0.50 | 3 | 1.50 | 6.0 | High impact, watch (risk 1.5 to 1.99): proceed with a cheap check |
| 20 | A-018 | Returner record and ElfHR rule owner are reachable | 3 | 0.40 | 3 | 1.80 | 5.4 | Defer |
| 21 | A-031 | The pod can deliver and reach a human contact in time | 4 | 0.60 | 3 | 1.20 | 4.8 | High impact, low risk: proceed |
| 22 | A-015 | Cost under EUR 50,000 and a payer in year two | 3 | 0.50 | 3 | 1.50 | 4.5 | Defer |
| 23 | A-019 | AI drafting aid is faster to check than to write | 3 | 0.50 | 3 | 1.50 | 4.5 | Defer |
| 24 | A-012 | Hall leads hand out and use the first-hour sheet | 4 | 0.50 | 2 | 1.00 | 4.0 | High impact, low risk: proceed |
| 25 | A-006 | Elves outside the halls share the gaps | 3 | 0.50 | 2 | 1.00 | 3.0 | Defer |
| 26 | A-010 | First-season excess in incidents is inexperience, not exposure | 3 | 0.50 | 2 | 1.00 | 3.0 | Defer |
| 27 | A-026 | Sheet reaches halls before the first Monday, late starters included | 3 | 0.50 | 2 | 1.00 | 3.0 | Defer |
| 28 | A-005 | Preferred language is a proxy for who cannot use English or German | 3 | 0.60 | 2 | 0.80 | 2.4 | Defer |
| 29 | A-028 | A mostly paper solution with AI in the lifecycle satisfies judges and sponsor | 3 | 0.60 | 2 | 0.80 | 2.4 | Defer |
| 30 | A-004 | 45% and 14% are the right order of magnitude | 3 | 0.70 | 2 | 0.60 | 1.8 | Defer |
| 31 | A-030 | Label mappings and blank left_early reading are right | 2 | 0.70 | 1 | 0.30 | 0.6 | Defer |

Confidence rationale: see the evidence IDs in the register row for each assumption. Where evidence is a single persona or the Council's own conditions (C-17), confidence is kept at or below 0.5.

## 5. The five riskiest assumptions, and the experiment for each

Ranked by Impact x Risk. All experiments measure behaviour or a written answer at hall or station level and none creates a per-elf record (G2). Thresholds are proposed starting points (ASSUMPTION) for a human to set; none is an evidenced figure. Full experiment rows (metric, baseline, method, timing) are in `ost.md` under Experiments Backlog.

### 1. A-013 Impact x Risk 14.0: a hall role will keep cards current outside October

- **Why risky:** nobody owns cards today and nobody wants to (E-081, E-085 to E-088, E-086, E-068, E-092). If no role holds, every card decays and the first-hour and lookup layer becomes another stale page ("A card swapped in a hurry in October is worse than the old one", E-090). Effort to recover is high because ownership is a decision for Mrs. Claus "after the Night" (E-088).
- **Experiment (EXP-06):** with Bram name a role in the pilot hall; run a verify-and-date cycle monthly, February to August 2027; three spot audits comparing card, whiteboard and hall spreadsheet.
- **Behaviour measured:** share of cards carrying a verification date within 60 days; mismatches at audit and days to correction.
- **Threshold (proposed):** at least 90% of cards verified within 60 days; no mismatch left more than 7 days.
- **Cheapest step now:** ask Bram which role could do it in the persona session and what he would give up (Mrs. Claus also wants to hear what the owner would give up, E-088); record the answer.
- **If it fails:** keep first-hour sheet (SOL-01) and drop bench cards (SOL-02), or limit cards to labels that do not change (battery trays location) as Halvard suggests (E-070).

### 2. A-014 Impact x Risk 13.8: the Council accepts a hall-level design, sets a group size, and fits the lead time

- **Why risky:** every measurement and scheduling idea needs the Council first; Eira's answers move with design detail (C-17, E-140); no minimum group size and no turnaround are known (E-137, E-138). A refusal removes SOL-09 and weakens the proof of the outcome.
- **Experiment (EXP-03):** write a two-page design (hall-level, voluntary, nothing per elf, nothing to contracts, rehiring or pay, who sees what) and submit it in writing via Eira and Saga; ask for reaction, a minimum group size and a lead time. A persona check can be done before Gate A; the real submission by the end of February 2027.
- **Behaviour measured:** a written reaction with conditions, a number and a date.
- **Threshold (proposed):** all three returned, no flat refusal.
- **If it fails:** fall back to station-only artefacts (cards, sheets) with no counts, and prove effect through the exit survey split by newness (already approved in anonymised form, E-145) plus qualitative hall-lead reports.

### 3. A-003 Impact x Risk 13.0: a large share of the top-25 repeat questions can be settled by a card

- **Why risky:** the tally records neither which questions were safe to answer unaided (E-062) nor names; it is one technician's benches; the transcription has not been received (S-018). If most of the marks are hands-on or safety-critical, cards cannot reduce the veteran's load.
- **Experiment (EXP-04):** obtain the transcription; Halvard and Bram classify each of the top 25 independently as lookup / hands-on / safety-critical; Tove reviews the safety-critical list; compute agreement.
- **Behaviour measured:** the classification (a judgement, not behaviour; this is the cheapest available test before any build).
- **Threshold (proposed):** at least 50% lookups; agreement at least 80%; zero safety-critical items on lookup cards.
- **If it fails:** re-scope SOL-02 to the first-hour layer (SOL-01) and the volunteer conversations (SOL-08); the bench-card idea becomes labels only.

### 4. A-022 Impact x Risk 12.5: paper does not displace qualified-person tasks; AI text is verified before use

- **Why risky:** a wrong card at a station can hurt an elf (E-093); lathe and soldering stations are a third of the incidents (E-207); an AI draft could merge two contradictory pages and choose the wrong one (E-211). Impact and effort to recover are maximal (safety, and the organisers' rule that a project cannot win if the AI failure scenarios cannot be explained or tested; [S-019: slide 7]).
- **Experiments (EXP-04 and EXP-08):** (a) classification above, with Quality review of safety-critical items; (b) a seeded-error test: put 10 deliberate errors into drafts and check that the human review step catches all of them; run the aid on the 203 Hollow texts and compare with the known conflicts.
- **Behaviour measured:** errors caught by the review step; items published without an owner's confirmation.
- **Threshold (proposed):** 10 of 10 seeded errors caught; 0 unconfirmed publications; recall at least 80% on known conflicts.
- **If it fails:** no AI-drafted text for stations; the aid is limited to formatting and translation drafts for a human reader.

### 5. A-007 Impact x Risk 12.0 (tied with A-021): point-of-use paper makes elves stop asking the veteran

- **Why risky:** the evidence is the opposite habit: elves "pick me" and the veteran wins (E-064, E-074); nobody has tried a label (E-070).
- **Experiment (EXP-05):** (1) walk-through: hand a card to someone who does not know the station and ask the lookup questions; (2) October 2027 pilot: carded against matched uncarded benches in the same hall, comparing hall-level tally marks per bench-week on the carded questions (no names).
- **Behaviour measured:** repeat marks on carded questions per bench-week; read together with EXP-09 so that silence is not mistaken for success (A-008).
- **Threshold (proposed):** at least 50% fewer marks on carded questions than on matched uncarded ones, and no sign elves went quiet.
- **If it fails:** the card is not the lever; move effort to the first-hour walk (SOL-01) and the rostered "person to ask" (SOL-13).

### Next in line

- **A-021 (12.0): hall-level cells cannot identify an elf.** EXP-03: obtain the Council's minimum cell size; test every proposed table against it on the sample; keep `<5` suppression until then (A-new-1).
- **A-001 (10.0): persona evidence is usable.** EXP-01: a 30-minute human validation of ten key items before Gate A. This is a precondition for the other tests, and a Gate A requirement (PM and a customer-facing human approve evidence and hypothesis).
- **A-002 and A-008 (9.6 each).** A-002: two more hall leads and a night-shift lead; A-008: EXP-09 triangulation of tally, hall-level check-in and cohort count.

## 6. Sequence of tests

| When | Tests | Why now |
|---|---|---|
| **Before Gate A (by Mon 14 Dec 18:00 Kyiv)** | EXP-01 (A-001), EXP-02 (A-025), ask for the tally transcription (A-003), persona check of the Council design (A-014), name a role with Bram (A-013) | Cheap, written answers; these decide whether the hypothesis is stateable |
| **Build window (15 to 16 Dec)** | EXP-08 (A-019, A-022), EXP-07 persona comprehension check (A-011, A-012) | Can be run on the sample files without any real elf |
| **By end of February 2027 (before the budget)** | EXP-03 real Council submission (A-014, A-021), EXP-10 (A-016, A-018), EXP-12 (A-015, A-017), EXP-04 (A-003) if the tally arrives later | Lead time: Council, Finance (February), Elf People planning from May |
| **January to August 2027** | EXP-06 ownership dry run (A-013), EXP-11 volunteer conversations (A-023, A-017), EXP-07 real test | Veterans "are not free" in October; hours exist outside it (E-092, E-102) |
| **October 2027 pilot** | EXP-05 (A-007), EXP-09 (A-008, A-020) | Needs new elves on the floor |

## 7. What is already learned from the sample data

| Assumption | Update | Evidence |
|---|---|---|
| A-004 (45% and 14%) | Partly validated for the sample: 45.0% same hall (blanks excluded); 13.3% early leaving by contract dates (8.1% by flag) | E-194, E-195, E-196, C-31 |
| A-005 (language proxy) | Share reproduced (31.8% of first-season; 17 languages, none large); the proxy is not tested | E-197, E-217 |
| A-006 (outside the halls) | Survey cannot tell: scores similar by department, no post-classroom question | register A-006 |
| A-009 (returner recognition) | Data inconclusive on early leaving (4.8% against 2.4%, p = 0.085; no difference by contract dates) | E-199 |
| A-010 (first-season excess) | Ratio 1.54 depends on the sample proxy; the tenure field is calendar time | E-204, E-205 |
| A-003 (top-25 questions) | Survey independently names station-specific gaps (17.2%; 22.9% of first-season), board revision (89) and reject logging (84) as missing: consistent with a lookup-heavy share, but not a measure of it | E-200, E-211 |

## 8. Gate A questions that remove the most risk

1. Can a human customer-facing contact confirm the ten key items? (A-001)
2. What evidence will Santa accept from one hall, and who vouches? (A-025)
3. Will Bram name a hall role for cards and which hall goes first? (A-013, A-002, A-024)
4. Will Eira (and Saga) take a two-page hall-level design to the Council now, and say the minimum group size? (A-014, A-021)
5. Can Halvard and Bram classify the top 25 questions this week, and can the organisers supply the tally? (A-003, A-022)

---

*Update the register and this file after each experiment; log results in the Learning Log in `ost.md`.*
