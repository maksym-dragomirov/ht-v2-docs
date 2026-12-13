---
artifact: adr
version: "1.0"
created: 2026-12-13
status: proposed
---

# ADR-0007: Python, FastAPI, SQLite and server-rendered HTML with print CSS, hosted inside the data centre beside the frozen systems

## Status

Proposed — awaiting Gate B human approval (not approved; Gate A is also unrecorded).

**Date:** 2026-12-13
**Deciders:** Pending. Drafted by the AI architect (Winston); the Tech Lead decides at Gate B.

## Context

- **FACT:** Build and test is 15 to 16 December and the demo is 17 December [S-019: slide 5]; the pod is about three engineers (24 engineers across 8 pods, [S-001]; A-039). The slice must be end to end and tested.
- **FACT:** The product's output is paper; the users are a handful of staff roles in hall offices, not thousands of elves (ADR-0001). Data volume: 9,000 index rows, 203 texts, 112 slides.
- **FACT:** The season freeze covers LISTA, FORGE, StockKeeper and Compass; anything new must run alongside; ElfHR and The Hollow are not on the freeze list. For a small internal app that touches none of the frozen systems, Pip said the freeze sign-off is not needed (his own view, one of two differing accounts), and he wants to know where it is hosted, who looks after it in January and who owns it afterwards [S-022: findings.csv, PIP-16, PIP-17, PIP-18] E-164.
- **FACT:** The Hollow has no structured fields for station, revision, language or permissions (Pip, [S-022: findings.csv, PIP-07]); we get text and index metadata only, and for the hackathon CSV exports.
- **FACT:** Hall paper is written by hand and laminated by someone in the hall [S-022: findings.csv, HAL-49]; legibility at arm's length with gloves matters [S-022: findings.csv, HAL-23].

## Decision

1. **Language and framework:** Python 3.12 or newer with FastAPI, Pydantic for all schemas (including model output schemas), Jinja2 templates, and HTMX only where a page needs partial updates. No JavaScript build step and no single-page app.
2. **Storage:** SQLite in WAL mode via SQLAlchemy, with Alembic-style migrations kept in the repo. One file per environment; daily file backup is an operations task (UNKNOWN who).
3. **Rendering for paper:** the same templates with `@page` print CSS for A5 cards and an A4 sheet; "Save as PDF" from the browser is the supported path, with a headless-browser PDF render in CI for snapshot and page-count tests. No document-engine dependency, no GTK or Office stack.
4. **Testing and quality tools:** pytest, Hypothesis (property tests for validators), Playwright (end-to-end and accessibility checks with axe), Ruff and mypy, Bandit and a dependency audit, pre-commit with a secrets scan; GitLab CI in the pod's repository.
5. **Packaging and hosting target:** one container image, run inside the NPE data centre, reachable only from the internal network, no outside exposure, running alongside and touching none of LISTA, FORGE, StockKeeper, Compass, ElfHR or The Hollow (read-only file import only). Named owner, support arrangement and January hosting must be written down before any pilot (Q-01). For the hackathon it runs on the pod's machines or the provided environment.
6. **Configuration:** one versioned config file (run mode, tiers, thresholds such as the 60-day validity and suppression cell of 5); secrets only from environment variables; no secrets in the repository or logs.
7. **No new dependency without a one-line justification in the PR**; pin versions and keep a software bill of materials.
8. **Role assertion.** The hackathon build has a role switcher on screen, visibly labelled "DEMO: roles are played". For any pilot a role cannot be chosen on screen: it comes from an IT-managed credential or group mapped to a role code at the door, and the Studio stores the role code only, not the identity (ADR-0004; A-047; Q-02). IT wants to know who signed in and the Council fears the access log, so this is unresolved and decided jointly by IT, the Council and Helga Vinter (PIP-33, EIR-39). Until then the verified-owner gate is a **process control, not a security control**: anyone with network access could claim a role. The Studio's own access log, if any, follows EIR-18 (brief, security only, nothing joined to app data).

## Consequences

### Positive

- Boring technology that three engineers and AI assistants can build, test and explain in two days; one process, one file database, no queue, no cache.
- Server-rendered pages and print CSS keep the artefact (paper) and the screen preview identical, which makes layout testable.
- Easy to hand to IT: one container, one database file, no inbound exposure.

### Negative

- SQLite and a single process cap concurrency and availability; adequate for a few staff users per hall, not for all six halls at scale. Upgrade path to PostgreSQL is a migration, listed as a post-pilot item.
- Browser "Save as PDF" varies slightly between browsers; mitigated by a pinned headless render for the golden print snapshots.
- Python concurrency model is not a concern at this volume, but model calls are slow; the UI uses a background task and a polling status for drafts.
- A stack chosen for speed may not match IT's supported stack (UNKNOWN, Q-01).
- Without an agreed role-assertion route (point 8) the verified-owner gate cannot be trusted in a pilot; this blocks pilot use, not the hackathon demo.

### Neutral

- If IT requires a different runtime, the domain code (validators, state machine, gateway) is plain Python and portable; templates and CSS are the only web-specific parts.

## Alternatives Considered

### Node.js with a React or Next.js front end
Rich UI is not the product; a build chain and a JSON API add surface to test and to secure in two days.

### Low-code platform or a plugin for an existing wiki
Cannot enforce the state machine, grounding validator and data deny-list as testable code; also adds a new vendor to the data question.

### Spreadsheet and Word templates with a chat assistant
The cheap baseline noted in ADR-0001; rejected for the reasons given there.

### Extend The Hollow itself
Pip's team owns it; 15.8% of pages have no active owner and the platform has no structured fields (E-210); adding a feature to the thing that is the problem does not fix ownership.

## References

- Assumptions: A-039 (pod skills), A-040 (print capacity), A-047 (role assertion), A-015 (cost and owner).
- Hypotheses: H-02, H-03, H-06; opportunities O-02, O-01.
- Related: ADR-0001, ADR-0005; `deliverables/c4/02-container.md`.
