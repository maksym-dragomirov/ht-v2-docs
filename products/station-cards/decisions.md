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

Nobody was available to ask: every row is a call made from the whole project (INV-01..07 win; the simpler, safer, more reversible choice; the prototype's behaviour when no stakeholder condition contradicts it). Slices: `requests-list`, `requests-new`, `requests-detail`, `requests-confirm` (see `epics/E3/README.md`).

| ID | Story | Open question | Decision | Reason | Reversible | Human to confirm |
|---|---|---|---|---|---|---|
| D-E3-01 | US-307 | ROQ-09, EX-02: a request hits cards already under an open request | **Allowed, with a defined outcome.** The platform trigger flags every card of the board at the station `needs_update` again, so a card waiting for paper (`needs_replacement`) goes back to `needs_update` and a `current` card is stopped. The save response says which cards were pushed back (`pushedBack`), the new request lists the older open ones in `alsoUnder` (and each of them lists the new one), and the list, detail page and the "filed" banner say so in words. A request that was already completed (all its cards `current` once) and is flagged again shows `reopenedBy: ["R-n"]` instead of `alsoUnder`. Each request closes when its cards are `current`; both close together at the last confirmation. | Refusing would leave the second board change unrecorded and the paper card believed correct (INV-07: no paper may hang that is known not to match its board). Allowing is what the prototype does; naming the overlap fixes the "misleading progress" complaint without any new data. | Y (a refusal can be added to `POST /api/requests` later) | Halvard, Team |
| D-E3-02 | US-308, US-301 | ROQ-01, ROQ-02, SG-02, SG-07: who files, who confirms | Filer = the `board-changer` role (and `santa`), PERM-03. Confirmer = any role holding PERM-02 (santa, halls administrator, hall and station responsible of their own hall); `station-responsible` is the hall-scoped role of D-P04. **No filer and no confirmer is stored or returned** (no column exists; the API never reads the actor's identity beyond the role check): INV-01, EIR-31/33. Nothing tells the tool that a board changed (SG-07); every flow starts with a person filing. | The matrix is the platform's (D-P04); storing a name would collide with INV-01 and Eira's conditions; Pip's "named person behind the role" (PIP-30) is not built. | Y | Bram, Mrs. Claus, Eira, Pip |
| D-E3-03 | US-303 | ROQ-03, ROQ-18: STOP card at every station, at every position | Every request needs the single tick "a STOP card hangs in place of the old card at every position", for every station; no safety flag, no workplace entity. The server refuses a save without `stopCardTicked: true`; the UI also hides "Board replaced" until the tick (UI aid only). Confirming the new paper uses the same wording ("every position"). | The prototype and the team's choice of 15 December; no list of safety stations exists and nobody can keep one (BRA-44/45). The simplest rule that keeps an empty hook from being a surprise. | Y | Halvard, Tove, Bram |
| D-E3-04 | US-302 | ROQ-08, BR-02, EX-01 | One request = one board at one station. Cards of the same board at other stations stay `current`, with no warning (as the prototype). | The prototype's current rule at a team member's request; nobody can count the stations a revision touches (HAL-17). | Y | Team |
| D-E3-05 | US-306 | ROQ-20, SG-11, EX-03: withdraw a request filed by mistake | **No withdraw in this build**: no endpoint, no button, no status. A request filed in error is cleared only by updating and confirming each card (E2, E3 confirm). The detail page states this in one line. | No requirement exists; withdrawing would also have to restore card statuses and rewrite append-only history. | Y | Team |
| D-E3-06 | US-305 | SG-08: step 1 "STOP cards up" is always complete | Kept as the first step because it tells the floor the sequence, but rendered as **informational**: no count, class `step-info`, `data-done` absent. Steps 2 and 3 carry the counts (BR-12). | The prototype shows it; removing it changes the three-step language people were shown. Rendering it as info stops it from reading as progress. | Y | Team |
| D-E3-07 | US-306, US-305 | BR-03, BR-13: what is a request's state and when did it close | State is derived, never stored: `open` while any card it flagged is not `current` (same rule as `hall_tile`'s red bell). A request's cards are the cards the trigger flagged when it was saved (the `needs_update` history rows that cite it), not "all cards that match today". View `request_closure` (migration `E3_01_request_views.sql`) gives per request: counts, `is_open`, `first_closed_at` (when its last card first went `current` after the flag) and `days_to_replace` (unrounded). `first_closed_at` is permanent: a later request on the same cards makes `is_open` 1 again but keeps the days. The API shows `closedAt`/`daysToReplace` only while the state is `closed`, days rounded to 1 decimal. Known approximation: if a second request reopens cards before the first closed, the first's days are measured to the last card's first confirmation. | A stored flag would drift from the card statuses; the history rows already carry the link; E7 can read the same view or recompute. | Y | Team (E7 owner) |
| D-E3-08 | US-301 | cascading selects | Three options endpoints, all PERM-03: `GET /api/request-options/halls`, `.../stations?hallId=`, `.../boards?stationId=`. Boards come with `cardCount` and a ready label `EL-05 · Sensor board (3 cards)`; only boards with at least one non-retired card at the station. Retired halls, stations, boards and cards never appear. | Smaller payloads and the server, not the browser, decides what is selectable. | Y | - |
| D-E3-09 | all | pages and routes | E3 owns `#/requests` (list, nav "Requests (n)"), `#/requests/new` (the form; the prototype's form sits above the list, here a button leads to it and a save returns to the list with a "filed" banner), `#/requests/:id` (one request with its cards and history), `#/requests/:id/confirm` (confirm the paper of one request's cards, fed by `GET /api/requests/:id/paper`; section `cards`, perm PERM-02, so hall-scoped responsibles may open it). E2's card page stays the primary place for the confirm control; it calls the same endpoint. | Four slices need four modules that each own a distinct route; the list stays the board changer's landing page. | Y | - |
| D-E3-10 | US-304, US-303 | validation | Shape checks first, in this order (no database): unexpected field -> `Unexpected field.`; hall -> `Choose a hall.`; station -> `Choose a station.`; board -> `Choose a board.`; reason shorter than 5 characters after trimming (or not a string) -> `Describe what changed (a few words at least).`; longer than 500 -> `Describe what changed in 500 characters or fewer.`; tick not the boolean `true` -> `Tick that a STOP card hangs in place of the old card at every position.`. Then database checks: hall missing or retired -> `Choose a hall.`; station missing, retired or not in that hall -> `Choose a station.`; board missing or retired -> `Choose a board.`; no non-retired card of the board at the station -> `This station has no cards for this board.`. 400 each, nothing saved. Ids may arrive as integers or digit strings. | Prototype texts and checks; unknown fields refused so nothing about a person can ride along (INV-01); the tick is checked before the database so a request without it never costs a lookup. | Y | - |
| D-E3-11 | US-308, US-309 | confirm endpoint | `POST /api/cards/:code/confirm` (PERM-02, hall checked in the handler), body `{stopCardDown: true}`. Unknown or retired card 404 `Card not found`; out-of-hall 403; `needs_update` 409 `update the digital card before confirming the paper replacement`; `current` 409 `Only a card waiting for its paper replacement can be confirmed.`; then tick missing or not `true` 400 `Tick that the STOP card is taken down at every position and the new card hangs.`; else 200 `{status:'current', code, revision, closedRequests:[...]}`. The handler only runs `UPDATE card SET status = 'current'`; the trigger writes the history row. | The status is checked before the tick so the trigger's message is never hidden behind a missing tick. | Y | - |
| D-E3-12 | US-308 | confirm time (D-P09) | The history row of a confirmation is written by trigger `log_replacement`, which takes the time from `config._test_clock` or SQLite `now`, not from `ctx.now()`. Equivalent in practice and under the test clock; recorded as a platform limit. Request times (`created_at`) come from `ctx.iso()`. | History is append-only and trigger-written (D-P10); handlers must not write it. | N | Platform owner |
| D-E3-13 | US-305 | PERM-03, PERM-06 | The board changer sees card codes as plain text; every other role that can open the list (santa) sees links `#/cards/<code>`. The decision is by role in the page, not by asking the router, so it holds before E2's pages exist. Hall-scoped roles and the halls administrator cannot open `#/requests` or call PERM-03 routes (they see requests as the hall's red bell). | Matrix D-P04; cross-epic agreement. | Y | Bram, Eira |
| D-E3-14 | US-305 | nav badge | `GET /api/requests/open-count` -> `{count}`: requests with `is_open = 1`, all halls. Nav "Requests (n)". Equals the sum of the halls' red bells when no request spans halls (a request is one station, so always). | Same rule as `hall_tile`. | Y | - |
| D-E3-15 | all | ROQ-24, night shift; ROQ-25 target | Out of scope: no night view, no target for days to replace. The list shows days only for closed requests; targets are UNKNOWN (ROQ-25) and not computed or compared. | The epic scopes them out. | Y | Halvard, Team |
| D-E3-16 | all | free text and INV-01 | The reason is free text (5-500 characters) and is shown to the board changer and Santa only. The server cannot know whether a person is named in it; the form's help text says to describe the board change, not a person. Nothing else is stored with a request. | A filter on names would be guesswork; the privacy line is structural (no filer column) plus the hint. | Y | Eira |
| D-E3-17 | platform | P-1 test | `tests/platform.unit.test.mjs` `[P-1]` asserts the migration list is exactly `['001_core.sql']`, so it fails as soon as any epic adds a migration (every epic that does so hits it). Not edited here (locked). The platform owner should relax it to "starts with 001_core.sql". | Raised, not worked around. | Y | Platform owner |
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
_(none yet)_
<!-- END E7 -->



<!-- BEGIN E8 -->
## E8 decisions (D-E8-##)
_(none yet)_
<!-- END E8 -->
