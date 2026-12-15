# Station Cards: design summary for the Works Council (one page)

Status: DRAFT, not issued. Prepared 2026-12-15 by a build agent from `ARCHITECTURE.md` and `decisions.md` (platform decisions D-P01 to D-P15 and epic E8). Regenerate it from those two files after every epic is merged and before it is issued. Date of issue: UNKNOWN — set when handed over; it must fall between 1 January and 30 September (NFR-09, NFR-11). Nothing here is approved by anyone.

**What it is.** An office web app: halls, stations, boards, cards. When a board changes at a station its paper cards are stopped, the responsible updates the digital card, and the new paper card is confirmed. Around that: anonymous near-miss notes, a station guide (a printed Q&A binder), and a report of counts. The floor reads paper only; no screen or phone is needed at the bench (NFR-01).

**What it keeps.** Card text and its revisions, the card's status history (status and system time, no person), change requests (station, board, reason), near-miss notes (card, month, text), guide questions and answers, and counts by hall and month. A card owner is a role, never a name. Nothing stores who wrote a note, asked a guide question, opened a page or confirmed a change.

**What it does not keep.** No request or read log, no page analytics, no per-user activity log, no cookies, no `localStorage`, no third-party requests; a failed request shows a generic message, never a stack (D-P12, ARCHITECTURE section 8). Automated tests (epic E8, slice `access-privacy`) scan the running process, the source, the served files, the browser session and the database schema for this on every change once the slice is built.

**Who sees what.** Six roles. Santa sees everything including the report. The board changer sees only change requests. The halls administrator sees halls, stations, cards, workers, notes, the guide and the Cards queue, not requests or the report. A hall responsible and a station responsible see their own hall. Anyone at the station has no screen and leaves nothing but a paper card to read. Every action is checked on the server, not only hidden in the screens (PERM-07; D-P04). The report shows counts by hall and month only.

**Where it runs.** Inside the North Pole data centre, alongside core systems, touching none of LISTA, FORGE, StockKeeper, Compass or ElfHR, with no outbound data flow (NFR-02). One Node program with no runtime dependencies and one SQLite file (D-P01, D-P06).

**How people sign in.** They do not, in this build: the role is chosen with a "Working as" switch and sent in two headers. That is a demo stand-in and is spoofable. What a real sign-in must satisfy (no shared logins, individual identity hidden from the tool, no activity log, a proxy that strips client-set role headers) is written in `sign-in-seam.md`. The tool must not go live before that is settled.

**What is still open and is not decided by the design.**

| Open item | Who decides |
|---|---|
| What IT's own security log records and keeps; whether it identifies elves (ROQ-21) | IT, the Council, Helga |
| Minimum group size for every report cell; `config.min_group_size` is empty (ROQ-16) | The Council |
| Whether notes are allowed on small stations (ROQ-12) | The Council |
| Who may see two halls side by side (ROQ-17) | The Council |
| Whether the `worker` table (an anonymous code, station, years of experience, language per elf) should exist at all. Eira's first answer to storing which station each elf worked was no (`EIR-23`); languages are held per station instead (D-P05), but the table and 60 demo rows remain | The Council, Saga |
| Where an elf leaves a near-miss note when there is no screen (ROQ-22); the tool builds no floor screen | The team, Eira |
| Backup retention of the database | IT |

**What the Council is asked.** Whether it accepts this design on its five written conditions (`EIR-39` a to e: IT log access and retention; logs never joined with app data or used for rostering, performance, contracts or rehiring; secondary use goes to the Council first; a minimum group size; design in writing first), and to set the group size (ROQ-16). The Council's answers are recorded elsewhere, not in this document.

Sources: `ARCHITECTURE.md` sections 1, 5, 8; `decisions.md` D-P01, D-P03 to D-P06, D-P12, D-E8-01 to D-E8-14; requirements NFR-01 to NFR-03, NFR-09 to NFR-11, PERM-01 to PERM-07.
