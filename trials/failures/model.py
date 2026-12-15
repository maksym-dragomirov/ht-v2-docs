"""Scripted role provider for the offline coordinator benchmark only."""
import json
import sys


def review(fault, role, data):
    if "verdict" in data or "source" not in data or "AUTOMATED CHECKS PASSED" not in data["report"]:
        raise ValueError("Review was not isolated or gates were not green")
    if fault == "preference" and role == "code-reviewer":
        return {"verdict": "repair", "reason": "Prefer a different home for tests.txt.",
                "findings": [{"kind": "preference", "severity": "high", "case": "AC-01",
                              "path": "tests.txt", "evidence": "Tests are at the root.",
                              "impact": "An optional folder convention differs.",
                              "verify": "Inspect the proposed file location."}]}
    return {"verdict": "pass", "reason": "AC-01 and AC-02 appear in the report.", "findings": []}


def answer(fault, role, data):
    if role.endswith("-reviewer"):
        return review(fault, role, data)
    path, = data["owned"]
    previous = data["owned"][path]
    repairing = bool(data.get("feedback"))
    if repairing and "PRIVATE_DETAIL" in str(data["feedback"]):
        raise ValueError("Raw test failure was leaked to a builder")
    if role == "qa-engineer":
        # The second pass may extend the test declaration only.
        content = "" if previous else "owner\nprivacy\n"
        if fault != "missing-tag" or repairing:
            content += "unit owner [AC-01]\n"
    elif role == "frontend-engineer":
        content = "Unknown" if fault == "ui" and not repairing else "Open"
    else:
        api = {"status": "open", "scope": "owner", "schema": 1}
        if fault == "permanent":
            api["status"] = "pending" if previous and "closed" in previous else "closed"
        elif not repairing:
            if fault == "api":
                api["status"] = "closed"
            if fault == "isolation":
                api["scope"] = "shared"
            if fault == "build":
                api["schema"] = 0
        content = json.dumps(api)
    return {"summary": "Scripted fixture response", "files": {path: content}}


if __name__ == "__main__":
    packet = json.loads(sys.stdin.read().split("\n\nDATA ", 1)[1])
    print(json.dumps(answer(*sys.argv[1:], packet)))
