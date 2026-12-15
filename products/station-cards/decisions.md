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

Gate A and Gate B are simulated for this run (`"synthetic": true`); this table is the review artifact. Columns: ID, story, open question, decision, reason, reversible, human to confirm.

| ID | Story | Open question | Decision | Reason | Reversible | Human to confirm |
|---|---|---|---|---|---|---|
| D-E5-01 | US-501 | Where is the form? (prototype: inline on the card page) | A separate page `#/cards/:code/note`, reached from E2's `link-leave-note` (label "Leave a note"); page id `note-leave`, perm PERM-05, `nav: null`. Its `section` is `note`, not the reserved `cards`, so that every PERM-05 role, including `anyone`, can open it (`pagesFor('anyone')` has no reserved sections). The form keeps no draft: nothing in `sessionStorage`, no URL state. | CROSS-EPIC (D-P-note-page): a separate page keeps the form stateless and anonymous. Without `section: 'note'` the platform's page matrix would lock `anyone` out of a PERM-05 page. | Y | Product owner |
| D-E5-02 | US-501 | ROQ-22: where does an elf leave a note when there is no screen at the station? | Notes are left at the office tool only. There is no floor screen, no kiosk, and paper slips are out of scope. `anyone` stays in PERM-05 (the matrix says "intended"), so the page and the API accept it, but no navigation leads there; an office role opens the page for the elf, or follows the link on the card. Tension with NFR-01 (paper is the only thing read at the station) is recorded, not solved. | Paper slips can identify people by handwriting and drop-box watching (`EIR-43`, `EIR-44`, `MIR-33`) and need written custody (`EIR-46`); nobody has asked for them. Smaller and more reversible to leave the question open than to invent a floor channel. | Y | Team, Eira |
| D-E5-03 | US-505 | ROQ-12: are notes allowed at small stations? | Yes, with a floor. A station whose anonymous worker count (`station_tile.workers`, retired workers excluded) is below the config key `notes_min_workers` does not offer the form: the note page shows "Notes are not offered at this station: with so few people a note could point to one of them." and `POST /api/cards/:code/notes` answers 409 with that text. The key is added by `migrations/E5_01_notes_policy.sql` with default `3`, so a station with at most 2 workers does not offer notes (in the seed 15 of 24 stations; the 9 that do offer notes are Board intake, Component fitting, Soldering, Module assembly, Testing, Sewing, Set assembly, Wrapping and Repair). No API writes the key: only the platform owner changes it (a migration or a direct database edit). A missing, empty or non-numeric value means 3. | EX-10: with one or two benches, card and month point to one elf (`EIR-14`, `EIR-21`, `EIR-33`). The Works Council has not answered, so the safe side is "not offered", and it is the reversible side (lower the key to 0 or 1). A row in `config` is data, not a change of E1's table shape. | Y | Works Council (Eira), platform owner |
| D-E5-04 | US-505 | What does "workers" mean, and what may the page reveal? | The count is the number of non-retired `worker` rows of the station; 0 (register not filled in) counts as small, because an unknown headcount cannot be shown to be safe. The rule applies to every role (including santa), at the page and at the POST, never at reading: notes already stored at a small station (the seed has two) stay readable and handleable. Neither the headcount nor the threshold appears in any response; the reason text is the same for every small station. | Telling the sender "2 of 3" would itself say how small the group is. Hiding stored notes would delete evidence of near misses. | Y | Works Council, E1 owner |
| D-E5-05 | US-503 | ROQ-13 / EX-09: must notes also refuse names, and how are bare names caught? | Yes, the same name pattern as the guide (FR-GUIDE-07): a trigger word followed by a capitalised name is refused with "Do not name a person: the note must be anonymous." Trigger words: newcomer, new elf, veteran, elf (first letter in either case); name: a Unicode capital letter followed by lower-case letters (`/\b(?:[Nn]ewcomer\|[Nn]ew [Ee]lf\|[Vv]eteran\|[Ee]lf)\s+\p{Lu}\p{Ll}+/u`). The prototype's pattern was ASCII, case-sensitive; this one also catches "Veteran Halvard" at the start of a sentence and Polish or Ukrainian names. A bare name ("Ask Halvard") still passes: EX-09 is accepted as a known limit of a pattern check, not solved. The pure function `validateNoteText` is exported from `app/modules/notes-leave.api.mjs` with a unit test over the full table. Epics do not import each other, so E6 re-implements the same two regular expressions from this row; the platform owner may later move them into one shared file. | `EIR-26`: free text must not name a person. A model cannot know who is a name. A stricter rule (refuse any capitalised word) would refuse card names and make notes useless. | Y | Eira, Works Council |
| D-E5-06 | US-503 | Which time and shift patterns? | Exactly the prototype's, case-insensitive: `h:mm` or `h.mm` anywhere (`\d{1,2}[:.]\d{2}`), "night/evening/morning/day/early/late shift", "on the/my/this/that shift", "yesterday", "tonight", "this morning". Refusal text "Do not give a time or a shift: the note must be anonymous." Known false positive, accepted: a decimal such as "0.25 mm" is refused. If a text breaks several rules the first applies: too short, too long, time or shift, name. | The prototype's table is the only stakeholder-visible behaviour (US-503 lists it). Refusing too much is the safe side for anonymity; the sender can rephrase. | Y | Eira |
| D-E5-07 | US-502 | Exact length rules | The text is trimmed first; length is counted in code points; fewer than 10 is refused with "Describe briefly what happened (a few words at least)." (also for a missing or non-string `text`). New: more than 1000 is refused with "The note is too long (1000 characters at most)." The trimmed text is what is stored. | FR-NM-02 and the schema CHECK (`length(text) >= 10`). The 1000-character ceiling is new and keeps notes readable on a card; the body limit is 64 KB anyway. | Y | Product owner |
| D-E5-08 | US-501 | What exactly is stored, accepted and returned? | Stored: `card_id`, `month` (`ctx.month()`, server clock, never from the request), the trimmed `text`, `handled = 0`. The POST body must be exactly `{"text": "..."}`: any other key (`author`, `shift`, `time`, `month`, `card`, ...) is refused with 400 "Only the note text is accepted." (rejected, not ignored, so a client that sends an author finds out). The response is `{"ok":true,"message":"Note left. Thank you."}` with no id, text, card or month. The handler uses only `ctx.params`, `ctx.body`, `ctx.db`, `ctx.month`, `ctx.fail`, `ctx.requireScope`: never the role, hall or any header. No logging. | INV-02, BR-14, EIR-14. Structural privacy: there is no code path that can write or echo anything about the sender. | N (the privacy shape should not be loosened) | Eira |
| D-E5-09 | US-504 | PERM-02: who reads and handles notes? | Santa and halls administrator (all halls); hall responsible and station responsible of the station's own hall (platform matrix, D-P04: the station responsible is a halls administrator limited to one hall). Board changer and `anyone` get 403 `{"error":"Forbidden"}`. Checked on the server in the handler (`ctx.requireScope(station's hall)`) because the routes carry `:stationId` and `:noteId`, not `:hallId`. A hall-wide role therefore also reads the notes of other stations in its hall; a per-station reader is not possible while the actor carries only a hall (ROQ-21). | Prototype README: "only the station's role reads them", but the identity model has no station. The matrix is the platform's. | Y | Eira, Works Council, E8 |
| D-E5-10 | US-504 | WF-04: is "dealt with" really one way? | Yes, three ways: the only write route is `POST /api/notes/:noteId/dealt-with` (sets `handled = 1`, answers 200 `{id, handled:true}`, and 200 again if repeated); no route reopens (PATCH, PUT, DELETE on `/api/notes/:id` and `POST /api/notes/:id/reopen` do not exist: 404); the triggers in `E5_01_notes_policy.sql` abort a `handled` 1 -> 0 update and any update of `card_id`, `month` or `text`. | WF-04, INV-02; a saved note is evidence and is never edited. | N | Product owner |
| D-E5-11 | US-504 | Order, empty state, retired cards | `ORDER BY handled, month DESC, card code, id`: open before dealt with, newest month first. The tie-break by card code (then id) avoids ordering notes by the moment they were left. Notes under retired cards stay listed. Count shown: open notes, `open-notes-count`. Empty list: "No notes." | FR-NM-04. | Y | none |
| D-E5-12 | US-504 | A station with no responsible role | Reading works; a banner says "No responsible assigned. Nobody reads these notes." The leave page still offers the form when the station is large enough, and its privacy text then says "Nobody reads it: no responsible is assigned." instead of naming a role (the prototype's wording read "Only the nobody: ..."). | The prototype warns instead of blocking; blocking would hide a real near miss. In the seed all three stations without a responsible have 2 workers, so the form is not offered there anyway. | Y | Product owner |
| D-E5-13 | US-501, US-504 | API surface | `GET /api/notes/offer/:code` (PERM-05: card, station, responsible role, offered or not), `POST /api/cards/:code/notes` (PERM-05), `GET /api/stations/:stationId/notes` and `POST /api/notes/:noteId/dealt-with` (PERM-02). Nothing is defined at `/api/notes` itself. The offer route shows `anyone` the card title, station, hall and responsible role: the same facts as the printed card. | CROSS-EPIC owns `/api/notes*`, `/api/stations/:stationId/notes`, `/api/cards/:code/notes`; the form needs the responsible role to say who reads the note. | Y | none |
| D-E5-14 | all | Platform gaps (raised, not edited) | (1) `tests/platform.unit.test.mjs` `[P-1]` asserts the migration list is exactly `['001_core.sql']`; it fails as soon as any epic adds a migration. (2) Name and time patterns are needed by E5 and E6 but there is no shared place for pure functions; proposal: platform owner adds `app/shared/privacy.mjs` and both epics switch. (3) `SEED.notes` and `[P-2]` count the 4 seed notes, so this epic adds no seed rows; tests create notes through the public route. | The authoring rules forbid editing platform-owned files. | Y | Platform owner |
| D-E5-15 | US-501..US-505 | How many slices? | Two slices, not three. `notes-leave` (US-501, US-502, US-503, US-505) is four stories because one POST route, one validator and one page serve all four, and the factory allows one backend module per slice and the platform forbids two modules defining the same route; its cases still map one per story rule (5011, 5012, 5021, 5031, 5051). `notes-handle` (US-504 and the responsible's side of US-505) is blocked by it. The contracts are longer than the 2-5 KB target (11.5 KB and 8 KB) because the pure-function tables are the acceptance criteria. | Smaller, safer than a third slice that would have to edit the earlier slice's route. | Y | Factory owner |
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
