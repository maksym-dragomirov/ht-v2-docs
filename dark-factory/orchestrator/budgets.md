# Model budgets

The [economy profile](economy.yaml) runs Haiku with a 42,000 output token budget and 12 calls per story. It requests disabled thinking through `MAX_THINKING_TOKENS=0`. Providers may ignore this setting. Both Claude profiles use a concise system prompt. The [mixed profile](model-routing.yaml) allows the coordinator to request a single Sonnet retry for a builder through `session.escalate(role)`. The model cannot select its own route.

| Routing key | Scope |
|---|---|
| `max_input_chars` | One prompt before dispatch |
| `max_calls`, `max_repairs` | One invocation |
| `story_calls`, `story_output_tokens` | All calls sharing a ledger, including failed attempts |
| `role_calls`, `role_output_tokens` | Optional maps of role name to positive integer per story |

Before a review pair starts, the dispatcher checks for two remaining calls and validates each role budget. This preflight cannot predict response sizes. The dispatcher checks limits before each call and records usage before returning edits. An exact limit accepts that response and prevents another call against the exhausted budget. A single response can exceed the remaining allowance. Its full reported usage counts and the dispatcher rejects the result. Use provider-side spending limits for a hard financial ceiling.

If omitted, the cumulative story call limit defaults to `max_calls`. Use the optional Claude `effort` field (low, medium or high) only for compatible providers.

The coordinator passes a stable ledger path to `Session(folder, routing, ledger=...)`. Each invocation also has its own `events.jsonl`. Without a shared path, direct callers get session-only accounting. Keep the ledger in a trusted, persistent local directory, outside published evidence. A new clone or a deleted ledger loses history. Run one worker per story. An interrupted worker can leave a sibling `.lock` file or an unmatched dispatch. Confirm the worker stopped and reconcile charges against provider records before recovering the ledger.

Use `session.totals()` to aggregate input, output, cache reads and writes, provider-reported USD estimate, elapsed provider milliseconds, calls and per-role output. Cost estimates can differ from invoices. Missing counters appear as JSON null. An unknown output count blocks further token-budgeted calls. A custom command provider can return `{"answer": {...}, "usage": {"output_tokens": 123, "input_tokens": 42, "cost_usd": 0.01}}` or return an unwrapped answer when only call limits are configured. Never substitute zero for missing usage.

Run offline tests from the factory directory with `python -m unittest discover -s tests -p test_budget.py`.
