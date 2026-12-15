# E6 Station guide: factory contract pack

Draft for human review; Gates A and B are simulated (`"synthetic": true`), so [decisions.md](../../decisions.md) (block E6, `D-E6-01`..`D-E6-22`) is the review artifact. Source: the prototype's `stories/E6-station-guide.md` (US-601..US-611) and `repeat_interruptions/business_requirements.md`.

## Slices

Five slices, 25 cases. Run them in this order (`blockedBy` is within E6 only).

| # | Slice | Stories | Cases | blockedBy | Size | Owns |
|---|---|---|---|---|---|---|
| 1 | `guide-ask` | US-601, US-604, US-608 | AC-6011, AC-6041, AC-6081, AC-6082, AC-6083 | none | M | `GET .../guide/meta`, `POST .../guide/questions`, `GET /api/guide/ask-counts`; page `#/stations/:stationId/guide/new`; shared helpers (`refuses`, `questionJson`, `stationOf`, ...) and the new-question panel part |
| 2 | `guide-answer` | US-602, US-603, US-605 | AC-6021, AC-6022, AC-6023, AC-6031, AC-6051 | guide-ask | L | `GET .../questions/:id`, `GET .../guide/hands`, `POST .../questions/:id/answer`; page `#/stations/:stationId/guide/questions/:questionId` |
| 3 | `guide-binder` | US-606, US-607 | AC-6061, AC-6062, AC-6063, AC-6071, AC-6072 | guide-ask | M | `GET .../guide?q=`, `POST .../questions/:id/repeat`; page `#/stations/:stationId/guide` (embeds the new-question panel) |
| 4 | `guide-print` | US-609 | AC-6091 .. AC-6095 | guide-answer | M | `GET` and `POST .../guide/print`; page `#/stations/:stationId/guide/print` |
| 5 | `guide-review` | US-610, US-611 | AC-6101, AC-6102, AC-6103, AC-6111, AC-6112 | guide-answer | M | `GET .../guide/review`, `PUT .../review/talk`, `POST .../questions/:id/confirm`, `DELETE .../questions/:id`; page `#/stations/:stationId/guide/review` |

Slices 2 and 3 may run in parallel after slice 1; 4 and 5 after slice 2. Later slices import helpers from `app/modules/guide-ask.api.mjs` (and `guide-ask-parts.mjs` for the binder page) and never redefine them.

Story to case map: US-601 AC-6011; US-602 AC-6021, 6022, 6023; US-603 AC-6031; US-604 AC-6041 (question), AC-6022 (answer and translation), AC-6103 (review note); US-605 AC-6051; US-606 AC-6061, 6062 (with 6063 for the list); US-607 AC-6071; US-608 AC-6081, 6082; US-609 AC-6091 .. 6094 (6095 security); US-610 AC-6101 .. 6103; US-611 AC-6111, 6112 (the "Corrected" scenario is AC-6023 plus the Correct link in AC-6111).

## Migration and seed

* `migrations/E6_01_guide_translation_flag.sql`: `guide_question_text.corrected` (default 0). No seed file: the demo seed already holds the Flashing, Board intake and Soldering questions the cases use, and platform test `[P-2]` pins 26 guide questions.
* Platform test `[P-1]` (`tests/platform.unit.test.mjs`) asserts the migration list is exactly `['001_core.sql']` and fails with this migration, as it will with every epic's. Everything else in `npm test` and `npx playwright test platform` passes.

## Validate and run

From `products/station-cards` (Node 24, Python 3, `npm ci --ignore-scripts --no-audit`, `npx playwright install chromium` once):

```
python ../../dark-factory/quality-gates/run.py plan stories/guide-ask/story.json checks.json   # each slice; offline
python ../../dark-factory/factory.py run stories/guide-ask/flow.json --rehearsal --routing factory-routing.json
python ../../dark-factory/factory.py run stories/guide-answer/flow.json --rehearsal --routing factory-routing.json
# then guide-binder, guide-print, guide-review (any order after their blockers)
```

Use `PORT=43296` (or another free port) for any server or Playwright run of this checkout.

## Known risks for the factory

* Contracts are 10 to 12 KB, above the 2 to 5 KB guide, because each slice has a page and a handful of routes with exact messages. Builder prompts stay under the 45 000-character cap in the estimate; the reviewers' packet (all built source plus contract) may not for the larger slices (`guide-answer`). `review_files` is set to empty lists to save room. If a run stops with "Context cap exceeded", split that slice (the natural cut is its test files into a second QA pass, or the translations part of `guide-answer`).
* The page of a route cannot be extended by a second slice, which is why the binder page composes parts of `guide-ask` (D-E6-20).
