---
name: generate-tests
description: Translate story cases into independent unit, API, UI and security tests before implementation.
---

# Design the checks

1. For each required case and suite, derive a concrete input, observable result and counterexample. Include exactly one bracketed ID such as [AC-01] in each test name. Never merge unrelated case IDs to fill gaps.
2. Unit tests exercise a public rule at, below and above its boundary. Compute expected values independently. Substitute external I/O at its interface. Avoid mocking the rule under test.
3. Exercise the real interface for API and UI. Include a denied action and a recovery path where specified. Security assertions check redaction and absence of unintended changes.
4. Predict which assertion would fail if the comparison, permission or state transition were wrong. Strengthen tests that would still pass. Keep setup deterministic, with controlled time and isolated data.
5. On repair preserve existing assertions unless the approved contract contradicts them. Name that conflict. Never skip, focus, retry, invert expected failures or substitute placeholder evidence.
