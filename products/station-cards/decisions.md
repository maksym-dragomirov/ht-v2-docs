# Decisions made autonomously by the build agents; for human review

Nothing here is approved. Each row is a call a build agent made where a requirement was open or silent, so that work could go on. A human should confirm or overturn it. Columns: ID, question, decision, reason, stories affected, reversible (Y/N).

Sections: [Platform](#platform-d-p) and one block per epic (E1 to E8). Each epic edits only inside its own marker block, so parallel changes do not conflict.

<!-- BEGIN PLATFORM -->
## Platform (D-P##)

| ID | Question | Decision | Reason | Stories affected | Reversible |
|---|---|---|---|---|---|
| D-P01 | Which stack? | Node 24 ESM with zero runtime dependencies: `node:http`, `node:sqlite`, `node:test`. Dev tools only: ESLint, Playwright (versions copied from `trials/blind`). | Matches the existing trial harness, nothing to patch or audit at runtime, and NFR-02 (runs alone in the data centre, no outbound flow). | All | Y |
| D-P02 | How are epics added in parallel without editing shared files? | Auto-discovery: the harness imports every `app/modules/*.api.mjs`; the shell imports every `app/ui/*.page.mjs` listed by `GET /api/ui-modules`. Migrations `E<n>_<nn>_*.sql` sort after `001_core.sql`. `decisions.md` has one marker block per epic. | Eight builders can work in separate files; a merge only adds files. | All | Y |
| D-P03 | How do people sign in? (ROQ-21) | They do not, in this build. The role arrives in `x-role` (`santa`, `board-changer`, `halls-admin`, `hall-responsible`, `station-responsible`, `anyone`) and `x-hall`, set by the UI's "Working as" switch from `sessionStorage`. The server still checks every route against the matrix (PERM-07). | Sign-in needs IT, the Works Council and Helga (PIP-33, EIR-39); the prototype's switch is the agreed stand-in. Server-side checks keep the structure ready for a real identity source. A header is spoofable: this is a demo, not access control. | E8, every PERM-protected route | Y |
| D-P04 | What is the exact permission matrix? | PERM-01 and PERM-02: santa and halls administrator all halls, hall and station responsible own hall, others none. PERM-03: santa and board changer. PERM-04: santa. PERM-05: santa, halls administrator, hall and station responsible (own hall) and `anyone`. Station responsible = halls administrator limited to one hall. Missing `x-role` = `anyone`; the UI defaults to `santa` when `sessionStorage` is empty. A route with a `:hallId` parameter is hall-checked by the harness; other routes use `ctx.requireScope`. | Requirements section 8 (Inferred/Unresolved rows) plus the brief; `anyone` gets PERM-05 because the matrix marks it "intended" (ROQ-22), though no floor screen exists. | E2, E3, E5, E6, E7, E8 | Y |
| D-P05 | May the system store which language each worker reads? (ROQ-06) | No. Languages are stored per station in `station_language_setting`; the view `station_language` is English plus those rows. The `worker` table stays (anonymous: code, years, language) and is NOT used to derive languages. E1 implements a station language setting and an anonymous headcount. | Saga would not have Elf People record which elf speaks which language (SAG-36); Eira: nothing individual in front of a lead (EIR-11, EIR-23). The prototype's per-worker derivation is therefore replaced by a station-level setting. The seed sets each station's languages to what the prototype derived. | E1, E2 and E6 translation views | Y |
| D-P06 | Which database, and where? | SQLite through `node:sqlite`, a file at `DB_PATH` (default `./data/station-cards.db`), `:memory:` for tests. WAL for files. Foreign keys on. Migrations tracked in `schema_migrations`. | Single-host, single-writer, no service to run (NFR-02); a file is easy to back up and to hand to IT. | All | Y |
| D-P07 | How do tests get a clean, deterministic system? | `POST /api/test/reset` (drop and recreate from migrations and seed), `POST /api/test/clock` (freeze `ctx.now()`), plus `GET` clock, routes list, protected probes and a 500 probe, **only when `ENABLE_TEST_API=1`**; otherwise they are 404 and not registered. | Parallel builders need identical starting data; a frozen clock makes "days from request to replaced" testable. The flag is off in `npm start`. | All tests; E7 | Y |
| D-P08 | Delete or retire? | Soft retire: `retired INTEGER` on hall, station, worker, board, card. Lists filter `retired = 0`; tile views skip retired cards and workers. `card_history` is append-only and never deleted. | History must stay complete (US-210 AC2); retiring is reversible and keeps references valid. | E1, E2, E4 | Y |
| D-P09 | Time conventions | ISO-8601 UTC `YYYY-MM-DDTHH:MM:SSZ`, months `YYYY-MM`. Handlers use `ctx.now()/iso()/month()` and pass times explicitly. The test clock is also stored as `config._test_clock` so the history triggers use it; without it they use SQLite `now`. | One format everywhere; deterministic tests; no timezone ambiguity. | E2, E3, E5, E6, E7 | Y |
| D-P10 | History, revisions and request links | `card_history` rejects update and delete. `new_revision_needs_replacement` and `log_replacement` fill `change_request_id` (the request the card was waiting on) so history reads "linked to R-1" as in the prototype. `card_revision_text` keeps the text of every saved revision, latest included; E2 inserts one row per language on each save. | Prototype history showed the request link; the original triggers left the column empty for later steps. Past revisions (US-212) need stored text. | US-210..US-212 (E2), E3, E7 | Y |
| D-P11 | Seed data | `scripts/extract-seed.mjs` runs the prototype's own `seed()` in a sandbox and writes `seed/001_demo.sql` (INSERT OR IGNORE, explicit ids) and the SVG art. 6 halls, 24 stations, 65 cards in en/pl/uk, 60 workers, requests R-1..R-5 (R-4 closed, 2.1 days), 4 notes, 26 guide questions with simulated pl/uk translations, ask counts. Requests are inserted before cards so the trigger flags nothing; statuses and history are written explicitly. Every sixth card has no sample image. Card steps are stored one per line, without numbers. | Reproducible, reviewable, and identical to the demo people have seen. The prototype's simulated machine translations become `guide_question_text` rows because epics cannot read the prototype file. | E1, E2, E4, E5, E6, E7 | Y |
| D-P12 | Logging and analytics (NFR-03) | None. The harness has no logger; the only output is one start line; the browser code has no third-party URLs, cookies or `localStorage`. Generic 500s carry no stack. | EIR-17, EIR-18, EIR-39: no read log, no activity log. | E8; all | N |
| D-P13 | Ports | Default 43290; `PORT` overrides in both the server and `playwright.config.mjs`; `PORT=0` picks a free port. Host and Origin must be `127.0.0.1:<port>` or `localhost:<port>`. | Epics may be built and tested concurrently in separate checkouts. | All | Y |
| D-P14 | Small additions to the prototype schema | `hall.icon` (art in `app/static/icons`), `station.sheet_printed_at` (guide sheet last printed), `guide_question.printed_at` (date it entered the binder), `config` table (`min_group_size` NULL, `season_start_month` 9), `change_request.stop_card_ticked` (must be 1), `hall_month_notes.hall_id`. | Epics need these and cannot edit `001_core.sql` once it is locked. There is no `closed_at` on requests: open/closed is derived from card statuses. | E1, E3, E6, E7 | Y |
| D-P15 | Who owns which table? | See ARCHITECTURE section 3: an epic changes only the tables it owns, through its own `E<n>_<nn>_*.sql`; shared concerns go through the platform owner. | Prevents two epics altering the same table in parallel. | All | Y |
<!-- END PLATFORM -->



<!-- BEGIN E1 -->
## E1 decisions (D-E1-##)
_(none yet)_
<!-- END E1 -->



<!-- BEGIN E2 -->
## E2 decisions (D-E2-##)
_(none yet)_
<!-- END E2 -->



<!-- BEGIN E3 -->
## E3 decisions (D-E3-##)
_(none yet)_
<!-- END E3 -->



<!-- BEGIN E4 -->
## E4 decisions (D-E4-##)
_(none yet)_
<!-- END E4 -->



<!-- BEGIN E5 -->
## E5 decisions (D-E5-##)
_(none yet)_
<!-- END E5 -->



<!-- BEGIN E6 -->
## E6 decisions (D-E6-##)
_(none yet)_
<!-- END E6 -->



<!-- BEGIN E7 -->
## E7 decisions (D-E7-##)

Epic E7 is read-only over existing tables and views, adds no migration and no seed file, and owns `#/report...` and `/api/report/...`. Slices: `report-privacy` (US-703), `report-cards` (US-704, US-701), `report-guide` (US-702). Labels: FACT = in a source, ASSUMPTION = my call.

| ID | Story | Open question | Decision | Reason | Reversible | Human to confirm |
|---|---|---|---|---|---|---|
| D-E7-01 | US-703 (AC3), FR-RPT-03 | ROQ-16: what is the minimum group size k? | **k = 5, provisional.** The value is read from `config.min_group_size` (TEXT). A positive integer (`^[1-9][0-9]{0,5}$`) is used as it is and the API says `source: "config"`. NULL, empty or anything else (0, -2, 2.5, "ten") falls back to 5 with `source: "default"`; the default is never written to the table. k = 1 is valid and hides nothing. One k for every suppressed cell (EIR-39 d: applies to every slice). | FACT: the Council has not set k and the question offered 5 or 10 in a leading way (EIR-05), so neither number is evidence. ASSUMPTION A-E7-01: 5, the lower offer, is the lowest value that still protects a group of a few elves; the seed halls have 6 to 9 workers in five of six halls (invented demo data), so with 10 almost every non-zero count would be hidden and the report would show nothing. Raising k only hides more, so 5 is the safe place to start and the Council can raise it without a code change. A bad value falls back to 5 instead of "hide everything" so a typo cannot blank the report; the page says "not set by the Council yet" whenever the default is in use, so the typo stays visible. | Y (one config row) | Works Council (Eira) |
| D-E7-02 | US-703 AC1, US-701, US-702 | ROQ-16: which cells does k apply to? | Two classes. **Class A, suppressed when 0 < c < k:** near-miss notes per hall and month, new guide asks per hall and month, "already there" guide asks per hall and month (counts of things people did). **Class B, never suppressed:** stations with a role "x of y" (register), open requests at stations with no role and the average-days cell with its request count (requests are filed against boards by the board changer; no elf is counted), sheets in binders (paper), open questions (a work queue, the same number as the yellow bell on the hall tile). A count of 0 is shown as 0. | US-703 AC1 says 0 < c < k. Class B cells describe equipment, paper and the register, and most are already visible as bells or on station and guide pages, so hiding them would protect nobody and make the report useless. The "(1 request)" in "2.1 (1 request)" is a request count below any k: it is shown because US-701 requires exactly that text, and it counts a board change, not a person. Flagged for the Council. | Y | Works Council |
| D-E7-03 | US-703 AC2 | EIR-42: no cell may let c be derived by subtraction. How do totals and "x of y" behave? | **No total, share, difference or rank is shown over class A cells** (not per hall, not across months, not across the new and already-there columns). With nothing to subtract from, no hidden c can be derived. A security case fails on any response key containing `total`, `sum` or `overall`. "x of y" (stations with a role) is class B: both numbers are always shown. If any later epic adds a total over class A cells it must use `totalCell(counts, k)` from `report-privacy.api.mjs`: the total is shown only when none of its cells is suppressed, otherwise the total itself is hidden. | Hiding the total is complementary suppression that costs the least, because it hides no cell that would otherwise be visible; hiding a second visible cell (the textbook alternative) would remove real figures. Not building totals also adds no requirement the source does not state. `totalCell` is built and unit-tested in slice 1 so the rule exists in code, not only on paper, even though the reports call it nowhere. Cross-epic risk R-E7-1 for the owners of E1 and E5: station tiles show open notes (a per-station count, PERM-01) next to hall-level cells; E7 cannot stop a person from comparing them. | Y | Works Council |
| D-E7-04 | US-704, FR-RPT-04 | ROQ-17 and SG-10: who may see halls side by side? | **No role, Santa included.** Every report call returns figures for one hall (`/api/report/halls/:hallId/cards`, `/api/report/halls/:hallId/guide`). `GET /api/report/halls` lists only `{id, name}` for the selector. The page has a hall selector, no hall is pre-selected, there is no "all halls" choice, and the DOM holds one hall's figures at a time. The prototype's combined table is not built. | FACT: FR-RPT-04 says no role until the Council says who may, and the Council has not (EIR-30); counts must not judge a hall's people (EIR-51). The prototype's single table is exactly the forbidden view (SG-10). Opening it up later is additive (a new endpoint plus a new decision); closing it later would not be. | Y | Works Council |
| D-E7-05 | US-704 | US-704 has no acceptance criteria. | Written here and used by the slice `report-cards`. **AC1** every report endpoint takes one hall id in its path and answers for that hall only; no path or query (`/api/report`, `/api/report/halls/all`, `?hall=`, `?halls=1,2`) returns figures for several or all halls. **AC2** `GET /api/report/halls` returns only `id` and `name`. **AC3** `#/report` shows a selector and the text "Choose a hall to see its report. The report shows one hall at a time." and no figures; choosing a hall shows that hall alone; the selector has no "all halls" option. **AC4** halls are listed by id and no response or screen orders, ranks, compares or differences halls by any figure. **AC5** only Santa may open the report (PERM-04); every other role gets 403 `{"error":"Forbidden"}` from the API and does not see the page. **AC6** an unknown, malformed or retired hall id is 404 "Hall not found". | Rule-based like US-703, derived from FR-RPT-04, SG-10 and PERM-04. | Y | Works Council, Santa |
| D-E7-06 | US-701 | ROQ-25: target for days from request to paper replaced. | **No target, threshold, colour, arrow or comparison is shown.** The days cell is a plain figure and the page adds "No target is set for this figure yet. Only closed requests count." Baseline: UNKNOWN, needs closed requests collected during the pilot (Halvard's accounts contradict: "wasn't weeks" HAL-02 against "a week or more" HAL-35). | Santa set no evidence bar (SAN-14). A mean over closed requests alone leaves out the slow open ones, so it flatters; the note and the request count beside the figure say so. | Y | Santa |
| D-E7-07 | US-701 | BR-13 is silent on retired cards, on cards flagged twice and on requests with no card. | A request's cards = the **non-retired cards that have a `card_history` row `status='needs_update'` with `change_request_id` = that request** (the set flagged when it was filed). For each such card, replaced-at = `at` of the **first** `current` history row with a higher id than that flag row. A request is **closed** when every one of its cards has a replaced-at; closed-at = the latest of them; days = (closed-at - request `created_at`) / 86 400 000 ms. It is **open** when at least one card has none. A request with no non-retired flagged card is neither open nor closed. Its hall is the hall of its station; it counts as "with no role" when that station's `responsible_id` is NULL. All of this is SQL on `card_history`; E3's `request_closure` view is not used. | The prototype looks at today's status, which re-opens an old request when a newer one flags the same card again; the first `current` row after the flag closes each request on its own replacement. A card flagged by two open requests is closed for both by the one replacement. Retired cards no longer hang, so they must not keep a request open for ever. On the seed this gives R-1, R-2, R-3, R-5 open and R-4 closed after 2.104 days, as the story says. | Y | Santa |
| D-E7-08 | US-701 | Rounding and wording of the days cell. | Mean of the unrounded per-request days, then `(Math.round(mean * 10) / 10).toFixed(1)`; text `"<n> (1 request)"` or `"<n> (<k> requests)"`; `"—"` (U+2014) when no request is closed; a negative interval counts as 0. Days are 24-hour units, not calendar days. | BR-13 says 1 decimal with the request count; the prototype writes "—" and the plural. | Y | Santa |
| D-E7-09 | US-701, US-702 | Which months are columns? | One list for both views: every month found in `near_miss_note.month` or `guide_ask_count.month` (any hall) plus the current month from `ctx.month()`, ascending, the last 12 only. A hall with no row for a month shows 0. | Same columns in every hall view, no hall can be recognised by its months, and the current month is always there. | Y | Santa |
| D-E7-10 | US-702 | "Printed sheets and open questions per hall and month": there is no date to put them in a month (INV-02 forbids a time on questions). | They are **stock counts for the hall now**, not per month: sheets in binders = questions in state `printed`, open questions = state `open`, both over all stations of the hall exactly as `hall_tile.yellow_bell` counts. New and already-there asks stay per month. | Matches the prototype; a per-month figure for open questions would need a date the schema deliberately does not hold; the open-question number equals the yellow bell, so it cannot disagree with it. | Y | Santa |
| D-E7-11 | US-701, US-702 | One page or two? | Two views of the same hall, each with the hall selector and two tab links: `#/report/:hallId` (cards and notes) and `#/report/:hallId/guide` (guide asks); `#/report` is the selector alone; `#/report/privacy` explains the rule. Slices cannot edit each other's files, so a second table cannot be injected into the first page. | One hall at a time is stronger when each view is smaller, and the cards report and the guide report have different sources. | Y | Santa |
| D-E7-12 | US-703 | Who sets k, and where? | E7 has no write path and no admin screen: UNKNOWN, needs the E8 go-live document or an E1 admin screen to name who edits `config.min_group_size`. Until then IT or the demo operator updates the row. Tests set it by SQL against an in-process server. | The report must not be able to change its own privacy rule; the Council's decision is a configuration, not a feature. | Y | Helga, Pip (IT), E8 owner |
| D-E7-13 | US-704, PERM-04 | Who may open the report? | Santa only (D-P04). Every other role, including hall and station responsible with an `x-hall`, gets 403 `{"error":"Forbidden"}` and no body detail; the page is not rendered for them (the shell redirects, or shows "Not available" if the landing page of that role is not built). The nav entry "Report" is Santa's. | PERM-04 in the platform matrix. | Y | Santa |
| D-E7-14 | all | How are states beyond the seed tested? | The shared seed is not extended: SEED constants (5 requests, 4 notes) belong to other epics' tests. API and UI tests use seed data only (R-4 at Woodcraft, the notes, Electronics' ask counts); non-zero "no role" counts, 3 of 5 stations, k other than 5 and every rounding case are unit tests that start the server or an in-memory database in the test process and change rows by SQL. No test-only route is added to the app. | Keeps E7 free of migrations and of any write route (INV-03 by structure). | Y | none |
<!-- END E7 -->



<!-- BEGIN E8 -->
## E8 decisions (D-E8-##)
_(none yet)_
<!-- END E8 -->
