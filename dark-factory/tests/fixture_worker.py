"""Deterministic subprocess double for offline tests. Never ship this as a provider."""
import json
from pathlib import Path
import sys
import os

if sys.argv[1] == "model":
    data = sys.stdin.read()
    role = data.splitlines()[0][2:]
    request = json.loads(data.split("\n\nDATA ")[1])
    assert not Path("secret.txt").exists()
    assert sys.argv[2] == "low-" + role
    if role in ("security-reviewer", "code-reviewer"):
        assert "source" in request and "report" in request and "verdict" not in request
        response = {"verdict": "pass", "reason": "AC-01 checked the fixture behavior", "findings": []}
    else:
        path, = request["owned"]
        if role == "qa-engineer":
            assert "source" not in request and "service_handoff" not in request
        if role == "frontend-engineer":
            assert request["service_handoff"] == "backend-engineer"
        value = "fixed" if request.get("feedback") else role
        response = {"files": {path: value}, "summary": role}
    print(json.dumps(response))
else:
    suite = os.environ["PROOF_SUITE"]
    if suite == "unit" and Path("api.txt").read_text() != "fixed":
        sys.exit(1)
    if suite in ("unit", "api", "ui", "security"):
        out = Path(os.environ["PROOF_DIR"])
        story = json.loads(Path("story.json").read_text(encoding="utf-8-sig"))
        cases = "".join(f'<testcase name="[{c["id"]}]"/>' for c in story["cases"] if suite in c["suites"])
        (out / (suite + ".xml")).write_text(f"<testsuite>{cases}</testsuite>")
        if suite == "ui":
            (out / "ui-html").mkdir()
            (out / "ui-html/index.html").write_text("<p>fixture</p>")
