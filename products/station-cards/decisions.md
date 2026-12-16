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

Contract author for E1 (stories US-101..US-105), 15 December 2026. Nothing here is approved; every row is a call made so the slices could be written without a person to ask. Privacy invariants INV-01..INV-07 won every time. Column "Human to confirm" names who should confirm or overturn.

| ID | Story | Open question (ROQ/SG) | Decision | Reason | Reversible? | Human to confirm |
|---|---|---|---|---|---|---|
| D-E1-01 | US-104 | ROQ-06 may worker languages be stored | **Confirmed as D-P05:** a station's languages are set on the station (`station_language_setting`), never derived from workers. US-104 becomes "Set a station's reading languages" (slice `register-stations`). There is NO workers page, NO workers endpoint and no worker rows are created, edited or listed by E1; the reserved `workers` UI section stays unused. Tiles and the station page show only the anonymous headcount (`station_tile.workers`, retired rows excluded) and say so in words. | Saga and Eira object to anything that records which elf reads which language (SAG-36, EIR-11, EIR-23); a headcount needs no name or language. The original US-104 AC (rows with code, years, language) is therefore dropped, not built. | Y | Saga, Eira, Works Council |
| D-E1-02 | US-104 | EX-06, BR-09 | Language rules: English is always included and cannot be added or removed (400 `English is always included`); the choosable set is every language in `language` except `en`; duplicates are dropped; an empty set is valid and means English only (EX-06); an unknown code is 400 `Unknown language: <code>`. Saving never deletes card or guide translations (E2/E6 keep their rows; they only choose which languages to show). The seed's languages stay as extracted from the prototype. | Matches the `station_language` view (English plus settings) and keeps the change reversible: un-ticking a language loses no text. | Y | Product owner, E2 and E6 authors |
| D-E1-03 | US-104, US-105 | ROQ-05 who administers | The **halls administrator and Santa** administer: every `/api/admin/*` route and `PUT /api/stations/:stationId/languages` is declared `PERM-02` (so the harness blocks `board-changer` and `anyone`) AND the handler refuses every role other than `santa` and `halls-admin` with 403 `{"error":"Forbidden"}`. Hall responsible and station responsible are read-only in E1 (they open the register and station pages, no forms). The `admin` page section and the nav entry "Admin" are already limited to the same two roles by `pagesFor`. | Pip: "I already am, more or less" (PIP-25) and the story names the halls administrator; nobody else volunteered (HAL-45, BRA-30, SAG-43). The handler check is stricter than PERM-02 because the matrix gives PERM-02 to hall and station responsible for editing cards, not for editing the register. | Y | Pip, Bram, IT |
| D-E1-04 | US-102 | SG-04 may the open-notes count be shown wider than the station's responsible role | The count (a number only, never text, month or card) is shown on the tile and station page to **every role that may read the hall** (santa, halls-admin, hall and station responsible of that hall); the link `link-station-notes` appears only when the count is above 0. `anyone` and `board-changer` have no access to the register at all. The note text stays E5's and is for the station's responsible role only (FR-NM-04). | A count alone identifies no author, shift or time (INV-02) and the prototype tile shows it; hiding it from the hall responsible would hide where work waits. | Y | Eira |
| D-E1-05 | US-102 | none (wording) | "Guide sheet count" on a tile = number of guide questions of the station in state `printed` (one printed Q&A = one sheet in the binder), as the prototype's "Station guide: N sheets". `open questions` = `station_tile.yellow_bell`. AI INTERPRETATION; E6 may redefine what a sheet is and then change this one query. | The only prototype definition available. | Y | E6 author, Santa |
| D-E1-06 | US-101, US-102 | SG-02 station responsible is not a role of its own | Station responsible is treated like the hall responsible (D-P04): own hall only. `GET /api/halls` is filtered by `ctx.hallScope`, so a hall-limited role sees one tile; `#/halls/<other hall>` is refused (API 403, shell redirects to the landing `#/halls/<own hall>`). Security cases assert this for both roles. | Platform decision D-P04; the harness already checks `:hallId`. | Y | Bram |
| D-E1-07 | US-103 | none | E1 proves the missing-role gap where E1 owns the place: the station tile (also AC of US-102) and the station page, with the exact text `No responsible assigned` in the warning style (class `vacant`, colour #8a5a00) and `responsible: null` in the API. The other three places of the US-103 table (Cards queue row "not assigned", notes page "No responsible assigned. Nobody reads these notes.", report counts "open requests with no role") belong to E4, E5 and E7; they read `station.responsible_id IS NULL` and are checked in the final integration suite. Requests still flag the cards of a station without a role (EX-04, trigger). | The cross-epic table says each epic owns its route; E1 must not test pages it does not build. | Y | Integration reviewer |
| D-E1-08 | US-105 | split proposed by the story (a) halls and stations (b) boards (c) roles (d) workers | Split into two slices: `register-catalogue` = (b) boards + (c) responsible roles, `register-admin` = (a) halls + stations. (d) workers is dropped (D-E1-01). Case ids AC-1051..AC-1055 and AC-1056..AC-1059 share story number 105. | INVEST "not small"; roles and boards are leaves that the station form needs, so they are built first. | Y | Product owner |
| D-E1-09 | US-105 | retire rule for a station (and board, hall) that still has non-retired cards | **Refuse**, with a clear message, HTTP 409 and nothing changed: station with n cards `This station still has n cards. Retire or move them first.` (singular `1 card ... it`); board with cards `This board still has n cards. Retire or move them first.`; hall with stations `This hall still has n stations. Retire them first.`. Cards are never retired or moved by E1 (E2 owns cards); the admin retires or moves them first. Retired rows leave the register lists and `GET /api/stations/:id` (404) but stay in the admin lists; workers, cards, notes and history are untouched. | The simplest and safest rule: nothing disappears with live work attached (D-P08, US-210 history). Auto-moving or auto-retiring cards would hide work from the floor (INV-07). | Y | Product owner, hall responsibles |
| D-E1-10 | US-105 | roles: retire or delete | A responsible role has no `retired` column (D-P08 lists none) and E1 adds NO migration (platform test `[P-1]` pins `schema_migrations` to exactly `001_core.sql`, so any epic migration would fail it). A role is therefore **deleted** (204) when no station at all (retired ones included) uses it, otherwise refused with 409 `This role is still assigned to n stations. Assign them another role first.`. Role text rules (INV-01): 2-60 characters, letters, spaces and hyphens only, unique ignoring case; `A role is a job title, not a person: use letters, spaces and hyphens only`. The system cannot tell a name from a title ("Anna Kowalska" passes), so the screen also says `A role is a job title, like setup technician. Never a person's name.` | No migration keeps the platform suite green; deleting an unused lookup value loses no history (`card_history` and guide rows hold no role id; `checked_by_role` is plain text). | Y | Platform owner (P-1), Eira |
| D-E1-11 | US-105 | restore | `PUT ... {"retired":false}` restores a board, hall or station (`retired:true` is refused: `Use DELETE to retire`). Restoring a station of a retired hall is 409 `Restore its hall first.`. DELETE of an already retired row is a 200 no-op. | Names are unique across retired rows too (D-E1-13), so without restore a retired name could never be reused. | Y | Product owner |
| D-E1-12 | US-105 | may a station move to another hall | No. `hallId` is unknown on PUT (400 `Unknown field: hallId`); to change halls retire the station (after its cards) and add a new one. | Cards, requests, notes and guide rows hang on the station; a move would silently change hall-month counts (INV-03) and the hall scope of old rows. | Y | Product owner |
| D-E1-13 | US-105 | input rules | Names (hall, station, board, role) are trimmed, 1-60 characters, no control characters; hall name unique, board code unique (`^[A-Z]{2,4}-[0-9]{2,3}$`), station name unique per hall, all checked across retired rows too (409). Hall icon is one of the six shipped icons or none (no upload). Any JSON key that is not documented is refused (400 `Unknown field: <key>`), so no author, time or name field can be smuggled in. Admin writes store no actor and no time; responses carry exactly the documented keys. Text is always rendered as text (no HTML). | INV-01, INV-02 spirit, NFR-03; strict bodies make the privacy security cases testable. | Y | Eira |
| D-E1-14 | US-101, US-102 | SG-06 / ROQ-27 375 px | The register pages (halls, hall, station, admin) are built to work from 375 px wide (grid with `minmax(min(16rem,100%),1fr)`, tables inside `scroll()`); `register-halls` asserts no horizontal overflow at 375 px. This does not settle the 1 December freeze sign-off (Pip). | NFR-06; cheap to meet now. | Y | Pip |
| D-E1-15 | all | SG-01 no baseline or target | No measure is built into E1. Story metric fields read `UNKNOWN`; the epic's candidate measure (stations with a responsible role, per hall) is E7's report column (FR-RPT-01), fed by the same `station.responsible_id`. | Rule: never invent baselines. | Y | Team |
| D-E1-16 | US-101 | BR-07, BR-08 bell meaning | Bells come from the existing views unchanged and show only above 0: hall red = `hall_tile.bell` (open change requests with a flagged, non-current card in the hall, counted once per request), hall yellow = open guide questions; station red = cards not current, station yellow = open questions. | Platform views already implement BR-06..BR-08; one source of truth. | Y | Santa |
| D-E1-17 | all | landing and nav | Halls nav entry order 10 for every role that has PERM-01; Admin nav order 90 for santa and halls-admin only. Hall-limited roles land on `#/halls/<hall>` (platform) and see their hall page as the register; `#/halls` shows only their tile. Page ids are `halls` (covers `#/halls` and `#/halls/:hallId`), `station`, `admin`, `admin-catalogue`. | One page module per slice (CONTRACT-AUTHORING); routes follow CROSS-EPIC. | Y | none |

**Platform gaps found (not edited, for the platform owner).** (1) `tests/platform.unit.test.mjs` `[P-1]` asserts the applied migrations are exactly `['001_core.sql']`, which fails as soon as any epic adds `migrations/E<n>_*.sql` (E1 avoided a migration for this reason, D-E1-10); it should check `includes('001_core.sql')` and ordering only. (2) `x-hall` for a hall-limited role whose hall is retired later still passes `can()`; E1 relies on lists filtering `retired = 0`.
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
