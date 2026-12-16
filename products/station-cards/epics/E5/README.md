# E5 Anonymous near-miss notes: slices and run order

Draft for human review; Gates A and B are simulated (`"synthetic": true`). The review artifact is the E5 block in [`decisions.md`](../../decisions.md) (D-E5-01 to D-E5-15). Source: `prototype/stories/E5-anonymous-near-miss-notes.md` (US-501 to US-505).

## Slices

| Order | Slice | Stories | Cases | blockedBy | Size (estimate) |
|---|---|---|---|---|---|
| 1 | `notes-leave` | US-501, US-502, US-503, US-505 | AC-5011 (unit, api, ui), AC-5012 (unit, security), AC-5021 (unit, api, ui), AC-5031 (unit, api, ui), AC-5051 (unit, api, ui) | none | Medium: one validator (pure, table-tested), two routes, one page |
| 2 | `notes-handle` | US-504 (and the responsible's side of US-505) | AC-5041 (unit, api, ui), AC-5042 (api, ui), AC-5043 (unit, security) | `notes-leave` | Small: one pure sort, two routes, one page |

Why two slices and four stories in the first: one POST route, one validator and one page serve US-501 to US-503 and US-505; splitting them would make two slices own the same route or edit each other's module (D-E5-15).

## Files

| Kind | Path |
|---|---|
| Migration (written by the contract author, platform tables untouched) | `migrations/E5_01_notes_policy.sql`: config row `notes_min_workers = '3'`; triggers `near_miss_note_no_reopen` and `near_miss_note_fixed` |
| Seed | none (the seed's 4 notes are enough; tests create more through `POST /api/cards/:code/notes` with the frozen clock) |
| Builders | `app/modules/notes-leave.api.mjs`, `app/ui/notes-leave.page.mjs`, `app/modules/notes-handle.api.mjs`, `app/ui/notes-handle.page.mjs` |
| QA | `tests/notes-leave.{unit.test,api.spec,ui.spec,security.spec}.mjs`, `tests/notes-handle.{...}` |

## Routes and pages (CROSS-EPIC)

UI: `#/cards/:code/note` (leave a note, page id `note-leave`, section `note`), `#/stations/:stationId/notes` (read and handle, page id `station-notes`). API: `GET /api/notes/offer/:code`, `POST /api/cards/:code/notes`, `GET /api/stations/:stationId/notes`, `POST /api/notes/:noteId/dealt-with`.

## Decisions in one paragraph

Separate leave-note page reached from E2's `link-leave-note`; notes left at the office tool only (no floor screen, no paper slips); small-station rule from the anonymous worker count with `config.notes_min_workers` (default 3, writable only by the platform owner, headcount never shown); notes also refuse names after trigger words (bare names pass, EX-09 accepted); stored fields are card, server month and trimmed text only, extra fields are rejected, nothing is echoed; PERM-02 is checked on the server by hall scope; "dealt with" is one way by route and by trigger; list order is open first, then newest month first.

## Run (from `products/station-cards`, one slice at a time, in this order)

```
npm ci --ignore-scripts --no-audit
python ../../dark-factory/quality-gates/run.py plan stories/notes-leave/story.json checks.json
python ../../dark-factory/factory.py run stories/notes-leave/flow.json --rehearsal --routing factory-routing.json
python ../../dark-factory/factory.py run stories/notes-handle/flow.json --rehearsal --routing factory-routing.json
```

Use `PORT=43295` (or any free port) for anything that starts the server; `playwright.config.mjs` reads it. `notes-handle`'s `context_files` name the two `notes-leave` files, which exist only after the first slice is built.

## Known platform gaps (raised, not edited)

See D-E5-14: `[P-1]` in `tests/platform.unit.test.mjs` hard-codes the migration list; no shared place for the name and time patterns that E6 also needs.
