# Logging, analytics and retention (US-804, NFR-03)

Status: draft for human review, prepared 2026-12-15 by a build agent. Nothing here is approved. Statements are labelled FACT (checked in the code or by a test), CUSTOMER OPINION, or UNKNOWN.

## What the tool keeps

| Item | Statement | Label | Where it is checked |
|---|---|---|---|
| Request or read log | No request log. The server has no logger and prints one line at start. | FACT | `[P-15]` and test `[AC-8041]` (process output) |
| Page analytics | No analytics. No third-party URL, cookie, `localStorage`, beacon or socket in any served file. | FACT | `[P-16]`, `[P-S6]`, `[AC-8042]`, `[AC-8044]`, `[AC-8045]` |
| Activity by person | No per-user activity log. No table or column holds a user, author, address, session or read time. Notes and guide questions carry no author, shift or time of day. | FACT | `[P-8]`, `[AC-8043]` |
| Errors | A failed request returns a generic message (`{"error":"Internal error"}`), never a stack. Nothing is written to disk. | FACT | `[P-S4]` |
| Browser storage | `sessionStorage` holds only `sc.role` and `sc.hall` (the "Working as" switch). It disappears when the tab closes. | FACT | `[AC-8045]` |

Retention of application logs: none (nothing is written, so there is nothing to keep or to delete).

The database holds card text, card history (status changes with a system time, no actor), requests, notes (card, month, text), guide questions and counts by hall and month. Its retention is a content decision, not a log decision: UNKNOWN — needs the content owner and the Works Council (ROQ-16 group size, ROQ-12 small stations).

## What the tool cannot answer: IT's own logs

IT security log: UNKNOWN — needs IT (Pip Kettleby named as owner of security logging; he could not give a default or a retention period, `PIP-28`; ROQ-21).

Why it matters: the Works Council would accept a technical log only if it holds nothing that points to an elf, is kept briefly, is used for security only and is written down (`EIR-18`), and its five written requirements on IT logs (access, purpose, retention; never joined with app data; secondary use goes to the Council first; minimum group size; design in writing first) are in `EIR-39`. Until IT states what its web server, proxy or firewall records for this tool, this document cannot close US-804 AC4.

Questions for IT, to be answered in writing before go-live (every answer UNKNOWN today):

1. Does the host, proxy or firewall in front of the tool write an access log? UNKNOWN — needs IT.
2. If yes: which fields (source address, time, path, user, role header), who may read it, how long it is kept, and can path and role header be left out? UNKNOWN — needs IT.
3. Is anything that identifies a person (individual login, workstation name) joined to requests for this tool? UNKNOWN — needs IT and the Works Council.
4. Backup retention of the database file: UNKNOWN — needs IT.

## Rules for every epic (enforced by tests)

* No `console.*` in browser code; in server code only the single start line.
* No file writes outside the database module; no reading of client address or user agent in a module.
* No table or column named for a log, session, user, actor, address or read time (`card_history` and `schema_migrations` are the only allowed names).
* The test API (`ENABLE_TEST_API=1`) stays off in operation; `npm start` does not set it.
