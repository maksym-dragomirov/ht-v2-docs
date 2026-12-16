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

Nothing here is approved: each row is a call the contract author made so the six E2 slices can be built without asking anyone. Columns: ID, story, open question, decision, reason, reversible, human to confirm. Slice names are `cards-list`, `cards-status`, `cards-history`, `cards-edit`, `cards-print`, `cards-lifecycle` (see `epics/E2/README.md`).

| ID | Story | Open question | Decision | Reason | Reversible | Human to confirm |
|---|---|---|---|---|---|---|
| D-E2-01 | US-201..212 | ROQ-01, SG-02: who updates and confirms a station's cards; is a person kept behind the role? | "Station responsible" is not a separate permission: it is the platform's PERM-01 (read) and PERM-02 (write) holders: santa and halls administrator (every hall), hall responsible and station responsible (own hall, `x-hall`). Reads, the history, revisions and printing are PERM-01; saving, creating and retiring are PERM-02. No name, author, shift or time of whoever edited, printed, created or retired is stored or returned, and every write endpoint refuses fields it does not name (400 `Unknown field: <name>.`). | Platform D-P04 already treats the station responsible as a halls administrator scoped to one hall. INV-01 and EIR-14 beat PIP-30 (a named person behind each role), which stays open. | Y | Bram, Mrs. Claus, Eira, Pip |
| D-E2-02 | US-202 | ROQ-06: which languages does a station offer? | A card's languages are the station's `station_language` view (English plus E1's per-station setting, D-P05), in the fixed order en, pl, uk, fr, then other codes alphabetically. A selected language the station does not offer falls back to English, on screen and in print. E2 never reads `worker.language`. | D-P05: languages are a station setting, not derived from individual workers (SAG-36, EIR-11). EX-07 gives the fallback. | Y | Team, Eira, Saga |
| D-E2-03 | US-202, US-205 | ROQ-07: may an unchecked machine translation reach the floor? | A language with no `card_text` row is shown on screen as a copy of the English, labelled "Machine translation of the English. Not checked by a person." (US-202 AC3). It is NOT printed: `POST /api/cards/:code/print` answers 409 "Printing is not available: this language has no stored translation of the card." and the button is disabled with the same text. English always prints. The edit form never prefills an unstored language with the English copy: it starts empty, so a stored translation is always typed by a person and the save rule (same step count) forces it. | Saga (SAG-36) and Halvard (HAL-58): nobody checks translated safety text today; the prototype printed whatever it showed. Refusing to print is the safer and simpler call; stored text is the only text that can reach paper. Reversal is one condition in `printRefusal`. | Y | Saga, Halvard |
| D-E2-04 | US-205 | ROQ-10: one language per sheet, or all station languages? | One language per sheet: the selected one. No all-languages sheet and no extra line in a second language (Mira's wish, MIR-15, is not built). | It is what the prototype prints and keeps NFR-04 (one card per sheet, at most 15 cm wide) simple. | Y | Halvard, Mira |
| D-E2-05 | US-203 | ROQ-19, EX-08, ST-05: may a card be edited with no request? | Yes. A `current` card can be edited (revision + 1, `needs_replacement`, history row with request NULL). A `needs_replacement` card can be edited again (revision + 1). The platform trigger links a request to the history row only when the card was `needs_update`, so an edit of a `needs_replacement` card also gets request NULL. | The prototype allows it and Halvard fixes cards himself (HAL-34, HAL-63); refusing would force a fake request (EX-03). The cost, a paper replacement with no recorded cause, is what ROQ-19 asks about. | Y | Halvard, Bram |
| D-E2-06 | US-209 | ROQ-23: status of a new card | `needs_replacement` (paper not yet hung), revision 1, no request. The creating handler writes the one history row (revision 1, `needs_replacement`, request NULL, time from `ctx.iso()`) inside the creating transaction: this is the single permitted exception to "handlers do not write `card_history`", because no trigger fires when a card is inserted. | FR-CARD-09 proposes it; a card that has no paper at the hook cannot be `current`. Confirming the first paper still goes through E3's confirm. | Y | Halvard |
| D-E2-07 | US-202 | ROQ-26: should a card carry a board revision marking? | No field. The card shows only its own "Revision n" (code, board, station, revision). Whatever a card says about the board's marking stays inside its step text, as K-014 revision 2 does ("rev D has two dots"). | Halvard contradicts himself (HAL-37 against HAL-47, HAL-64); a free-text step is the reversible choice and needs no schema change. | Y | Halvard |
| D-E2-08 | US-208 | SG-09: how is a sample added, does it print? | The sample is `card.sample_image` (the seed uses the one shared drawing `/static/sample.svg`). A card without one shows the placeholder "No sample picture for this card.". The server returns only paths under `/static/` without `..` (else null). There is no upload, and the sample is never printed. | Nothing in the source adds or prints samples; uploads would need storage and review (privacy: no external images, [P-S6]). | Y | Team |
| D-E2-09 | US-212 | ENT-08: schema for past revisions | No E2 migration and no E2 seed. `card_revision_text` already exists in `001_core.sql` and the seed already stores every seeded revision (K-014 revisions 1 and 2). The edit save inserts one row per station language for the new revision; `card_text` keeps only the languages of the latest save (a language the station no longer offers is dropped from `card_text`, kept in old revisions). The revision page shows every language stored for that revision. | Checked against `001_core.sql` and `seed/001_demo.sql`: nothing more is needed. | Y | Team |
| D-E2-10 | US-203 | (new) two people edit one card | `PUT /api/cards/:code` needs the revision being edited. A different current revision answers 409 "This card changed while you were editing. Reload it and try again." | A silent second bump would force an extra paper replacement. | Y | Team |
| D-E2-11 | US-203, US-204, US-209 | (new) input limits | A step has at most 300 characters, a card at most 30 steps, a title at most 120 characters. Lines are trimmed and blank lines dropped before counting; the stored text may carry CRLF, which is split off when read. | NFR-05 asks for short plain text but sets no number; these limits stop pasted documents and are easy to change. | Y | Halvard |
| D-E2-12 | all | (new) routes beyond the four in CROSS-EPIC.md | Besides `#/stations/:stationId/cards`, `#/cards/:code`, `#/cards/:code/history` and `#/cards/:code/revisions/:rev` E2 adds `#/cards/:code/edit` and `#/stations/:stationId/cards/new`, and two query parameters: `?card=<code>` (selects a card on the station route; a card of another station shows Not found) and `?language=<code>`. All sit inside E2's `/cards` and `/stations/:id/cards` namespaces; E5's `#/cards/:code/note` is untouched. Nav: none (E4 owns the Cards tab). | The agreed list has no edit or create page; query parameters keep US-201 AC3 ("card of another station in the address") testable without a fifth route. | Y | Platform owner |
| D-E2-13 | all | (factory) how slices share one card page | The card page is built by `cards-list` and exposes `export const cardHooks = []` with five slots (`list-actions`, `notice`, `beside`, `actions`, `footer`). Later slices add hooks from their own page module at load time (the shell imports every page module before the first render). Modules that only add hooks export `page` with `route: []` (accepted by the shell and the router; it registers no route). If the platform later requires a route, give those two modules (`cards-status`, `cards-print`) a stub route under `/cards/:code/`. Slice order and `blockedBy` are in the epic README. | A later slice may not edit an earlier slice's file, and two pages may not own one route. | Y | Platform owner |
| D-E2-14 | US-205, US-206 | INV-07, NFR-04 | Print is `POST /api/cards/:code/print` (PERM-01): 409 "Printing is not available: first update the card for the new board." for `needs_update`, and it records and changes nothing. On 200 the page fills one `.print-area` sheet (print time from the server clock, UTC, `YYYY-MM-DD HH:MM`) and calls `window.print()`. The sheet stays visible on screen as a preview. The automated check reads computed sizes in print media (width at most 567 px, title at least 29.3 px, steps at least 21.3 px, border at least 4 px); the real-paper check (US-807) stays a human step. | The stories require a direct call to be refused, which a button state cannot do. Styles go through CSSOM objects because the CSP allows no inline style text and the platform stylesheet is locked. | Y | Halvard (US-807) |
| D-E2-15 | US-209 | (new) retire | Retire is allowed in any status, hides the card everywhere (404 on `GET /api/cards/:code`, gone from lists and bells) and writes no history row (it is not a status change). History and past revisions of a retired card stay readable (`retired: true`). No un-retire in this build. New codes are `K-` + the highest number ever used (retired included) + 1, padded to 3 digits (first new card K-162); the client never sends a code. | US-209 AC2 and D-P08. A retired code is never reused, so old paper cannot be confused with a new card. | Y | Halvard |
| D-E2-16 | US-207 | (cross-epic) confirming the paper | The card page of a `needs_replacement` card renders `confirm-form` (checkbox `field-stop-card-down`, button `confirm-replacement`) and posts to E3's `POST /api/cards/:code/confirm`. Contract assumed from E3: body `{"stopCardDown":true}`; 200 `{"status":"current"}`; 400 "Tick that the STOP card is taken down at every position and the new card hangs."; 400 "update the digital card before confirming the paper replacement" when the card is not `needs_replacement`. The page also refuses an unticked box itself with the first message and sends nothing. E2's tests only check that the form is present or absent by status and never click it (the endpoint is E3's and may be missing on the E2 branch); E3's tests cover the endpoint. The notices omit the prototype's worker headcount. | CROSS-EPIC.md gives the endpoint to E3 and the card page to E2. D-P05: no per-worker data, so no headcount. | Y | E3 contract author |
| D-E2-17 | US-210, US-211 | (new) what the history shows | `GET /api/cards/:code/history` returns rows newest first (`at` then `id` descending) with `at`, `revision`, `status`, a label (the three labels in US-211) and the request (`R-<id>` or null); no actor field exists. The page shows the time as UTC `YYYY-MM-DD HH:MM` and the request as an em dash when empty. Each revision number links to `#/cards/:code/revisions/<n>`. No method of any kind updates or deletes a row (no route; database triggers abort). | INV-01 and FR-HIST-01. | Y | Team |
| D-E2-18 | US-210 | AC3 uses K-021 "through the full flow" | The history order is proven on seeded K-014, whose seeded history has exactly that shape (current, replace paper, "Board changed" with request, current). The final `current` row of a K-021 run needs E3's confirm, which E2 cannot call; that full-flow check belongs to the integration suite after the epics merge. E2's edit slice proves the middle row (K-021 save adds revision 2, `needs_replacement`, request R-2). | Epics may not call each other's endpoints in tests (CROSS-EPIC.md test data rule). | Y | Integration owner |
| D-E2-19 | US-201 | (new) first card and counts | "First card" is the first card of the first board group (cards ordered by id, groups by their first card). A station with no cards shows "This station has no cards yet." and still offers "New card". The page shows `cards-count` (cards of the station, retired excluded). Board options for a new card are every non-retired board of every hall (E1 owns boards). | Prototype behaviour; the board list is shared, not per station. | Y | Team |
| D-E2-20 | US-201..212 | (new) scope of hall-limited roles | None of E2's paths has a `:hallId`, so the harness cannot scope them: each handler finds the card or station first (404 "Card not found" / "Station not found", also for retired ones where the endpoint hides them), then calls `ctx.requireScope` (403 `{"error":"Forbidden"}`). A hall-limited actor can therefore tell a missing card from another hall's card; card codes are printed on paper and are not secret. The UI does not catch a 403 (the shell redirects to the role's landing page). | Keeps the 403 body uniform and the code simple. | Y | Platform owner |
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
_(none yet)_
<!-- END E7 -->



<!-- BEGIN E8 -->
## E8 decisions (D-E8-##)
_(none yet)_
<!-- END E8 -->
