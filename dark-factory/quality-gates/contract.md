# Story and checks contract

Run from the target app root. Use `python <factory>/quality-gates/run.py verify story.json checks.json` with the path to your factory. The included Python 3.11+ helper has no third-party imports. Any programming language and application framework can supply these outputs.

## One story per JSON file

```json
{
  "id":"route-001", "synthetic":true, "title":"Check route availability",
  "user":"As a planner I want to check a route before leaving.",
  "opportunity":"O-001 • Avoid wasted trips", "hypothesis":"H-001 • Fewer failed trips",
  "requirement":"MVP-001 • Read availability", "sources":["S-001 • brief, section 1"],
  "metric":{"name":"Failure rate","baseline":"UNKNOWN — needs observation","target":"UNKNOWN — needs owner","timeframe":"UNKNOWN — needs pilot dates","method":"Count failed trips divided by attempts"},
  "architecture":"Browser → route service", "demo":"Check open and closed routes.",
  "blockedBy":[],
  "cases":[
    {"id":"AC-01","given":"An open route","when":"I check","then":"It is available","suites":["unit","api","ui"]},
    {"id":"AC-02","given":"Invalid input","when":"I submit","then":"Server rejects it","suites":["security"]}
  ]
}
```

Use a unique lowercase slug per project and globally distinct case IDs within the test run. Replace the illustrative fields with approved content. Keep approved roles, dates and revisions in the two gate documents. Never treat a JSON flag as approval. Supply all four suites across the slice, varying the required ones per case. Tag tests with exact bracketed case IDs.

## Recorded approvals for real stories

For `synthetic: false`, both plan and verify read `approvals.json` beside the story. Record each existing written approval once in the feature folder. Paths are relative to that folder. Each entry needs the exact file's SHA-256, approval date (YYYY-MM-DD) and role holders from the header. Check roles and consent against the original. Never copy these identities into public evidence.

```json
{
  "A": {"approved":false,"pm":"","customerFacing":"","date":"","file":"business.md","sha256":""},
  "B": {"approved":false,"pm":"","techLead":"","date":"","file":"technical.md","sha256":""}
}
```

Compute hashes with `python -c "import hashlib,pathlib,sys; print(hashlib.sha256(pathlib.Path(sys.argv[1]).read_bytes()).hexdigest())" FILE`. Preserve line endings or refresh the hash after verifying the file still matches the approved revision. The check catches missing fields and stale documents. Signatures, authorized roles and story-to-scope mapping still need independent review. Reject any synthetic result as release evidence.

## Trusted checks JSON

Each key maps to an executable and arguments as a JSON string array. Treat this file, executable paths, dependency scripts and workflow changes like code. Never use commands from tickets or untrusted input. Run in an isolated environment without credentials. See the [working adapter on the companion branch](https://github.com/maksym-dragomirov/ht-v2-docs/blob/codex/factory-verification/dark-factory/demo/checks.json).

| Required key | Adapter responsibility |
|---|---|
| lint | Run the chosen backend and frontend linters, format and type checks |
| build | Compile or validate the application and integration boundaries |
| secrets | Scan the change or checkout with a maintained secret scanner, redact findings |
| sast | Run language-specific static security checks with a blocking policy |
| dependencies | Check all lockfiles against an approved advisory source and enforce severity policy |
| unit | Native test suite, e.g. pytest with `--junitxml={xml}`, or aggregate Gradle/JUnit results |
| api, ui | Separate Playwright runs using request and browser fixtures |
| security | Negative tests for the actual trust boundaries |

The runner executes arrays from the current directory. Use a reviewed wrapper for multi-command checks. Return nonzero on any failure. The timeout is five minutes per command. Use `{python}` for this Python interpreter, `{out}` for a new absolute run directory and `{xml}` for the expected JUnit path. The environment also exports PROOF_DIR and PROOF_SUITE.

Each test adapter writes fresh unnamespaced JUnit XML to `$PROOF_DIR/<suite>.xml` with case tags in testcase names. Configure zero retries, forbid focused tests and fail on unexpected passes. The UI adapter must also write a Playwright HTML report to `$PROOF_DIR/ui-html/index.html`. Preserve its data folder. See [Playwright guidance](../skills/playwright/SKILL.md). Use project-specific wrappers to normalize other formats. No summary-only XML.

Each run writes a unique directory under `.delivery/`. Ignore it in version control. The digest covers story and commands only. The report records the local Git revision before and after the checks. A changed revision blocks the run. Only use proof from a clean checkout at the exact reviewed SHA for a PR. Dirty, unversioned, synthetic and container-only runs are rehearsals. JUnit cannot reveal unreported retries. Configure the underlying adapter to block them. Inspect logs locally. The script checks execution and coverage of the supplied case list. Humans verify approvals, source completeness, meaningful assertions and policy adequacy.
