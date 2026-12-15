# Offline failure recovery

Run `python trials/failures/benchmark.py` from the repository root with Python 3.11+ and Git on PATH. It creates a separate temporary workspace for each scenario and exits nonzero on any unexpected outcome. No provider login, live models, network calls or repository writes are required.

The benchmark invokes the real [factory CLI](../../dark-factory/factory.py) in rehearsal mode. Its [model double](model.py) generates text fixtures and injects faults. Its [gate double](check.py) reads only the resulting files and [synthetic story](../../dark-factory/tests/story.json). It receives no scenario name. The factory runs its actual dispatcher, validation, JUnit parser, case matrix, routing, review policy and proof export.

The [runner](benchmark.py) checks the first failure, complete role order, verification history, all nine final gate statuses, and synthetic proof or escalation. A test failure includes a private sentinel. The builder refuses feedback containing that sentinel. Coverage recovery must preserve existing declarations. The code review double deliberately labels optional file placement as high severity and asks for repair.

## Recorded run

| Fault | Signal | Repair owner | Repairs | Calls | Outcome | Check |
|---|---|---|---:|---:|---|---|
| api | api | backend-engineer | 1 | 6 | synthetic proof | PASS |
| ui | ui | frontend-engineer | 1 | 6 | synthetic proof | PASS |
| isolation | security | backend-engineer | 1 | 6 | synthetic proof | PASS |
| missing-tag | AC-01/unit | qa-engineer | 1 | 6 | synthetic proof | PASS |
| preference | none | none | 0 | 5 | synthetic proof | PASS |
| build | build | backend-engineer | 1 | 6 | synthetic proof | PASS |
| permanent | api | backend-engineer | 2 | 5 | human review, no proof | PASS |

Calls count local Python provider processes. No token savings can be inferred from them. These checks cover orchestration and failure policy only. The generated XML and HTML are fixtures, and the isolation fault is a simulated visibility flag. Real browser behavior, security coverage and model judgment require separate live trials.
