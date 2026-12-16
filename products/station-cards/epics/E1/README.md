# Epic E1: Hall and station register

Contract set for the factory. Stories US-101 to US-105 from `prototype/stories/E1-hall-and-station-register.md`. Decisions: `decisions.md`, block E1 (`D-E1-01` to `D-E1-17`). Everything is synthetic (Gates A and B simulated); nothing here is approved.

## Slices

| Order | Slice | Stories | Case ids | blockedBy | Backend / UI page | Size |
|---|---|---|---|---|---|---|
| 1 | `register-halls` | US-101, US-102 | AC-1011, AC-1012, AC-1021, AC-1022, AC-1023 | - | `#/halls`, `#/halls/:hallId` | M (read only, two views) |
| 2 | `register-stations` | US-103, US-104 | AC-1031, AC-1032, AC-1041, AC-1042, AC-1043 | register-halls | `#/stations/:stationId`, languages form | M |
| 3 | `register-catalogue` | US-105 (b boards, c roles) | AC-1051 to AC-1055 | - | `#/admin/catalogue` | M |
| 4 | `register-admin` | US-105 (a halls and stations) | AC-1056 to AC-1059 | register-halls, register-catalogue | `#/admin` | L (two panels, six write routes) |

Slices 1 and 3 have no dependency and can run in parallel; 2 needs 1; 4 needs 1 and 3. Run order: `register-halls`, `register-catalogue`, `register-stations`, `register-admin` (or 1, 2, 3, 4).

Every slice covers unit, api, ui and security. Every Gherkin scenario of US-101..US-103 and US-105 maps to a case; US-104 is replaced by "set a station's reading languages" (D-E1-01). Where a story scenario needs a state the seed lacks (a hall with exactly one open request, a station with no cards), unit tests build it in an in-memory database and API/UI tests create it through the slice's own admin API.

## Interfaces to other epics

* Fixed link test ids on the tile and the station page: `link-station-cards`, `link-station-notes` (only when open notes > 0), `link-station-guide` (CROSS-EPIC). E1 tests assert existence and href, not the target pages.
* Reads `hall_tile` and `station_tile` views and counts printed `guide_question` rows; writes only `hall`, `station`, `board`, `responsible` and `station_language_setting`. No migration, no seed file.
* The other places of the US-103 gap (queue row, notes page, report) are E4, E5, E7 (D-E1-07).

## Decisions in one paragraph

Languages are per station, English implied, workers only counted and never listed (D-E1-01/02). Santa and the halls administrator administer, others read (D-E1-03). Retiring a station, board or hall that still has cards or stations is refused with a clear 409 message; roles are deleted when unused, no migration (D-E1-09/10). Open-notes count visible to every role that sees the hall (D-E1-04).

## Run commands

From `products/station-cards` (Node 24, Python 3.11+; use `PORT=43291` in this checkout):

```sh
npm ci --ignore-scripts --no-audit
npx playwright install chromium
python ../../dark-factory/quality-gates/run.py plan stories/register-halls/story.json checks.json     # offline check, each slice
python ../../dark-factory/factory.py run stories/register-halls/flow.json --rehearsal --routing factory-routing.json
python ../../dark-factory/factory.py run stories/register-catalogue/flow.json --rehearsal --routing factory-routing.json
python ../../dark-factory/factory.py run stories/register-stations/flow.json --rehearsal --routing factory-routing.json
python ../../dark-factory/factory.py run stories/register-admin/flow.json --rehearsal --routing factory-routing.json
PORT=43291 npx playwright test platform                # the platform suite must stay green after each slice
```

Advance to the next slice only after the previous one passed and verify the prerequisite independently, as in `trials/blind/README.md`. Write `factory-metrics/<slice>.json` per slice as described in `factory-metrics/README.md`.

## Contract size

Each `flow.json` contract is 9 to 11 KB, above the 2-5 KB target because the stories carry exact texts, seed numbers and test recipes; with the six platform context files a prompt stays well under `max_input_chars` (45 000). If a builder prompt grows past that once earlier slices are added, drop `app/ui/home.page.mjs` and `app/modules/health.api.mjs` from `context_files` first.
