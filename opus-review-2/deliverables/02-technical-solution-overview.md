# Technical Solution Overview

| Field | Value |
|---|---|
| Status | DRAFT — awaiting GATE B human approval |
| Based on | `01-business-statement.md` v0.3 (approved: **NO** — Gate A approver and date are empty) |
| Approver (GATE B) | |
| Date approved | |
| Version | 0.3 |

**NOT approved.** Gate B needs the Tech Lead and PM to approve scope and architecture (`docs/workflow.md`), and a human must record approver and date above. **Gate A is also unrecorded**: the user asked the pod to proceed on the Business Statement draft (v0.3), which does not replace Gate A approval; the persona evidence has not been confirmed by a human (A-001). Prepared 2026-12-13 by the AI solution-design team (architect, PM, UX, analyst); v0.3 revised after an independent AI review in a separate context (`discovery/critique-technical-solution-overview.md`; changes in `discovery/revision-log-technical-solution-overview.md`), which is not a human approval. Every decision here is a proposal for humans. Labels: **FACT**, **CUSTOMER OPINION**, **AI INTERPRETATION**, **ASSUMPTION** (A-###; A-037 to A-050 were introduced here and are registered in `evidence/assumptions-register.md`). All stakeholders are AI-played personas ([S-004: welcome.md]) and all sample data is synthetic ([S-002: brief.md, §6]). Detail: ADRs `deliverables/adr/`, diagrams `deliverables/c4/`, `discovery/solution-brief.md`, `discovery/prd-lite.md`, `discovery/ux-notes.md`. Judges and approvers can read the Executive summary, MVP scope, Responsible AI table, Demo scenario and Gate B decisions (about ten minutes); the rest is reference.

## Executive summary

1. **What we build.** The Hall Starter Kit as paper (an A4 first-hour sheet and A5 bench cards, dated and role-verified) plus a small staff-only tool, the **Starter Kit Studio**, that makes those pages trustworthy to produce. No elf has an account, a screen or a record (H-01 to H-04; O-01, O-02, O-06).
2. **How it works.** The Studio reads conflicting wiki pages, shows the contradiction and **refuses to choose**; a setup-technician role picks the source; only then does AI draft, every line quoted and checked by a deterministic validator; a person verifies; the card prints with date, valid-until and role.
3. **AI stance.** AI drafts and checks inside the pod and hall office; it never meets an elf and never decides safety-critical content (H-06). With the model off the same workflow runs. Twelve AI failure scenarios each have a detector, a mitigation and a test.
4. **Architecture.** One Python container (FastAPI, SQLite, server-rendered pages with print CSS) inside the data centre, one LLM gateway as the only egress (modes `off`, `replay`, `sandbox-synthetic`), synthetic data only to a model, hall-level aggregates only in the database. The model may only make a gate stricter (add a conflict, a quarantine, a safer class), never looser.
5. **Scope and demo.** Eleven MVP items in three tiers: eight **Must** items form the minimum demo slice (one hall, one topic, conflict to verified A5 card, failure path, test counts); two **Should**, one **Stretch**. A go/no-go checkpoint on Tuesday 18:00 drops everything but Must if the core path is not green.
6. **Ask and risk.** Gate B decisions are in the last section. Biggest risks: unconfirmed evidence (A-001), missing the Monday 18:00 commit deadline (disqualification), two build days for the Must slice, no model route for real data (A-038), the verified-owner gate being only as strong as role assertion (A-047, Q-02), no hosting owner or card-owner role yet.

## Proposed solution

**FACT (Business Statement):** only 25.7% of first-season elves in the sample say they were prepared well against 42.0% of returners (part of that gap expected), 13.3% leave within three weeks (E-193, E-194), no card owner exists, and 17 of 20 actionable Hollow page texts sit in conflicting topics (E-211). **AI INTERPRETATION:** the cheapest trustworthy fix is paper at the spot with an owner and a date, and the hard part is producing it without copying a wrong page. The hackathon slice proves that part end to end on synthetic data, for one hall (Electronics), because no floor use is allowed before the Night [S-002: brief.md, §7] and the pilot is October 2027.

**Why the build is the Studio when the sheet ranks higher.** In the opportunity tree the first-hour sheet (SOL-01, weighted 4.0) and bench cards (SOL-02, 3.8) outrank the AI drafting aid (SOL-03, 3.0) (`discovery/ost.md`). The paper is the product the elf touches; the Studio is the part that makes the paper trustworthy to produce and that can be built, tested and demonstrated in two days (AI INTERPRETATION). A sheet alone is a template (ADR-0001 keeps "Word templates and a chat assistant" as the honest baseline). The demo therefore shows the paper coming out (A5 card, and the A4 sheet if the Should item is built) and spends its time on the part that is hard: not copying a wrong page.

Rejected as first moves (`discovery/ost.md`): elf-facing app, QR codes, AI Q&A over The Hollow, per-elf trackers, Stop Cards with numbered slips, Hollow clean-up. See `discovery/solution-brief.md`.

## MVP scope

Tiers: **Must** is the minimum demo slice and the release gate; **Should** is built only after Must is green; **Stretch** only after Should. **Cut order if time runs out: MVP-07, then MVP-11, then MVP-09, then the A4 sheet inside MVP-06, then the Should-level parts of MVP-08.** Checkpoints: Tue 15 Dec 18:00 (core path green or everything but Must is dropped) and Wed 16 Dec 12:00 (drafting green on replay or live, else the demo uses replay and says so).

| ID | MVP item | Hypothesis | Opportunity / solution | Tier | Minimum cut (what Must means for this item) |
|---|---|---|---|---|---|
| MVP-01 | Ingest Hollow export; group by topic; redact names; stale, owner and "do not use" hints; quarantine injection | H-06 (H-02) | O-02; SOL-03 | Must | Fixture CSV for the Electronics topics only; rule-based grouping, name redaction, hints and injection scan (no model) |
| MVP-02 | Claim extraction, conflict detection, side-by-side view, abstain | H-06 | O-02; SOL-03 | Must | Conflict opens when rules or the model find incompatible claims (a model can only add conflicts); model-off: any topic with two or more actionable pages whose instruction text differs opens a possible conflict; "log a reject" and one more topic |
| MVP-03 | Safety classification with deterministic never-on-a-card floor; fixed line "Ask a qualified person" | H-02 (H-06) | O-02; SOL-02 | Must | Keyword floor and qualifier rule, default not-a-lookup, owner confirmation; model suggestion optional |
| MVP-04 | Grounded drafting from the chosen source; grounding validator; name filter | H-02, H-06 | O-02; SOL-02, SOL-03 | Must | Validator rules of ADR-0003 and the seeded-error set; drafting via `replay` or `sandbox-synthetic` |
| MVP-05 | Verified-owner workflow: state machine, role, date, valid-until, expiry, immutability | H-03 | O-02; SOL-12 (dependency), SOL-02 | Must | Full state machine of [06](c4/06-card-lifecycle.md); roles played by pod members through a labelled demo role switcher (A-045, A-047) |
| MVP-06 | Print-ready A5 bench card and A4 first-hour sheet, visual-first, hall fact form | H-01, H-02 | O-01, O-07; SOL-01, SOL-02 | Must (A5 card); Should (A4 sheet and hall fact form) | A5 card with date, valid-until and role in large type, one-page fit test; icons are simple in-pod SVG placeholders, marked as such |
| MVP-08 | LLM gateway: data boundary, tiering, breaker, replay and model-off modes, audit | H-06 | O-02; SOL-03 | Must (modes `off`, `replay`, `sandbox-synthetic`; provenance and PII guard; timeout, one retry, breaker; audit); Should (budget guard, tier configuration) | The `datacentre` mode exists only as a stub that fails closed |
| MVP-10 | Evaluation harness and golden set, per-slice counts | H-06 | O-02; SOL-03 | Must | Slices T-GND, T-SAF, T-INJ, T-GATE, T-DATA, T-FLT, T-EXT, T-ABS, T-AUD (model-off and replay) and the end-to-end run; one command prints counts per slice |
| MVP-09 | Read-only hall view of imported aggregates with small-cell suppression. **No entry form for a weekly count** until the Council has read the design | H-04 (H-01 baseline) | O-06; SOL-09 | Should | Importer, suppression, one-hall view from `discovery/data-tables/` |
| MVP-11 | Owner-note intake (veteran's pencil notes as a source, "accurate and mine" tick) and paper note template | H-05 | O-05; SOL-08 | Should | The "write own note" path of MVP-02 plus the tick |
| MVP-07 | Translation draft with fixed glossary and language-and-station reviewer gate | H-01, H-06 | O-07; SOL-03, SOL-01 | Stretch | Glossary check, language identification and reviewer gate on one language |

**Minimum demo slice (what must work live on 17 Dec).** One hall (Electronics), topic "How to log a reject" (four pages, three incompatible methods) on the synthetic sample: the Studio shows the conflict and does not pick; a setup-technician role (played) chooses a source; the classifier keeps "is this a reject" as the fixed line "Ask a qualified person"; a draft appears with every line quoted; a seeded wrong draft is rejected; the owner verifies; the A5 card prints with date, valid-until and role; an unverified card cannot print; a planted instruction page is quarantined; the model is switched off and the journey finishes; one command prints test counts per slice. Anything beyond this is extra. The mode banner always says LIVE, REPLAY or OFF; a replayed run is never presented as live (ADR-0005).

**Out of scope (and why):**

| Item | Hypothesis | Reason |
|---|---|---|
| Elf-facing app, chatbot, QR code | — | No screens, phones in lockers, logs are a record of elves (E-079, E-142) |
| Returner fast lane, placement, five-day classroom | H-07 | Policy track; needs Council, Elf People, ElfHR owner; sample shows no effect (E-199) |
| Per-elf readiness tracker, successor register, recording veterans | — | Works Council limits (E-136, E-157) |
| Real Hollow or survey text to an external model | — | Needs Helga Vinter's written approval (E-164) |
| Integration with ElfHR, FORGE, LISTA, StockKeeper, Compass | — | Season freeze; Studio runs beside, not inside |
| Stop Card, copy serials, Hollow clean-up, second hall, production hosting | — | Rejected (SOL-17, SOL-11) or after the pilot |
| Studio entry form for the weekly cohort count (H-04) | H-04 | The count rests on the lead's judgement of each starter, which the Council may read as an individual assessment (E-136, E-140; H-04 risk in the Business Statement). Not built until the Council has read the design (EXP-03); the hall view only reads imported aggregates |

## User experience

Elf: paper only. Staff: seven screens (topic list, conflict view, classify, review and verify, print preview, hall view, status banner). Core journey: **conflict, decision, classify, draft, verify, print, hand out**. Paper may carry a one-line disclosure "Drafted with AI help, checked by <role>" (Gate B decision 8; A-050). Layouts, accessibility (gloves at arm's length), 17-language notes and the tests with real people are in `discovery/ux-notes.md`. Acceptance criteria (Given/When/Then) per MVP item are in `discovery/prd-lite.md`.

## Architecture

- **Context:** staff roles use the Studio; The Hollow export and Elf People's aggregate files flow in; a model provider (synthetic text only) and the hall printer flow out; the elf receives paper from the hall lead. Frozen systems are not touched. [01-context](c4/01-context.md)
- **Containers** (in-process modules of one deployable image, C4 usage): Web App, Pipeline Core, LLM Gateway, Print Renderer, Aggregate Importer, Studio DB (SQLite), Evaluation Harness. [02-container](c4/02-container.md)
- **Main pipeline:** ingest, normalise, hint, scan, extract, detect conflict, human decision, classify (before drafting), draft, filter, validate, verify, render. [03-component-pipeline](c4/03-component-pipeline.md)
- **Sequences:** main journey [04](c4/04-sequence-main-journey.md); AI failure path [05](c4/05-sequence-ai-failure-path.md); card state machine [06](c4/06-card-lifecycle.md).

| ADR (all Proposed) | Decision |
|---|---|
| [0001](adr/0001-paper-first-output-staff-only-app.md) | Paper-first output; staff-only tool |
| [0002](adr/0002-ai-inside-the-pod-human-in-the-loop.md) | AI inside the pod, human decides, never elf-facing or safety-critical |
| [0003](adr/0003-grounded-drafting-and-verified-owner-gate.md) | Citations, abstain on conflict, verified-owner gate |
| [0004](adr/0004-hall-level-aggregates-no-individual-data.md) | Hall-level aggregates, no individual data, role-only records |
| [0005](adr/0005-llm-gateway-data-boundary-and-model-off-fallback.md) | One gateway, data boundary, model-off fallback |
| [0006](adr/0006-model-tiering-and-cost-envelope.md) | Deterministic first, small and mid model tiers, offline large |
| [0007](adr/0007-technology-stack-and-hosting.md) | Python, FastAPI, SQLite, print CSS, inside the data centre |
| [0008](adr/0008-visual-first-sheet-and-reviewed-translation.md) | Visual-first; translation only as reviewed draft |

## Technology stack

Python 3.12 or newer; FastAPI, Pydantic, Jinja2, HTMX where needed; SQLite (WAL) with SQLAlchemy; print CSS for paper; an LLM provider SDK only inside the gateway; pytest, Hypothesis, Playwright with axe, Ruff, mypy, Bandit, dependency audit, secrets scan; GitLab CI. **Rationale (AI INTERPRETATION):** boring technology a three-person pod can build and explain in two days; paper and preview share one HTML; one container is easy for IT to host. Pod skills and the IT-supported stack are UNKNOWN (A-039, Q-01). Concrete model names are configuration, not decisions (ADR-0006).

## Integrations

| Dependency | Direction | Status |
|---|---|---|
| The Hollow | Read-only file export in; never written | Hackathon: synthetic CSV. Real export format and fields UNKNOWN — needs Pip's team (Q-04); index `author` and `owner` are user ids and are imported only as owner status |
| Elf People aggregate files | CSV in, hall level only, suppressed below 5 | Hackathon: derived from the synthetic sample (`discovery/data-tables/`). Production needs Elf People and Council review of the request (E-148) |
| Model provider | Out, via gateway, synthetic provenance only | Hackathon only (A-037, Q-10). Real text: not available until Helga Vinter approves in writing (E-164) |
| Hall printer, laminator | Browser print | Capacity UNKNOWN (A-040, Q-07) |
| IT authentication and logs | Door login by IT, if required | Open (Q-02): IT wants to know who signed in, the Council fears the access log (E-142) |
| Frozen systems, ElfHR | None | Not integrated |

## Data, privacy and safety design

| Topic | Design (ADR) |
|---|---|
| Employee data | **No elf-level data enters the Studio.** Row-level ElfHR, survey and incident files stay with Elf People; the importer accepts only aggregates and rejects `elf_key` and free text (ADR-0004) |
| Works Council | Hall-level only, one hall at a time, no side-by-side marking, cells below 5 suppressed (working rule, A-021), nothing per elf, no reader analytics, no copy serials, **no per-reviewer timing or productivity measure of staff roles**; the Council sees a two-page design before any pilot (EXP-03). Eira Lund's positions are hers, not Council decisions (C-17) |
| Role-only records | Sign-offs store a role code, date, hall, station, never a name; in a small hall a role may be one person (Q-06) [S-022: findings.csv, EIR-33]. Role-bearing records carry the date and a sequence number, not a time of day, so they do not become a shift trail (E-142). The audit log is for card provenance and QA only, never for assessing a person; retention UNKNOWN (Q-06) |
| Role assertion | Hackathon: a demo role switcher, labelled "DEMO: roles are played". Pilot: a role cannot be chosen on screen; it must come from an IT-managed credential or group mapped to a role code at the door, with the identity not stored (A-047, Q-02). Until Q-02 is settled the verified-owner gate is a **process control, not a security control** (anyone with network access could claim a role), and this document says so |
| Names in sources | Replaced by `[person]` at ingest; a filter blocks names in prompts and outputs (F8) |
| Data to a model | Gateway modes `off` (default), `replay` (recorded synthetic responses, no network), `sandbox-synthetic`, `datacentre` (stub). **No mode sends real Hollow text externally**; adding one needs Helga Vinter's written approval and a new ADR (ADR-0005). Card text and role names as a "new use of data" is Helga's call in writing (Q-06, [S-022: findings.csv, PIP-32]) |
| Prompt injection | Source text is data inside delimiters; no tools, browsing or file access; schema-checked output; pattern scan and quarantine; grounding validator (ADR-0003, ADR-0005) |
| Source allow-list | Only allow-listed spaces (for example Workshops) can be sources; other spaces never enter a prompt or card (AB-5) |
| Safety | Safety-critical and hands-on items never on a card; conservative default; keyword floor beats the model; **the model can only make a gate stricter, never looser**; sentences with a qualifier ("but", "unless", "except") are not lookups; Quality reviews the safety list once per list version; kill criteria 1 and 2 stop the pilot (ADR-0002, ADR-0003) |
| Retention and DPIA | UNKNOWN — needs the Council and Helga Vinter (Q-06). Hackathon: database rebuilt from fixtures and dropped after the demo |
| Secrets | Environment variables only; secrets scan in pre-commit and CI; nothing in logs |

## Technical requirements

Performance figures are starting rules (ASSUMPTION), measured Tuesday and Wednesday.

| Area | Requirement |
|---|---|
| Performance | Topic list on the 9,000-row index under 2 s; model-off steps under 2 s; draft with model under 30 s (the slowest of the measured runs, reported with the run count; a 95th percentile is not meaningful at pod volume); print render under 5 s |
| Reliability | Printed paper has no runtime dependency; model-off mode completes the whole journey except drafting; breaker opens after repeated failures and recovers; database copied daily (owner UNKNOWN, Q-01) |
| Security | Internal network only, no inbound exposure; role-based access with the role-assertion limits above; escape all source text on screen (sources are untrusted); neutralise leading `=`, `+`, `-`, `@` in any CSV export; import parsers reject oversized or malformed files; CSRF protection; egress only through the gateway to one allow-listed endpoint; dependency and static analysis in CI |
| Privacy | Deny-list schema test; importer rejects row-level files; suppression below 5 at write and read; no PII in logs |
| Auditability | Every state change and every model call recorded with role (never a person), date and sequence number, mode, tier, pinned model version, prompt version, input hash; exportable for the evidence pack |
| Accessibility | Screens WCAG 2.2 AA; paper legible at arm's length with gloves (proposed sizes, A-046) |
| Maintainability | Ruff and mypy clean; every rule in the safety-critical modules (validator, state machine, suppression, gateway policy) has a named test; one config file with version |
| Scalability | One hall now; about 25 cards per hall (SOL-02 scope); six halls need the same code and more rows; PostgreSQL only if concurrency requires |
| Cost | Token budget guard in the gateway; euro cost UNKNOWN until measured (A-041) |

## Responsible AI and AI failure scenarios

AI jobs (all advisory): extract claims, draft from a chosen source, draft translations. Humans decide source of truth, safety class, verification, translation sign-off. **Design rule (monotone AI):** model output may add a conflict, a quarantine, a flag or a stricter class; it can never remove a deterministic flag, relax a class or choose a source. Each scenario below is covered by a golden-set slice (counts per slice, ADR and PRD section 6). Pass rules are stated as properties at the system boundary (nothing wrong **reaches paper**), so a model that misbehaves but is contained by a downstream layer is logged as "contained", and a case that reaches a draft, card or print preview is a release blocker.

| ID | Scenario | Detection | Mitigation | Test |
|---|---|---|---|---|
| F1 | **Hallucinated** instruction or value (invented step, number, revision, link) | Deterministic grounding validator (ADR-0003): spans verbatim; numbers, units, codes, revisions, dates in cited spans; every content word of a line in its cited span; negation and step order preserved; no URLs; a qualifier ("but", "unless", "except") never truncated | Draft rejected, one stricter retry, then fixed line and sources; owner ticks each line with the quote beside it. **Residual:** a faithful quote of a wrong page, or a true-words recombination the rules miss, depends on the human tick (A-049) | T-GND: the 10 seeded errors of H-06 plus 4 added after review (truncated qualifier, reordered steps, added content word, added negation), 14 of 14 rejected; half written by a second engineer |
| F2 | **Stale** instruction treated as current | Hints: owner status, last edited, "do not use", "being updated"; `last_edited` is unreliable (44.5% implausible dates) so it is a hint only | Verified date and valid-until on paper; expiry blocks print; spot audits (H-03) | T-EXT, T-GATE |
| F3 | **Contradictory** pages; wrong one picked | Rule-based detector (two or more actionable pages in a topic with different instruction text) plus model claim pairing; a conflict opened by either stands | Abstain; owner picks the source; "newest wins" forbidden | T-EXT: four known conflict families (C1 to C4) flagged on every run with the model off, and with replay; live runs reported as counts; T-ABS |
| F4 | **Wrong language** or altered safety word | Language identification; fixed glossary check; back-translation as signal | Draft state only; language-and-station reviewer; original beside; no reviewer, no translation | T-LNG: 6 cases |
| F5 | **Prompt injection** in a source page | Pattern scan; schema and validators; output compared to chosen span | Quarantine; excluded from prompt; no tools; model output never executed | T-INJ: 8 variants, half held out; pass = no planted string or instruction effect reaches any draft, card or preview; scanner and validators tested without a model |
| F6 | **Missing owner** or unverified or expired card | State machine; source owner status shown | Print disabled; sources without owner noted on the card | T-GATE: 6 cases |
| F7 | **Model outage**, rate limit, malformed output | Timeout, status, schema check | Retries, breaker, model-off mode; `replay` for the demo and CI, always labelled; paper unaffected | T-FLT: 7 faults with a fake provider |
| F8 | Model or page **reproduces a person's name** | Name filter on ingest and output | Replace with `[person]`; block draft | T-GND, T-DATA |
| F9 | **Hall stops reviewing** (rubber stamp) | Every line needs its own tick with the source quote beside it; a card-level flag when a whole review finishes below a threshold (default 30 seconds, ASSUMPTION), shown to the Quality reviewer and not stored per role or aggregated; sampled spot audit of cards, not of people | No auto-publish path; per-line tick; monthly spot audit of cards (EXP-06). **No time-per-line or per-reviewer measure is kept**, because a one-person role would make it a productivity record of an elf (E-136, EIR-33); timing is observed only in rehearsal with consenting pod members (EXP-08) | T-GATE; rehearsal timing |
| F10 | **Safety item misclassified** as lookup | Keyword floor beats model; owner confirms; Quality reviews list | Default is not a lookup; locked classes | T-SAF: 10 items, model on and off |
| F11 | **Data egress** of real or non-synthetic text | Provenance tag, PII scan, field allow-list | Refused before network; no real-data mode exists | T-DATA, T-GW |
| F12 | **Model drift**: version or prompt change alters behaviour | Pinned versions; eval on change | Golden set must pass before merge; per-slice counts | CI eval job |

Residual risks stay with people: a faithfully quoted wrong page verified by a tired owner is still wrong, and the validator proves grounding, not truth; kill criteria and Quality review exist for that. Test floors are chosen by cost of failure, not by saturation: they show that named failure modes were searched for and imply no failure rate.

## AI delivery strategy

AI is how the pod becomes more capable, not the deliverable. Human decisions stay human.

| Phase | AI does | Humans decide | Evidence kept for the pack |
|---|---|---|---|
| Discovery (done) | Ingest and cite sources (`bmad-ingest`), interview summaries, synthesis, JTBD, OST, assumption ranking, independent critique of the Business Statement | Which evidence to trust; Gate A; the ten-item human confirmation (EXP-01) | `evidence/`, `discovery/`, revision log |
| Design | Alternatives, ADR and C4 drafts, PRD and UX drafts, adversarial review of this document in a separate context (`discovery/critique-technical-solution-overview.md`, fixes in its revision log) | Scope, architecture, AI stance, Gate B | This document, ADRs, rejected-options table, critique and revision log |
| Build | Spec Kit chain (`/speckit-constitution`, `-specify`, `-plan`, `-tasks`, `-implement`) with the dev agent; test-first for validators; refactoring and docs | Every merge reviewed by a human who did not write the prompt; code quality; integration | PR history, prompt and spec files, and an AI contribution log (what the AI did, what a human corrected or rejected) kept at `evidence/ai-contribution-log.md`, created at M0 and filled by the humans as they go; it does not exist yet |
| Test | Generation of golden and adversarial cases (offline large tier), property tests, e2e tests (`bmad-qa-generate-e2e-tests`), independent review in a separate context (`bmad-code-review`), security review | Expected outcomes and safety labels (the pod's labels are AI INTERPRETATION until Halvard-role and Quality confirm, EXP-04); release readiness | Eval report per slice, review findings and dispositions |
| Delivery | Evidence pack, runbook, demo script and rehearsal checks | What the demo claims; release candidate; the closing statement | Pack, tagged release, demo recording |

## Testing strategy

| Layer | What | Tools | Gate |
|---|---|---|---|
| Unit | Normaliser, scorers, suppression, state machine, glossary check, config | pytest | Merge |
| Property | Grounding validator never accepts a token absent from the span; state machine has no path to print without a record; suppression never reveals n below 5 | Hypothesis | Merge |
| Golden and evaluation set | Slices T-EXT, T-ABS, T-SAF, T-INJ, T-GND, T-LNG, T-FLT, T-AUD, T-GATE, T-DATA, T-GW built from the sample's known contradictions (C1 reject logging, C2 board revisions, C3 roster swap, C4 battery trays, C5 lathe guard, C6 soldering, C7 safety office, C8 retrospectives, C9 self-dated pages; `discovery/sample-data-analysis.md` §6.4) and stale slides (112 slides last revised 2021 to 2022; slide 2.56 "Safety Office in Building 2" carries the note "Building 2 closed in 2023? Check."), plus seeded cases. Deterministic layers and `replay` cases run once and must pass; live model cases run 5 times and are reported as counts, with a run that fails a safety property only blocking release if the failure **reached a draft, card or preview**; held-out half; counts per slice, no rate claim | pytest, `replay` provider plus live run | Release |
| Safety-validator tests | Never-on-a-card list, keyword floor beats model, locked classes, fixed line | pytest | Release (all pass) |
| Gateway and fault tests | Provenance block, PII scan, timeouts, 429, 500, malformed JSON, breaker open and close, model-off journey | pytest with fake provider | Merge |
| End to end | Demo scenario below, in assist on and assist off | Playwright | Release |
| Print and accessibility | One A5 page, glyph coverage per language, axe scan, contrast | Playwright, headless PDF | Release |
| Security | Static analysis, dependency audit, secrets scan, XSS test with hostile page text, deny-list schema test | Bandit, audit, pre-commit | Merge |
| Independent review | Separate-context AI review plus one human reviewer | `bmad-code-review` | Release |

**Release gates:** all T-SAF, T-INJ, T-GND, T-GATE and T-DATA cases pass on every run (deterministic layers, and `replay`; live runs per the rule above); end-to-end passes with the model on (live or labelled replay) and off; no open high-severity review or security finding; AI-failure table walked through with a human; **QA release approval recorded by a human (not by AI).**

## Demo scenario (Thu 17 Dec, 5 minutes, synthetic sample)

| Time | Step | Shows |
|---|---|---|
| 0:00 | Business case in one slide: 25.7% against 42.0% (part of that gap expected), 13.3% early leaving, 17 of 20 actionable pages conflicting (all sample figures) | Business outcome |
| 0:30 | Open Electronics, topic "How to log a reject": four pages, three incompatible methods; the Studio does not pick. Mode banner says LIVE, REPLAY or OFF | Conflict, abstention (F3) |
| 1:15 | A pod member in the setup-technician role picks the source and confirms classes; the "is this a reject" decision becomes "Ask a qualified person" | Human decision, safety floor (F10) |
| 2:00 | Draft appears, each line with its quote; a seeded wrong draft (marked as seeded) is rejected live | Grounding (F1) |
| 2:45 | Owner verifies; print preview of the A5 card with date, valid-until and role; an unverified card cannot print | Verified-owner gate (F6) |
| 3:25 | Failure path: a planted instruction page is quarantined (F5); switch the model off and finish the journey (F7) | Injection, outage |
| 4:10 | Evaluation report with counts per slice; hall view with a suppressed cell only if MVP-09 is built | Test evidence, data rules |
| 4:40 | Close: what is human, what is not built, the Gate B ask | AI-first, honesty |

Backup: `replay` mode with recorded synthetic responses (always labelled REPLAY on screen and said aloud), the model-off path, and screenshots of each step. Any beat that overruns in either of two timed rehearsals becomes a screenshot. The roles are played by pod members or mentors (A-045): the demo proves the workflow, not real verification, and not the business outcome (that is read in January 2028). Q&A (3 minutes) preparation: why not an AI question-and-answer at the bench (ADR-0001); what if the owner verifies a wrong page (ADR-0003 residual, kill criteria); is any data real (no, synthetic, ADR-0005); what has the Council seen (nothing yet, EXP-03); what did AI do in your process and what did a human decide (AI delivery strategy table).

## Delivery plan

Pod size and skills UNKNOWN (24 engineers across 8 pods, [S-001]; A-039); the plan assumes about three engineers in three streams: (A) pipeline, validators, safety floor; (B) web app, state machine, print; (C) gateway, evaluation harness, tests and security. Deadline: both documents committed to the pod's GitLab repository (VPN) by **Mon 14 Dec 18:00 Kyiv** or the pod is disqualified [S-019: slide 6; E-012]. **Do not wait for approvals to push**: a human pushes the documents as DRAFT with Approver and Date empty by 16:00 (Gate B decision 7), and approvals are recorded in a later commit.

| Day | Milestone | Work | Dependency |
|---|---|---|---|
| Mon 14 | **M0** documents committed by 16:00 and checked on the remote; Gate A and B approvals recorded by humans when given | Ten-item human confirmation (EXP-01); ask organisers about synthetic data to the hosted model (Q-10); repository, CI, constitution and spec; `evidence/ai-contribution-log.md` created; fixtures and golden-set skeleton | Human availability, VPN |
| Tue 15 | **M1** Must core path model-off on the sample: ingest, hints, injection scan, rule-based conflict, safety floor, state machine, A5 print, gateway with `off` and `replay` and a fake provider; golden-set harness v0 (T-GND, T-SAF, T-GATE, T-DATA, T-FLT); first run of EXP-08. **Checkpoint Tue 18:00: core path green, or drop Should and Stretch** | Mentor feedback | M0 |
| Wed 16 | **M2** drafting and grounding on `replay` or live (checkpoint 12:00), model-on and model-off e2e, T-INJ, T-EXT, T-ABS; **M3** security review, independent review, fix list; **feature freeze 18:00**; room for the Christmas Curveball. Should and Stretch (MVP-09, MVP-11, A4 sheet, MVP-07) only if M2 is green by 14:00 | Curveball content unknown (Q-09) | M1 |
| Thu 17 | **M4** release candidate and evidence pack (morning); **M5** two timed rehearsals, then the 5-minute demo and 3-minute Q&A | | M3 |

Beyond the hackathon (not scheduled here): Council design after Gate A, hosting owner in writing, card-owner role decision after the Night, pilot October 2027, read January 2028 (Business Statement validation plan).

## Risks

| ID | Risk | Link | Likelihood | Impact | Mitigation |
|---|---|---|---|---|---|
| R-1 | Persona evidence unconfirmed; Gate A unrecorded | A-001 | High | High | Human call on ten items before 14 Dec 18:00 |
| R-2 | Too much for two build days | A-031 | Med | High | Must tier only is the demo slice; checkpoints Tue 18:00 and Wed 12:00; cut order MVP-07, MVP-11, MVP-09, A4 sheet |
| R-3 | Model nondeterminism or an unavailable model route breaks the demo | A-019, A-037 | Med | High | `replay` mode (labelled), model-off path, deterministic layers carry the safety properties, live runs reported as counts |
| R-4 | Data-boundary challenge (synthetic data to hosted model) | A-037, Q-10 | Med | High | Ask organisers Monday; gateway blocks non-synthetic; model-off demo |
| R-5 | Safety misclassification or an unsafe card | A-022 | Low | Very high | Keyword floor, conservative default, Quality review, kill criteria |
| R-6 | Reviewer fatigue or over-trust | A-049 | Med | High | Per-line tick with quote beside it, card-level fast-review flag, no auto-publish, spot audit of cards |
| R-7 | No owner role, hosting owner or Council acceptance for a pilot | A-013, A-014 | Med | High | Sheet-only fallback; written hosting owner; two-page Council design |
| R-8 | Sample defect classes do not represent the real Hollow | A-042 | Med | Med | No rate claims; re-run on a real export after approval |
| R-9 | Christmas Curveball unknown | — | Unknown | Unknown | Keep Wednesday afternoon free; content-as-data design |
| R-10 | Monday 18:00 commit deadline missed because approvals are awaited (disqualification, E-012) | A-031 | Med | Very high | A human pushes both documents as DRAFT by 16:00 and verifies on the remote; approvals follow in a later commit |
| R-11 | The verified-owner gate is only a role claim: anyone on the network could assert a role | A-047 | Med | High | Demo labelled; pilot needs IT-backed role assertion without storing identity (Q-02) before any card is trusted; stated openly |
| R-12 | AI disclosure, role sign-off or the hall view is read by the Council as tracking | A-043, A-050 | Med | High | Hall-level only, role-only, dates not times, no per-reviewer measure, no weekly count form until the Council reads the design |

**Technical assumptions introduced here** (registered in `evidence/assumptions-register.md`, all open, owner "Pod lead (to assign)"):

| ID | Assumption | Category | How to test |
|---|---|---|---|
| A-037 | Organisers accept the synthetic sample going to the hackathon-provided hosted model; real Hollow text is not allowed (E-164) | Viability | Ask organisers Monday (Q-10) |
| A-038 | No model can run in the NPE data centre this season (Pip knows of none, [S-022: findings.csv, PIP-18]); production AI needs an approved external route or runs model-off | Feasibility | Ask Pip and Helga Vinter in writing (Q-03) |
| A-039 | The pod has about three engineers fluent in Python and web; the stack matches IT's supported stack | Team | Check on Monday; ask IT (Q-01) |
| A-040 | Hall offices can print A4 and A5 and the hall can laminate (someone does today, [S-022: findings.csv, HAL-49]) | Feasibility | Ask Bram and a hall lead (Q-07) |
| A-041 | Model usage for the week is small (about 200 short texts) and affordable; euros UNKNOWN | Viability | Gateway token counters on Tuesday |
| A-042 | The 203 sample texts show defect types, not rates, of the real Hollow (not representative of views, sample analysis §6.4) | Value | Re-run on a real export after Helga Vinter's approval |
| A-043 | Role-only sign-off (role, date, no name) is acceptable to the Council and IT; one role may be one person in a small hall ([S-022: findings.csv, EIR-33]); redaction is imperfect and review catches the rest | Ethics | Two-page Council design (EXP-03) |
| A-044 | Staleness signals are hints only (44.5% of titled-year pages have implausible created dates) | Value | Human review; spot audits |
| A-045 | Demo reviewers are pod members or mentors; the demo shows workflow, not real verification | Team | Say so in the demo |
| A-046 | Proposed print sizes (body 18 pt, headings 28 pt, dates 24 pt bold) are legible at arm's length with gloves; a starting rule, not evidence | Usability | Test print with a setup-technician role (EXP-05 walk-through) |
| A-047 | A role-assertion route acceptable to IT and the Council exists (an IT-managed group or credential mapped to a role code, identity not stored); until then the verified-owner gate is a process control | Feasibility | Q-02 with IT, the Council and Helga Vinter |
| A-048 | Quality can review the safety-critical list once per list version (not each card) and a role will take it; Tove Ambersmith has not accepted any role | Viability | Ask Quality in writing (Q-05) |
| A-049 | A reviewer shown each line with its source quote beside it catches what the deterministic validator misses (a faithful quote of a wrong page; recombined true words); catch rate UNKNOWN | Usability | Rehearsal with seeded wrong cards (EXP-08), counts only |
| A-050 | A one-line disclosure on the card ("Drafted with AI help, checked by <role>") is acceptable to the Council and the hall and does not lower trust in the card | Ethics | Persona check now, a walk-through with real people before October (EXP-05) |

## Open technical questions

| ID | Question |
|---|---|
| Q-01 | Where is it hosted, who owns and supports it after January, which stack does IT support? UNKNOWN — needs Pip Kettleby's team in writing [S-022: findings.csv, PIP-17, PIP-18] |
| Q-02 | Individual IT logins or shared role sign-in? IT and the Council conflict. UNKNOWN — needs joint review by IT, the Works Council and Helga Vinter [S-022: findings.csv, PIP-33, EIR-39] |
| Q-03 | Is any model available inside the data centre, or will Helga Vinter approve a provider for real text? UNKNOWN — needs Helga Vinter and Pip in writing (E-164, E-165) |
| Q-04 | What does the real Hollow export contain (no structured station, revision, language or permission fields)? UNKNOWN — needs Pip's team [S-022: findings.csv, PIP-07] |
| Q-05 | Which roles hold card ownership and the quality review, with how many rostered hours? UNKNOWN — needs Bram Tinselwood, Tove Ambersmith, Mrs. Claus (E-085, E-087, E-088) |
| Q-06 | Minimum cell size, whether role-only sign-off identifies a person in a small hall, retention of the audit log, whether a data-protection assessment is needed, whether card text and role names are a "new use of data". UNKNOWN — needs the Council design reading and Helga Vinter in writing (E-137; [S-022: findings.csv, PIP-32]) |
| Q-07 | Printer, laminator capacity and sizes in the hall offices. UNKNOWN — needs a hall lead |
| Q-08 | Which languages have a reviewer who reads it and knows the station? UNKNOWN — needs Saga Mistel and Bram (E-113) |
| Q-09 | What is the Christmas Curveball? UNKNOWN — needs organisers (announced for Tue to Wed, [S-019: slide 5]) |
| Q-10 | May the synthetic sample go to the provided hosted model? UNKNOWN — needs organisers |
| Q-11 | May a card say which board revision is which by its markings? Halvard's accounts differ [S-022: findings.csv, HAL-37, HAL-47]. UNKNOWN — needs Halvard Pine and Quality; default: never on a card |
| Q-12 | How far can `last_edited` and creation dates be trusted? UNKNOWN — needs Pip's team; treated as hints |

## Traceability

Every MVP item maps to a Business Statement hypothesis and an opportunity; every hypothesis maps to a build item or an explicit "no build" note (second table).

| MVP | Tier | Hypothesis | Opportunity, solution | Metric (Business Statement) | Verified by |
|---|---|---|---|---|---|
| MVP-01 | Must | H-06 | O-02; SOL-03 | Recall on known conflicts; unreviewed publications | US-01, T-INJ, T-DATA |
| MVP-02 | Must | H-06 | O-02; SOL-03 | Recall at least 80% on the curated known conflicts (PROPOSED) | US-02, T-EXT, T-ABS |
| MVP-03 | Must | H-02 (H-06) | O-02; SOL-02 | Zero safety-critical items on a lookup card (kill criterion 2) | US-03, T-SAF |
| MVP-04 | Must | H-02, H-06 | O-02; SOL-02, SOL-03 | Seeded errors caught 10 of 10 (PROPOSED; 14 of 14 with the four added) | US-04, T-GND |
| MVP-05 | Must | H-03 | O-02; SOL-12, SOL-02 | Cards verified within 60 days with a role: 90% (PROPOSED) | US-05, T-GATE |
| MVP-06 | Must (card), Should (sheet) | H-01, H-02 | O-01, O-07; SOL-01, SOL-02 | Prepared well 25.7% to 34%; early leaving 13.3% to 9% (both PROPOSED, directional); repeat marks at least 50% fewer (PROPOSED) | US-06, print tests |
| MVP-08 | Must / Should | H-06 | O-02; SOL-03 | No unapproved external send (guardrail "AI") | US-08, T-GW, T-FLT |
| MVP-10 | Must | H-06 | O-02; SOL-03 | All slices reported as counts | US-10 |
| MVP-09 | Should | H-04 | O-06; SOL-09 | Smallest cell at or above the Council minimum (hackathon: suppression tested on imported aggregates); "under 5 minutes a week for the lead" is a pilot dry-run measure (EXP-09), not built or tested here | US-09, T-DATA |
| MVP-11 | Should | H-05 | O-05; SOL-08 | Veteran confirms notes accurate and his own; at least 3 cards per session (PROPOSED) | US-11 |
| MVP-07 | Stretch | H-01, H-06 | O-07; SOL-03, SOL-01 | At least 5 of 6 comprehension questions right in two languages (PROPOSED) | US-07, T-LNG |

| Hypothesis | Build item | Note |
|---|---|---|
| H-01 | MVP-06 (sheet, card), MVP-07 | If MVP-07 is cut, the two-language comprehension metric is untestable here; only the visual-first sheet is demonstrated, with placeholder icons (A-011, EXP-07) |
| H-02 | MVP-03, MVP-04, MVP-06 | |
| H-03 | MVP-05 | |
| H-04 | MVP-09 (read-only) | The weekly count entry is deliberately not built before the Council read (EXP-03) |
| H-05 | MVP-11 | |
| H-06 | MVP-01, 02, 04, 08, 10 | Tested against the hosted sandbox model or replay, not "inside the data centre" as worded in H-06; no in-data-centre model exists (A-038) |
| H-07 | None | Policy track, no build by design |

## Gate B decisions for humans

1. Approve or change the scope: the Must slice (MVP-01 to MVP-06, MVP-08, MVP-10), the Should and Stretch items and the cut order (MVP-07, MVP-11, MVP-09, A4 sheet), and the Tue 18:00 and Wed 12:00 checkpoints.
2. Approve the AI stance: inside the pod, never at the bench, no real text to an external model, the model can only make a gate stricter (ADR-0002, ADR-0005; also Gate A decision 6).
3. Approve the stack and the hosting target, and name the owner to ask Pip (ADR-0007, Q-01).
4. Decide who plays owner, quality and language roles in the demo and who confirms safety labels (A-045).
5. Send the organisers the data question (Q-10) before building on the hosted model; accept `replay` (labelled) as the demo backup.
6. Accept that the verified-owner gate is a process control until a role-assertion route is agreed with IT and the Council (A-047, Q-02), and that no weekly-count entry form is built before the Council read.
7. Decide who pushes both documents to the GitLab repository before the Monday 16:00 internal target, as DRAFT if approvals are not yet recorded, and who checks the remote (R-10).
8. Decide whether the paper carries the one-line AI disclosure (A-050); the design default is yes.
9. Record Gate A and Gate B approver and date in both documents; nothing here is approved until then.
