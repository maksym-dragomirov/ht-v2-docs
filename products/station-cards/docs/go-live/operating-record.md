# Operating record: who runs the tool (US-805, NFR-10)

Status: TEMPLATE, draft for human review (prepared 2026-12-15). Nothing is approved or signed. Every value below is UNKNOWN until the named person fills it in. Do not fill a row with a guess or with a role that nobody has accepted.

Why this exists: Pip's one "no" is an app with no named owner (`PIP-32`); Santa wants the whole-year cost and a named owner (`SAN-18`). Pip: hosting is small, "it's the year after, when nobody remembers who looks after it, that costs the time."

## 1. People (US-805 AC1)

One row per duty. "Named person" must be a person or an accountable team who has said yes.

| Duty | What it covers | Named person | Contact (work address, phone) | Accepted on | Deputy |
|---|---|---|---|---|---|
| Owner (content owner) | Owns card text and the station guide; answers for what the tool says; decides content questions | UNKNOWN — needs the named person | UNKNOWN — needs the named person | UNKNOWN — needs the named person | UNKNOWN — needs the named person |
| Host | The machine in the North Pole data centre it runs on; start, stop, restart; the port; no outbound data flow; no integration with LISTA, FORGE, StockKeeper, Compass or ElfHR (NFR-02) | UNKNOWN — needs the named person | UNKNOWN — needs the named person | UNKNOWN — needs the named person | UNKNOWN — needs the named person |
| Patcher | Operating system and Node 24 updates. The app has zero runtime dependencies (D-P01); only Node and the OS need patching | UNKNOWN — needs the named person | UNKNOWN — needs the named person | UNKNOWN — needs the named person | UNKNOWN — needs the named person |
| January caretaker | The January review of the station guide, the season-end tidy-up, the backup check, and a restore test | UNKNOWN — needs the named person | UNKNOWN — needs the named person | UNKNOWN — needs the named person | UNKNOWN — needs the named person |
| 3 a.m. December contact | The person woken when the tool is down in the season (October to December); reachable at night; knows the restart steps in section 3 | UNKNOWN — needs the named person | UNKNOWN — needs the named person | UNKNOWN — needs the named person | UNKNOWN — needs the named person |

## 2. Decisions that belong to the same sign-off

| Item | Needed? | Value |
|---|---|---|
| 1 December freeze sign-off | Contradiction in the sources: a hall-office app touching no core system needs none (`PIP-17`); a page reachable from phones does (`PIP-16`). ROQ-27. | UNKNOWN — needs Pip (IT) |
| Helga Vinter's written view on whether internal card text and role names are a new use of data | Pip wants it even for internal card text (`PIP-32`) but could not point to the rule (`PIP-35`); Helga reads her remit as family data. ROQ-27. | UNKNOWN — needs Helga and Pip |
| Mrs. Claus's sign-off | Pip named it as a likely requirement (`PIP-16`). | UNKNOWN — needs Pip |
| Whole-year cost (hosting, patching, caretaker time) | Santa asked for it (`SAN-18`). Pip would not quote one (`PIP-32`). | UNKNOWN — needs IT and the owner |
| Who administers halls, stations, roles and workers (ROQ-05, ACT-03) | Nobody volunteered; Pip: "I already am, more or less". | UNKNOWN — needs the named person |

## 3. Facts the people above can rely on (FACT, from the repository)

* Start: `node app/server.mjs` (or `npm start`); Node 24. Listens on `127.0.0.1:<PORT>` (default 43290). Behind a proxy that sets the role headers (see `sign-in-seam.md`).
* Data: one SQLite file, `DB_PATH` (default `./data/station-cards.db`), WAL mode. Back up the file together with its `-wal` and `-shm` files, or stop the process first. Backup schedule and retention: UNKNOWN — needs IT.
* `ENABLE_TEST_API` and `SEED` must be unset in operation (the test endpoints reset the database). `npm start` leaves them unset.
* Logging: none (`logging-and-retention.md`).
* Restart check: `GET /api/health` returns `{"ok":true}`.

## 4. Signatures (US-805 AC2)

| Who | Name | Date | Signature |
|---|---|---|---|
| IT | UNKNOWN — needs IT (Pip Kettleby or the person he names) | UNKNOWN | UNKNOWN |
| Content owner | UNKNOWN — needs the named person | UNKNOWN | UNKNOWN |

## 5. Done when

- [ ] Every cell in section 1 holds a named person who has accepted (US-805 AC1).
- [ ] IT and the content owner have signed section 4 (AC2).
- [ ] Section 2 rows are each answered or explicitly "not needed" by the person who can say so (AC3, ROQ-27).
