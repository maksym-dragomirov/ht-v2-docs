---
artifact: solution-brief
version: "1.0"
created: 2026-12-13
status: draft
---

# Solution Brief: Hall Starter Kit and the Starter Kit Studio

DRAFT, prepared by the AI solution-design team (AI INTERPRETATION) for human review. Gate A (Business Statement v0.3) is not recorded as approved; Gate B is pending. Detail lives in `deliverables/02-technical-solution-overview.md`. Synthetic sample data throughout [S-002: brief.md, §6].

## Problem Recap

New seasonal elves get three classroom days, then "ask the veteran"; at the bench there is no current, owned answer within reach, and nobody counts the veteran's teaching time. In the sample only 25.7% of first-season elves say they were prepared well (returners 42.0%, part of the gap expected) and 13.3% leave within three weeks (E-193, E-194). Of the 20 actionable Hollow page texts, 17 sit in conflicting topics (E-211). Business Statement: `deliverables/01-business-statement.md`.

## Proposed Solution

**For the elf, paper:** a one-page first-hour sheet per hall and a few dated, role-verified bench cards for the questions that repeat (hall lookups only). Nothing to log in to; nothing recorded about the elf. Anything hands-on or safety-critical says "Ask a qualified person".

**For the hall, a small internal tool (the Studio) that makes those pages trustworthy to produce:** it reads the conflicting wiki pages, shows the contradictions side by side, refuses to guess between them, and lets a setup-technician role choose the source. Only then does AI draft the wording, every line tied to a quoted source and checked by a deterministic validator. A person verifies; the card prints with its date, its valid-until date and its verifying role. If the model is down, the same workflow runs without drafting.

AI sits inside the pod and the hall office as a drafting and checking aid; it never meets an elf and never decides safety-critical content.

## Key Features

1. **Reconcile sources (MVP-01, MVP-02):** groups duplicate wiki pages by topic, flags stale, ownerless and "do not use" pages, quarantines pages that try to instruct the system, shows conflicts side by side, and abstains rather than choosing.
2. **Grounded drafting with a safety floor (MVP-03, MVP-04):** drafts only from the owner-chosen source; each line carries a quote; invented values are rejected; anything hands-on or safety-critical prints "Ask a qualified person".
3. **Verified-owner gate (MVP-05):** nothing prints without a role, a date and a valid-until date.
4. **Print-ready, visual-first paper (MVP-06, MVP-07):** A5 cards and an A4 first-hour sheet legible at arm's length; translations only as reviewed drafts.
5. **Hall-level proof, nothing per elf (MVP-09, Should):** one-hall read-only view with small cells suppressed (no weekly-count entry until the Council has read the design); backed by a gateway with model-off and labelled replay modes and a golden-set harness (MVP-08, MVP-10, Must).

## Success Metrics

Targets are **PROPOSED** by the AI for a human to set (A-032 to A-035).

| Metric | Current | Target | Timeline |
|---|---|---|---|
| First-season "prepared well", pilot hall (H-01) | 25.7% all halls; pilot hall UNKNOWN | 34%, direction with interval | Read Jan 2028 |
| First-season early leaving within three weeks (H-01) | 13.3% all halls; Electronics 14.1% | 9% or lower, directional | Read Jan 2028 |
| Repeat lookup marks, carded vs matched benches (H-02) | UNKNOWN | at least 50% fewer | Oct 2027 |
| AI aid: recall on known conflicts; seeded errors caught (H-06) | No aid | recall at least 80%, 10 of 10, 0 unreviewed | 15 to 16 Dec 2026 |

## Trade-offs Considered

| What We're Not Doing | Why |
|---|---|
| An app, chatbot or QR code for elves | No screens, phones in lockers (E-079); read logs are a record of elves (E-142) |
| AI that picks between conflicting pages | 17 of 20 actionable texts conflict (E-211); a wrong revision or guard answer is a safety risk |
| Per-elf trackers, successor registers, reader analytics | Works Council limits (E-136) |
| Real Hollow text to an external model | No approval (E-164); the hackathon uses synthetic data only |
| Returner fast lane, five-day classroom, Hollow clean-up | Need outside decisions or show no effect (E-199); policy track H-07 only |

## Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Persona evidence not confirmed by a human (A-001); Gate A unrecorded | High | High | Human call on ten figures before 14 Dec 18:00 Kyiv |
| A verified card is wrong or stale on the wall | Med | High | Valid-until printed large, spot audits, Quality review, kill criteria |
| Reviewers rubber-stamp AI drafts | Med | High | Per-line tick-off, deterministic validator, sampled audit, no auto-publish |
| Two build days are too few | Med | High | Must tier is the minimum demo slice; checkpoints Tue 18:00 and Wed 12:00; cut order: translation, owner notes, hall view, A4 sheet |

## Next Steps

1. Record Gate A and Gate B approver and date after the ten-figure human check - PM and Tech Lead, Mon 14 Dec before 18:00 Kyiv.
2. Push both deliverables to the pod's repository (VPN) - Tech Lead, Mon 14 Dec.
3. Build the slice and golden-set harness with Spec Kit - engineers with AI, Tue 15 to Wed 16 Dec.
4. Failure scenarios, security and independent review; freeze Wed 16 Dec 18:00 - QA and Tech Lead.
5. Rehearse and demo (5 minutes) on the sample data - whole pod, Thu 17 Dec.
