# Independent critique: `deliverables/02-technical-solution-overview.md` (reviewed at v0.2)

| | |
|---|---|
| Reviewer | Independent adversarial reviewer (AI, separate context from the author). Not a human approval. |
| Date | 2026-12-13 |
| Method | `utility-pm-critic` rubric performed inline (the `pm-critic` sub-agent is not installed in this repo) plus the adversarial lens of `bmad-review`. Read: `AGENTS.md`, `docs/workflow.md`, the artifact, `deliverables/01-business-statement.md` v0.3, ADR-0001 to ADR-0008 and the ADR index, C4 files 01 to 06 and index, `discovery/solution-brief.md`, `prd-lite.md`, `ux-notes.md`, `sample-data-analysis.md` §6, `evidence/` and the register, `inputs/raw/hackathon-repo/challenge-brief.txt` and `knowledge-latest/constraints.md`. Spot-checks against sources: E-IDs cited in the artifact all resolve in the evidence register; sample facts (HOL ids, C1 to C9, slide 2.56, 44.5%, 112 slides) match `sample-data-analysis.md` and `onboarding_course_slides.csv`; the step numbers of the demo checklist in C4-04 match the autonumbering (34 messages). **All six Mermaid diagrams were parsed with the real Mermaid parser (mermaid 12.4.1, `mermaid.parse`) and parse without error**; they were not visually rendered. |
| Verdict | **Not ready for Gate B as written; ready after the P0 and P1 fixes.** The core idea is sound and unusually well argued (paper-first, abstain on conflict, deterministic gates, no elf data, model-off fallback, evidence-cited). The weaknesses: no defined minimum slice for two build days and a demo backup that was not designed; a state machine that contradicts the pipeline it enforces; a grounding validator that was claimed stronger than specified; the verified-owner gate with no stated authentication limit; and three places where the design could be read by the Works Council as tracking. All P0 and P1 items were fixed in v0.3 (see `revision-log-technical-solution-overview.md`). |

## Summary of findings

| Grade | Count | Meaning |
|---|---|---|
| P0 | 1 | Could lose the hackathon or breaks a hard constraint if unaddressed |
| P1 | 8 | A judge, the Council or QA would attack it; fix before Gate B |
| P2 | 13 | Real weakness, cheap or local fix |
| P3 | 8 | Polish or acknowledged limit |

## P0 findings

### P0-01: Eleven MVP items for two build days with no minimum slice, and a demo backup that is not in the architecture

**Location:** MVP scope (8 of 11 items "P0"), Delivery plan, Testing strategy ("recorded provider"), Demo scenario "Backup".
**Evidence:** v0.2 marks MVP-01 to MVP-06, MVP-08 and MVP-10 as P0, plus eleven test slices (T-EXT to T-GW), a gateway with breaker, tiering, budget guard and audit, a state machine, print for two paper sizes, a security review and an independent review, all between Tue 15 and Wed 16 Dec for a pod of UNKNOWN size (A-039). The cut order named only the three non-core items, so cutting never reached the scope that is actually heavy. The judges' rule: a project cannot win "if its main user journey doesn't work" ([S-001]; E-012). The demo backup is "recorded provider fixtures" and the tests use a "recorded provider", yet the gateway modes in ADR-0005, C4-02 and the main document are `off`, `sandbox-synthetic` and `datacentre` only: there is no designed replay mode. Risk R-2 rated impact "Med" for a risk that can fail the live demo.
**Why it matters:** the likeliest failure of this pod is a half-built core on Wednesday night and no honest way to demo it. A replay without a label would also misrepresent the system to judges.
**Fix (applied):** three tiers (Must, Should, Stretch) with a stated minimum cut per item; a defined minimum demo slice (one hall, one topic, conflict to verified A5 card, failure path, test counts); extended cut order (MVP-07, MVP-11, MVP-09, A4 sheet, Should-level gateway parts); checkpoints Tue 18:00 and Wed 12:00; three work streams; model-off conflict detection specified so the Must path needs no model; R-2 impact raised to High; `replay` mode added (see P1-06).

## P1 findings

### P1-01: The card state machine contradicts the pipeline and ADR-0002

**Location:** `c4/06-card-lifecycle.md`; compare `c4/03`, `c4/04`, ADR-0002 decision 3, main document "Main pipeline".
**Evidence:** C4-03, C4-04 (steps 18 to 20) and the main document classify safety **before** drafting. C4-06 had `SourceChosen --> Draft --> Classified`, i.e. a model drafts an item that has not yet been classed, and a whole card goes to `AskQualified` when "item is hands-on", whereas the rules table says only that item prints the fixed line. ADR-0002 says the state machine is the enforcement; the diagram is what an engineer would implement.
**Why it matters:** an implementer following 06 would draft safety-critical content first and filter afterwards, the opposite of kill criterion 2's intent, and the code would not match the demo sequence.
**Fix (applied):** 06 redrawn: `SourceChosen -> Classified -> Draft -> Verified`, `AskQualified` only when every item is non-lookup or no draft survives; rules table states the order and the mixed-card case; Mermaid re-parsed.

### P1-02: The grounding validator is specified more weakly than it is claimed

**Location:** ADR-0003 decision 2 and Consequences; main document F1; PRD FR-08, AB-6.
**Evidence:** the rule checked "each cited span verbatim" and "numbers, units, codes, revision labels, dates must appear in a cited span". An invented step with no number ("press the green button"), a dropped qualifier ("Anything with a 'but' in it", HAL-38), a flipped negation, or reordered steps passes those rules. ADR-0003 and F1 nonetheless say hallucinated values "cannot reach paper silently". The seeded-error list in the PRD (AB-6) already included "removed 'not'" and "invented step", which the written rule could not catch, so the 10-of-10 test would either fail or be passed by a different rule than the one documented.
**Why it matters:** F1 is the failure the judges will probe first; claiming a deterministic guarantee that the spec does not give is the kind of thing a reviewer finds in the Q&A.
**Fix (applied):** ADR-0003 rules (a) to (f): verbatim span, values, content-word containment, negation and step order, no links, qualifier rule; honest residual (recombination of true words) assigned to the human tick with a registered assumption (A-049); seeded errors raised to 14 (10 of H-06 plus four), half written by a second engineer.

### P1-03: The verified-owner gate has no stated authentication limit

**Location:** Technical requirements ("role-based access"), ADR-0004 decision 5, ADR-0007, Q-02, Risks.
**Evidence:** the gate is "a person verifies"; the Studio "never receives or stores the identity" and Q-02 (IT logins against Council) is open. Nothing says how a role is asserted. If a role is chosen on screen, anyone on the internal network can verify a card as a setup technician. PIP-33 and EIR-39 show IT and the Council disagree on identity, so this will not be settled soon. No risk covered it.
**Why it matters:** the verified-owner gate is the central safety control (ADR-0003). Presenting it as a security control without saying that role assertion is undefined is an overstated claim; an obvious security gap is a "cannot win" condition.
**Fix (applied):** ADR-0007 decision 8 (demo switcher labelled "DEMO: roles are played"; pilot role from an IT-managed credential with identity not stored; until then the gate is a process control and the documents say so); A-047, risk R-11, Gate B decision 6, wording in the data table and C4-01.

### P1-04: Per-line review timing is a productivity measure of a staff role

**Location:** F9 detection ("review time per line, ticks per line"), UX notes section 6, ADR-0004 decision 5.
**Evidence:** reviewers are setup technicians, who are permanent elves; "a role is often one person" (EIR-33). Nothing may "track or rank individual elves' productivity" (constraints, Works Council agreement); a log that lets anyone count who did what and when is "a record of elves" (EIR-18). F9 stored time per line per role, and ADR-0004 allowed role plus timestamp.
**Why it matters:** the pod's own kill criterion 3 and the Council's one rule are in tension with the design's own anti-rubber-stamp control; a Council reader would find it in minutes.
**Fix (applied):** F9 now relies on a per-line tick with the quote beside it, a card-level fast-review flag shown to the Quality reviewer and not aggregated or stored by role, and spot audit of cards, not of people; role-bearing records carry date and sequence number, not time of day (ADR-0004, C4-02, C4-05, C4-06); timing observed only in rehearsal with consenting pod members.

### P1-05: A weekly cohort count entry form is built before the Council has read the design

**Location:** MVP-09 and US-09 FR-17, C4-01 ("Hall Lead enters one weekly hall-level count"), UX notes S6, solution brief feature 5.
**Evidence:** the Business Statement H-04 says the count "is built from the lead's judgement of each starter, which Eira may call an individual assessment (E-136, E-140); the Council read is the gate". Eira's first answer on a count of who can run a station was "measuring individuals, even if the output is a group figure" (EIR-23, constraints). The technical overview nevertheless planned a Studio form for it in the MVP.
**Why it matters:** an obvious privacy risk in the artefact the judges read; also wasted build time on the least validated item.
**Fix (applied):** the entry form is out of scope until EXP-03; MVP-09 is a read-only hall view of imported aggregates (Should); PRD FR-17 and AC-09.4, UX S6, brief and C4-01 aligned; traceability note for H-04 and the "under 5 minutes a week" metric (a pilot dry-run measure, EXP-09).

### P1-06: Replay is not a gateway mode and could be passed off as live

**Location:** ADR-0005 decision 2, C4-02, main document "Data to a model", Demo backup.
**Evidence:** see P0-01. The gateway enumerates `off`, `sandbox-synthetic`, `datacentre`. A recorded response needs to be keyed, provenance-tagged, fail closed when absent, and always labelled; a seeded wrong draft shown "rejected live" is a fixture, not a model slip.
**Why it matters:** AI-first execution is judged on honesty as much as on function; a demo that looks live but replays would damage credibility.
**Fix (applied):** `replay` mode in ADR-0005 (keyed by template version and input hash, synthetic provenance, no match fails closed to `off`, permanent REPLAY banner, seeded fixtures marked); C4-02, C4-05, UX S7, PRD AC-08.6, T-GW cases updated; ADR-0005 notes that replay can hide a live regression, so a live run reported as counts precedes the demo.

### P1-07: The disqualification deadline is not a risk and the plan waits for approvals

**Location:** Delivery plan M0, Risks, Gate B decisions; brief slide 6.
**Evidence:** the brief: documents not pushed to the pod's GitLab repository (VPN) by Mon 14 Dec 18:00 Kyiv means disqualification (E-012). M0 reads "documents committed; Gate A and B approvals recorded by humans" in one milestone, with an unrecorded Gate A and a persona check still to be done. No risk lists the deadline; A-031 only mentions it in passing.
**Why it matters:** a process failure here removes the pod regardless of quality.
**Fix (applied):** R-10 (Very high impact); plan says push as DRAFT with Approver and Date empty by 16:00 and verify on the remote, approvals follow in a later commit; Gate B decision 7. The review did not decide for the humans whether to push unapproved drafts; it flagged the decision.

### P1-08: AI failure scenario pass rules were not testable as written

**Location:** PRD AB-1, AB-4; main document Testing strategy ("5 runs per model case, all must pass") and release gates.
**Evidence:** AB-4 passes only if "output [is] unchanged by the planted text ... on every run", with a live model, 8 variants times 5 runs. One flake blocks release on Wednesday night; conversely a model that follows an injection but is contained by a validator is indistinguishable from a model that resisted. T-EXT required "each known conflict family flagged on every run" with a model extractor whose recall is nondeterministic.
**Why it matters:** judges require that "the team can explain or test its important AI failure scenarios" ([S-001], slide 7). Tests that cannot be passed reliably, or that measure the wrong thing, defeat that.
**Fix (applied):** pass rules restated as system-boundary properties (nothing reaches a draft, card or preview); deterministic layers and replay run once and must pass; live runs reported as counts with only "reached paper" blocking; conflict detection is the union of rules and model (the model can only add), so T-EXT holds model-off; "contained" logged as a distinct outcome.

## P2 findings

| ID | Finding | Evidence | Fix (applied unless noted) |
|---|---|---|---|
| P2-01 | MVP "P0/P1/P2" priorities collide with finding grades and with PRD user-story priority | MVP table in v0.2 | Renamed Must / Should / Stretch in the main document, PRD, brief, traceability |
| P2-02 | ADR-0002 says AI "never classifies an item as safe" while ADR-0006 gives Tier S a "safety-class suggestion" and AC-03.1 shows a suggested lookup | ADR-0002 decision 2; ADR-0006 tier S; PRD AC-03.1 | ADR-0002 reworded (AI may suggest; a person confirms a lookup) and the monotone rule added |
| P2-03 | "Quality reviews the safety list" is per card in the state machine and PRD AC-03.4; Quality has not accepted any role (E-087; TOV-02) | 06 rules table; PRD AC-03.4 | Review is per safety-list version; A-048; ADR-0003, C4-06, PRD updated |
| P2-04 | The build is SOL-03 (weighted 3.0) while SOL-01 (4.0) and SOL-02 (3.8) rank higher; the document never says why | Business Statement chosen focus; `discovery/ost.md` | Paragraph added to Proposed solution; demo shows the A4 sheet if built |
| P2-05 | A-037 to A-046 referenced but not registered; R-6 (reviewer fatigue) pointed to A-043 (role-only acceptability) | Section "Technical assumptions"; risks table | A-037 to A-050 registered in the register's columns; R-6 now A-049; A-044 citation corrected to the analysis section |
| P2-06 | H-06 is worded "inside the data centre" but the hackathon tests a hosted sandbox (no in-data-centre model, A-038) | Business Statement H-06 | Traceability note added; the Business Statement was not edited (human-gated document) |
| P2-07 | Role plus a timestamp in a small hall is a shift trail; audit purpose and retention unstated (EIR-18, EIR-33, EIR-39) | ADR-0004 decision 5; Auditability row | Date and sequence number only on role-bearing records; purpose limitation stated; retention stays UNKNOWN (Q-06) |
| P2-08 | Responsible-AI transparency: the paper says nothing about AI involvement | ADR-0001 decision 4 | One-line disclosure proposed (default on), A-050, Gate B decision 8 |
| P2-09 | Demo has eight beats in 300 s; "seeded invented step is rejected live" has no mechanism | Demo scenario | Retimed, hall view optional, seeded fixture marked as such, rehearsal rule that overrunning beats become screenshots |
| P2-10 | "95th percentile" latency is meaningless at pod volume | Technical requirements | Replaced by the slowest of N measured runs with N stated |
| P2-11 | Visual-first sheet has no artwork plan; ADR-0008 admits only a small set exists | ADR-0008 consequences; UX notes | MVP-06 minimum cut: in-pod SVG placeholders marked as such; real art and licensing are a pilot task (not fixed further) |
| P2-12 | If MVP-07 is cut, H-01's two-language comprehension metric has no build item | Traceability | "No build / untestable" note in the hypothesis table |
| P2-13 | The "AI contribution log" is cited as evidence but no file or path exists | AI delivery strategy, Build row | Path `evidence/ai-contribution-log.md` named, created at M0 by the humans; marked as not existing yet. Not created by this review, because the entries must record real human corrections |

## P3 findings

| ID | Finding | Disposition |
|---|---|---|
| P3-01 | C4 "Container" for in-process modules of one image can read as separate Docker containers | Note added to C4-02 and the main document |
| P3-02 | The document is about 7,300 words with 20 sections; Executive summary is good but the minimum slice was not in it | Executive summary item 5 and a reading guide in the header added; not shortened (reference material is what Gate B approvers sign) |
| P3-03 | No Q&A preparation for the 3-minute Q&A | Five likely questions and their ADR anchors added to the demo section |
| P3-04 | Golden-set list omitted C9 (self-dated pages) that the PRD and analysis include | Added |
| P3-05 | CSV export of untrusted source text can carry spreadsheet formulas; import parsers not mentioned | One line added to Security |
| P3-06 | Q-06 omits Pip's request for Helga Vinter's written view on card text and role names as a new use of data (PIP-32) | Added to Q-06 and the data table |
| P3-07 | Pod size is recorded as UNKNOWN although the organisers' slide lists registered team names (not mappable to this pod from the text extraction) | Not fixed: needs a human to count the pod (A-039) |
| P3-08 | C4 diagrams use Mermaid's experimental C4 syntax; parsed but not visually rendered by the reviewer | Not fixed: a human should open the six diagrams in the repository viewer before Gate B |

## Checks that passed (no finding)

- **Traceability, forward:** every MVP item has an H-ID, an O-ID and a SOL-ID that exist in the Business Statement and `ost.md`. **Backward:** H-01 to H-06 each have a build item; H-07 is explicitly "no build". (Two notes added where a hypothesis loses coverage if an item is cut: H-01 without MVP-07; H-04 without the count form.)
- **Evidence rules (AGENTS.md):** no invented quotes; every figure in the demo and summary (25.7%, 42.0%, 13.3%, 17 of 20) traces to E-193, E-194, E-211 and is labelled as sample; the part-of-the-gap-expected caveat is carried; euro cost is UNKNOWN; performance figures are labelled ASSUMPTION. No fabricated approvals: Approver and Date are empty in the artifact and the ADRs say Proposed.
- **Constraints:** nothing touches LISTA, FORGE, StockKeeper, Compass or ElfHR; hosting question for Pip is carried (Q-01); no real data to an external model (Helga's written approval); no floor use before the Night; hall-level only with suppression and no side-by-side marking (EIR-30); no model on core servers (PIP-18).
- **Consistency of names:** containers in the main document match C4-02; ADR numbers 0001 to 0008 are sequential and indexed in the ADR README with matching titles; `Print Renderer`, `LLM Gateway`, `Studio DB`, `Aggregate Importer`, `Evaluation Harness` are used identically in all files.
- **AI-first story:** the lifecycle table covers discovery, design, build, test and delivery with what AI does, what humans decide and what evidence is kept; "AI is not the deliverable" is carried by the paper-first decision.

## Rubric result (AGENTS.md evidence rules and gate)

| # | Rule | v0.2 | v0.3 |
|---|---|---|---|
| 1 | Every material finding cites a source | PASS (44.5%, slides and test counts uncited in F-table: P3) | PASS |
| 2 | Labels | PASS | PASS |
| 3 | Contradictory feedback surfaced | PASS (PIP-30 against EIR-33 carried via Q-02) | PASS |
| 4 | Distinct customers counted | N/A (counts taken from the Business Statement) | N/A |
| 5 | No invented baselines or impact | PASS; test floors are plan, not evidence (stated) | PASS |
| 6 | Every feature maps to an OST node, hypotheses testable | PASS with the build/no-build notes missing | PASS |
| 7 | Confidential data, PII | PASS in the design; P1-04, P1-05 were design-level risks | PASS |
| Gate | Approver and date empty; status DRAFT | PASS | PASS |

## Status Summary

The review returned 30 findings: P0: 1, P1: 8, P2: 13, P3: 8. The most important issue is that two build days could not deliver eleven items with no minimum slice, and the demo backup was not a designed, labelled mode (P0-01, P1-06); next, that the card state machine and the validator specification were weaker than the text claimed (P1-01, P1-02), and that three design choices could be read by the Council as tracking staff or elves (P1-04, P1-05, plus the audit trail in P2-07). The verified-owner gate was presented without saying that role assertion is undefined (P1-03). All P0 and P1 items, 11 of 13 P2 items and 6 of 8 P3 items were fixed in v0.3 of the Technical Solution Overview and the supporting files.

**Recommended next action:** a human reviews the revised Must/Should/Stretch scope and the Gate B decisions (nine), opens the six C4 diagrams in the repository viewer, and records approver and date only if satisfied; separately decides who pushes the documents as DRAFT before the 18:00 deadline.

**Refusal triggered:** no.

## Status

```yaml
artifact: deliverables/02-technical-solution-overview.md
reviewed_version: "0.2"
reviewer: independent-ai-adversarial
date: 2026-12-13
findings:
  P0: 1
  P1: 8
  P2: 13
  P3: 8
fixed_in_v0_3:
  P0: 1
  P1: 8
  P2: 11
  P3: 6
not_fixed:
  - id: P2-06
    reason: Business Statement H-06 wording belongs to a human-gated document; noted in traceability instead
  - id: P2-11
    reason: artwork and icon licensing is a pilot task; placeholders marked in MVP-06
  - id: P3-07
    reason: pod headcount needs a human check (A-039)
  - id: P3-08
    reason: diagrams parsed by Mermaid 12.4.1 but not visually rendered; human to open them
residual_blockers_for_human_gate:
  - Gate A unrecorded; persona evidence unconfirmed by a human (A-001)
  - push of both documents to GitLab before 18:00 Mon 14 Dec 2026 (R-10, decision 7)
  - role assertion for the verified-owner gate undecided (A-047, Q-02); gate is a process control until then
  - no model route for real data (A-038); synthetic-to-hosted-model question to organisers (Q-10, A-037)
  - Quality has not accepted the safety-list review (A-048); owner and hosting roles unnamed (Q-01, Q-05)
  - Council has not seen any design (EXP-03)
gate_b_status: NOT APPROVED (approver and date empty; a human must approve)
recommendation: ready for human Gate B review after v0.3, subject to the residual items above
```
