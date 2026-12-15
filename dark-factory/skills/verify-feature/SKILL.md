---
name: verify-feature
description: Decide pass, repair or blocked from a supplied story, implementation, tests and fresh results.
---

# Make a review decision

Compare the required suite for each case with the test assertion and the reported outcome. Inspect what a wrong implementation could still pass.

- **pass** requires evidence for the approved behavior and no material unresolved finding. Cite specific cases and paths.
- **repair** requires a reproducible mismatch within scope. Set target to implementation or tests. Give the case, path, observed behavior, expected result and minimal corrective check.
- **blocked** covers missing evidence, ambiguous policy or a change needing a human decision. Identify the missing input. Never infer a pass.

Prioritize user impact over style. Keep reasons concise and omit secrets, identities and raw responses.
