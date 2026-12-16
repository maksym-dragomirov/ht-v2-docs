# E4 Work queues and notifications: factory slices

Source: `stories/E4-work-queues-and-notifications.md` (US-401, US-402, US-403) in the prototype pack. Simulated Gates A and B: [decisions.md](../../decisions.md) block E4 (`D-E4-01` to `D-E4-16`) is the review artifact. Nothing here is approved by a human.

E4 owns `#/cards-queue`, `/api/queues/*` and the nav badge `GET /api/queues/cards-count`. It adds **no migration and no seed**: everything is derived from `card.status` and `change_request`, and nothing is stored about who looked (INV-02, NFR-03).

## Slices

| Order | Slice | Stories | Case ids | blockedBy | Size | Files (backend / frontend / tests) |
|---|---|---|---|---|---|---|
| 1 | `queues-lists` | US-401, US-402 (Cards tab only) | AC-4011, AC-4012, AC-4013 (security), AC-4021, AC-4022 | none | S | `app/modules/queues-lists.api.mjs` / `app/ui/queues-lists.page.mjs` / `tests/queues-lists.{unit.test,api.spec,ui.spec,security.spec}.mjs` |
| 2 | `queues-notice` | US-403 | AC-4031, AC-4032, AC-4033, AC-4034 (security) | `queues-lists` | S | `app/modules/queues-notice.api.mjs` / `app/ui/queues-notice-panel.mjs` plus a small edit of `app/ui/queues-lists.page.mjs` / `tests/queues-notice.{unit.test,api.spec,ui.spec,security.spec}.mjs` |

Run `queues-lists` first, then `queues-notice` (it extends the first slice's page; its `context_files` name files that the first slice creates). The Requests tab count (US-402, second scenario) is E3's; the combined "Cards (6)" and "Requests (4)" check belongs to the final integration suite.

## Decisions in one paragraph

US-403 is decided as an in-app panel on the Cards queue page: a stateless list of open requests in the actor's scope, newest first, with no read state, no e-mail or SMS, Quality not notified (ROQ-04 out of scope). Hall responsible and station responsible see only their own hall (the platform has no station-level identity); Santa and halls administrator see all halls; board changer and anyone get 403 on every queue route. Zero is hidden in the nav by the page's `navCount` (the shell would print "(0)").

## Run commands (from `products/station-cards`, any shell)

```
npm ci --ignore-scripts --no-audit
npx playwright install chromium            # once
# offline plan check per slice
python ../../dark-factory/quality-gates/run.py plan stories/queues-lists/story.json checks.json
python ../../dark-factory/quality-gates/run.py plan stories/queues-notice/story.json checks.json
# once a slice is built (PORT is only a default; use your own free port)
npm run lint
node --test tests/*.unit.test.mjs
PORT=43294 npx playwright test api.spec.mjs ui.spec.mjs security.spec.mjs
PORT=43294 npx playwright test queues-          # E4 specs only
python ../../dark-factory/quality-gates/run.py verify stories/queues-lists/story.json checks.json
```
