# Build one approved story

Start from its criteria, scope and constraints. Confirm blockers are resolved. Use the project's conventions, test runners, Spec Kit or equivalent and a clean, authorized workspace. Do not mix in unrelated edits.

1. Choose one acceptance case. Write a failing behavioral check and confirm the expected failure. Implement the smallest complete path. Repeat for the next case, then refactor with checks green.
2. **Backend**. Agree request, response, error, auth and persistence contracts. Enforce validation and permissions server-side. Specify timeouts, duplicate submission behavior, safe logging, migrations and rollback where relevant. Unit-test boundaries and invariants. Integration-test real storage using isolated fixtures if used.
3. **Frontend**. Use the agreed API, accessible labels, keyboard navigation and visible focus. Exercise narrow and desktop layouts, slow responses, empty state, denied access, double submission and retry as applicable. Never rely on client-only access control.
4. **QA**. Test API via Playwright request fixtures and real UI via browser actions against isolated local services. Use synthetic data, deterministic reset and observable assertions. Include exact `[AC-01]` style tags in test names. Preserve a red-to-green example in the decision log.
5. Define [reviewed check commands](contract.md) separately from the story. Run focused tests during edits. Hand off changed paths, startup/reset commands, case list and residual risks. Avoid sending full logs.

Prefer a single builder. If explicitly enabled, split backend and frontend only after freezing a shared contract and assigning disjoint files. Reconcile integration with a single owner.
