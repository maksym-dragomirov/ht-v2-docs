---
artifact: adr
version: "1.0"
created: 2026-12-13
status: proposed
---

# ADR-0006: Tier the models by task (deterministic first, small model for extraction and triage, mid model for drafting) behind configuration

## Status

Proposed — awaiting Gate B human approval (not approved; Gate A is also unrecorded).

**Date:** 2026-12-13
**Deciders:** Pending. Drafted by the AI architect (Winston); the Tech Lead decides at Gate B.

## Context

- **FACT:** The sample has 9,000 page index rows but only 203 page texts, 112 slides and a handful of topics that matter for the first slice (rejects, board revisions, roster swaps, battery trays, lathe guard, soldering) (`discovery/sample-data-analysis.md` §6). Volumes are small; correctness and explainability matter more than throughput.
- **FACT:** A fixed set of cheap deterministic signals already identifies most defects in the sample: normalised topic grouping, "Old page - do not use", "being updated", "See the newer page", "See Halvard", `TODO`, owner blank or deactivated, not edited in three years (analysis §6.2 to §6.4).
- **FACT:** The model is called only inside the gateway (ADR-0005) and only for text of synthetic provenance at the hackathon.
- **ASSUMPTION (A-041):** token volumes for the week are small (hundreds of calls over about 200 short texts); the cost is not estimated in euros and will be measured with the gateway's token counters on Tuesday 15 December.
- Model names, versions, prices and rate limits change; this ADR records tiers and the swap cost, not product claims about any vendor's current lineup. Which concrete models are available to the pod is UNKNOWN — needs the pod's Claude entitlements checked on Monday.

## Decision

1. **Tier 0, deterministic (no model):** ingestion, PII and name redaction, normalised topic grouping, stale and owner scoring, injection pattern scan, the grounding validator, the safety keyword floor, suppression, rendering, state machine. Everything that can be decided by a rule is decided by a rule, because it is cheaper, faster, testable and free of drift.
2. **Tier S, small fast model:** claim extraction from a single page into a JSON schema (what instruction, for which topic, which verbatim span), conflict pairing hints, safety-class suggestion, injection triage of ambiguous spans. Cheap enough to run on every page of a topic and to run each golden case five times.
3. **Tier M, mid model:** card and sheet drafting from the owner-chosen source, translation drafts, plain-language rewording. This is the only tier whose output a person reads as running text.
4. **Tier L, largest model, offline only:** not in the runtime path. Used by the pod for design review, test-case generation, red-team prompt generation, and as an optional independent evaluator in a separate context from the generator (never to approve content).
5. **Configuration, not code:** tier-to-model mapping, pinned versions, temperature (low, and fixed per task), max tokens and timeouts live in one config file with a version; changing it triggers the golden-set run (ADR-0005, point 8).
6. A per-run **budget guard** in the gateway stops further model calls when a configured token budget is reached and switches to model-off.

### Model Choice

| Consequence | This decision |
|-------------|---------------|
| **Build, buy, or prompt** | Prompt a general vendor model through an API behind our gateway. Building or tuning a model was ruled out: no training data of our own, nothing to gain over prompting for drafting from supplied text, and the Business Statement allows no real data to leave. Self-hosting was ruled out for this season because no model runs in the data centre and IT will not host one on core servers (A-038). |
| **What is now coupled to it** | Prompt templates and their versions; JSON output schemas; the golden and seeded-error evaluation sets and their pass rules; the validators' assumptions about quoting (verbatim spans); per-task timeouts and token budgets; the injection test set (phrasing that works against one model may not against another); the translation glossary and back-translation check. |
| **Operating cost accepted** | Per-call vendor fees and rate limits, not estimated in euros here (A-041, measured Tuesday). Becomes unacceptable if drafting calls per card exceed the review time saved (H-06), or if the pilot's volume means a per-card cost nobody has agreed to pay (year-two payer UNKNOWN, A-015). |
| **Reversal cost** | Low for the runtime: change the gateway adapter and the config, then re-run the golden set (about a day of work plus review time, ASSUMPTION). Higher for evaluation: pass rules that depend on a model's phrasing may need re-baselining, and any translation reviewer sign-off is tied to the text, not the model, so approved cards stay valid. |
| **What would reopen this** | Any of: the provider withdraws or changes the pinned model so that the golden-set pass rules fail; a safety or injection case fails on a run that previously passed; Helga Vinter or Pip names a hosting route (in-data-centre model or approved provider) that changes the boundary; measured review time per card is not lower than writing time (H-06 falsified). |

## Consequences

### Positive

- Most of the system behaves identically on every run; only two narrow roles carry model variance, and each has its own tests.
- Cost and latency are controlled by design; a run on 200 texts is cheap enough to repeat for evaluation.
- Swapping a model is bounded by the gateway and the eval set.

### Negative

- Three tiers mean three prompt families to maintain and evaluate in two days; the cut order in the delivery plan drops translation before it drops the grounding path.
- Small-model extraction can miss subtle conflicts (recall is measured, not assumed; target in H-06 is a pod-set gate on a curated set, not a population claim).
- Pinning versions delays benefits of newer models; updates are deliberate.

### Neutral

- If no model is available the product still works in the model-off mode (ADR-0005).

## Alternatives Considered

### One large model for everything
Simplest to describe; more expensive and slower; hides which step failed, which the evaluation needs to score separately.

### Embedding search and retrieval-augmented generation over the whole Hollow
Rejected for this slice: the problem is contradictions among duplicates, which retrieval surfaces rather than resolves; "better search on top of 1,400 ownerless pages just finds the stale ones faster" (E-163).

### Fine-tune a small model on station text
Rejected: no labelled data, safety risk, nothing to show that would beat grounded prompting; and it would need real Hollow text to leave the boundary.

## References

- Assumptions: A-019, A-037, A-038, A-041, A-015.
- Hypotheses: H-06; opportunities O-02, O-01, O-07; SOL-03.
- Related: ADR-0002, ADR-0005, ADR-0008.
