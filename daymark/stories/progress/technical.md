# S-002 · Finish and reopen tasks (rehearsal)

**Rehearsal only. No human approval. Synthetic note. Gate B pending.**

Source: S-002. Hypothesis: H-02.

**Design candidate:** single Node 24 app on loopback HTTP, vanilla JS front end, one isolated HttpOnly cookie session per browser, tasks in expiring in-memory lists. No database or external services.

**Operation:** `PATCH /api/tasks/:id` with body `{"done": boolean}`. Repeating the same state returns success without change. Non-boolean values are rejected. Lookup is scoped to the caller's session, so another browser's task returns not found (candidate, to confirm).

**UI:** completed count, total and progress bar, shown at zero on an empty day.

**Limits:** sessions may expire on inactivity or server restart, so persistence across reload holds only while the session is live.

**UNKNOWN:** baseline, target, impact. No outcomes claimed.