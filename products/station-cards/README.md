# Station Cards

The office web app for the factory chain halls -> stations -> boards -> cards. When a board changes at a station, its paper cards are stopped (STOP card), the responsible updates the digital card, and the new paper card is confirmed on the floor. Around that: anonymous near-miss notes, a station guide (a Q&A binder per station) and a hall-and-month report.

This is the shared platform foundation; the eight epics are added on top as separate files. Everything is demo data (invented halls, stations and cards from the team's prototype). Draft for human review; nothing here is approved.

Needs Node 24 and Python 3 (only for the check scripts).

## Run

```
npm ci --ignore-scripts --no-audit
npm start                      # http://127.0.0.1:43290  (PORT=... to change)
```

`npm start` uses `./data/station-cards.db` (created on first run, empty). For the demo data run with an in-memory or fresh database and seed:

```
SEED=1 DB_PATH=:memory: npm start        # bash
$env:SEED='1'; $env:DB_PATH=':memory:'; npm start   # PowerShell
```

Open the app and pick a role in "Working as" (default Santa). There is no sign-in (decision D-P03).

## Test

```
npx playwright install chromium   # once
npm run lint
npm test                          # unit tests (node:test)
npm run e2e                       # api, ui and security specs against a server started by the config
```

`npm run e2e` starts its own server on `PORT` (default 43290) with `DB_PATH=:memory: SEED=1 ENABLE_TEST_API=1`. Results (junit, html) go to `PROOF_DIR/PROOF_SUITE` (default `.delivery/manual/all`). `checks.json` lists the nine gates: lint, build, secrets, sast, dependencies, unit, api, ui, security.

## Where things are

| Path | What |
|---|---|
| `ARCHITECTURE.md` | The technical overview: contracts, ownership map, test and data-testid conventions, how to add an epic |
| `decisions.md` | Decisions the build agents made, for review |
| `app/server.mjs` | Harness: modules, permissions, static files, test API |
| `app/modules/*.api.mjs` | API modules (auto-discovered) |
| `app/ui/*.page.mjs`, `app/ui/shell.mjs` | UI pages (auto-discovered) and the shell |
| `app/db.mjs`, `migrations/`, `seed/` | Database wrapper, schema, demo data |
| `scripts/extract-seed.mjs` | Regenerates the seed from the prototype (`node scripts/extract-seed.mjs [prototype-dir]`) |
| `tests/` | `helpers.mjs` and the platform tests (`platform.*`) |
