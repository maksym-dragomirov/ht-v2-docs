# Sign-in: what a production adapter must satisfy (ROQ-21, D-E8-04)

Status: decision record and documented seam, not code. Draft for human review (2026-12-15). Nothing is approved. The platform stands in for sign-in with two request headers (D-P03); this page says what replaces them.

## Today (FACT)

`app/identity.mjs` reads `x-role` and `x-hall` from each request and returns `{ role, hall }` or an error. The UI's "Working as" switch sets them from `sessionStorage`. The permission matrix (`app/shared/permissions.mjs`) and the harness check every route against `role` and `hall` (PERM-07). Handlers receive `ctx.role`, `ctx.hall` and nothing about the request, address or headers. **A header is spoofable: anyone who can reach the port can claim any role. This build is a demo, not access control.**

## The seam

The only place that decides who is acting is `identify(headers) -> { role, hall } | { error }` in `app/identity.mjs`. A production adapter replaces the body of that one function (and the server's trusted source of headers) and keeps its result shape. Nothing else in the app may learn who a person is.

## What the adapter must satisfy (each is a go-live condition, all UNKNOWN until answered)

| # | Requirement | Source | Status |
|---|---|---|---|
| 1 | No shared role logins. Whoever signs in is an individual, resolved outside this tool. | `PIP-33` | UNKNOWN — needs IT (Pip), the Works Council (Eira) and Helga to agree (ROQ-21) |
| 2 | The individual identity is hidden from the tool: the adapter maps it to `role` (and `hall` for hall-limited roles) and drops the rest. The result carries no name, number, e-mail, group list or session id; `ctx` stays free of them. | `PIP-33`, `EIR-39` | UNKNOWN — mechanism needs IT |
| 3 | No activity log of who read or did what, in the tool or in the adapter. Any IT access log must not be joined with app data or used for rostering, performance, contracts or rehiring, and secondary use goes to the Council first. | `EIR-18`, `EIR-39` (a)-(c) | UNKNOWN — what IT's log keeps is open (see `logging-and-retention.md`) |
| 4 | Roles come from IT-held data (group to role, and hall for the two hall-limited roles), not from this database. The tool stores no person-to-role table. | NFR-03, D-P05 | UNKNOWN — needs IT |
| 5 | The browser can no longer choose its role. The identity source is a proxy or identity layer that **removes any client-supplied `x-role` and `x-hall`** and sets its own; the app listens only on the loopback or an internal address behind it. The "Working as" switch is removed or disabled in operation. | D-P03 | Not built; needs a decision on the proxy (IT) and a small UI change |
| 6 | Fail closed: a request with no resolvable identity is treated as `anyone` (PERM-05 only), never as a role with more rights. A malformed identity is refused (400), as `identify` does now. | PERM-07 | FACT for the current function; keep |
| 7 | The matrix does not change. `can()`, `pagesFor()` and `canOpenPage()` keep working on `role` and `hall`; the route audit (`auditRoutes`) and the access tests keep passing unchanged. | US-801, US-802 | FACT |
| 8 | The adapter ships with its own tests: spoofed `x-role`/`x-hall` from a client are ignored or refused; no response, header or database row holds the individual identity; stdout stays one line. | `[AC-8041]`, `[AC-8044]` | To write with the adapter |

## Open points (not decided here)

* Who the individuals are and which group maps to which role: UNKNOWN — needs IT and the content owner.
* Whether the station responsible is limited to one station, not only one hall (PERM-02 for the station responsible is unresolved): UNKNOWN — needs Santa and the Works Council. D-P04 keeps "station responsible = hall responsible".
* Whether the 1 December freeze sign-off and Helga's written view are needed (ROQ-27): UNKNOWN — needs Pip and Helga.

## Go-live gate

The tool must not be reachable by anyone but the people it is for until requirement 5 is met. Recorded as a gate in `README.md` of this folder.
