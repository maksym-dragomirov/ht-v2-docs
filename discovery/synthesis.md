---
artifact: interview-synthesis
version: "1.0"
created: 2026-12-13
status: draft
---

# Interview Synthesis: Challenge F, how seasonal elves learn the job and what is lost when veterans leave

| | |
|---|---|
| Status | DRAFT for human review. AI-prepared (discovery lead). Not approved. Gate A (Business Statement) needs a PM and a customer-facing human to approve the evidence; no approver is recorded yet. |
| Date | 2026-12-13 |
| Inputs | Interview summaries [`interviews-summaries.md`](interviews-summaries.md) (from transcripts S-005 to S-017), evidence register [`../evidence/evidence-register.md`](../evidence/evidence-register.md) (E-001 to E-217), sample-data analysis [`sample-data-analysis.md`](sample-data-analysis.md) (S-107; files S-101 to S-106) |
| Labels | **FACT** (in a source; for a stakeholder statement it is a FACT about what they said), **CUSTOMER OPINION**, **AI INTERPRETATION**, **ASSUMPTION** (logged in `../evidence/assumptions-register.md`). Quotes are verbatim from the cited row; everything else is paraphrase. |
| Counting rule | Themes are counted by **distinct stakeholders**, never by mentions. Our own questions (marked CCC in the transcripts) are not evidence. Where a stakeholder was answering a question that already carried the figure or design, the row is flagged "prompted". |

## Research Overview

### Objective

Santa asks "how an elf actually learns to do the job here, and what we lose every year when they leave" [S-002: brief.md, §1]. The target outcome is a new seasonal elf working "without a veteran at their elbow in half the time it takes today", a returner "from their first day", "without taking more of our veterans' December", and retiring elves' knowledge not retiring with them [S-002: brief.md, §9]. This synthesis answers: which problems recur across stakeholders, how much of each is corroborated by the sample data, where stakeholders contradict one another, and what that means for choosing where to focus before Gate A.

### Methodology

- **Format:** text chat with AI-played stakeholders ([S-004: welcome.md]; E-173). Group rounds (S-006, S-007, S-008), solo sessions (S-005, S-009 to S-016). Team-described designs were put to some stakeholders for reaction (S-012, S-015, S-016); those answers are reactions, not independent facts.
- **Duration:** UNKNOWN — session lengths are not recorded; solo sessions of 5 to 15 minutes by timestamp (e.g. S-010, S-011).
- **Interviewer(s):** our pod (CCC) and the organisers' host.
- **Date range:** 2026-12-10 to 2026-12-13. Twenty further short sessions have no transcript in Git (E-175); they are used only where an evidence row says "secondary".
- **Data corroboration:** six synthetic CSV files (S-101 to S-106) analysed in aggregate only; key figures re-checked against the raw files (E-190). All data statements describe the sample, not the real population.

### Participant Summary

All participants are AI-played personas that "only know their own part" and start each conversation fresh (E-173). Cross-conversation inconsistency can therefore be an artefact (E-178).

| ID | Role / segment | Tenure | Heard in | Notes |
|---|---|---|---|---|
| Santa | Chief Executive, sponsor | n/a | solo and group | Declines to rank problems (E-135); wants one hall first, "not done" until more (E-134) |
| Saga | Head of Elf People (owns classroom, ElfHR, survey, incident log) | n/a | solo and group | Many figures are hers alone and she qualifies them herself (E-115) |
| Bram | Chief Elf of the Workshops | n/a | solo and group | Hall output and plan; own estimates, no records (E-097) |
| Halvard | Senior setup technician, Electronics hall (34 seasons per the brief) | 34 seasons | solo and group | The only bench-level source (one technician, one hall). A confidential personal disclosure in S-005 is deliberately not used anywhere |
| Mira | Seasonal elf, fourth season, first language neither English nor German | 4 seasons | solo and group | **The only seasonal elf heard** (E-179) |
| Pip | Head of IT (runs The Hollow) | n/a | solo and group | Learned in our sessions that the floor has no screens (E-078) |
| Eira | Chair of the Elf Works Council | n/a | solo and group | Her positions are her own conditions, not Council decisions (C-17) |
| Tove | Head of Quality | n/a | group rounds only | Weaker evidence (C-06) |
| Mrs. Claus | Chief Operating Officer | n/a | group round only | Weaker evidence (C-06) |
| Edwin | Chief Financial Officer | n/a | group round only | Weaker evidence (C-06) |
| Helga | Data Protection Officer | n/a | one group round answer | Weaker evidence (C-06) |
| Juno | Data and Reporting Lead | n/a | group round only | Weaker evidence (C-06) |
| Greta | Head of Inventory and Procurement (Central Depot) | n/a | group round only | Only voice for the ~3,600 elves outside the halls (E-058) |

Total: **13 distinct stakeholders** (7 core, 6 group-round only). The host is not a stakeholder.

## Theme × stakeholder matrix

X = the stakeholder has at least one evidence row in the theme (E-IDs in the theme sections). `core` = heard in solo sessions; `grp` = group rounds only. Counts are distinct stakeholders.

| Theme | Santa | Saga | Bram | Halvard | Mira | Pip | Eira | Tove (grp) | Mrs. Claus (grp) | Edwin (grp) | Juno (grp) | Greta (grp) | **Total** (core + grp) | Data corroboration |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| TH-1 The answer is not where the elf can use it | X | | X | X | X | X | | | | | | | **5** (5 + 0) | Strong |
| TH-2 Cards and revision notices have no owner | X | | X | X | | X | X | X | X | | | | **7** (5 + 2) | Partial (wiki only) |
| TH-3 Returners start from zero | X | X | X | | X | X | X | | | | | | **6** (6 + 0) | Mixed |
| TH-4 First morning: unknown to elf and lead; people go quiet and some leave | X | X | X | X | X | | X | | | | | X | **7** (6 + 1) | Strong |
| TH-5 Teaching falls on veterans and is counted nowhere | X | X | X | X | | | X | | | X | X | | **7** (5 + 2) | Weak (floor only) |
| TH-6 Nobody can measure independence; the Council bounds how | X | X | X | X | | X | X | | | | X | | **7** (6 + 1) | Strong (gaps proven) |
| TH-7 Retiring know-how has no route out and cannot be written down | X | X | X | X | | X | X | | | | | | **6** (6 + 0) | Weak |
| TH-8 Language: unplanned peer translation | | X | X | X | X | | X | | | | | | **5** (5 + 0) | Partial |
| TH-9 Safety is the line that cannot be traded | X | X | X | X | | | X | X | | | | | **6** (5 + 1) | Moderate |

Only **one** seasonal elf (Mira) is among them. In every theme the elf-side view rests on her alone (E-179). No first-season elf, early leaver, late starter, non-hall elf, night-shift lead, Training Hall trainer or second hall lead has been heard.

## Key Themes

### TH-1: The answer is not where the elf can use it

**Prevalence:** 5 of 13 distinct stakeholders (Santa, Bram, Halvard, Mira, Pip); all five core, none group-only. E-064, E-071, E-073, E-074, E-078, E-079, E-160 to E-163.

**Summary.** [FACT, E-079] There are no screens at the benches and phones stay in lockers, so The Hollow is not available where questions arise. [FACT, E-064, E-074] Newcomers ask the veteran they can see; "the card, the whiteboard, or me. Mostly they pick me" and when a card and a veteran disagree "the veteran wins". [FACT, E-160, E-161] The Hollow has about 9,000 pages, 61% unedited in three years, about 1,400 ownerless, with no review step or way to flag two pages that disagree. [AI INTERPRETATION, E-181] There are two kinds of question: routine lookups that a current card or label could settle (where things are, which revision from the stamp, how to log a reject) and hands-on skills and safety checks that need a qualified person beside the elf; the tally does not separate them (E-062), so the avoidable share is **UNKNOWN — needs the tally transcription and Halvard's classification** (A-003).

**Data corroboration (sample; S-101 to S-107).**
- 61.0% of 9,000 pages not edited in three years; 15.8% without an active owner; 92.8% of pages share a title with another; 510 "Station setup" pages with 61 to 83 pages per station and no sign of which is current (E-210). Of 203 page texts only 20 (9.9%) are actionable and 17 of those 20 sit in topics with conflicting versions: three different ways to log a reject, opposite statements on board revision D (E-211).
- The survey's largest informative gap is station or machine-specific know-how, 17.2% of answers (22.9% of first-season elves); "which board revision is which" and "how to log rejects in FORGE" are named 89 and 84 times (E-200). Written aids at the hall (whiteboard, laminated cards) are named as helpful by 17.5%, people by 33.7% (E-201).
- None of the 21 equipment types in the incident log appears in any slide (E-213).

**Evidence (quotes).**
- Santa: "Nobody could tell me where the answer lived." (E-073)
- Halvard: "Nobody's checking a wiki at the bench." (E-079)
- Mira: "the veteran wins" when a card disagrees (E-074)
- Pip: "better search on top of 1,400 ownerless pages just finds the stale ones faster." (E-163)

**Limits.** Floor-level evidence comes from one hall and one technician (E-179); other halls, break rooms and nights are UNKNOWN (E-079; A-002). The Hollow pages sampled are not a random sample of the index (E-211).

### TH-2: Station cards and revision notices have no owner, so wrong guidance stays up

**Prevalence:** 7 of 13 (Santa, Bram, Halvard, Pip, Eira, plus group-round-only Tove and Mrs. Claus). E-080 to E-096.

**Summary.** [FACT] Nobody asked can name who checks a card before it goes up ("Mostly nobody, if I'm honest", Halvard, E-082), who withdraws an old card (E-081), or who announces a board revision (Bram, Tove; E-085, E-087). Quality has not been asked (E-087); Mrs. Claus has no rule for settling whose job it is and would decide only "After the Night, once the retrospective has happened" (E-088). [CUSTOMER OPINION] Nobody wants the job: Bram declines to name a role (E-086), Halvard will not be "the owner of a pile of pages" (E-068), Bram says a role covered only January to August "is empty when the cards go wrong" (E-092). [FACT] Wrong cards have caused at least one recollected near miss, caught by ear and recorded nowhere (E-083, E-084).

**Data corroboration.** Cards themselves are in no dataset. The Hollow shows the same defect in the wiki: opposite statements on board revision D, three conflicting reject-logging instructions, 15.8% of pages without an active owner (E-210, E-211). 3 near misses of 190 incidents are logged (E-209).

**Evidence (quotes).**
- Halvard: "That's no system, I know. It works because I'm standing there." (E-080)
- Halvard: "A station that's wrong is wrong now, not when the paperwork clears." (E-094)
- Eira: cards are "equipment, not elves" (E-096), so a station-only record is not a measure of anyone's work, with conditions.

**Contradictions inside the theme.** Halvard's accounts of the last card change differ across sessions (C-01) and his two near-miss stories may be one event or two (C-02); Bram's stated process (anyone can stop work, the lead clears) is not what Halvard describes (C-20). Tove and Mrs. Claus were heard only in group rounds (C-06).

### TH-3: Returners start from zero

**Prevalence:** 6 of 13 (Santa, Saga, Bram, Mira, Pip, Eira); all core. E-017 to E-048, E-134. Counted: Santa wants a returner recognised without having to say so (paraphrase, E-134); Pip does not know whether ElfHR copies anything from a returner's last contract (E-036).

**Summary.** [FACT] Each seasonal contract is a new hire record, so a returner sits the full three days again (E-017, E-018). ElfHR assigns hall and shift by start date and availability, not previous hall (E-032); only about 45% of returners were back in their previous hall (E-033), Bram says "Half my returning elves are in someone else's hall" (E-034), nobody has asked returners where they want to work (E-037). In a new hall nobody knew Mira had worked before ("Only if I tell them", E-039). [CUSTOMER OPINION] Mira asks to be put back in her hall and to skip the classroom (E-023). Saga holds the Charter and safety video are "non-negotiable for every elf, returners included" (E-019) but does not know that repeating them each season is required anywhere (E-020).

**Data corroboration.**
- 45.0% of returners with a known previous hall are in the same hall (512 of 1,137); the previous hall is blank for 35.5% of returners (E-196).
- 11.7% of returners say they repeated the same three days; 11.0% say they were not put back in their old hall; 30.1% name one of the three returner-specific gaps (E-200). The only classroom item named as helpful is the safety video (E-201).
- Returners who moved hall are flagged as early leavers about twice as often (4.8% against 2.4%) but p = 0.085 and the contract-date measure shows no difference: **inconclusive** (E-199). Returners rate preparation higher than first-season elves (42.0% against 25.7%) (E-193).

**Evidence (quotes).**
- Mira: "Nobody has asked me where I'd like to work." (E-037)
- Mira, on being taken for a first-timer: she would have started that day "instead of spending the first few days proving it" (E-039)

**Contradictions (kept open).** Saga wants Charter and safety for everyone, Mira wants returners to skip the classroom, Saga wants five days (C-08). Eira has no Council position but expects a change of where returners spend working days to need consultation (E-024), and a "returning elf" flag shown to a lead is "still an individual-level flag" (E-047). Mira's own two accounts of whether she told her new hall differ (C-23, reconciled in S-011). Saga's "about two thirds of returner incidents in a new hall" is not reproduced by the log (37.2% tagged, a lower bound; E-206, C-27).

### TH-4: The first morning is unknown to the elf and to the lead; people go quiet, and some leave

**Prevalence:** 7 of 13 (Santa, Saga, Bram, Halvard, Mira, Eira, plus group-round-only Greta). E-049 to E-058, E-114 to E-124.

**Summary.** [FACT] The roster that reaches the hall is a PDF showing the elf, hall or team and shift ("It doesn't say who's been here before or what they can run", Bram, E-049); how each elf is told their hall is UNKNOWN (E-051). A lead learns about an elf by asking, which nobody has time for on a first morning, or by watching (E-050). Mira's recurring question is "Where do I actually find out what I'm supposed to be doing?" (E-054). [FACT] About 14% of new elves leave in the first three weeks; the reasons Saga hears most are "I didn't know what I was supposed to do" and "I felt I was in the way" (a sample she did not choose carefully, E-114). Mira saw friends stop asking and leave in week two (E-117). [CUSTOMER OPINION] Halvard warns a lower question tally "tells me nothing by itself. Elves go quiet when they feel they're in the way" (E-119).

**Data corroboration.**
- First-season early leaving is 13.3% by contract dates (164 of 1,237) against 1.1% for returners; the `left_early` flag shows only 8.1% because 17.3% of the flag is blank (E-194, E-195). The 14% claim is therefore a first-season figure and is reproduced.
- 12.8% name hall-specific orientation and 12.4% veteran time, whom to ask or feeling in the way as missing (E-200). First-season "prepared well" is 25.7% (E-193). The sample shows no clear effect of the one-day course on early leaving (E-198).

**Evidence (quotes).**
- Mira: "Nodding is what you do when you don't understand." (E-111)
- Santa, in his own words, saw a new elf ask the question he had heard the week before (E-073).

**Limits.** No first-season elf and no early leaver was heard; the early-leaver reasons are Saga's phone calls (a third of leavers) and Mira's friends (E-117; P-09). The exit survey never reaches early leavers (E-115).

### TH-5: Teaching falls on veterans and is counted nowhere

**Prevalence:** 7 of 13 (Santa, Saga, Bram, Halvard, Eira, plus group-round-only Edwin and Juno). E-059, E-063, E-097 to E-107.

**Summary.** [FACT] Every new elf shadows a veteran for about two weeks, a recollection with no record (E-059). Six learners were at Halvard's elbow last October so his own setup "got done in the gaps" (E-063). Nothing in FORGE or any roster shows teaching: "nobody plans the teaching hours at all. They just come out of the veterans' output" (Bram, E-098). [FACT, Bram's own estimate] a teaching veteran produces about 30% less in October (E-097). The 410,000 December overtime hours cannot be split into coaching and everything else; Bram believes the link, Finance calls it "a claim" (E-099, C-14). [CUSTOMER OPINION] Halvard will teach in October "as long as it's counted as my job and not squeezed in around it" (E-068, E-104); Santa: "Every veteran who teaches in October is a veteran not making toys" (E-105).

**Data corroboration.** The only direct trace is 33 of 190 incidents (17.4%) whose text describes shadowing or a veteran with another new elf, a floor because 115 rows have no context sentence (E-208). No file has teaching hours (E-214). The 30% and any link to overtime are **UNKNOWN — needs hall-level teaching hours (new, Council-reviewed capture), overtime by hall and contract type, and a Finance costing** (E-099).

**Contradictions.** Bram: October to December is "already tight", no rostered teaching then; Halvard: teaching in October only if counted as the job (C-15). Eira: counting at hall level is "not what the agreement forbids", but a total built from each elf logging time is "one step from a list of names" (E-106).

### TH-6: Nobody can measure independence, and the Works Council bounds how

**Prevalence:** 7 of 13 (Santa, Saga, Bram, Halvard, Pip, Eira, plus group-round-only Juno). E-053, E-060, E-066, E-133 to E-149.

**Summary.** [FACT] "Today nobody measures how long it takes an elf to work on their own" [S-002: brief.md, §9]; Bram: "Nobody has measured it" (E-060); Halvard decides "Ready" by watching and records nothing (E-066). The numbers that exist measure other things: 98% is attendance, 38% is a survivor figure (E-115). Saga's "visibility ends at the classroom door and the roster" (E-053). [FACT] Santa has no bar for evidence, "Half the time was my hope, not a formula" (E-134). [FACT] The Works Council has two precedents (a Textiles per-elf quiz board taken down within a week in 2023; a complaint about a ranked Help Desk list in 2024; E-139) and its chair's conditions are: "for the elf, not about the elf", hall or team level only, nothing to contracts, rehiring or pay, the Council sees the design first, no minimum group size yet exists (E-136, E-137). Halvard will not write a readiness line about a person (E-141).

**Data corroboration.** The sample proves the measurement gaps: no field records time to work alone, teaching hours, exposure or start week in the hall (E-214); `weeks_since_start` is the calendar week, not tenure (E-205); `left_early` is blank for 17.3% (E-195); the survey has no hall or course field (E-202); the datasets share no key (E-214). The 98% reproduces only if one-day elves are excluded (E-191). Baselines that **can** be computed today at aggregate level: first-season prepared-well 25.7%; first-season early leaving 13.3% (contract dates); first-season share of incidents 58.9% (E-193, E-194, E-203).

**Contradictions.** Santa wants to "watch it done" but "without anyone being ranked or watched" (C-26); his "old hand confirms it" criterion collides with Eira's "a veteran declaring a successor ready is an individual assessment" (C-22); IT wants individual logins, Eira calls them "the weak point" (C-21).

### TH-7: Retiring know-how has no route out, and cannot simply be written down

**Prevalence:** 6 of 13 (Santa, Saga, Bram, Halvard, Pip, Eira); all core. E-067, E-068, E-150 to E-159.

**Summary.** [FACT] About 1,900 permanent elves (about 14%) can retire within three seasons (eligibility, not forecast; Saga, E-150). An Electronics setup technician states, as a hall-level fact, that nine of fourteen setup technicians in Electronics are old enough to retire and nobody has been named to take over their stations (attribution withheld at the speaker's request; E-151). [FACT] Nobody is named whose job it is to keep what retiring elves know (E-154); when a setup technician leaves, a veteran with their own station picks it up and "for a few weeks it runs slower and gets more rejects" (Bram, E-152). [CUSTOMER OPINION] What Halvard would least like to lose is "The sound" of a station slightly off; he cannot write it down (E-067); "write it all down" produces pages "written once, nobody owns them, and a year later they're wrong" (E-068). Santa: "the old hands deserve to be asked, not mined" and "A document existing wouldn't convince me" (E-156, E-133). [FACT] A volunteer veteran explaining their own work to a colleague who takes pencil notes the veteran reads, corrects and owns is "the sort of thing the Council would like to see" (E-159); Halvard would do a 20 to 30 minute conversation at his bench outside the busy months (E-077).

**Data corroboration.** None of the files has age, retirement or role-criticality (E-214). Four season retrospectives in The Hollow carry "Action: write down station setups before the veterans retire. Owner: TBD" (S-105; [S-107: sample-data-analysis.md, §6.4 C8]), but page dates are not credible for pages with a year in the title (E-210), so this shows the concern was written down, not that nobody acted.

**Limits.** Eligibility is not departure; time to train a successor is unmeasured (P-12). Electronics only (A-002). LISTA (one person retiring in March) is outside seasonal onboarding (P-15).

### TH-8: Language: unplanned peer translation

**Prevalence:** 5 of 13 (Saga, Bram, Halvard, Mira, Eira); all core. E-108 to E-113.

**Summary.** [FACT] About 30% of new seasonal elves say neither English nor German is their first language (Saga, via the ElfHR preferred-language field; E-108). The course is in English or German and nothing in or after it is offered in another language (E-109). Cards are in English; those who read it badly lean on a colleague (E-110). Mira translates quietly for "a handful of people in a week" (not counted), with no story of harm; a new elf "stood there nodding" (E-111). [CUSTOMER OPINION] Mira would want any form in the languages people speak, short, because word-for-word translation can distort meaning; Saga would want any translated instruction read by someone who reads the language and knows the station (E-113).

**Data corroboration.** 31.8% of first-season elves and 10.5% of returners have a preferred language other than English or German, spread over 17 languages with none above 51 of 3,000 rows (E-197). Only 3.7% of survey answers mention language (E-200), and the survey records no language, so no harm or lack of harm can be shown (E-202). [AI INTERPRETATION, E-217] Per-language translation by hand is not plausible: a design must be visual-first, or use a reviewed machine draft with a reader who knows the language and the station.

### TH-9: Safety is the line that cannot be traded

**Prevalence:** 6 of 13 (Santa, Saga, Bram, Halvard, Eira, plus group-round-only Tove). E-065, E-083, E-125 to E-132.

**Summary.** [CUSTOMER OPINION] Santa: "Safety comes first, and that's not a close call. Nobody gets hurt so that someone can be useful a week sooner." (E-125); where "sooner" and "supervised" pull apart he will not settle it (E-135, C-07). Halvard separates lookups from tasks needing a qualified person, "I'd rather they wait ten minutes than guess" (E-065; C-07). [FACT, Saga's figure] 58% of about 190 incidents involved elves in their first three weeks in that hall (E-126); neither Bram nor Tove can confirm it, and the question supplied the figure to both (E-176). Eira: near-miss notes per station "can point at a person without a name on it" (E-132).

**Data corroboration.** 112 of 190 incidents (58.9%) have `seasons_worked = 1`; first-season elves are about 1.5 times over-represented against their share of elf-days (an AI interpretation that needs exposure data; E-203, E-204). The log's `weeks_since_start` is calendar time, so "first three weeks in that hall" cannot be computed (E-205, C-30). Lathe and soldering station are 63 incidents (33.2%); all 32 lathe incidents are guard, chuck or sleeve lapses; 26.3% of incidents are "safeguard not used or not known"; Woodcraft and Electronics hold 51.6% (E-207). Three near misses are logged (E-209). No slide mentions any equipment (E-213).

**Implication (AI INTERPRETATION).** The incident evidence is exactly at the stations where Halvard's lookup/hands-on split matters: whatever is put on a card must be kept apart from the hands-on checks that need a qualified person.

## Notable Quotes

All verbatim from the cited rows; names are the AI personas used in the interviews.

> "Nobody could tell me where the answer lived." Santa, on the floor question that prompted the brief (E-073)

> "Mostly nobody, if I'm honest." Halvard, on who checks a card before it goes up (E-082)

> "That's no system, I know. It works because I'm standing there." Halvard, on card and whiteboard disagreeing after a revision (E-080)

> "Nodding is what you do when you don't understand." Mira, on a new elf who did not follow instructions in a shared language (E-111)

> "Nobody has asked me where I'd like to work." Mira (E-037)

> "Ready is when I can turn my back and the board still comes out right, and they stop asking me the same thing twice." Halvard (E-066)

> "Half the time was my hope, not a formula." Santa (E-134)

> "for the elf, not about the elf" Eira, the principle behind every check she would accept (E-136)

> "My visibility ends at the classroom door and the roster." Saga (E-053)

## Cross-cutting findings

### Contradictions and open disagreements (not smoothed over)

| ID | Disagreement | Between | Status |
|---|---|---|---|
| C-07 | Speed against supervision: target is "half the time", sponsor says safety is not a close call and will not settle it | Brief target, Santa, Halvard, Bram | OPEN design tension |
| C-08 | Five classroom days (Saga) against returners skipping it (Mira); Council silent | Saga, Mira, Eira | OPEN; no one has evidence either way (E-021) |
| C-15 | Teaching hours: October no (Bram) against rostered and counted in October (Halvard) | Bram, Halvard | OPEN |
| C-17 | What "the Council" has said: only Eira's conditions, which move with design detail | Eira, our team's wording | Treat every Council position as UNSUPPORTED until a written reading |
| C-18 | One hall as proof: "would tell me something" against "I'd be convinced" | Santa (two sessions) | PARTLY RECONCILED: a credible start, not final |
| C-21 | Individual logins for IT security against no individual record for the Council | Pip, Eira | OPEN requirement conflict |
| C-22 | Old hand confirms knowledge survived against "individual assessment" | Santa, Eira, Halvard | OPEN |
| C-26 | Santa wants to watch it done and wants nobody watched | Santa | OPEN design constraint |
| C-01, C-02, C-20 | Card-change practice, near-miss stories and change-control process differ across accounts | Halvard (across sessions), Bram | UNRESOLVED |
| C-27 | Two thirds of returner incidents in a new hall: not reproduced (37.2% tagged, lower bound) | Saga against the sample log | NOT REPRODUCED, not refuted |
| C-28, C-29 | 98% reproduces only if late starters are excluded; 437 of 3,000 one-day elves (14.6%) against about 900 of 9,500 (9.5%) | Brief, Saga against the sample | Definition resolved for the sample; real figures UNKNOWN |
| C-30, C-31 | `weeks_since_start` is calendar weeks; `left_early` flag shows 8.1% where contract dates show 13.3% | Saga, brief against the sample | OPEN; needs Saga |
| C-32, C-33 | "Nobody looks" against views concentrated on a few pages; 38% against 36.4% with a 25.7% / 42.0% split | Brief against the sample | PARTLY RECONCILED / UNRESOLVED on definition |

### Where the data adds something no interview gave

1. **The 38% is two numbers.** First-season elves report being prepared well far less often (25.7%) than returners (42.0%) (E-193). Nobody had split it (Saga, per findings table SAG-30; secondary). Caveat: seasons_worked may understate returners (E-202).
2. **Early leaving is a first-season problem** (13.3% against 1.1%) and the official flag undercounts it (E-194, E-195).
3. **The classroom week carries nothing about equipment** and the pages that would answer the stations' repeat questions disagree with one another (E-211 to E-213).
4. **The incident field Saga leans on is not what she says it is** (E-205), and the claim about returners in new halls cannot be reproduced (E-206).
5. **The effect of the two obvious fixes is not shown in the sample:** a one-day instead of three-day course (E-198) and putting returners back in their hall (E-199) both give inconclusive early-leaving differences. Neither supports "extend the classroom" nor "re-place returners" on this evidence.

## Insights

### Insight 1: The bottleneck is not volume of content; it is a current, owned, findable answer at the point of use

Newcomers ask a person because the person is the only thing at the bench that is current and available (E-064, E-074, E-079). The wiki has duplicates and contradictions rather than gaps (E-210, E-211), and better search or an AI assistant over it would find the stale pages faster (E-163, E-216). The gap is the same one in three places the data can see: no slide, no page and no card owner can be relied on for the stations where incidents occur (E-213). 

**Implication:** a fix must be owned, dated, short and physically at the station; "more content" and "better search" are not the fix (AI INTERPRETATION; evidence E-163, E-210, E-211).

### Insight 2: Two classes of knowledge need two designs

Routine lookups can live on a card or a first-hour sheet; what Halvard calls "the sound" and the safety checks need a qualified person next to the elf (E-065, E-067, E-181). Nobody can yet say what share of the roughly 1,100 repeat marks in his tally is which (E-061, E-062; A-003). Santa's own criteria agree: safety first, and a document existing "wouldn't convince me" (E-125, E-133).

**Implication:** design the lookup layer so that it reduces what veterans are asked, and design the hands-on layer so that it protects veterans' time to teach it: do not try to document the second class away.

### Insight 3: Segments need different fixes; first-season elves are the least served, returners lose in different ways

First-season: 25.7% prepared well, 13.3% leave early, 22.9% name station-specific gaps (E-193, E-194, E-200). Returners: repeat the same days (11.7%), are not put back (11.0%), and when moved say it feels like starting from zero again (E-200, E-040). The sample finds no early-leaving effect for the one-day course or for hall changes (E-198, E-199), so neither "more classroom" nor "re-place returners" is supported by this evidence.

**Implication:** a first-hour orientation helps both segments (first-season elves and returners who land in a new hall), whereas recognising returners needs a decision outside the product (classroom, roster, Council).

### Insight 4: Veteran time is a hidden shared resource; any design that adds a task for veterans must make the hours visible or take questions away

Teaching comes out of veterans' output, recorded nowhere, and the target explicitly says not to take more of December (E-098, E-208, S-002 §9). Bram: "Show me the output I lose and what I get back" (E-101). Halvard will teach if it is "counted as my job" (E-068).

**Implication:** value for veterans must be shown as questions avoided or hours credited, at hall level, never as per-person load (Eira, E-106).

### Insight 5: The Works Council and safety are design inputs, not blockers; designs attached to places and equipment pass, designs attached to elves do not

Equipment, cards and halls "are equipment, not elves" (E-096); a first-hour walk offered to everyone with nothing recorded is acceptable (E-048); a volunteer veteran's own pencil notes are "the sort of thing the Council would like to see" (E-159). Per-elf boards, readiness sign-offs, individual logins and counts that can identify a person meet a no (E-136, E-139, E-140, E-142, E-157).

**Implication:** hall-level, voluntary, nothing stored per elf; minimum cell size and review lead time are still UNKNOWN (E-137, E-138) and must be obtained before building anything that measures.

### Insight 6: The evidence base has structural limits that must be fixed before leaning on it

Personas, not people (A-001); one seasonal elf; one technician and one hall for the bench; synthetic data. Several headline numbers are Saga's alone and two are not reproducible (E-206, E-205). 

**Implication:** the Business Statement should be written in terms of hypotheses to test with real people (a customer-facing human must approve at Gate A), with the sample baselines shown as baselines and not as findings about the real population.

## Recommendations

| Priority | Recommendation | Related insight | Confidence |
|---|---|---|---|
| 1 | Focus the first slice on the first-hour and bench-lookup layer for the first October 2027 hall(s): short, owned, dated, point-of-use guidance that keeps hands-on and safety-critical items with a qualified person. | 1, 2, 3 | Medium (five core stakeholders and the data agree on the gap; the avoidable share of questions is UNKNOWN) |
| 2 | Build the measurement spine in parallel: hall-level independence signal plus fixes to the fields that hide the problem (`left_early`, start week in the hall, course flag, hall in the survey). Put the design to the Council in writing early. | 5, 6 | Medium (the gaps are proven; the Council's reading and minimum group size are UNKNOWN) |
| 3 | Treat returner recognition and veteran-time crediting as policy tracks that need Council, Elf People, Finance and the hall leads; start the questions now (Charter requirement, ElfHR rule owner, Edwin on spend) so answers exist before the summer. | 3, 4 | Low to Medium (inconclusive data effect; consultation lead time UNKNOWN) |
| 4 | Use January to August volunteer conversations to produce the content for the first-hour and lookup layer and to start succession for the stations that matter most. | 2, 4 | Medium |
| 5 | Before Gate A, get a human customer-facing validation of the key figures and constraints and ask Santa what evidence bar he will accept. | 6 | High that it is needed |
| 6 | Get the missing evidence: tally transcription; first-season elf, early leaver, late starter, a second hall lead and a night-shift lead; the real roster PDF; the real slides. | 6 | High that it is needed |

### Recommendation details

**1. Focus.** Evidence: TH-1, TH-2, TH-4; E-200 (the three gaps are 42.4% of all answers), E-210, E-211. Why not the others first: TH-3 (returners) needs decisions outside the product and its measured effect is inconclusive (E-199); TH-5 and TH-7 depend on veterans' time that nobody can spare in October (E-102). See `ost.md` for scored options and rejected options.

**2. Measurement.** The outcome in the brief cannot be shown at all today (E-214). Any design must follow Eira's conditions (E-136) and be hall-level. The baselines in section "Where the data adds something" can be reported now at aggregate level, with the caveats listed.

## Appendix

### Methodology notes

- Themes were built from the 217 evidence rows and the 13 interview summaries, then counted by distinct stakeholder; the matrix above lists the stakeholders with at least one row in each theme. The counts differ from the register's T-section counts because themes are cut differently (the register groups by topic, this synthesis by problem).
- Theme titles and the problem-to-theme link are AI INTERPRETATION. Themes map to problems as follows: TH-1 to P-05, P-14; TH-2 to P-06; TH-3 to P-02, P-03; TH-4 to P-04, P-09, P-01; TH-5 to P-07; TH-6 to P-10, P-11; TH-7 to P-12; TH-8 to P-08; TH-9 to P-10.
- Data numbers are quoted from the register's T17 rows, which cite the file, the filter and the analysis section.

### Limitations

- **Personas, not people** (E-173, A-001). Answers are what an AI persona says; organisers read every conversation. Gate A requires a customer-facing human to confirm key figures and constraints.
- **One seasonal elf.** Everything about the elf's own experience rests on Mira (fourth season, first language neither English nor German). No first-season elf, early leaver, late starter, non-hall elf, or monolingual-German or -English returner has been heard. This is a **validity limit**: the survey (S-102) is the only other voice of seasonal elves, and it reaches finishers only (E-202).
- **One hall and one technician at the bench.** Halvard's benches in Electronics are the only floor evidence; Woodcraft, Textiles, Books & Games, Assembly & Wrapping, Repair & Refurbish and night shifts are not heard (E-179, A-002).
- **Six heads only in group rounds** (Tove, Mrs. Claus, Edwin, Helga, Juno, Greta); the host's access answers conflict (C-06). Quality, Finance, COO and DPO positions need human confirmation.
- **Prompted answers.** Several figures were put to stakeholders in the question (58%, the tally, 410,000, 30%); reactions are not corroboration (E-176).
- **No tally.** Halvard's question tally has not been received (S-018): the avoidable share of repeat questions is UNKNOWN (A-003).
- **Synthetic data.** The six files are samples; the free text has only 18 and 22 distinct values in the survey and fixed phrases in the incident log, so shares reflect the generator as well as elves (E-200, E-203). Hall and department labels were mapped by the analyst (A-030). The Hollow page texts are not a random sample (E-211). Cells below 5 are suppressed and no elf-level join was made.
- **Season labelling.** The brief calls the figures "Season 2025" and says the season is running now, with Season 2027 recruitment starting in May. Which season the figures and the sample describe is UNKNOWN — needs the organisers to confirm; it does not change any finding, but it matters for the words "last season" in a business statement.
- **Confidentiality.** A personal disclosure made in confidence by one stakeholder in S-005 is not used anywhere in this synthesis or its companion files.

### Areas for further research

1. A first-season elf and an early leaver (what did the first morning look like?). 2. A second hall lead and a night-shift lead (do the Electronics patterns hold, A-002). 3. Halvard's tally and a classification of the top 25 questions (A-003). 4. A sample roster PDF and the real slide files. 5. A written Council reading of one hall-level design (E-137, E-138). 6. Elf People's real ElfHR definitions (completion flag, `weeks_since_start`, one-day count).

### Raw notes

Per-stakeholder notes: [`interviews-summaries.md`](interviews-summaries.md). Evidence rows: [`../evidence/evidence-register.md`](../evidence/evidence-register.md). Data tables: [`data-tables/`](data-tables/).
