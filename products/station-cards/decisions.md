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

Gates A and B are simulated for this run (`"synthetic": true`); this table is the review artifact. Each row is a call made where a requirement was open or silent. Columns: ID, story, open question, decision, reason, reversible, human to confirm.

| ID | Story | Open question | Decision | Reason | Reversible? | Human to confirm |
|---|---|---|---|---|---|---|
| D-E6-01 | US-605, US-609 | ROQ-07: may an unchecked machine translation reach the floor? | The server has no translator and none is added. A station language with no stored text (or a NULL field in a stored row) shows a copy of the English; the prototype's simulated translations in the seed are machine text too. Both print labelled "(<Language>, machine translation)". Only text a person wrote or corrected (`guide_question_text.corrected = 1`, column added by migration `E6_01`) prints "(<Language>, corrected translation)". Whether unchecked machine text may be printed at all stays open: the paper says what it is. A real machine-translation service is out of scope: it would send guide text outside the data centre (NFR-02; PIP-17, PIP-18). | Saga's minimum is the language named on the sheet (SAG-36); NFR-02 forbids an outbound service. | Y (swap `translationOf`, add a translator behind it) | Saga, Halvard |
| D-E6-02 | US-609 | ROQ-07, EX-05 ("Translation to come.") | No sheet language is ever blank. "Translation to come." stays only as the placeholder of an empty translation field in the answer form. The US-609 scenario "Translation missing" is therefore met by D-E6-01 (a copy of the English labelled machine translation), as the prototype's `autoTr` already does for every answered question. | The two prototype behaviours (copy vs "to come") cannot both hold; the copy is what the prototype ships and what the brief asks for. | Y | Saga |
| D-E6-03 | US-608 | ROQ-14, SG-05: who writes the English when a question is recorded only in Polish or Ukrainian? | Refused: 400 "Write the question in English too." until an English wording is supplied. A wording in another station language may be added next to the English and is stored as that language's question text (marked corrected). Nothing is stored or counted on a refusal. | INV-06 (English is the source of every sheet) wins; storing the Polish as the English is the prototype's defect (SG-05); the server cannot translate (D-E6-01). | Y | Team, Saga |
| D-E6-04 | US-604 | ROQ-13: names and bare names | One pure function `refuses(text)` in `guide-ask`: the shift and time patterns of US-503 (h:mm or h.mm; night, evening, morning, day, early or late + shift; on the/my/this/that shift; yesterday, tonight, this morning; case ignored) plus newcomer, new elf, veteran or elf followed by a capitalised word (case sensitive). Same behaviour as the notes check, implemented separately (epics do not import each other). Applied to the question in every language, the answer, a translation of the answer and every review-talk field. One message everywhere: "Remove the name, shift or time: the guide must not point at anyone." Known gaps kept on purpose: a bare name ("Ask Halvard") passes (EX-09); a version such as "2.10" is refused. | "Same behaviour" keeps the two checks comparable; a stronger name detector is a separate decision. | Y | Eira |
| D-E6-05 | US-610 | ROQ-15: scheduling consultation | The January talk is stored only: three texts per station and season, a new save replaces the old one. No scheduling, reminder, roster link or veteran name. | Scheduling off-season time triggers consultation (EIR-37); out of scope for this build. | Y | Eira, Bram |
| D-E6-06 | US-603 | ROQ-28: what may a guide answer contain? | The fixed sentence "A veteran shows this at the station. Call them." is the only hazard handling. Its Polish and Ukrainian wording is the prototype's. The system never classifies a topic as hazardous and never blocks free text; the button is how the responsible marks what must be shown by hand. With `hands: true` the server ignores any typed answer. | US-603 leaves "which topics are hazardous" out of scope (MIR-20, HAL-52). | Y | Halvard, Mira |
| D-E6-07 | US-602 | SG-03, ROQ-01 | The checking role defaults to the station's responsible role, else "shift lead" (never "setup technician", which names the board changer, ACT-01). The choices are the `responsible` roles; a role, never a name. The read-back tick is a request flag and is not stored. | SG-03; INV-01. | Y | Team, Bram |
| D-E6-08 | US-602, US-609 | none | `checked_at` and `printed_at` are UTC dates from `ctx.today()`; `station.sheet_printed_at` is the ISO time of the print; the footer shows "Printed YYYY-MM-DD HH:MM" in UTC. Reprinting a printed sheet sets `printed_at` again. | One time convention (D-P09). | Y | Team |
| D-E6-09 | US-606 | none | Search is server-side. Every typed word must be contained in the English question, English answer or any stored question or answer text in any language (also a language the station no longer lists), case ignored with Unicode folding (done in JS, not SQL LIKE). An empty search lists everything. The search text is not stored. | FR-GUIDE-02; INV-02. | Y | Team |
| D-E6-10 | US-607, US-608 | BR-16 | Asks are `guide_ask_count` rows by hall and month (`ctx.month()`, UTC): a new question adds 1 to `new`, "Already in the binder" adds 1 to `repeat` (printed questions only; each press counts). No per-station, per-day or per-person row. The counts can be read only through `GET /api/guide/ask-counts` (PERM-04, santa); E7 may read the table. | INV-02, INV-03; the report is Santa's (PERM-04). | Y | Eira |
| D-E6-11 | US-609 | WF-03, ROQ-07 | Printing is a preview (`GET .../guide/print`, no side effect) and a print (`POST`) that sets the questions to printed, `printed_at` and `station.sheet_printed_at` in one transaction. The contents page lists every question that is printed after the print. The page calls `window.print()` only after the POST succeeded. A refused print changes nothing. | A reload must not reprint; the transaction keeps state and station time consistent. | Y | Team |
| D-E6-12 | US-602, US-611 | EX-12 | Saving an answer to a printed question sets it back to closed and answers `reprintWarning: true`; `printed_at` stays until it is printed again (the old sheet is still in the binder). Machine texts of the old English are dropped (the copy of the new English shows); corrected texts stay and the form says "If you change the English, check this again." | Matches the prototype; stale machine text next to a new English answer would mislead. | Y | Saga |
| D-E6-13 | US-601 | none | The English question is fixed once recorded (the answer form edits answers and their translations only). To change a question: remove it in the January review and record it again. | US-602 to US-605 describe answer editing only. | Y | Team |
| D-E6-14 | US-611 | WF-03 | The review lists every question of the station; open questions have only "Remove" (WF-03 lets an open question be removed). "Confirmed" on an open question is refused (409). "Remove" is enforced twice: the UI offers "Remove for good" and the API refuses `DELETE` without `?confirm=yes`. | Otherwise a mistaken open question could never be removed. | Y | Team |
| D-E6-15 | US-610 | BR-17 | Season = year of today, minus 1 when the month is below `config.season_start_month` (9). | BR-17. | Y | Team |
| D-E6-16 | all | PERM-02, SG-02, ROQ-01 | Reads are PERM-01, writes PERM-02, the ask counts PERM-04. By D-P04 that is santa and halls administrator (all halls), hall and station responsible (own hall via `x-hall`); board changer and anyone get 403 `{"error":"Forbidden"}`. A hall's scope is checked from the station's hall (`:stationId` is not checked by the harness). The station responsible has no separate role in this build (SG-02). | D-P04. | Y | Team, Bram |
| D-E6-17 | US-605, US-608 | none | Forms show one block per station language (stacked) instead of the prototype's language tabs inside the forms; the binder list keeps a language tab. | Fewer hidden states, easier on 375 px and to test. | Y | Team |
| D-E6-18 | all | CROSS-EPIC | Two UI routes beyond the three agreed: `#/stations/:stationId/guide/new` (new-question page; the form is also embedded in the binder page) and `#/stations/:stationId/guide/questions/:questionId` (answer form). Both lie under the E6 prefix; all API paths stay under `/api/stations/:stationId/guide...` and `/api/guide/...`. | Keeps one page module per slice without two slices fighting for one route. | Y | Team |
| D-E6-19 | all | platform | Migration `E6_01_guide_translation_flag.sql` adds `guide_question_text.corrected` (default 0, so seeded rows stay machine text). No seed rows are added: platform test `[P-2]` pins 26 guide questions. Platform test `[P-1]` asserts that the migration list is exactly `['001_core.sql']`, so it fails as soon as any epic adds a migration; the platform owner must relax it (not edited here). | Locked platform files. | Y | Platform owner |
| D-E6-20 | slicing | none | Five slices: `guide-ask` (US-601, US-604, US-608), `guide-answer` (US-602, US-603, US-605), `guide-binder` (US-606, US-607), `guide-print` (US-609), `guide-review` (US-610, US-611). Two slices carry three stories because the answer form and the new-question form are single screens and the shell cannot let a second slice extend an existing page; `guide-binder` composes the new-question panel built by `guide-ask`. | Splitting further would put two page modules on one route. | Y | Team |
| D-E6-21 | US-605 | ROQ-07: who may correct a translation | Any role that has PERM-02 for the hall. No translator role exists (ACT-11); a corrected text is marked, not attributed to anyone. | INV-01, INV-02. | Y | Saga |
| D-E6-22 | US-605 | none | `guide_question_text.corrected` is per row: a row is "corrected" when a person wrote or corrected any text in it; a fixed hands-on text (D-E6-06) is machine text. A hand text equal to the English, or blank, is not stored. | One label per language block on the sheet, as the prototype. | Y | Saga |
<!-- END E6 -->



<!-- BEGIN E7 -->
## E7 decisions (D-E7-##)
_(none yet)_
<!-- END E7 -->



<!-- BEGIN E8 -->
## E8 decisions (D-E8-##)
_(none yet)_
<!-- END E8 -->
