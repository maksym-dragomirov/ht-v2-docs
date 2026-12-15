# Testing the factory

Run from dark-factory with Python 3.11+. The offline suites use disposable folders and make no remote writes.

```sh
python -m unittest discover -s tests -v
python -m unittest discover -s hackathon-kit/tests -v
```

[Coordinator tests](test_factory.py) exercise separate provider processes, a failed first attempt and successful repair, independent rejection, test-specific repair, approval stages, budgets, path ownership, artifact changes and simulated connector responses. The [fixture](fixture_worker.py) generates fake XML solely for runner tests. Those reports never qualify as app proof.

[The opt-in live test](live_rehearsal.py) uses the public shuttle example with a deliberately broken comparison. See the [CLI setup](../README.md#live-five-agent-rehearsal). It consumes model quota, checks the initial failure, enforces an exact expected source comparison before execution and collects real unit and Playwright results. The test removes its temporary project after the run. Its small local event receipt is separate from the sample report bundle.

This does not test Jira or Confluence against a real tenant, push a branch, or execute a hosted CI or Docker build.

## What the roles actually do

The live boundary trial exercises five independent model calls with the original tests and frontend restricted to read-only inspection. The backend may change one file. It is a targeted repair experiment, not evidence that the models can implement an arbitrary greenfield application. The analyst and architect paths, retry behavior and publication boundaries are exercised with offline doubles.

A failed source comparison stops the trial before running changed application code. If a trial fails, inspect the reported path or model status. Do not remove the comparison to make the test pass.
