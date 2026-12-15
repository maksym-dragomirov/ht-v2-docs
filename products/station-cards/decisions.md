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
_(none yet)_
<!-- END E7 -->



<!-- BEGIN E8 -->
## E8 decisions (D-E8-##)
_(none yet)_
<!-- END E8 -->
