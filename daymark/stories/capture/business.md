**Gate A: PENDING** · Rehearsal only · No human approval

**Source:** S-001 (synthetic brief, no real user data)
**Hypothesis ID:** H-01

**Affected user:** One maker on a single laptop (local demo).
**Problem:** Makers want to unload a short task checklist without losing it on reload.
**Current alternative:** UNKNOWN (collection: ask rehearsal participant how they track tasks today).

**Slice (MVP):** Capture a trimmed title (max 80 characters) with area Studio, Home or Errands. Reload in the same browser session restores the list. Blank, over-length and unknown-area inputs are rejected. Text renders literally. Lists are isolated per browser.

**Metric:** Baseline UNKNOWN (collection: timed local rehearsal task). Target UNKNOWN. Timeframe UNKNOWN. Guardrail: rejected input must not save silently.

**Excluded:** Persistence past session expiry or server restart, real user data, external publication.

**Hypothesis invalidated if:** Session data expires during normal use, or a list appears in another browser.