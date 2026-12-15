**Rehearsal note: S-003 Star priorities and Focus view (H-03)**

Rehearsal only. No human approval. Gate A pending.

**Hypothesis (H-03, unverified):** Makers with busy lists may find important tasks faster when they can star them and switch to a Focus view.

**Scope:** Star and unstar tasks. All and Focus views. Focus shows only starred tasks, including completed ones. Empty state with a way back. Stars persist across reload. Stars never change completion. Invalid flags are rejected. No cross-browser changes.

**Candidate design:** Node 24 on loopback HTTP with vanilla JS. `PATCH /api/tasks/:id` accepts only a boolean `starred` and rejects other values. Each browser has an isolated HttpOnly cookie session. Task lists live in expiring in-memory storage. Focus is a client-side filter. No database or external services.

**Assumptions:** Stars are lost after inactivity expiry or a server restart.

**Metric:** Baseline, target and timeframe are UNKNOWN. No outcomes are claimed.