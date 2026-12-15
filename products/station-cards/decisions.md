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

Contract-author decisions for E4 (work queues and notifications), simulated Gate A/B for this run. Nothing here is approved by a human. Slices: `queues-lists` (US-401, US-402 Cards tab) and `queues-notice` (US-403). E4 adds no migration and no seed: queues and notices are derived from `card.status` and `change_request` (BR-01, BR-03), so nothing is stored about who looked (INV-02, NFR-03).

| ID | Story | Open question (ROQ/SG) | Decision | Reason | Reversible? | Human to confirm |
|---|---|---|---|---|---|---|
| D-E4-01 | US-403 | ROQ-11 (how is the station responsible told?) | The notice is an in-app panel at the top of the Cards queue page (`#/cards-queue`), "Requests waiting at stations". It is a stateless list of the **open** requests in the actor's scope (BR-03: open while any flagged card is not `current`), newest first. No e-mail, SMS, push, printout or floor channel. | NFR-01 (nothing on the floor), NFR-02 (no outbound flow, no mail system), `PIP-08`/`PIP-15` (seasonal mailboxes unknown). An office page already exists and needs no IT work. The notice disappears by itself when the request closes (derived), so there is nothing to clear. | Y (a mail channel can be added later behind IT's mailbox answer) | Team, Pip |
| D-E4-02 | US-403 | ROQ-11, INV-02, NFR-03 | The notice keeps **no read state**: no "new since you last looked", no unread count, no dismiss or mark-read control, no `notified_at`/`seen` column, no table. Two reads give the same answer for any reader. The panel says so in one line. | A "since you last looked" marker needs a per-user read log, which INV-02 and NFR-03 forbid (`EIR-18`). "Recent" therefore means "open now", not "unseen". | N (privacy invariant) | Eira |
| D-E4-03 | US-403 | "their station" (ROQ-01, SG-02) | The station responsible is the hall-limited role (D-P04: station responsible = halls administrator limited to one hall), so "your stations" = every station of the actor's hall. Halls administrator and Santa see all halls (PERM-01). A request is shown for the station it was filed at; a station with no responsible role still shows its requests, with "not assigned". | The platform has no station-level identity (no sign-in, ROQ-21); `responsible` is a role string per station, not a login. Narrowing to one station needs ROQ-01 answered. | Y | Bram, Pip |
| D-E4-04 | US-403 | ROQ-04 (does Quality take part?) | Quality is **not** notified. There is no Quality role in the permission matrix and E4 adds no channel for it. Recorded as out of scope, as the epic file says. | Nobody told Quality that cards are theirs (`TOV-01` to `TOV-03`, leading questions); adding a recipient would be a new permission and a new data flow. | Y | Tove |
| D-E4-05 | US-403 | Acceptance criteria "TBC" | Acceptance criteria are written as the four cases of slice `queues-notice` (AC-4031 to AC-4034): rows and order, hall scope and empty text, statelessness (no read state, identical on repeat), forbidden roles and no extra fields. | The story could not be tested without them; they follow D-E4-01 to D-E4-04. | Y | Team |
| D-E4-06 | US-403 | content of a notice | Each notice row carries: request code `R-<id>`, `hall › station`, board `code · name`, the reason text as filed, the filing **date** (`YYYY-MM-DD`, no time of day), "n card(s) stopped" (cards of that board at that station that are not `current` and not retired), the station's responsible role or "not assigned", and a link to `#/stations/<stationId>/cards` (E2's route). No filer, no reader, no link to `#/requests`. | E3 stores no filer (ENT-09), so none can be shown. `#/requests` is PERM-03 (Santa and board changer only), halls administrators and hall responsibles cannot open it, so a link there would dead-end. | Y | Team |
| D-E4-07 | US-401 | row order | Rows are ordered by hall id, station id, card code. Both lists, same order. | Deterministic for tests and stable on screen; the prototype used insertion order. The source gives no ordering rule. | Y | Bram |
| D-E4-08 | US-401 | which cards count | A card is in a queue when `card.retired = 0` and `status` is `needs_update` (list 1) or `needs_replacement` (list 2). Station, hall and board retirement do not hide a card; only the card's own `retired` flag does. | Same rule as the bells (`station_tile.bell`, BR-06), so the nav count, the bells and the lists always agree; D-P08 says lists filter retired rows. | Y | Team |
| D-E4-09 | US-401 | wording | Headings keep the prototype's text: "1. Update the digital card: a STOP card hangs (n)" and "2. Print the paper card and hang it in place of the STOP card (n)"; page title "Cards waiting for action"; table columns Card, Board, Where, Responsible, Revision; empty texts exactly "Every digital card matches its board." and "No paper card is waiting to be replaced."; a missing responsible shows "not assigned". The card cell reads `K-021 · Fit the terminal` and links to `#/cards/K-021` (E2's route, CROSS-EPIC). | Prototype wording is the stakeholder-seen text (FR-Q-01); the story quotes the empty texts and "not assigned". | Y | Bram |
| D-E4-10 | US-401, US-402 | who may open the queue (PERM-01, PERM-06) | Santa, halls administrator: all halls. Hall responsible and station responsible: only their own hall's rows, counts and requests; the server filters with `ctx.hallScope`, a `hall` query parameter is ignored. Board changer and `anyone`: 403 `{"error":"Forbidden"}` on every `/api/queues/*` route; in the UI the nav entry is absent and the page redirects to the role's landing page (PERM-06). | PERM-01 and D-P04. Hall scoping is enforced in the handler, not only hidden. | Y | Team |
| D-E4-11 | US-402 | zero hidden | `GET /api/queues/cards-count` returns `{ "count": n }` including `0` (honest API). The page module exports `navCount` that returns `null` when `n` is 0, so the nav reads "Cards" and not "Cards (0)". `nav.badgeApi` is **not** used. | The platform shell prints "(0)" for a badge that returns 0 (it only hides `null`/`undefined`); the story requires no count at 0. Workaround inside E4's own file, no platform edit. | Y | Platform owner |
| D-E4-12 | US-402 | Requests tab (E3) | E4 proves only the Cards tab: "Cards (6)" at seed and no count at 0. The Requests tab "Requests (4)" is E3's (`GET /api/requests/open-count`); the combined check is the final integration suite (CROSS-EPIC). | One page cannot own both counts without a shared route. | Y | Team |
| D-E4-13 | US-402 | count definition | `cards-count` = cards in scope that are not `current` and not retired (= rows of list 1 plus list 2). Nav order 20 (Halls 10, Cards 20, Requests 30, Report 40 by convention). | BR-06, FR-Q-02. | Y | Team |
| D-E4-14 | all | Value table `TBC` (SG-01, ROQ-25) | No baseline or target is invented. The measure is the "Cards (n)" count; baseline `UNKNOWN — needs a first real count`, target `UNKNOWN — needs a human owner`, timeframe `UNKNOWN`. The demo seed's 6 not-current cards are fixture data, not evidence. | Evidence rule 5; there is no count of stale cards (`HAL-17`, `HAL-39`). | Y | Team |
| D-E4-15 | all | NFR-06 / ROQ-27 / SG-06 | Both queues sit inside `scroll()` so they scroll inside their panel at 375 px; no page-level horizontal overflow. This does not decide whether the freeze sign-off is needed. | NFR-06; platform P-U10 already proves the pattern. | Y | Pip |
| D-E4-16 | US-401 | dependency on US-302 (E3) | E4's tests do not create requests through E3. They rely on the seed (6 cards not current: K-021, K-116, K-137, K-138, K-139 need update, K-015 needs replacement; open requests R-1, R-2, R-3, R-5; R-4 closed) and on in-process unit tests that change `card`/`station` rows in a private in-memory database. Empty and "not assigned" states are proven there and with a hall that has no rows (Woodcraft), not through E2/E3 APIs. | CROSS-EPIC test-data rule: never import another epic's code; E4 may not edit the shared seed (it would change other epics' counts). | Y | Team |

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
