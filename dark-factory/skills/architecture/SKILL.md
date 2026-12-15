---
name: architecture
description: Design a traceable Gate B solution with module responsibilities, interfaces, reliability decisions and a verification plan.
---

# Architecture decision

Start from an approved hypothesis and its smallest demonstrable journey. Trace one normal request and one failure from the user action to the observable outcome. Mark each trust transition, source of truth and owner of durable state.

## Choose a design

Compare the existing structure against one credible alternative on change cost, consistency, failure isolation and team constraints. Prefer one deployable application when the rules and release schedule change together. Extract a service only for a named independent deployment, ownership or scaling need. State the extra failure mode and how to recover.

Group rules that change together behind a small public interface. Separate domain decisions from transport and persistence. Let callers use one operation that preserves the invariant. For example, reserve an available item atomically instead of asking the UI to read the count then decrement it. Avoid adding layers that only forward arguments.

## Make the choice implementable

- Map hypothesis → MVP item → operation → acceptance case → verifying suite. Identify work excluded from this slice.
- Specify caller, identity, inputs, limits, outputs, error mapping and UI states. Include duplicate submission, cancellation and ownership decisions where relevant.
- For writes name the consistency boundary, conflict response and retry semantics. For replay protection specify key scope, retention and behavior on changed input. Test concurrency on the actual store. For schema changes describe compatibility, rollout order and reversal or recovery.
- Draw a small Mermaid diagram. Label interfaces and direction. Include one diagnostic signal without sensitive payloads and an operational rollback trigger.
- Record a decision, rejected alternative, consequence and condition for revisiting it. Flag unresolved contracts for human review before implementation.
