# Epic E2: Station cards and history

Contract pack for the factory. Source: `prototype/stories/E2-station-cards-and-history.md` (US-201..US-212, 12 stories) of the coverage-analysis branch. Gates A and B are simulated for this run (`"synthetic": true`); [decisions.md](../../decisions.md), block E2 (`D-E2-01`..`D-E2-20`), is the review artifact. Nothing is approved.

## Slices

Run in this order (each slice's `blockedBy` is also its `resolved` list; a later slice only adds files, it never edits an earlier slice's file).

| # | Slice | Stories | Cases | blockedBy | Size | What it adds |
|---|---|---|---|---|---|---|
| 1 | `cards-list` | US-201, US-202 | AC-2011, AC-2012, AC-2013, AC-2021, AC-2022 | none | M | `GET /api/stations/:stationId/cards`, `GET /api/cards/:code`; the card page (list by board, bells, language tabs, machine-translation label) and the `cardHooks` registry |
| 2 | `cards-status` | US-207, US-208 | AC-2071, AC-2072, AC-2081, AC-2082 | cards-list | S | `GET /api/cards/:code/status`; STOP-card and replace-paper notices, the confirm form (posts to E3), sample picture or placeholder, the Edit / Update card link |
| 3 | `cards-history` | US-210, US-211 | AC-2101, AC-2102, AC-2103, AC-2111 | cards-list | S | `GET /api/cards/:code/history`; `#/cards/:code/history`; trigger and append-only proof |
| 4 | `cards-edit` | US-203, US-204 | AC-2031, AC-2032, AC-2041, AC-2042 | cards-list, cards-status, cards-history | M | `PUT /api/cards/:code`; `#/cards/:code/edit`; `validateSteps` |
| 5 | `cards-print` | US-205, US-206 | AC-2051, AC-2052, AC-2061, AC-2062 | cards-list, cards-history | M | `POST /api/cards/:code/print`; print button, `.print-area` sheet, blocked reasons |
| 6 | `cards-lifecycle` | US-212, US-209 | AC-2121, AC-2091, AC-2092, AC-2093 | cards-list, cards-history, cards-edit | M | `GET /api/cards/:code/revisions/:rev`, `POST /api/cards`, `POST /api/cards/:code/retire`; revision page, new-card page, retire button |

Story to slice: US-201, US-202 -> 1; US-207, US-208 -> 2; US-210, US-211 -> 3; US-203, US-204 -> 4; US-205, US-206 -> 5; US-212, US-209 -> 6. Every Gherkin scenario and rule-based AC of the 12 stories maps to a case (see the `then` texts); every slice covers unit, api, ui and security.

Case ids follow `AC-<story number><n>` (for example US-203 -> AC-2031, AC-2032; US-204 -> AC-2041, AC-2042). Security cases take the next free number of their story (AC-2013 under US-201, AC-2042 under US-204, AC-2103 under US-210).

## How the slices fit together

* One card page, extended through hooks: `cards-list` exports `cardHooks`; `cards-status`, `cards-print` and `cards-lifecycle` push hooks at module load (D-E2-13). `cards-status` and `cards-print` export `page` with `route: []`.
* Routes (D-E2-12): `#/stations/:stationId/cards` (`?card=<code>`, `?language=<code>`), `#/stations/:stationId/cards/new`, `#/cards/:code`, `#/cards/:code/edit`, `#/cards/:code/history`, `#/cards/:code/revisions/:rev`. Fixed test ids for other epics: `link-card-history`, `link-leave-note` (cards-list), `card-row-<code>` (side list), `confirm-replacement` (cards-status; posts to E3's `POST /api/cards/:code/confirm`, never clicked in E2's tests).
* API owned: `/api/stations/:stationId/cards` and `/api/cards`, `/api/cards/:code`, `/api/cards/:code/{status,history,print,retire}`, `/api/cards/:code/revisions/:rev`. No path of E3 (`/confirm`) or E5 (`/notes`) is defined.
* Database: no E2 migration and no E2 seed file (D-E2-09). The only history row a handler writes is the creation row of a new card (D-E2-06).
* Seed facts used by the tests are inside each contract (K-014 revisions and history, K-015, K-021 and R-2, K-116 and R-5, K-100 with French, K-148 alone at Sanding).

## Decisions summary

ROQ-01 and ROQ-26 (D-E2-01, D-E2-07), ROQ-06 (D-E2-02), ROQ-07 (D-E2-03: shown labelled, never printed), ROQ-10 (D-E2-04: one language per sheet), ROQ-19 (D-E2-05: allowed, history row without request), ROQ-23 (D-E2-06: new card starts `needs_replacement`), SG-09 (D-E2-08), ENT-08 (D-E2-09). Added by the author: edit conflict check, input limits, extra routes, hook registry, print endpoint, retire rules, the confirm control's contract with E3, history display, K-014 as the AC3 fixture, scope handling (D-E2-10..D-E2-20).

## Run commands

From `products/station-cards` (install once: `npm ci --ignore-scripts --no-audit`, `npx playwright install chromium`). Use a free port, for example `PORT=43292`.

```
python ../../dark-factory/quality-gates/run.py plan stories/cards-list/story.json checks.json     # offline check, any slice
python ../../dark-factory/factory.py run stories/cards-list/flow.json --rehearsal --routing factory-routing.json
python ../../dark-factory/factory.py run stories/cards-status/flow.json --rehearsal --routing factory-routing.json
python ../../dark-factory/factory.py run stories/cards-history/flow.json --rehearsal --routing factory-routing.json
python ../../dark-factory/factory.py run stories/cards-edit/flow.json --rehearsal --routing factory-routing.json
python ../../dark-factory/factory.py run stories/cards-print/flow.json --rehearsal --routing factory-routing.json
python ../../dark-factory/factory.py run stories/cards-lifecycle/flow.json --rehearsal --routing factory-routing.json
```

Advance to the next slice only after the previous one verifies. After the six slices: `npm run lint && npm test && PORT=43292 npm run e2e`.

Note for the integration suite after all epics merge: US-210 AC3 on K-021 (the full flow including E3's confirm) and the confirm form of `cards-status` against E3's real endpoint.
