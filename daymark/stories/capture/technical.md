# Technical note · S-001 / H-01 (rehearsal only)

**Gate A: PENDING · No human approval · Synthetic input**

**Stack:** Node 24, loopback HTTP server, vanilla JS client. No database or external services.

**Session:** Each browser gets an isolated HttpOnly cookie session holding an in-memory task list that expires after inactivity.

**API:**
- `POST /api/tasks` accepts `title` (trimmed, 1 to 80 characters) and `area` (Studio, Home or Errands). Blank, over-length or unknown-area input is rejected with an explicit error and is never saved silently.
- `GET /api/tasks` returns only the calling session's list.

**Rendering:** Titles render as literal text, with no HTML interpretation.

**Open:** Baseline, target and timeframe are UNKNOWN. Session expiry and restart behavior need confirmation during rehearsal.