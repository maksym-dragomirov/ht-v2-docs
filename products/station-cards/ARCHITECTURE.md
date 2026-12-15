# Station Cards: platform architecture (technical overview)

Status: build-agent draft for human review. Decisions the platform made are in [decisions.md](decisions.md) (`D-P##`).
Source of requirements: the prototype's `requirements.md`, `domain-schema.sql` and `stories/E1..E8` (read-only, outside this repo).

## 1. What this is

The office web app behind "halls -> stations -> boards -> cards". A board change at a station stops its paper cards (STOP card), the responsible updates the digital card, the new paper is confirmed. Around that: anonymous near-miss notes, a station guide (Q&A binder), a hall-and-month report.

This directory is the **platform foundation**: harness, database, identity/permissions, UI shell, test helpers. Eight epics (E1 register, E2 cards and history, E3 requests, E4 queues, E5 notes, E6 guide, E7 report, E8 access) are added **in parallel, as new files only**.

## 2. Stack

| Part | Choice |
|---|---|
| Runtime | Node 24 ESM, **zero runtime dependencies** (`node:http`, `node:sqlite`, `node:test`) |
| Database | SQLite file (`./data/station-cards.db`) or `:memory:` for tests |
| UI | Hash-router SPA, plain ES modules, no build step; DOM built only through `h()` (lint bans `innerHTML`/`outerHTML`) |
| Dev tools | ESLint 10, Playwright 1.64.1 (same versions as `trials/blind`) |

Environment: `PORT` (default **43290**, `0` = any), `DB_PATH` (default `./data/station-cards.db`, `:memory:`), `SEED=1` (load `seed/*.sql` into an empty database), `ENABLE_TEST_API=1` (test-only endpoints, section 9). Several checkouts may run at once: always take the port from `PORT`.

## 3. Layout and ownership

**Platform-owned and locked** (builders do not edit these; a change needs the platform owner):

```
app/server.mjs  app/db.mjs  app/identity.mjs  app/permissions.mjs  app/shared/permissions.mjs
app/index.html  app/ui/{shell,dom,router,common}.mjs  app/static/{app.css,sample.svg,icons/}
app/modules/health.api.mjs  app/ui/home.page.mjs          (the example pair)
migrations/001_core.sql  seed/001_demo.sql  scripts/extract-seed.mjs
tests/helpers.mjs  tests/platform.*  package.json  package-lock.json  eslint.config.mjs
playwright.config.mjs  strict-reporter.mjs  preflight.py  checks.json  ARCHITECTURE.md
```

**Epic-owned** (an epic with slice name `<slice>` creates only these):

| File | Purpose |
|---|---|
| `app/modules/<slice>.api.mjs` | API routes (auto-discovered) |
| `app/ui/<slice>.page.mjs` | UI pages (auto-discovered); one file per slice, or `<slice>-<part>.page.mjs` for more |
| `app/ui/<slice>-*.mjs` (no `.page.`) | Helpers private to the slice |
| `tests/<slice>.unit.test.mjs`, `.api.spec.mjs`, `.ui.spec.mjs`, `.security.spec.mjs` | Tests (checks select by suffix across all slices) |
| `migrations/E<n>_<nn>_<name>.sql` | Schema additions, e.g. `E1_01_station_flags.sql`; applied after `001_core.sql` (sorted by name: `001` < `E1_01` < `E2_01` ...) |
| `seed/E<n>_<nn>_<name>.sql` | Optional extra demo data, same naming |
| `decisions.md` | Only inside the epic's own marker block (section 11) |

Slice names: `registry` (E1), `cards` (E2), `requests` (E3), `queues` (E4), `notes` (E5), `guide` (E6), `report` (E7), `access` (E8).

Table ownership in `001_core.sql` (an epic changes shape only through its own migration, and only for tables it owns): E1 hall, station, worker, board, responsible, language, station_language_setting, config(min_group_size, season_start_month); E2 card, card_text, card_revision_text, card_history; E3 change_request; E5 near_miss_note; E6 guide_question, guide_question_text, guide_ask_count, guide_review_talk; E7 reads views only. New tables are named for the slice and never touch another epic's table.

## 4. Module API contract

```js
// app/modules/<slice>.api.mjs
export const routes = [
  { method: 'GET', path: '/api/halls/:hallId', perm: 'PERM-01', handler: async ctx => ({ ... }) }
];
```

* `perm` is mandatory: `PERM-01`..`PERM-05` or `public`. A route without a valid perm, a duplicate method+path, a path outside `/api/`, or one under the reserved `/api/test/` or `/api/ui-modules` makes the server **refuse to start**.
* Path parameters are strings (`ctx.params.hallId`); a `:hallId` parameter is also checked against the actor's hall by the harness. Other routes must check scope in the handler (`ctx.requireScope(hallId)`).
* `ctx`: `{ db, params, query, body, role, hall, hallScope, now(), iso(), today(), month(), json(status, obj), fail(status, message), requireScope(hallId) }`. `hallScope` is a hall id for hall-limited roles and `null` for the rest: filter lists by it. Nothing in `ctx` exposes the request, address or headers.
* A handler returns a plain object (200), `ctx.json(201, obj)` for another status, or nothing (204). `ctx.fail(404, 'Card not found')` throws a JSON error.
* **Errors**: `{ "error": "message" }` with the status. 400 invalid input, 403 `{"error":"Forbidden"}` (never says why), 404 not found, 413 body over 64 KB, 415 non-JSON body on POST/PUT/PATCH, 500 `{"error":"Internal error"}` (no stack, no detail). Unknown `/api/...` is a JSON 404.
* Bodies are JSON objects only. Validate every field in the handler and answer 400 with a message a person can read.
* Use `ctx.db.tx(db => ...)` for anything that writes more than one row. `ctx.db.all/get/run` take positional params or one named-params object.

**Time**: every stored timestamp is ISO-8601 UTC `YYYY-MM-DDTHH:MM:SSZ`; months are `YYYY-MM`. Always take the time from `ctx.now()` / `ctx.iso()` / `ctx.month()` and **pass it explicitly into inserts**; never use SQL `now` defaults in handlers. Tests freeze the clock with `POST /api/test/clock`; the card-history triggers honour it too (via `config._test_clock`).

## 5. Identity and permissions (D-P03, D-P04)

Sign-in is out of scope (ROQ-21). The actor arrives in headers: `x-role` in `santa | board-changer | halls-admin | hall-responsible | station-responsible | anyone`, and `x-hall` (a hall id) for the two hall-limited roles. Missing `x-role` = `anyone`; unknown role or malformed hall = 400. The UI's "Working as" switch sets them from `sessionStorage` (`sc.role`, `sc.hall`).

The **server checks every route's perm** against the matrix in `app/shared/permissions.mjs` (the browser imports the same file):

| Perm | Meaning | santa | board-changer | halls-admin | hall-responsible, station-responsible | anyone |
|---|---|---|---|---|---|---|
| PERM-01 | Read register, cards, queues, guide, stations | all | - | all | own hall | - |
| PERM-02 | Edit card, confirm replacement, read and handle notes, answer guide questions | all | - | all | own hall | - |
| PERM-03 | File change request, list requests | all | all | - | - | - |
| PERM-04 | Report | all | - | - | - | - |
| PERM-05 | Leave a near-miss note | all | - | all | own hall | all |
| `public` | No check (health, roles, ui-modules) | | | | | |

PERM-06 (redirect, plain-text breadcrumbs) is UI-only; PERM-07 is this server check. `can(role, perm, { hallId, actorHall })`, `pagesFor(role, hall)` (reserved page sections and landing page), `canOpenPage(...)` and `permissionAudit()` are exported from `app/permissions.mjs`. E8 extends tests and, through its own decisions, may propose matrix changes to the platform owner.

## 6. UI contract

`GET /api/ui-modules` lists every `app/ui/*.page.mjs`; the shell imports each and reads:

```js
export const page = { id: 'hall', route: '/halls/:hallId' /* or an array */, title?: 'Hall',
  nav: { label: 'Halls', order: 10, perm: 'PERM-01', badgeApi?: '/api/nav-counts' } /* or null */,
  perm: 'PERM-01', section?: 'halls', render(ctx) { ... } };
export const navCount = async api => 6;   // optional: the shell shows "Halls (6)"
```

* `ctx = { params, query, el, api, h, navigate, role, hall, refresh() }`. `render` may be async. Throw (or let `api()` throw) and the shell shows an error box; a 403 redirects to the role's landing page.
* `nav.badgeApi` returns a number or `{ count }`; `navCount(api)` is the alternative. Nav links appear only for roles allowed to open the page.
* The first route segment (or `page.section`) is the page section. The platform **reserves** these sections for epics: `halls`, `stations`, `workers`, `admin` (E1); `cards` (E2); `requests` (E3); `cards-queue` (E4); `report` (E7); E5 and E6 live under `stations/:id/notes` and `stations/:id/guide`; E8 owns the matrix and the `home` experience. Reserved sections are also gated by `pagesFor(role)`; others by `perm` only.
* Routes: `#/halls`, `#/halls/1`, `#/stations/12`, `#/cards/K-014`, `#/requests`, `#/cards-queue`, `#/stations/12/notes`, `#/stations/12/guide`, `#/report`. When routes overlap (`/stations/:id` vs `/stations/:id/notes`) the one with fewer parameters wins.
* Helpers: `dom.mjs` (`h`, `text`, `clear`, `mount`, `api`, `ApiError`, `errorBox`, `getActor`), `router.mjs` (`navigate`, `canOpen`, `landing`), `common.mjs` (`bell(count, color, {testid, label})`, `statusChip`, `banner`, `breadcrumb` (plain text for forbidden targets), `panel`, `scroll`).
* No inline `<script>`, no `style` attribute strings (CSP): `h('div', { style: { width: '3rem' } })` goes through the CSSOM. Use classes from `app.css`; add slice styles in the slice's own file as classes set on elements, not by editing `app.css`.
* Wide tables go inside `scroll(table)`; no horizontal page overflow from 375 px; no decorative animation. Print: put what must reach paper in an element with class `print-area` (everything else is hidden by `@media print`). Cards print one per sheet (NFR-04).

### data-testid conventions (epics must follow)

kebab-case, lower case, stable, no ids that change between runs. Every interactive element and every count has one.

| Kind | Pattern | Examples |
|---|---|---|
| Page root | `page-<page.id>` (set by the shell) | `page-halls` |
| Nav link | `nav-<page.id>` (set by the shell) | `nav-cards-queue` |
| Tile or row of an entity | `<entity>-<kind>-<id>` | `hall-tile-1`, `station-tile-3`, `card-row-K-014`, `request-row-1`, `note-row-7` |
| Bell | `bell-red`, `bell-yellow`, scoped inside the tile that owns it | `getByTestId('hall-tile-1').getByTestId('bell-red')` |
| Count | `<what>-count` | `cards-count`, `open-notes-count` |
| Button or link | `<verb>-<noun>` | `save-card`, `confirm-replacement`, `file-request`, `print-card` |
| Field | `field-<name>` | `field-reason`, `field-station` |
| Status chip | `status-<status>` (dashes) | `status-needs-update` |
| Message | `banner`, `error`, `form-error-<field>` | |

Role switch: `role-switch` and `hall-switch` (labels "Working as" and "Hall"). Visible text follows the prototype's English wording.

## 7. Database

`migrations/001_core.sql` is the prototype's full schema plus additive parts; see the file header. Key points for epics:

* **Statuses** `current -> needs_update -> needs_replacement -> current`, driven by triggers: `request_outdates_cards` (insert into `change_request` flags that board's cards at that station and writes history), `new_revision_needs_replacement` (bump `card.revision`), `confirm_only_after_update` (rejects `needs_update -> current`: "update the digital card before confirming the paper replacement"), `log_replacement`. The handler therefore only inserts the request, bumps the revision, and sets `status = 'current'`.
* `card_history` is append-only (update/delete abort). `card_revision_text` keeps every saved revision, latest included; `card_text` stays the latest.
* `card.retired`, `station.retired`, `hall.retired`, `worker.retired`, `board.retired`: soft retire; list endpoints filter `retired = 0`; the tile views already skip retired cards and workers.
* Station languages are per station (`station_language_setting`; view `station_language` adds English). `worker` is optional and anonymous (D-P05).
* Views: `station_tile` (workers, cards, red bell, yellow bell, open notes), `hall_tile` (red = open requests, yellow = open questions), `hall_month_notes`.
* `config(min_group_size NULL, season_start_month 9)`; `_test_clock` is reserved for the test clock.
* Migrations run once each in filename order and are recorded in `schema_migrations`. They run inside a transaction: no `PRAGMA foreign_keys` in a migration.

## 8. Privacy invariants, enforced structurally

| Invariant | How |
|---|---|
| No request or read log (NFR-03) | The harness has no logger; unit test `[P-15]` starts the real process and asserts it prints one line only. No analytics; `[P-16]` scans the browser code for URLs. |
| No names | No `name` column on `worker`; responsible is a role string; test `[P-8]`. |
| No author, shift or time on notes and guide | `near_miss_note` is `(id, card_id, month, text, handled)`, `guide_question` has no asker; `[P-8]` fails if an author/shift/user column appears. |
| Counts by hall and month only | `guide_ask_count` and `hall_month_notes` are keyed by hall and month; there is no per-station or per-day report view. |
| The 403 never explains | Always `{"error":"Forbidden"}`. |
| No third-party requests, no cookies, no `localStorage` | `[P-S6]`. |

Epics add their own checks (e.g. E5 refuses a note that names a time or shift, server side).

## 9. Test conventions

* Layers: `*.unit.test.mjs` (node:test, in-process, `openDb(':memory:')` or `start({ port: 0 })`), `*.api.spec.mjs`, `*.ui.spec.mjs`, `*.security.spec.mjs` (Playwright, one worker, no retries, against `node app/server.mjs` with `DB_PATH=:memory: SEED=1 ENABLE_TEST_API=1`).
* **Reset in `beforeEach`**: `test.beforeEach(({ request }) => resetDb(request))`. Freeze time with `freezeClock(request, '2026-12-15T10:00:00Z')`.
* Helpers (`tests/helpers.mjs`): `resetDb`, `freezeClock`, `asRole(role, { hall })` (headers), `gotoAs(page, role, hash, { hall })`, `SEED` (ids and counts of the demo data), `ROLES`.
* Test names carry the story or criterion id in brackets: `[US-101.1] ...`; platform tests use `[P-n]`, `[P-An]`, `[P-Un]`, `[P-Sn]`.
* Test-only endpoints (exist only with `ENABLE_TEST_API=1`; 404 otherwise): `POST /api/test/reset`, `POST /api/test/clock {now}` and `GET /api/test/clock`, `GET /api/test/routes` (every route with its perm), `GET /api/test/probe/PERM-0n` and `/api/test/halls/:hallId/probe/PERM-0n` (protected probes), `GET /api/test/boom` (500).
* A UI test of a slice can also inject virtual pages as `platform.ui.spec.mjs` does.
* The nine checks (`checks.json`): lint, build, secrets, sast, dependencies, unit, api, ui, security. unit/api/ui/security pick up every slice by file suffix.

## 10. Adding an epic without editing shared files

1. Create `app/modules/<slice>.api.mjs` with `routes` (every route has a `perm`).
2. Create `app/ui/<slice>.page.mjs` with `page` (and `navCount` if the nav shows a count).
3. If you need tables or columns: `migrations/E<n>_01_<name>.sql` (tables you own, or new ones). Optional `seed/E<n>_01_<name>.sql`.
4. Create the four test files for the slice; start each spec with `resetDb`.
5. Add your decisions to your own block in `decisions.md`.
6. Run `npm run lint`, `npm test`, `npm run e2e`. If you need something from a platform-owned file, record it in your decisions block and raise it with the platform owner instead of editing it.

## 11. Decisions file

`decisions.md` has a platform section and eight fenced blocks (`<!-- BEGIN E1 --> ... <!-- END E1 -->`). Each epic edits only inside its block, so parallel changes merge cleanly.
