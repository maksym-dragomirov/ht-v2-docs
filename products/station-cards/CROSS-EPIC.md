# Cross-epic agreements (binding for all eight epics)

Eight epics are built in parallel on separate branches and merged later. The server refuses to start on a duplicate `method + path`, so every epic owns its own URL space. Epics never import each other's modules; they meet only through the shared SQLite schema, the UI routes below and the fixed link test ids.

## Ownership of UI routes and API prefixes

| Epic | UI routes (hash) | API paths it may define |
|---|---|---|
| E1 register | `#/halls`, `#/halls/:hallId`, `#/stations/:stationId`, `#/admin`, `#/admin/*` | `/api/halls`, `/api/halls/:hallId`, `/api/halls/:hallId/stations`, `GET /api/stations/:stationId` (exact), `/api/stations/:stationId/languages`, `/api/admin/*` |
| E2 cards | `#/stations/:stationId/cards` (side list, first card opens), `#/cards/:code`, `#/cards/:code/history`, `#/cards/:code/revisions/:rev` | `/api/cards`, `/api/cards/:code`, `/api/cards/:code/*`, `/api/stations/:stationId/cards` |
| E3 requests | `#/requests` | `/api/requests`, `/api/requests/*`, `/api/request-options/*`, `/api/cards/:code/confirm` is **E3's** (confirm replacement, US-308/309) |
| E4 queues | `#/cards-queue` | `/api/queues/*` |
| E5 notes | `#/cards/:code/note` (leave a note), `#/stations/:stationId/notes` (read and handle) | `/api/notes`, `/api/notes/*`, `/api/stations/:stationId/notes`, `/api/cards/:code/notes` |
| E6 guide | `#/stations/:stationId/guide`, `#/stations/:stationId/guide/print`, `#/stations/:stationId/guide/review` | `/api/guide/*`, `/api/stations/:stationId/guide`, `/api/stations/:stationId/guide/*` |
| E7 report | `#/report` | `/api/report/*` |
| E8 access | `#/` (home/landing), page-access behaviour, go-live documents under `docs/go-live/` | `/api/access/*`; E8 may edit `app/shared/permissions.mjs`, `app/permissions.mjs`, `app/ui/home.page.mjs` (no other epic may) |

`/api/stations/:stationId/...` sub-paths are distinct per epic as listed, so no two epics define the same path.

## Fixed link test ids (stable hand-off points)

* E1 station tile (`station-tile-<id>`) and the station page contain links: `link-station-cards` -> `#/stations/<id>/cards`; `link-station-notes` -> `#/stations/<id>/notes` (shown only when the station has open notes); `link-station-guide` -> `#/stations/<id>/guide`. E1 tests assert the links exist and have these hrefs, not that the target pages render.
* E2 card page has `link-card-history` (-> `#/cards/<code>/history`) and `link-leave-note` (-> `#/cards/<code>/note`, label "Leave a note"). The note form itself is E5's own page (D-P-note-page: separate page keeps the form stateless and anonymous; the prototype's inline form is replaced by this link).
* E4 queue rows link the card code to `#/cards/<code>` (testid `queue-card-<code>`).
* E3 request rows show `hall › station`, board and the request code `R-<id>`; card codes are plain links to `#/cards/<code>` except for the board-changer role (plain text, PERM-03).

## Nav badges

Each epic's page declares its own nav entry. Badge endpoints are owned by the page's epic: E4 `GET /api/queues/cards-count` (cards not current; nav "Cards (n)"), E3 `GET /api/requests/open-count` (open requests; nav "Requests (n)"). US-402 therefore is satisfied jointly: E4 proves the Cards tab, E3 proves the Requests tab; the combined check runs in the final integration suite.

## Status transitions are triggers

`change_request` insert flags cards (trigger); card revision bump -> `needs_replacement` (trigger, done by E2's save); `status='current'` only from `needs_replacement` (trigger; done by E3's confirm). History rows are written by the triggers; handlers must not write `card_history` themselves except where an epic's migration says so. E2 owns card text/revisions, E3 owns requests and confirmation, E4/E7 only read.

## Test data rule

Seed data is the shared fixture (see `tests/helpers.mjs` for constants). A test that needs a state the seed does not have creates it through the owning epic's *public HTTP API available on its own branch*, the test endpoints (`/api/test/*`), or an epic seed file `seed/E<n>_<nn>_*.sql` written by the contract author. Never import another epic's code. Always `resetDb` in `beforeEach`.

## Privacy checks every epic repeats in its security suite

No name/author/shift/time column or field is stored or returned for notes, guide questions, review talks; no request logging; counts only by hall and month; 403 body is exactly `{"error":"Forbidden"}`.
