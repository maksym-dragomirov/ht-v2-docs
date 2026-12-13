---
artifact: opportunity-tree
version: "1.0"
created: 2026-12-13
status: draft
---

# Opportunity Solution Tree: Elf Onboarding (Challenge F, North Pole Enterprises)

| | |
|---|---|
| Status | DRAFT for human review. AI-prepared (discovery lead). Ranking and recommendation are AI INTERPRETATION; humans own the decision at Gate A. No approver recorded yet. |
| Date | 2026-12-13 |
| Skills followed | `opportunity-solution-tree` and `define-opportunity-tree` (SKILL.md under `.claude/skills/`) |
| Inputs | [`synthesis.md`](synthesis.md), [`jtbd-canvas.md`](jtbd-canvas.md), [`interviews-summaries.md`](interviews-summaries.md), [`sample-data-analysis.md`](sample-data-analysis.md), `../evidence/evidence-register.md` (E-001 to E-217), `../evidence/assumptions-register.md` |
| IDs | Opportunities `O-##`, candidate solutions `SOL-##` (never `S-##`, which are sources), experiments `EXP-##`, assumptions `A-###`, problems `P-##` ([S-021: problems.md], derived). |
| Labels | FACT, CUSTOMER OPINION, AI INTERPRETATION, ASSUMPTION, per `AGENTS.md`. Scores are AI INTERPRETATION with the criteria shown, to be re-weighted by humans. |

---

## Desired Outcome

**Source (FACT).** Santa's target outcome for Challenge F: "By next October, a new seasonal elf should be able to work without a veteran at their elbow in half the time it takes today, and a returning elf from their first day, without taking more of our veterans' December. And when our long-serving elves retire, what they know shouldn't retire with them." [S-002: brief.md, §9] The packet promises "one target business outcome" ([S-001: challenge-brief.txt, "Santa has a business problem, not a PRD"]). E-004.

**Outcome Statement (AI INTERPRETATION of the quote, for Gate A to confirm).** By the start of Season 2027 (first week of October 2027), in the pilot hall(s): (a) a new seasonal elf works on routine tasks without a veteran at their elbow in half the time it takes today; (b) a returning elf does so from the first day; (c) the veterans in that hall lose no more of their December to teaching than today; (d) the routine know-how of the pilot stations no longer depends on one retiring veteran being present. "Routine" excludes tasks that need a qualified person beside the elf (soldering-station setup, deciding a reject): the sponsor's own rule is "Safety comes first, and that's not a close call" (E-125, C-07). Whether "works alone" means routine tasks only is a decision for Santa and the hall leads (UNKNOWN — needs Santa/Bram).

**Current State (baseline).**
- *Time to work without a veteran at the elbow:* **UNKNOWN — needs a hall-level measurement design approved by the Works Council** ([S-002: brief.md, §9]; E-004, E-060). The only figures are recollections from two people with no records: about two weeks for a first-timer, "a few days" for a returner at his own bench, "close to a first-timer" for a returner from another hall (Bram, Halvard; E-059).
- *Sponsor's target:* "half" was "my hope, not a formula" (E-134). If the two-week recollection held, half would be about one week: **ASSUMPTION** (A-008 and A-020 cover whether it can be measured at all).
- *Proxy baselines that can be stated today (sample data, Season 2025; synthetic; aggregate; see caveats in the evidence rows):*

| Proxy | Baseline (sample) | Evidence | Caveat |
|---|---|---|---|
| First-season elves who say they were prepared well (score 4 or 5) | 25.7% (n = 843); returners 42.0%; all 36.4% | E-193 | Finishers only; seasons_worked may understate returners (E-202) |
| First-season elves who leave within three weeks (contract of 21 days or less) | 13.3% (164 of 1,237); returners 1.1% | E-194 | `left_early` flag shows only 8.1% because 17.3% is blank (E-195) |
| Survey answers naming a station-specific, hall-specific or who-to-ask gap | 42.4% of all answers (17.2% + 12.8% + 12.4%) | E-200, E-215 | Theme coding is the analyst's |
| Returners naming a returner-specific gap (repeat days, not put back, know the job not this hall) | 30.1% (467 of 1,551) | E-200 | Same |
| Repeat questions at one technician's benches | about 1,100 marks last season, about 25 questions make about 70% | E-061 | One technician, one hall; tally not received; avoidable share UNKNOWN (A-003) |
| Incidents with a first-season elf | 112 of 190 (58.9%) | E-203 | A share, not a rate; no exposure hours |
| Incidents mentioning shadowing or a veteran stretched across new elves | 33 of 190 (17.4%) | E-208 | A floor |

**Target State.** "Half the time" for new elves and "from their first day" for returners [S-002: brief.md, §9]; targets for the proxies: **UNKNOWN — needs a human decision at Gate A** (a proposed starting rule is "proxies move in the right direction by October 2027 in the pilot hall against its own baseline", ASSUMPTION, not a number). No target may be a per-elf measure (E-136).

**Guardrails (must not get worse; FACT constraints):** no increase in incidents or lost-time cases in the pilot hall (baseline 41 lost-time or serious of 190, 21.6%; E-203); no more veteran output lost in October or December in the pilot hall (baseline UNKNOWN; overtime hours by hall are not split, E-099); nothing per elf is recorded or ranked (E-006, E-136); the Council sees the design before anything that measures or schedules starts (E-138); no safety-critical task is moved onto paper without a qualified person's sign-off (E-065, E-093, E-125).

**Timeframe.** Outcome by the first week of October 2027. Fixed windows: Season 2027 budget decided in February; recruitment from May; onboarding planned over the summer (E-005). Nothing may disrupt production before the Night; from 1 December nothing may change in LISTA, FORGE, StockKeeper or Compass without Pip and Mrs. Claus (E-006).

**Owner.** UNKNOWN — needs Santa and Mrs. Claus to name one. Sponsor: Santa (E-014). Mrs. Claus "would decide who looks after it" for hall tools under EUR 50,000 (E-167).

### Why This Outcome Matters

- [FACT] About 4,000 first-timers and about 5,500 returners arrive each October; only 38% say they were prepared well ([S-002: brief.md, §1]); the sample splits that into 25.7% and 42.0% (E-193).
- [FACT] The target outcome bundles three outcomes that pull apart (speed, supervision, veterans' December) plus knowledge retention; Santa will not rank them: "You're asking me to choose between my elves, and I won't" (E-135). Choosing is the pod's job ([S-002: brief.md, §10]).
- [FACT] Judges weigh business outcome, working solution, engineering quality and AI-first execution at 25% each [S-019: hackathon-slides, slide 7]; Santa: "I'm not asking you for an app." [S-019: slide 3].

---

## Constraint gates (applied before any scoring)

A candidate that fails a gate is rejected, not scored. Each gate cites its source.

| Gate | Rule | Source |
|---|---|---|
| G1 Safety | No safety-critical judgement moves to paper, software or AI without a qualified person's verification; nobody is made less safe "so that someone can be useful a week sooner" | E-125, E-065, E-093 |
| G2 Works Council | Nothing tracks or ranks an individual elf's productivity; hall or team level only; nothing feeds contracts, rehiring or pay; the Council sees the design first; elves can say no | E-006, E-136, E-138, E-139 |
| G3 Privacy and data location | No new use of employee data without Elf People and the Council; no family data leaves the data centre; any text sent to an external AI service needs Helga Vinter's written approval | E-006, E-164, E-165 |
| G4 Season freeze | No change to LISTA, FORGE, StockKeeper, Compass from 1 December; anything new runs alongside | E-006 |
| G5 Spend | Over EUR 50,000 needs the CFO, over EUR 500,000 Santa; no budget holder is known for this challenge | E-006, E-169, E-170 |
| G6 Sponsor's test | Evidence must come from "the people who do the job, not only the people who run it"; a document existing does not count as knowledge kept | E-168, E-133 |

---

## Visual Tree

```mermaid
flowchart TD
  OUT["OUTCOME: by Oct 2027 new elf independent on routine work in half the time, returner from day one, no more of veterans' December, retiring know-how kept (baseline UNKNOWN)"]
  OUT --> O2["O-02 Trustworthy answers at the bench"]
  OUT --> O1["O-01 Knowing what to do on the first morning"]
  OUT --> O6["O-06 Hall-level proof of independence"]
  OUT --> O5["O-05 Retiring know-how kept"]
  OUT --> O4["O-04 Teaching time visible and credited"]
  OUT --> O3["O-03 Returner recognised"]
  OUT --> O7["O-07 Guidance in the elf's language"]
  O2 --> S2["SOL-02 Dated, owned bench cards for top lookups"]
  O2 --> S12["SOL-12 Card ownership role"]
  O2 --> S11["SOL-11 Hollow clean-up"]
  O2 --> S3["SOL-03 AI drafting workbench (means, not product)"]
  O1 --> S1["SOL-01 First-hour hall sheet"]
  O1 --> S13["SOL-13 Rostered 'person to ask'"]
  O1 --> S6["SOL-06 Optional summer message"]
  O6 --> S9["SOL-09 Measurement spine"]
  O5 --> S8["SOL-08 Peer-led station conversations"]
  O4 --> S7["SOL-07 Rostered teaching time"]
  O3 --> S4["SOL-04 Returner fast lane"]
  O3 --> S5["SOL-05 Placement / preference"]
  O3 --> S10["SOL-10 Five classroom days"]
  O7 --> S1
  S1 --> E7["EXP-07 usability test"]
  S2 --> E5["EXP-05 point-of-use test"]
  S2 --> E4["EXP-04 classify top 25"]
  S12 --> E6["EXP-06 ownership dry run"]
  S9 --> E3["EXP-03 Council read"]
  S9 --> E9["EXP-09 dry run"]
  S8 --> E11["EXP-11 volunteer sessions"]
  S3 --> E8["EXP-08 AI failure test"]
  S4 --> E10["EXP-10 returner facts"]
```

---

## Problem to opportunity map (traceability)

Every opportunity cites the problems it addresses. Verification of each problem against primary evidence is in the evidence register, sections 4 and 4b.

| Problem ([S-021: problems.md]) | Verdict (register §4, §4b) | Opportunity |
|---|---|---|
| P-01 late headcount, 900 start mid-October with one day | Supported qualitatively; effect not shown (E-198) | Parked (O-08); the first-hour layer (O-01) also serves late starters |
| P-02 classroom cannot prepare for the hall; returners repeat | Supported for content and repeat | O-03; O-01 |
| P-03 returners placed regardless of hall | Supported; harm inconclusive (E-199) | O-03 |
| P-04 first shift: nobody knows what to expect | Supported (E-200) | O-01 |
| P-05 same questions reach the veteran | Supported for one technician and by the survey (E-200) | O-02 |
| P-06 no owner of cards or revision notices | Supported as "no owner" | O-02 |
| P-07 teaching uncounted | Supported qualitatively | O-04 |
| P-08 unplanned peer translation | Phenomenon supported; no harm case | O-07 |
| P-09 early leavers not heard | Supported and sharper: first-season (E-194) | O-01; O-06 |
| P-10 no incident review or near-miss record | Weak to moderate; field defects shown (E-205) | O-06; guardrail |
| P-11 nobody can tell if an elf works alone sooner | Supported (E-214) | O-06 |
| P-12 retiring veterans' know-how | Supported; eligibility is not departure | O-05 |
| P-13 non-hall elves have no onboarding owner | Weak (A-006) | Parked (O-09) |
| P-14 who records a reject in FORGE | Weak and narrow; content defect supported (E-211) | O-02 (one of the lookups) |
| P-15 LISTA know-how with one or two people | Supported; outside seasonal onboarding | Parked (O-10); not in scope |

---

## Opportunity Branches

Opportunity Score = Importance × (1 − Satisfaction), each normalised to 0 to 1 (Olsen, as in the `opportunity-solution-tree` skill). Importance and Satisfaction are **not customer-rated**: they are AI INTERPRETATION on a 1 to 5 scale from interview satisfaction signals and the data, and must be replaced by stakeholder ratings at Gate A. Priority = Opportunity Score × evidence factor (High 1.0, Medium 0.8, Low 0.6).

### O-01: "On my first morning I cannot tell what to do, where things are, who to ask or what I must not touch alone"

**Description (elf's view).** A first-season elf, or a returner landing in a hall she does not know, starts a shift with a roster that says hall or team and shift "and that's it" (E-049).
**Problems:** P-04, P-09 (early leavers), P-02 and P-01 in part.
**Evidence (distinct stakeholders: 7, six core and one group-round only; see synthesis TH-4):**
- [FACT] Mira's recurring question "Where do I actually find out what I'm supposed to be doing?" (E-054); in a new hall she asked where things are, who the person to ask is, what to do when something goes wrong (E-075).
- [FACT] Bram: the roster "doesn't say who's been here before or what they can run"; a lead learns about an elf by asking, which nobody has time for (E-049, E-050). Saga could not say how each elf is told their hall (E-051). Greta has nothing written about a first week at the Depot (E-058).
- [FACT] Saga hears "I didn't know what I was supposed to do" and "I felt I was in the way" from early leavers (E-114); Mira's friends left in week two (E-117).
- [FACT, sample] First-season early leaving 13.3% (E-194); first-season prepared well 25.7% (E-193); 12.8% name hall-specific orientation and 12.4% veteran time, whom to ask or feeling in the way (E-200); slide 3.107 hands the first morning to the lead (E-212).
**Impact Potential:** High. **Confidence:** Medium to High (the elf voice is one person, E-179).
**Opportunity Score:** Importance 5, Satisfaction 2: 0.60; evidence factor 1.0; priority 0.60.

#### Solutions
- **SOL-01 First-hour hall sheet and "who's who"** (see solution table).
- **SOL-13 A rostered "person to ask" per shift** (a role on the hall's roster).
- **SOL-06 Optional summer message to returners** (hall, start date, who to find).
- (Rejected: SOL-16 QR code or phone guide at the bench.)

### O-02: "When I need an answer at the bench I need one I can trust, in reach, without pulling a veteran off their work"

**Description.** Newcomers and returners in a new hall ask the same lookup questions each season; the card, the whiteboard, the hall spreadsheet and the wiki can disagree and nobody owns the replacement.
**Problems:** P-05, P-06, P-14.
**Evidence (distinct stakeholders: 8, six core and two group-round only; synthesis TH-1 and TH-2):**
- [FACT] About 1,100 marks on one technician's tally last season, about 25 questions make about 70%: spare battery trays, which board revision, how to log a reject (E-061); a learner stared at a board ten minutes before asking "Which revision is this?" (E-064); no screens, phones in lockers (E-079).
- [FACT] "Mostly nobody" checks a card; the old card stays up; nobody has the job (E-081, E-082); Bram, Quality and Mrs. Claus can name no owner (E-085, E-087, E-088).
- [FACT, sample] Station-specific training is the largest informative gap (17.2%; 22.9% of first-season) (E-200); 61.0% of Hollow pages unedited in three years, 92.8% share a title, conflicting reject-logging and board-revision pages (E-210, E-211); no slide names any of the 21 equipment types (E-213).
**Impact Potential:** High. **Confidence:** Medium (the avoidable share of the repeat questions is UNKNOWN, A-003; owner role is A-013).
**Opportunity Score:** Importance 5, Satisfaction 1: 0.80; evidence factor 1.0; priority 0.80.

#### Solutions
- **SOL-02 Dated, role-owned bench cards for the top lookup questions**; hands-on and safety-critical items marked "ask a qualified person".
- **SOL-12 A named hall role for card currency** (the three-way split with IT hosting).
- **SOL-11 Hollow clean-up programme** for the station pages.
- **SOL-03 AI-assisted drafting and contradiction-flagging workbench** (the means of producing SOL-01 and SOL-02, never in front of the elf).
- (Rejected: SOL-15 AI Q&A over The Hollow; SOL-17 Stop Card with numbered slips.)

### O-05: "When a veteran retires, I want what he knows about the station to still be here"

**Description.** Know-how that a veteran cannot write down (the sound of a drifting station) and routine know-how with no owner leaves with the person.
**Problems:** P-12 (P-15 outside scope).
**Evidence (distinct stakeholders: 6, all core; TH-7):**
- [FACT] About 1,900 permanent elves (14%) are eligible to retire within three seasons (E-150); an Electronics setup technician states nine of fourteen setup technicians are old enough to retire and nobody has been named to take over (name withheld; E-151); nobody owns keeping what retiring elves know (E-154).
- [FACT] Bram: when a setup technician left, a veteran with their own station picked it up, "for a few weeks it runs slower and gets more rejects" (E-152).
- [CUSTOMER OPINION] Halvard will not "write it all down" but will do a 20 to 30 minute conversation at his bench outside the busy months with a colleague taking pencil notes he owns (E-068, E-077); Eira: "the sort of thing the Council would like to see" (E-159); Santa: asked, "not mined" (E-156).
**Impact Potential:** High (one third of the target outcome). **Confidence:** Medium (eligibility is not departure; Electronics only; no data field, E-214).
**Opportunity Score:** Importance 5, Satisfaction 1: 0.80; evidence factor 0.8; priority 0.64.

#### Solutions
- **SOL-08 Peer-led station conversations, January to August** (veteran-owned notes).
- (Parked: SOL-20 a "successor ready" register, rejected on G2; SOL-18 recording veterans, rejected on G2.)
- Content from SOL-08 feeds SOL-02 and SOL-01.

### O-06: "We want to know, hall by hall, whether elves are getting independent sooner, without anyone being ranked"

**Description.** Santa, Elf People and the halls cannot tell today; the numbers in use measure attendance, survivors and calendar time.
**Problems:** P-11, P-10, P-09.
**Evidence (distinct stakeholders: 7, six core and one group-round only; TH-6):**
- [FACT] Nobody measures time to work alone (E-004, E-060); readiness is judged by watching and recorded nowhere (E-066); Saga's visibility ends at the roster (E-053); Santa has no evidence bar (E-134).
- [FACT, sample] No field holds time to work alone, teaching hours, start week in the hall or exposure (E-214); `weeks_since_start` is calendar weeks (E-205); `left_early` hides leavers (E-195); the 98% excludes late starters (E-191); the survey has no hall (E-202).
- [FACT, constraint] Hall-level measures are fine; any measure that can point at a person is not; minimum group size is not set (E-136, E-137, E-149).
**Impact Potential:** High as an enabler: without it the outcome cannot be shown. **Confidence:** High on the gap; Medium on what the Council will accept.
**Opportunity Score:** Importance 4, Satisfaction 1: 0.64; evidence factor 1.0; priority 0.64.

#### Solutions
- **SOL-09 Measurement spine** (hall-level independence signal and data-field fixes).
- (Rejected: SOL-14 per-elf competency or readiness tracker; SOL-19 lead counts several times a shift and handed-out slips.)

### O-04: "My teaching hours should be seen and counted, not squeezed out of my own work"

**Description.** Veterans' teaching comes out of their output; rosters, FORGE and records show nothing.
**Problems:** P-07.
**Evidence (distinct stakeholders: 7, five core and two group-round only; TH-5):** E-063 (six learners at the elbow), E-097 (30% is Bram's own estimate), E-098 ("nobody plans the teaching hours at all"), E-099 (410,000 overtime hours cannot be split; Finance: "a claim"), E-104 (Halvard: "a line on someone's roster"), E-105 (Santa: not free); sample: 33 of 190 incidents mention shadowing or a stretched veteran (E-208).
**Impact Potential:** High for the "veterans' December" clause; **Confidence:** Medium (no measured loss; Council and Finance not reachable).
**Opportunity Score:** Importance 4, Satisfaction 1: 0.64; evidence factor 0.8; priority 0.51.

#### Solutions
- **SOL-07 Rostered teaching time as a hall-level line** (one hall).
- **SOL-13 A rostered "person to ask"** (also under O-01).
- Reducing the questions that reach veterans (SOL-02) is the other route.

### O-07: "Whatever is given to me should be in a language I can read"

**Description.** About 31.8% of first-season elves in the sample have neither English nor German as preferred language, spread over 17 languages; cards and course are in English or German; peers translate.
**Problems:** P-08.
**Evidence (distinct stakeholders: 5, all core; TH-8):** E-108, E-109, E-110, E-111 (Mira), E-113, E-197, E-217; survey language mention only 3.7% (E-200); no harm case recorded (E-111).
**Impact Potential:** Medium; **Confidence:** Medium (preferred language is a proxy, A-005).
**Opportunity Score:** Importance 3, Satisfaction 2: 0.36; evidence factor 0.8; priority 0.29.

#### Solutions
- A design requirement on SOL-01 and SOL-02 (visual-first, minimal text, reviewed translation) rather than a separate product; machine drafts only through SOL-03 with a reader who knows the language and the station (Saga's condition, E-113).
- (Rejected: SOL-15; peer translation as policy is not a solution.)

### O-03: "As a returner, put me where I know the work or at least do not make me prove myself and repeat the same days"

**Description.** Each contract is a new hire; the previous hall is not used in rostering; the hall is not told.
**Problems:** P-02, P-03.
**Evidence (distinct stakeholders: 6, all core; TH-3):** E-017, E-018, E-023, E-033, E-034, E-037 to E-040, E-134; sample: 45.0% same hall, previous hall blank for 35.5% (E-196); 11.7% of returners repeated the same days, 11.0% not put back (E-200); early-leaving effect of moving is **inconclusive** (E-199).
**Impact Potential:** High on paper (about 60% of elves; the target says "from their first day"). **Confidence:** Medium to Low (one returner voice; effect not shown; Saga wants Charter and safety kept, E-019; requirement unknown, E-020).
**Opportunity Score:** Importance 4, Satisfaction 3: 0.32; evidence factor 0.8; priority 0.26.
**Note (AI INTERPRETATION).** This score understates strategic weight because the target outcome names returners explicitly; it is ranked low because every solution needs decisions outside the pod (Council, Elf People, ElfHR configuration owner) with lead time, and the data does not show a size of effect. It should start now as a paperwork track (EXP-10).

#### Solutions
- **SOL-04 Returner fast lane** (skip repeated classroom days except Charter and safety; hall-ready reception).
- **SOL-05 Ask a preferred hall (voluntary) and use the previous hall in rostering.**
- **SOL-10 Five classroom days** (Saga's ask); weakest.
- First-hour sheet (SOL-01) helps moved returners in the meantime.

### Parked opportunities (not in the focus)

| ID | Opportunity | Why parked |
|---|---|---|
| O-08 | Late starters (about 900 or 437 of 3,000 in the sample) get hall-specific preparation | Sample shows no clear early-leaving difference (E-198); no late starter heard; O-01 serves them anyway |
| O-09 | Elves outside the production halls (about 3,600) have an owner of onboarding | No first-hand account; survey cannot tell (A-006); keep scope to halls |
| O-10 | System know-how (LISTA) with one or two people | Outside seasonal onboarding (E-155); Pip owns it; season freeze |

---

## Opportunity ranking

| Rank | Opportunity | Importance (1-5) | Satisfaction (1-5) | Opp. score | Evidence | Priority | Distinct stakeholders |
|---|---|---|---|---|---|---|---|
| 1 | O-02 Trustworthy answers at the bench | 5 | 1 | 0.80 | High | 0.80 | 8 |
| 2 (tie) | O-05 Retiring know-how kept | 5 | 1 | 0.80 | Medium | 0.64 | 6 |
| 2 (tie) | O-06 Hall-level proof of independence | 4 | 1 | 0.64 | High | 0.64 | 7 |
| 4 | O-01 Knowing what to do on the first morning | 5 | 2 | 0.60 | High | 0.60 | 7 |
| 5 | O-04 Teaching time visible and credited | 4 | 1 | 0.64 | Medium | 0.51 | 7 |
| 6 | O-07 Guidance in the elf's language | 3 | 2 | 0.36 | Medium | 0.29 | 5 |
| 7 | O-03 Returner recognised | 4 | 3 | 0.32 | Medium | 0.26 | 6 |

Reading (AI INTERPRETATION): O-06 is an enabler for every other row (without it nothing can be shown to Santa or the Council); O-05 depends on content and on volunteers' time in months where veterans are "not free" (E-102); O-01 and O-02 are the two that every first-season elf and every moved returner meets in the first hour, so they are paired. O-03 is parked for build but not for decision (see its note).

---

## Candidate solutions: scoring

### Criteria and weights (explicit; to be re-weighted by humans at Gate A)

| # | Criterion | Weight | 5 means | 1 means |
|---|---|---|---|---|
| C1 | Contribution to the target outcome (faster independence on routine work, returners from day one, veterans' December, knowledge kept) | 30% | Directly shortens time to independence or removes a large share of veteran load | Unrelated or adverse |
| C2 | Evidence confidence in the underlying opportunity | 20% | Five or more distinct stakeholders and data, first-hand | Single source or conflicting |
| C3 | Works Council, safety and privacy fit (after gates G1 to G4) | 20% | Attached to equipment or halls, nothing per elf, no consultation beyond courtesy | Close to a precedent the Council has refused |
| C4 | Feasibility and cost by October 2027 and for a three-day build slice (G4, G5) | 20% | Days of work, no system change, no new money | Needs frozen-system change, new budget or months of other people |
| C5 | Measurability at hall level against a baseline | 10% | Existing hall-level baseline | Cannot be measured without per-elf data |

Weighted score = 0.30·C1 + 0.20·C2 + 0.20·C3 + 0.20·C4 + 0.10·C5. Sensitivity: equal weights (0.2 each) also reported.

### Solution table (candidates that pass gates G1 to G6)

| ID | Solution | Opp. | C1 | C2 | C3 | C4 | C5 | Weighted | Equal wts | Effort | Riskiest assumption |
|---|---|---|---|---|---|---|---|---|---|---|---|
| SOL-01 | First-hour hall sheet and who's who: one page per hall (where things are, shift rhythm, who the lead and the person to ask are, what the hall makes, what not to touch alone), visual-first, in the languages that matter; printed, handed out or posted; same for everyone, nothing recorded | O-01, O-07 | 3 | 4 | 5 | 5 | 3 | **4.0** | 4.0 | S | Leads will hand it out and it is read; elves in 17 languages can use it (A-011, A-012) |
| SOL-02 | Dated, role-owned bench cards for the top 25 repeat lookups of one hall (starting with Electronics); each card says what a lookup can settle and "ask a qualified person" for anything hands-on; last-verified date and role on every card | O-02 | 4 | 4 | 4 | 3 | 4 | **3.8** | 3.8 | M | Cards reduce repeat questions (A-007); a hall role will keep them current (A-013); the avoidable share is large (A-003) |
| SOL-08 | Peer-led station conversations, January to August: a volunteer veteran explains at his own bench, a peer takes pencil notes the veteran corrects and owns; output feeds SOL-01 and SOL-02 | O-05 | 4 | 4 | 4 | 3 | 3 | **3.7** | 3.6 | M | Veterans volunteer and time exists outside the season (A-023, A-017) |
| SOL-09 | Measurement spine: a hall-level weekly independence signal (cohort count, no names), plus data-field fixes (start week in hall, `left_early` derived from contract end, one-day flag, hall in the survey, previous hall in the incident form) | O-06 | 3 | 4 | 3 | 4 | 5 | **3.6** | 3.8 | M | The Council accepts the design and a minimum group size (A-014, A-021); a hall signal can be made without ranking (A-020) |
| SOL-04 | Returner fast lane: returners skip repeated classroom days except Charter and safety, report to a hall that is ready to receive them; needs a record "finished the course last season" | O-03 | 4 | 3 | 3 | 2 | 4 | **3.2** | 3.2 | M (policy) | Charter and safety repetition is not required (A-016); ElfHR can supply the record without a per-elf flag (A-018); halls can receive returners early (E-026) |
| SOL-03 | AI-assisted drafting and contradiction-flagging workbench (inside the data centre): finds conflicting pages for the top lookups, drafts card and sheet text and translations for a human owner to confirm; output is paper; nothing at the point of use | O-02, O-01, O-07 | 3 | 3 | 3 | 3 | 3 | **3.0** | 3.0 | M | AI drafts are faster to check than to write (A-019); no AI text reaches an elf unverified (A-022) |
| SOL-12 | Card ownership role (IT hosts, a hall role owns accuracy, bench technicians flag) | O-02 | 3 | 4 | 3 | 2 | 3 | **3.0** | 3.0 | S to M | Anyone will take the role (A-013); Mrs. Claus decides only after the Night (E-088) |
| SOL-07 | Rostered teaching time as a hall-level line in one hall's capacity plan; outside October for handover | O-04 | 4 | 3 | 2 | 2 | 3 | **2.9** | 2.8 | M (policy) | Rostered hours are allowed and available (A-017); Council and Finance agree (A-014, A-015) |
| SOL-13 | A rostered "person to ask" per shift (a role, not a named elf; volunteer, credited) | O-01, O-04 | 4 | 3 | 2 | 2 | 3 | **2.9** | 2.8 | M (policy) | Hall can spare the person; counts as a scheduling change (E-106) |
| SOL-05 | Voluntary hall preference and use of the previous hall in rostering | O-03 | 3 | 3 | 2 | 2 | 4 | **2.7** | 2.8 | M | ElfHR rule can be changed (owner UNKNOWN, E-036); Council accepts (E-047); effect on early leaving is inconclusive (E-199) |
| SOL-06 | Optional summer message to returners in their language (hall, date, who to find); reply optional; nothing affects rehiring | O-01, O-03 | 2 | 2 | 3 | 4 | 2 | **2.6** | 2.6 | S | Contact details are usable and the Council accepts a new use (E-045) |
| SOL-11 | Hollow clean-up programme (review and retire duplicates, reassign ownerless pages) | O-02 | 2 | 3 | 4 | 1 | 3 | **2.5** | 2.6 | L | Pip's team and halls have time; the floor can reach it (it cannot, E-079) |
| SOL-10 | Five classroom days instead of three (Saga's ask) | O-03 | 2 | 1 | 3 | 3 | 2 | **2.2** | 2.2 | M | More days raise readiness (no evidence: E-021, E-201) |

Each score cites evidence in the opportunity branch above and the rows named in the table. Scores are AI INTERPRETATION.

### Shortlist (ranked)

1. SOL-01 (4.0), 2. SOL-02 (3.8), 3. SOL-08 (3.7), 4. SOL-09 (3.6; 3.8 with equal weights), 5. SOL-04 (3.2), then SOL-03 and SOL-12 (3.0), SOL-07 and SOL-13 (2.9). The top four stay the top four under equal weights (SOL-09 ties SOL-02 at 3.8). SOL-05, SOL-06, SOL-11 and SOL-10 fall below 2.8.

---

## Rejected and parked options (and why)

Options that fail a gate are not scored. "Evidence" cites the row that makes the case.

| ID | Option | Where it came from | Verdict | Why (gate; evidence) |
|---|---|---|---|---|
| SOL-14 | Per-elf competency or readiness tracker (station sign-offs, per-elf station history, quiz scores, "ready" ticks) | Santa's old-hand criterion; the "who can run this station" idea | **Rejected** | G2: the Council's 2023 precedent (a per-elf quiz board taken down within a week) and "individual tracking by another name" (E-139, E-136); a pseudonymous per-elf station history "is an individual record" (E-140); Halvard will not write "a judgement about a person" (E-141) |
| SOL-15 | AI question-and-answer assistant or semantic search over The Hollow for newcomers | Common first idea; Pip and Halvard dispute it | **Rejected** | G1 and G3 and relevance: there is no screen or phone at the bench (E-079); "better search on top of 1,400 ownerless pages just finds the stale ones faster" (E-163); in the sample only 20 of 203 page texts are actionable and 17 of those 20 conflict (E-211); an AI answer about a revision or a guard is a safety risk; text to an external AI provider needs Helga's written approval (E-164); the organisers say a project cannot win if the team cannot explain or test its important AI failure scenarios [S-019: slide 7] |
| SOL-16 | QR codes or a phone guide at the bench | Obvious mobile fix | **Rejected** | Phones stay in lockers; nothing should bring phones closer to stations (E-079; secondary, [S-021: problems.md, P-04]) |
| SOL-17 | Stop Card plus numbered slips for wrong cards, and blocking a new edition until all copies are ticked back | Team design shown on 13 December | **Rejected** | Halvard: nobody numbered the cards, spares sit in drawers and aprons, nobody fills a slip in with six at the elbow, nights would find an empty hook; "A station that's wrong is wrong now, not when the paperwork clears." (E-094); slips "get handed out once, forgotten" (E-122) |
| SOL-18 | Record veterans on video or voice and build a knowledge base (with AI transcription) | "Capture what retires with them" | **Rejected for now** | G2: "would put a person on film at work" and a self-check seen by the hall is monitoring (E-158); voice recordings "I wouldn't say no, but I wouldn't say yes either" (E-159); Halvard will not write in a room or own a pile of pages (E-068); Santa: "A document existing wouldn't convince me" (E-133). The pencil-note conversation (SOL-08) is the version the Council would like to see |
| SOL-19 | Lead counts "learners on the floor" four times a shift, and anonymous slips handed out by leads | Team measurement idea | **Rejected** | G2: counts shift after shift "can end up watching particular veterans"; an unsigned slip is "a self-assessment of competence" (E-123); leads will not walk with a clipboard when behind (E-057, E-122) |
| SOL-20 | A veteran-declared "successor ready" register | Santa's confirmation criterion | **Rejected** | G2: "an individual assessment, whatever name you give it" (E-157, E-140); Halvard uncomfortable if written where the hall reads it (E-141) |
| SOL-10 | Five classroom days (Saga's ask) | Elf People | **Deprioritised** (scored 2.2) | No evidence extra days change readiness (E-021); only the safety video is named as helpful (E-201); rostering follows the classroom so nothing hall-specific can be taught in it (E-049); takes veterans' and halls' calendar; Council sees a changed working-day pattern (E-024, E-025) |
| SOL-11 | Hollow clean-up programme | IT / "it's all in The Hollow" | **Deprioritised** (scored 2.5) | About 9,000 pages with 92.8% in repeated-title groups (E-210); IT has 38 people and "one no" (E-164); no budget (E-169); the floor cannot read it (E-079). Scoped down: retire or point the duplicates for the top-25 station topics only, as part of SOL-02 |
| SOL-12 | Card ownership role | Three-way split (S-013) | **Dependency, not a standalone** | Bram will not name a role (E-086); Mrs. Claus decides only after the Night (E-088); needed for SOL-02 to hold (A-013); carry it as an assumption test (EXP-06) |
| n/a | Individual logins or an access log for any tool | IT security | **Design constraint** | Pip wants to know who signed in; Eira calls an access log "in effect, a record of who was where on which shift" (E-142, C-21): any tool needs a written arrangement; avoid by having no per-user tool at the bench |
| n/a | Extending the pilot to all six halls and the 3,600 elves outside the halls | Scale | **Parked** | One hall first is a credible start, not final proof (E-134, C-18); other halls unheard (A-002); non-hall owner unknown (A-006) |

### Where AI belongs (and where it does not)

- **FACT:** Santa: "I'm not asking you for an app." [S-019: slide 3]. AI-first execution is judged as "AI across the whole lifecycle" [S-019: slide 7], which is how the pod works, not whether the elf meets an AI at the bench.
- **AI INTERPRETATION:** AI is a means in this pod: drafting, translation drafts, contradiction scans, test generation, review. It is not the deliverable. The deliverable is a short, dated, owned answer on paper where the elf stands, and a hall-level way to see whether it helped.
- **Rule (G1, G3):** no AI-generated text reaches an elf unless a person who knows the station (and, for a translation, reads the language) has approved it; nothing safety-critical is generated; nothing leaves the data centre without Helga's written approval (E-164); no per-elf data is used.
- **Failure scenarios to name at Gate B** (judging requires the team to explain and test them): merges two contradictory pages and picks the wrong one; invents a revision or setting; mistranslates a safety word (word-for-word can distort meaning, E-113); reproduces a person's name from source pages; over-trusted by a hall that stops reviewing; stale sources treated as current. Test: EXP-08.

---

## Recommended focus (for Gate A discussion; AI INTERPRETATION)

**Opportunities.** Pair **O-02** and **O-01** as the focus (one paper-first layer: the first hour and the bench), support them with **O-06** (the measurement spine), and use **O-05** conversations to produce the content. Treat **O-03** and **O-04** as policy tracks that start now because they have lead time (Council, Elf People, Finance), not as the build.

**Solution direction.** *A paper-first, owner-verified Hall Starter Kit for one pilot hall first (Electronics, where the bench-level evidence is, with a second contrasting hall to be chosen with Bram), produced with an AI-assisted drafting aid used inside the pod, plus a hall-level measurement spine.* In concrete terms: SOL-01 and SOL-02 (content and printing), SOL-09 (spine), SOL-08 (content source), with SOL-03 as the authoring aid if Gate B accepts it.

**Why this and not the others (evidence and trade-offs):**
1. Strongest cross-stakeholder evidence: eight distinct stakeholders on the bench-answer gap and seven on the first-morning gap, with the survey and the Hollow data pointing the same way (E-200, E-210, E-211, E-213).
2. It fits the constraints: attached to places and equipment, nothing per elf, voluntary, no change to the frozen systems, under EUR 50,000 plausibly (cost UNKNOWN — needs a costing at Gate B).
3. It shows its effect with a hall-level number that already has a baseline (repeat-question marks; first-season prepared-well 25.7%; first-season early leaving 13.3%).
4. It does not depend on the effects the sample could not show (late-start course, moving returners) and does not rest on AI at the bench.

**What would change the recommendation:** the tally shows that most of the repeat questions need a qualified person (A-003); no hall role will own cards (A-013); the Council declines any hall-level counting (A-014); another hall looks nothing like Electronics (A-002); Santa's evidence bar needs returner results (A-025).

**Trade-offs accepted:** returners and veterans' teaching hours are only partly served in the first slice; language is served by design (visual-first) and not by a translation programme; the retirement part of the target is addressed through content and a volunteer track, not a succession programme.

---

## Experiments Backlog

Each row is testable (metric, baseline, target, timeframe, method). "Proposed threshold" is an ASSUMPTION for a human to set at Gate A; none is an evidenced figure. Experiments measure behaviour at hall or station level, never a named elf.

| ID | Tests (assumption; solution) | Hypothesis | Method | Metric and baseline | Success criterion (proposed) | When | Status |
|---|---|---|---|---|---|---|---|
| EXP-01 | A-001 (all) | The key figures and constraints from the AI personas match what a human customer-facing contact would say | 30-minute call with an organiser, mentor or real Elf People / Workshops / Works Council contact on 10 items (the 45%, 14%, 38%, tally, retirement count, Council conditions, freeze, EUR 50,000, no screens, roster PDF) | Count of items confirmed; baseline: none confirmed by a human | At least 8 of 10 confirmed or corrected; corrections logged | Before Gate A (14 Dec 18:00 Kyiv) | Planned |
| EXP-02 | A-025 (all) | Santa accepts a hall-level, partly qualitative result from one hall as enough to continue | Put the question in chat: what must one hall show, and who would vouch for an unmeasured result | A written bar; baseline: none set (E-134) | A bar stated in one or two sentences | Before Gate A | Planned |
| EXP-03 | A-014, A-021 (SOL-09, SOL-01, SOL-02) | The Council will read a two-page, hall-level, voluntary, nothing-per-elf design and state conditions, a minimum group size and a lead time | Submit the design in writing via Eira (and Saga); ask the three questions (E-137, E-138) | Written reaction; baseline: positions are Eira's own, not decisions (C-17) | Reaction, group-size number and lead time returned; no flat refusal | Before Gate A (persona); real submission by end of February 2027 | Planned |
| EXP-04 | A-003, A-022 (SOL-02) | At least half of the top 25 repeat questions are lookups a card can settle, and the rest are hands-on or safety-critical | Obtain the tally transcription; Halvard and Bram classify each question independently as lookup / hands-on / safety-critical; Tove (Quality) reviews the safety-critical list | Share classed lookup; agreement between the two raters; baseline: about 1,100 marks, 25 questions about 70% (E-061), share UNKNOWN | At least 50% of the top 25 are lookups, agreement at least 80%, zero safety-critical items on any lookup card | Before Gate B if the tally arrives; otherwise January 2027 | Planned |
| EXP-05 | A-007 (SOL-02, SOL-01) | A dated card or label at the point of use cuts repeat lookup questions at that bench | (1) Walk-through: hand a card to a person who does not know the station and ask the lookup questions; (2) October 2027 pilot: carded benches against matched uncarded benches in the same hall, hall-level tally marks per bench-week on the carded questions, no names | Marks per bench-week on the carded questions; baseline: UNKNOWN per week (about 1,100 per season at one technician) | At least 50% fewer marks on carded questions than on matched uncarded ones, with Halvard's confirmation that elves did not go quiet (EXP-09) | Walk-through: January to August 2027; pilot: first four weeks of October 2027 | Planned |
| EXP-06 | A-013 (SOL-02, SOL-12) | A named hall role can keep the pilot hall's cards current with a last-verified date, outside October | Name a role with Bram; monthly verification February to August 2027; three spot audits comparing card, whiteboard and hall spreadsheet (Halvard's own suggestion, C-01) | Share of cards with a verified date within 60 days; mismatches at audit; baseline: UNKNOWN (C-01) | At least 90% of cards verified within 60 days and no mismatch left uncorrected for more than 7 days | February to August 2027 | Planned |
| EXP-07 | A-011, A-012 (SOL-01) | An elf who reads neither English nor German can answer the first-hour questions from the sheet, and a lead will hand it out within the start-of-shift word | Comprehension test with Mira-type elves in two languages (reviewer reads the language and knows the station); ask a hall lead to hand it out for one shift | Correct answers out of 6 questions; handed out yes or no; baseline: none | At least 5 of 6 correct; handed out without extra time | Persona check 15 to 16 December; real test spring 2027 | Planned |
| EXP-08 | A-019, A-022 (SOL-03) | An AI aid finds the known contradictions in the Hollow texts and never publishes a wrong answer unreviewed | Run it on the 203 page texts; compare to the analyst's classes (reject logging, board revision, roster swap, battery trays, lathe guard); seed 10 deliberate errors into drafts and see if the human review step catches them | Recall of the known conflicts; precision; seeded errors caught; baseline: none | Recall at least 80% on the conflicts; 10 of 10 seeded errors caught by the human step; 0 items published without an owner's confirmation | 15 to 16 December (build window) | Planned |
| EXP-09 | A-008, A-020 (SOL-09) | A once-a-week hall-level cohort count, with an anonymous hall check-in, tracks independence without pointing at any elf, and a fall in questions is not just silence | Dry run in the pilot hall for the first four weeks of October 2027 after the Council read: lead's weekly cohort count (how many of this week's starters work routine tasks without a veteran at the elbow), a hall-level anonymous check-in, and the tally; compare the three | Agreement between the three signals; smallest cell; baseline: UNKNOWN — this run sets it | The three signals move together; no cell below the Council's minimum; lead reports it took under 5 minutes a week | October 2027 | Planned |
| EXP-10 | A-009, A-016, A-018 (SOL-04, SOL-05) | Repeating Charter and safety is not required by law, insurance or the Council agreement, the ElfHR rule has a reachable owner, and the sample's same-hall pattern holds in the real extract | Written answers from Helga Vinter, Eira Lund and the owner of legal and insurance rules; ask Saga's team for aggregate same-hall against moved counts with start week in hall (Council-agreed cell size) | Yes or no in writing; owner named; baseline: none (E-020, E-036) | All three answers in writing by end of February 2027 | Before the February budget | Planned |
| EXP-11 | A-023, A-017 (SOL-08) | A veteran will do a 20 to 30 minute bench conversation with a peer note-taker, finds the notes accurate and his own, and the notes become card content | Three sessions in January or February 2027 with volunteers, each with a peer scribe, notes read and corrected by the veteran; the Council sees the design first | Veteran's own yes or no on "accurate and mine"; cards drafted; minutes of veteran time; baseline: none | Every volunteer confirms the notes are his own; at least 3 cards drafted per session; no complaint to the Council | January to March 2027 | Planned |
| EXP-12 | A-015, A-017 | Cost is under EUR 50,000 and a budget holder exists, including year two; rostered veterans' hours do not count as new spending | Cost the paper-first slice; ask Edwin and Mrs. Claus who funds hall tools under EUR 50,000 (E-167, E-171) | Cost in euros and days; named funder; baseline: UNKNOWN | Costing below EUR 50,000 and a named owner for year two | Before the February budget | Planned |

## Learning Log

| Date | Experiment | Result | Learning | Impact on tree |
|---|---|---|---|---|
| 2026-12-13 | Spot-check of ten sample-data figures against the raw CSVs (E-190) | Pass: 10 of 10 reproduced | The analyst's headline figures are reliable as properties of the sample | Data rows used as baselines |
| 2026-12-13 | Saga's "two thirds of returner incidents in a new hall" against the sample log (E-206) | Not reproduced (37.2% lower bound) | The claim cannot support a returner-placement case | O-03 and SOL-05 not strengthened |
| 2026-12-13 | One-day against three-day early leaving (E-198) | Inconclusive | No data support for "late starters are worse off" | O-08 parked |
| 2026-12-13 | Moved against same-hall returners (E-199) | Inconclusive (p = 0.085) | No data support for re-placing returners as a first move | SOL-05 scored 2.7 |
| 2026-12-13 | First-season against returner split of the 38% (E-193) | New finding: 25.7% against 42.0% | The least served group is first-season elves | O-01, O-02 prioritised |

## Next Steps

- [ ] Before Gate A (14 Dec 18:00 Kyiv): run EXP-01 and EXP-02; ask for the tally transcription; confirm with a human that the persona evidence is usable (A-001).
- [ ] Gate A decisions for humans (section below).
- [ ] Draft the two-page Council design (EXP-03) after Gate A approval of the hall scope.
- [ ] Hand to Gate B: the chosen direction, the gates G1 to G6, the AI failure scenarios, the experiment list and the assumption priorities in [`assumptions-prioritized.md`](assumptions-prioritized.md).

## Open issues a human must decide at Gate A

1. **Approve the outcome definition and the metric.** Does "works alone" mean routine tasks only (our reading) and measured at hall-cohort level? Which proxies and which targets (all UNKNOWN today)? Who owns the outcome?
2. **Santa's evidence bar** (A-025): one hall, or more? Who vouches for an unmeasured result?
3. **Pilot scope:** Electronics only, or Electronics plus a second hall (Woodcraft is the next largest incident hall, 28.4%; no bench-level evidence)? Bram's agreement.
4. **Returners:** include a returner track now (needs Council, Elf People, ElfHR owner) or only after October 2027 results? (EXP-10).
5. **AI stance:** confirm "AI as a means, none at the bench, internal only"; who approves any external AI use (Helga, in writing).
6. **Human validation of the evidence base** (A-001): a PM and a customer-facing human must approve. The data analysis has not been shown to Saga or the Council (E-145; analysis §10.11).
7. **Missing voices:** a first-season elf, an early leaver, a night-shift lead, a second hall lead (synthesis limitations).
8. **Season labelling:** whether the sample describes "last season" in the sense the business statement will use (UNKNOWN — needs organisers).

---

*This is a living document. Update it as experiments run and as new stakeholders are heard.*
