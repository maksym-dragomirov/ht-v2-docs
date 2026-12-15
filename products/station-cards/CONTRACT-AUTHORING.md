# Contract authoring guide (per epic)

Used by the agent that turns one epic's user stories into factory-ready slices. Read `ARCHITECTURE.md` and `decisions.md` first.

## Inputs (read-only, outside the repo)

`C:\Users\maksy\IdeaProjects\ai-hackathon-v2-team-4-docs-prototype-coverage-analysis\prototype\`:
`stories/E<n>-*.md` (your epic), `stories/README.md` (constraints INV/NFR, cross-epic gaps), `requirements.md` (BR/FR/ST/PERM/EX/ROQ ids), `domain-schema.sql`, `README.md`, `screens/*.png` (look at the ones your epic shows), `app/index.html` (the prototype, for exact wording and behaviour).

## What you produce (no builder code; commit it in your worktree)

1. **Decisions** in your marker block of `decisions.md` (`D-E<n>-01`...). Resolve EVERY open question your epic touches: each NOT READY story, each READY-with-caveat, each ROQ/SG named in your epic file. Nobody is available to ask, so decide from the whole project (privacy invariants INV-01..07 always win; prefer the simpler, safer, more reversible choice; prefer what the prototype does when nothing contradicts a stakeholder condition). Table columns: ID, story, open question (ROQ/SG), decision, reason, reversible?, human to confirm.
2. **Slices**: group the epic's stories into factory slices. One slice = 1-2 user stories, **3-5 cases**, one backend module + one UI page module + four test files. Slice slug: lowercase, `[a-z][a-z0-9-]*`, prefixed by epic topic (`register-halls`, `cards-edit`, ...), unique across the product. Order them with `blockedBy` only within your epic.
3. For each slice `stories/<slice>/story.json` and `stories/<slice>/flow.json`, modelled on `trials/blind/stories/discount/*.json` (read them). Rules:
   * `"synthetic": true`. Gates A and B are simulated for this run; `decisions.md` is the review artifact.
   * `cases[].id` MUST match `AC-[0-9]{2,}`: use `AC-<story number><n>`, e.g. US-302 case 2 -> `AC-3022`, never more than 9 cases per story number. `suites` are among `unit|api|ui|security`; every slice covers all four suites across its cases, and every Gherkin scenario / AC of the story maps to a case (a case may bundle several scenarios of one story; keep `given/when/then` precise, with exact quoted texts and numbers from the story).
   * Cover privacy and permission boundaries in `security` cases (forbidden roles -> 403 with `{"error":"Forbidden"}`, refused inputs, no stored name/author/time).
   * `flow.json.contract` is the **only** thing the builders get besides `context_files`; it is also handed to an independent oracle writer who has never seen the builders' code. So it must fully specify the externally observable behaviour: every endpoint (method, path, perm, request JSON, response JSON with field names and examples, status codes, error messages), UI route(s), exact visible texts (quote the stories), `data-testid`s per ARCHITECTURE.md section 6, states (empty/error), DB tables and columns used (paste the needed DDL excerpt), which platform helpers to use, and test guidance (seed ids and values the tests may rely on, `resetDb`, `asRole`, tag test names with `[AC-xxxx]`, `node:test` for unit tests on pure functions exported by the module, Playwright `request` for api/security, `page` for ui). Be concise but unambiguous; target 2-5 KB.
   * `files`: backend-engineer -> `app/modules/<slice>.api.mjs`; frontend-engineer -> `app/ui/<slice>.page.mjs` (and optionally `app/ui/<slice>-parts.mjs`); qa-engineer -> `tests/<slice>.unit.test.mjs`, `tests/<slice>.api.spec.mjs`, `tests/<slice>.ui.spec.mjs`, `tests/<slice>.security.spec.mjs`. Builders never edit platform-owned files, migrations or seeds.
   * `context_files`: only what the builders need (usually `app/modules/health.api.mjs`, `app/ui/home.page.mjs`, `app/ui/dom.mjs`, `app/ui/common.mjs`, `tests/helpers.mjs`, `app/shared/permissions.mjs`, plus the previous slice's module and page when this slice extends it). The whole prompt must stay under 45 000 characters (`max_input_chars`), so do not add big files (no `migrations/001_core.sql`, no `ARCHITECTURE.md`; excerpt what matters into the contract).
   * `resolved`/`blockedBy`: same-epic slices only. Cross-epic data (e.g. a request that E3 creates, a card E2 edits) is set up by tests through SQL-free HTTP of the *seed data* or through the test endpoints, never by importing another epic's module. If a slice needs rows that the seed does not contain, specify an epic seed file `seed/E<n>_<nn>_*.sql` that YOU write.
4. **Migrations/seed deltas** your slices need: write them yourself as `migrations/E<n>_<nn>_<name>.sql` / `seed/E<n>_<nn>_<name>.sql` (applied after `001_core.sql`; no PRAGMA inside a migration). Only alter tables your epic owns (ARCHITECTURE.md section 3). Run `node --test tests/*.unit.test.mjs` and `npx playwright test platform` to prove the platform still passes with your migration.
5. `epics/E<n>/README.md`: slice table (slice, stories, case ids, blockedBy, estimated size), the order to run them, the decisions summary, and the exact run commands.
6. Validate offline for every slice: `python ../../dark-factory/quality-gates/run.py plan stories/<slice>/story.json checks.json` must succeed (run from `products/station-cards`), and `flow.json` paths must exist/parse. Fix until clean.
7. Commit on your epic branch (`git add` only your files; message ends with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`). Do not push. Do not touch `dark-factory/`, `trials/`, other epics' files or the shared platform files. Edit `decisions.md` only inside your own BEGIN/END block.

## Environment

Work only in your assigned worktree (absolute path given in your task), in `products/station-cards`. Run `npm ci --ignore-scripts --no-audit` there once (and `npx playwright install chromium` if tests need it). Use the unique `PORT` you were given for anything that starts a server.

## Report back (<= 200 words)

Slices (name, stories, case count), number of decisions, anything the platform could not support (list precisely; do not edit platform files), validation results.
