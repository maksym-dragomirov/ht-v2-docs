# E7 Hall-and-month report: contract pack

Stories US-701..US-704 (epic file `prototype/stories/E7-hall-and-month-report.md`), requirements FR-RPT-01..04, BR-13, PERM-04, INV-03. Decisions: `decisions.md`, block E7 (`D-E7-01`..`D-E7-14`). Nothing here is approved; Gates A and B are simulated (`"synthetic": true`).

E7 is read-only: no migration, no seed file, no write route, no platform file touched. It owns `#/report`, `#/report/:hallId`, `#/report/:hallId/guide`, `#/report/privacy` and `/api/report/*`; only Santa (PERM-04) may use them.

## Slices (run in this order)

| Order | Slice | Stories | Cases | blockedBy | Size | Builds |
|---|---|---|---|---|---|---|
| 1 | `report-privacy` | US-703 | AC-7031, AC-7032, AC-7033, AC-7034 | none | S | `GET /api/report/privacy`; k from `config.min_group_size`; `cell`, `totalCell`; page `#/report/privacy`; shared cell/note UI parts |
| 2 | `report-cards` | US-704, US-701 | AC-7011, AC-7012, AC-7013, AC-7041, AC-7042 | `report-privacy` | L | `GET /api/report/halls`, `GET /api/report/halls/:hallId/cards`; page `#/report` (selector) and `#/report/:hallId`; BR-13 days |
| 3 | `report-guide` | US-702 | AC-7021, AC-7022, AC-7023 | `report-cards` | M | `GET /api/report/halls/:hallId/guide`; page `#/report/:hallId/guide` |

Every slice covers unit, api, ui and security across its cases. The case ids follow `AC-<story number><n>` (US-701 -> AC-701n, US-702 -> AC-702n, US-703 -> AC-703n, US-704 -> AC-704n).

## Decisions in one paragraph

k is 5 until the Council sets it, read from `config.min_group_size` (invalid or empty falls back to 5, `source: "default"`). Only counts of events per hall and month are hidden when 0 < c < k: notes, new asks, already-there asks. Stations with a role ("x of y"), open requests at stations with no role, the days average with its request count, sheets in binders and open questions are shown as they are. No totals are shown anywhere, so nothing can be subtracted; `totalCell` hides any total whose cells include a hidden one, should one ever be added. No role, Santa included, sees halls side by side: one hall per API call and per screen, chosen with a selector, nothing pre-selected, no "all halls". No target is shown for days (ROQ-25); the baseline is UNKNOWN. Days follow BR-13 computed from `card_history` (first `current` row after each card's flag row; retired cards ignored); one decimal, "2.1 (1 request)", "—" when none. The US-704 acceptance criteria that the story lacks are D-E7-05.

## Seed numbers the tests rely on

R-4 (Woodcraft) closed after 2.104 days -> "2.1 (1 request)"; R-1, R-2, R-3, R-5 open at stations that have a role; stations with a role: Electronics 9 of 9, Woodcraft 2 of 3, Textiles 2 of 3, Books & Games 3 of 3, Assembly & Wrapping 2 of 3, Repair & Refurbish 3 of 3; notes per hall and month: Electronics 0, 1, 1 and Woodcraft 1, 1, 0 for 2026-10, 2026-11, 2026-12; ask counts for Electronics only (new/repeat 14/5, 7/16, 2/9); 17 printed, 4 open guide questions in Electronics. At k = 5 the notes cells of 1 are hidden, Electronics 2026-12 new asks (2) is hidden and 2026-10 already-there (5) is shown.

## Run commands (from `products/station-cards`)

```
npm ci --ignore-scripts --no-audit
npx playwright install chromium            # once, if the browsers are missing
python ../../dark-factory/quality-gates/run.py plan stories/<slice>/story.json checks.json
# build one slice (adapt to the factory CLI in use), in the order above, then:
npm run lint
node --test tests/*.unit.test.mjs
PORT=43297 npx playwright test report-privacy      # then report-cards, report-guide
PORT=43297 npx playwright test                      # whole product
```

## What the platform could not support (for the platform owner)

- Slices 2 and 3 list context files that earlier slices create (`app/ui/report-privacy-parts.mjs`, `app/ui/report-cards-parts.mjs`): they exist only after those slices are built, so "context paths exist" can be checked for slice 1 only until then.
- No HTTP way to create requests, notes or a `config` value on this branch (E3 and E5 write APIs live on other branches; `/api/test/*` has no data endpoint). API and UI tests therefore use the shared seed only; richer states are unit tests that start the app in-process and change rows by SQL (D-E7-14). Extending the shared seed was rejected: it would change `SEED.counts` for other epics.
- Nobody owns a way to set `config.min_group_size` (D-E7-12): E1 owns the table, E8 the go-live documents.
- If a role's landing page is not built on a branch, the shell shows "Not available" instead of redirecting; UI tests accept both.
- Contracts are 10 to 15 KB, over the 2 to 5 KB guide, because the oracle writer needs exact response bodies and texts; each flow prompt was estimated at 30 to 35 KB of the 45 000 limit.
