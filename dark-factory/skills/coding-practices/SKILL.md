---
name: coding-practices
description: Implement or review small changes that preserve behavior, errors, resource safety and project conventions in any language.
---

# Coding practices

Read the adjacent public interface, naming conventions and tests supplied in context. Identify the invariant, its owner and the smallest observable change. Follow the existing formatter, types, error conventions and dependency policy. Avoid incidental refactors, speculative configuration and new dependencies for a local operation.

- Parse and validate input once at the trusted boundary. Keep missing, zero, false and invalid values distinguishable. Use domain names and explicit units. Preserve the difference between an empty result and an unavailable dependency.
- Keep calculations deterministic where practical. Pass in variable time or I/O when needed. Use early returns for invalid cases. Extract a named operation when it hides a decision or coordinates cleanup.
- Keep resource ownership local. Release handles, listeners and transactions on success, failure and cancellation. Propagate deadlines. Translate expected errors once and preserve diagnostic context without user data.
- Walk through the diff for a normal input, a boundary and a failure. Identify the public assertion that would catch a regression. If a fix requires an unowned file, explain the missing change in the handoff.
- Report verification honestly. Only the runner executes commands. Never weaken a test, lint policy or type check to make a change pass.
