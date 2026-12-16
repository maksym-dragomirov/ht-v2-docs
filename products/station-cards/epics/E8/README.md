# Epic E8: access, privacy and go-live readiness

Contract author notes for the factory and the orchestrator. Stories: US-801 to US-807 (`prototype/stories/E8-access-privacy-and-go-live-readiness.md`). Decisions: `decisions.md`, block E8 (`D-E8-01` to `D-E8-14`). Everything is draft for human review; Gates A and B are simulated (`"synthetic": true`).

## Factory slices (3)

| Order | Slice | Stories | Cases | blockedBy | Production code the builders may change | Size |
|---|---|---|---|---|---|---|
| 1 | `access-pages` | US-801, US-803 | AC-8011 (unit), AC-8012 (api), AC-8013 (ui), AC-8031 (ui), AC-8014 (security) | none | backend: new `app/modules/access.api.mjs` (`GET /api/access/me`); frontend: `app/ui/home.page.mjs` (start page lists the pages a role may open) | small |
| 2 | `access-actions` | US-802 | AC-8021 (unit), AC-8022 (api), AC-8023 (api), AC-8024 (security), AC-8025 (ui) | `access-pages` | backend: `app/permissions.mjs` (`PUBLIC_ROUTES`, `auditRoutes()`); frontend: none (read-only) | small |
| 3 | `access-privacy` | US-804 (AC1 to AC3) | AC-8041 (unit), AC-8042 (unit), AC-8043 (unit), AC-8044 (api, security), AC-8045 (ui, security) | none | none (tests only; backend and frontend are read-only) | medium (tests) |

Slices 1 and 3 can run in parallel; slice 2 after slice 1. Every slice covers unit, api, ui and security.

**Read-only builders.** `flow.json` requires a non-empty list of existing files for backend and frontend, so a role with nothing to build owns one existing platform file and the slice lists `editable` without it (supported by `dark-factory/orchestrator/workflow.py`: the builder gets "Read-only assignment ... return files={}"). In `access-actions` the frontend owns `app/ui/common.mjs` read-only, and failing gates are routed to `app/permissions.mjs` by `repair_routes`. In `access-privacy` backend owns `app/identity.mjs` and frontend `app/index.html`, read-only; a failing scan has no editable repair target, so the run stops for a human, which is intended (a leak is a human matter).

Only E8 may edit `app/permissions.mjs`, `app/shared/permissions.mjs` and `app/ui/home.page.mjs`. No change to `app/shared/permissions.mjs` was needed (D-E8-01, D-E8-02).

## Not factory slices (done by the contract author)

| Story | What | Where |
|---|---|---|
| US-805 | Operating record template, every value UNKNOWN | `docs/go-live/operating-record.md` |
| US-806 | Works Council hand-over record template and a one-page design summary (dated outside October to December: date of issue left UNKNOWN) | `docs/go-live/works-council-handout-record.md`, `works-council-design-summary.md` |
| US-807 | Pre-use check log; automated cross-browser, print and 375 px checks; list of human checks | `docs/go-live/pre-use-check-log.md`, `playwright.golive.config.mjs`, `tests/golive/*.golive.mjs` |
| US-804 AC3/AC4 | Retention written down; IT's log UNKNOWN | `docs/go-live/logging-and-retention.md` |
| ROQ-21 seam | What a production sign-in adapter must satisfy | `docs/go-live/sign-in-seam.md` |
| Final journey | File request -> update -> confirm -> queue -> note -> guide -> report, plus E8 acceptance checks, for the orchestrator to implement as `tests/journey.integration.spec.mjs` | `epics/E8/integration-journey.md` |

## Decisions summary

D-E8-01 matrix and page sections confirmed as built (halls-admin keeps `admin`; station responsible = hall responsible). D-E8-02 `anyone` and `board-changer` open no leave-a-note page (no floor screen, ROQ-22). D-E8-03 `GET /api/access/me` is public and describes the caller only. D-E8-04 production sign-in is a documented seam, not code (`sign-in-seam.md`). D-E8-05 the route audit is test-only, with an exact public allowlist. D-E8-06 the shell shows an error box for an API 404; a Not-found view needs a platform change. D-E8-07 nothing to build for US-804; scans only. D-E8-08 retention written down; IT's log UNKNOWN. D-E8-09 to D-E8-11 US-805, US-806, US-807 are documents. D-E8-12 cross-browser and print checks live outside the factory checks. D-E8-13 read-only builder mechanism. D-E8-14 header stand-in is a go-live blocker.

## What the platform could not support (do not edit platform files)

1. Unknown hall, station, card or question in the address (US-803 AC3): the shell (`app/ui/shell.mjs`) shows an error box for an `ApiError` 404, not the Not-found view with a link to halls. Only unknown routes are covered by the shell. Needs a platform-owner change (map 404 to `notFound()`); tested in the integration journey (check 5).
2. No platform hook to refuse a `public` mutating route or a route without scope handling at startup; covered by tests only (`access-actions`).
3. Page-level hall scoping for routes without a `:hallId` parameter (stations, cards) relies on the API answering 403 and the shell redirecting; verified in the integration journey (check 2).
4. WebKit (Playwright build) logs a CSP error when a `<select>` is created; see `docs/go-live/pre-use-check-log.md`, finding 1.

## Run commands (from `products/station-cards`; `PORT=43298` here)

```
npm ci --ignore-scripts --no-audit
npx playwright install chromium firefox webkit
python ../../dark-factory/quality-gates/run.py plan stories/access-pages/story.json checks.json     # likewise access-actions, access-privacy
npm run lint && npm test && PORT=43298 npm run e2e
PORT=43298 npx playwright test -c playwright.golive.config.mjs                                     # go-live automation
```

Factory run (orchestrator, per slice, in order): `python ../../dark-factory/factory.py run stories/<slice>/flow.json --rehearsal` after `access-pages`, then `access-actions`, with `access-privacy` any time.

## Validation done (2026-12-15)

`quality-gates/run.py plan` passes for the three stories; flow files parse, owned and context paths exist, no overlap, estimated prompts 37.5k, 33.6k and 35.1k characters (cap 45k). Platform unit (16) and Playwright (30) tests pass on Chromium with this branch; the go-live config runs 99 tests across three engines (92 passed, 6 skipped print checks awaiting E2, 1 WebKit finding).
