# Evidence-based reviews

After verification, both reviewers receive the same acceptance cases, architecture, approved contract, owned files, gate totals and passing case matrix. The dispatcher drops the repeated ticket and business metrics. By default reviewers see all explicitly supplied read-only references. To narrow one role's context, include a subset of `context_files` in the flow.

```json
{
  "context_files": ["app/session.js", "web/layout.css"],
  "review_files": {
    "security-reviewer": ["app/session.js"]
  }
}
```

Include the policy, server decision, interfaces and dependencies each role needs. A reviewer who lacks material evidence must block and name the missing input. The code reviewer in this example receives both files. A narrower packet never authorizes new file access. Oversized packets stop at the input cap.

## Decisions

| Evidence | Outcome |
|---|---|
| Credible disclosure or unauthorized operation | Critical repair |
| Confirmed broken requirement | High repair |
| Missing required assertion or reliability defect | Medium repair |
| Maintainability observation or preference | Low or suggestion, advisory |
| Missing material input, unclear policy, invalid response or required fix outside editable paths | Stop for human review |

Keep subjective file organization advisory. Configure mandatory placement through the project's lint gate. If placement prevents test discovery, the coverage gate owns that failure.

A clean response is `{"verdict":"pass","reason":"AC-02 rejects another owner before reading status","findings":[]}`. A repair includes the following evidence.

```json
{
  "verdict": "repair",
  "reason": "AC-02 denial assertion is incomplete.",
  "findings": [{
    "case": "AC-02",
    "kind": "coverage",
    "severity": "medium",
    "path": "tests/status.spec.ts",
    "evidence": "Only the response code is asserted.",
    "impact": "The response body could disclose status.",
    "verify": "Assert that another account receives no status field."
  }]
}
```

Only blocking findings schedule edits. A preference is always advisory, even if a model calls it high severity. One material finding from either reviewer suffices. The coordinator combines duplicate case, path and evidence triples, retaining the strongest severity and both reviewers' names. It keeps distinct evidence separate. Paths identify the file to correct.

Both roles review again after changes. Each gets the changed paths and only its own earlier blocking findings. Fresh checks and the full owned slice remain available to catch regressions. An unchanged repair stops. Neither role receives the other role's prior decision.

Run `python -B -m unittest discover -s tests -p test_review.py` from the kit directory. These tests inject reviewer responses to verify policy and isolation. Detection accuracy requires separate blind trials with real reviewers.
