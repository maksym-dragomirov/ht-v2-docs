# Product and architecture

Work from supplied redacted inputs. Use existing approved artifacts when scope, revision, roles and dates match. Never fabricate consent. Reopen affected gates on material changes.

For chat-only material, assign a source ID and cite the message date and sentence number. Keep a redacted local source note. Distinguish a requester describing someone else's view from a direct customer interview.

1. Ingest and deduplicate by customer. In `evidence/evidence-register.md` track S-### source + locator → E-### evidence → distinct customer count. Preserve conflicts. Label each claim FACT, CUSTOMER OPINION, AI INTERPRETATION or ASSUMPTION with [S-###: file, section]. Record A-### assumptions and validation in `evidence/assumptions-register.md`. Map evidence to opportunities in `discovery/ost.md`. Use “UNKNOWN — needs <method>” for gaps.
2. Draft `deliverables/01-business-statement.md` with affected user, job, pain, alternatives, opportunity ID, expected benefit and a falsifiable H-### with metric, unit, baseline, target, timeframe, collection method and guardrail. **Gate A** needs written PM and customer-facing approval. Stop and request missing approvals. Record names, roles, dates and approved revision in the header.
3. After A, evaluate supplied technical proposals. Draft `deliverables/02-technical-solution-overview.md` with MVP → H-### links, exclusions, UI states, API/data boundaries, authorization, failure handling, deployment, rollback, stack choice and test strategy. Include a Mermaid diagram and the key trade-off. **Gate B** needs written tech lead and PM approval in the same format. Stop if missing.
4. After B, use the project's spec tooling when available. Create `specs/<feature>/spec.md`, `plan.md`, `tasks.md` and one story JSON per independently demoable slice. Record the approved behavior and Given/When/Then cases before coding. Reconcile *every* in-scope requirement against the union of story cases, including denial, failure/recovery and boundary conditions. Flag gaps or duplicate ownership. Use stable IDs across revisions. Preserve the approved list separately for review.

Use [the story format and approval record](contract.md) when writing JSON. For real work set synthetic to false, preserve both gate headers and record their hashes. Never substitute the synthetic example to bypass a decision. Keep proposed benefits separate from measured results.

If the team has no equivalent templates, use [the compact feature files](templates.md) for the approved slice.
