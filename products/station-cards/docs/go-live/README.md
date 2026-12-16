# Go-live documents (epic E8)

Drafts for human review, prepared 2026-12-15 by a build agent. None is signed, sent or approved. Every value that needs a person says `UNKNOWN — needs <who>`.

| File | Story | What it is | State |
|---|---|---|---|
| `operating-record.md` | US-805 (NFR-10) | Owner, host, patcher, January caretaker, 3 a.m. December contact; sign-off by IT and the content owner | Template, all values UNKNOWN |
| `works-council-handout-record.md` | US-806 (NFR-11) | Record that the Council received the design, outside October to December | Template, not sent |
| `works-council-design-summary.md` | US-806 | One-page design summary for the Council | Draft, not issued; regenerate after the merge |
| `pre-use-check-log.md` | US-807 (NFR-12) | Automated cross-browser, print and 375 px results, and the five human checks | Section A run on the platform only; section B empty |
| `logging-and-retention.md` | US-804 AC3 | What is and is not logged; retention; questions for IT | Draft; IT's log UNKNOWN |
| `sign-in-seam.md` | US-802, ROQ-21 | What a production sign-in adapter must satisfy | Decision record, no code |

## Go-live gate (all must be true; today none is)

1. `operating-record.md` complete and signed (US-805).
2. Design handed to the Works Council outside October to December and receipt recorded (US-806).
3. `pre-use-check-log.md` sections A2 and B complete (US-807).
4. The header role stand-in is replaced or fronted as `sign-in-seam.md` requires (requirement 5); until then the tool is a demo and must not be reachable by anyone it is not meant for.
5. IT's security log answered in writing (`logging-and-retention.md`, US-804 AC4).
6. `ENABLE_TEST_API` and `SEED` are unset on the host.

Automated checks that back these documents run with the factory slices `access-pages`, `access-actions`, `access-privacy` and, for the pre-use log, `npx playwright test -c playwright.golive.config.mjs`.
