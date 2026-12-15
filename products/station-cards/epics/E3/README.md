# E3 — Change request and replacing the card on the floor

Contract pack for the factory (no builder code here). Stories US-301..US-309 of `prototype/stories/E3-*.md`. Decisions: `decisions.md`, block E3 (`D-E3-01..17`). Gates A and B are simulated for this run.

## Slices (run in this order)

| # | Slice | Stories | Case ids | blockedBy | Size |
|---|---|---|---|---|---|
| 1 | `requests-list` | US-305, US-306 (derived state, nav count) | AC-3051, AC-3052, AC-3053, AC-3054, AC-3061 | none | M: 2 GET routes, list page + parts, nav badge |
| 2 | `requests-new` | US-301, US-303, US-304 | AC-3011, AC-3012, AC-3031, AC-3032, AC-3041 | requests-list | L: 3 options routes + POST, form page |
| 3 | `requests-detail` | US-302, US-307 | AC-3021, AC-3071, AC-3072, AC-3022 | requests-new | M: 1 GET route, detail page |
| 4 | `requests-confirm` | US-308, US-309, US-306 (closing) | AC-3081, AC-3082, AC-3091, AC-3062, AC-3083 | requests-detail | M: confirm POST + paper GET, confirm page |

Files per slice: `app/modules/<slice>.api.mjs`, `app/ui/<slice>.page.mjs` (`requests-list` also `app/ui/requests-list-parts.mjs`, imported by the later pages), `tests/<slice>.{unit.test,api.spec,ui.spec,security.spec}.mjs`.

## Platform pieces written here

* `migrations/E3_01_request_views.sql`: views `request_card` and `request_closure` (derived open/closed, progress counts, `first_closed_at`, `days_to_replace`). E7 may read `request_closure` directly.
* No seed delta: the demo seed already has R-1..R-5 in every state the tests need (R-1 half way, R-2/R-3/R-5 waiting for an update, R-4 closed in 2.1 days).

## Interfaces other epics rely on

* Nav badge `GET /api/requests/open-count` -> `{count}`; list `GET /api/requests`.
* `POST /api/cards/:code/confirm` body `{stopCardDown:true}` -> 200 `{status:'current',code,revision,closedRequests}`; no tick -> 400 "Tick that the STOP card is taken down at every position and the new card hangs."; `needs_update` -> 409 "update the digital card before confirming the paper replacement"; `current` -> 409. E2's card page renders the control and calls this endpoint (PERM-02).
* UI routes `#/requests`, `#/requests/new`, `#/requests/:id`, `#/requests/:id/confirm` (the last under section `cards`).

## Decisions in one paragraph

Overlapping requests are allowed and named (`alsoUnder`, `reopenedBy`, `pushedBack`); one station per request; the STOP tick applies to every station and "every position"; no withdraw in this build; step 1 "STOP cards up" is kept but informational; request state is derived (never stored) and agrees with the hall red bell; the board changer files, any PERM-02 role confirms, nobody's name is stored; card codes are plain text for the board changer.

## Platform limits found (not edited)

* `tests/platform.unit.test.mjs` `[P-1]` asserts the migration list is exactly `['001_core.sql']` and fails once any epic adds a migration (D-E3-17).
* The confirm history row's time comes from the trigger (`config._test_clock` or SQLite `now`), not `ctx.now()` (D-E3-12).

## Commands

Run from `products/station-cards` (use your own `PORT`; this worktree used 43293):

```
python ../../dark-factory/quality-gates/run.py plan stories/requests-list/story.json checks.json
python ../../dark-factory/quality-gates/run.py plan stories/requests-new/story.json checks.json
python ../../dark-factory/quality-gates/run.py plan stories/requests-detail/story.json checks.json
python ../../dark-factory/quality-gates/run.py plan stories/requests-confirm/story.json checks.json
node --test tests/*.unit.test.mjs        # platform + slice unit tests
PORT=43293 npx playwright test           # api, ui, security of every slice
```
