---
name: design-patterns
description: Choose or reject common design patterns during architecture, implementation and code review based on concrete change and failure modes.
---

# Patterns and anti-patterns

Name the actual pressure before adding structure. Use the smallest existing mechanism that protects the invariant.

| Signal | Useful pattern | Anti-pattern and check |
|---|---|---|
| A vendor payload leaks into several callers | Translate it once in an adapter | A wrapper per method hides nothing. Can the vendor rename a field without changing the domain? |
| A decision varies by a real policy | Named function or strategy per independent policy | A class hierarchy for one branch. Can a new policy reuse the same contract tests? |
| Loading, error and success can overlap | Explicit state transitions with one owner | Independent booleans permit impossible states. Can a late response overwrite newer data? |
| Two writes must agree | One transaction or conditional update within one store | Read then write can race. What happens when two clients act together? |
| A timed-out mutation may have succeeded | Stable operation identity and reconciliation if supported | Blind retries duplicate effects. Can the caller distinguish replay from a new action? |

Keep the public surface small. If removing a layer eliminates complexity without moving a rule into callers, leave it out. When proposing a pattern, name the concrete failure it avoids and the cost it adds.
