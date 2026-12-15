# Factory metrics

One JSON file per slice: `factory-metrics/<slice>.json`, written from `python ../../dark-factory/factory.py usage <feature-folder>`
plus the run's `events.jsonl`. Fields: slice, epic, stories, cases, suites, models used, calls, input/output tokens, estimated USD,
repairs, escalations, interventions (each with what/why), failed attempts, tests by suite (from JUnit), oracle result.
Interventions = any manual edit to code, config, budgets or routing during a run.
