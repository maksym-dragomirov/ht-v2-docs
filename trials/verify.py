"""Verify published regression evidence without a model login or live services."""
from pathlib import Path
import json
import sys
from collections import Counter

ROOT = Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT.parent/"dark-factory"/"quality-gates"))
import run


def check(name):
    prefix = ROOT/"results"/name
    stories = json.loads(prefix.with_suffix(".json").read_text(encoding="utf-8-sig"))
    assert len(stories) == 3
    for story in stories:
        calls = story["calls"]
        meter = story["usage"]
        assert len(calls) == meter["calls"]
        assert sum(c["output"] for c in calls) == meter["output_tokens"]
        assert Counter(c["role"] for c in calls) == meter["role_calls"]
        assert story["nineGates"] == "pass"
        for role in ("security-reviewer","code-reviewer"):
            assert next(c["outcome"] for c in reversed(calls) if c["role"]==role) == "pass"
        if name == "daymark":
            pinned = story["holdout"]
            assert all(x["passed"] for x in pinned["suites"].values())
    final = stories[-1]
    for suite in run.SUITES:
        count,hits = run.read_junit(ROOT/"results"/f"{name}-{suite}.xml")
        assert count == final["tests"][suite]
        for case,suites in final["suitesByCase"].items():
            if suite in suites:
                assert hits[case], case
    print(name, sum(x["usage"]["calls"] for x in stories), "calls",
          sum(x["usage"]["output_tokens"] for x in stories), "output tokens",
          sum(final["tests"].values()), "tests", len(final["suitesByCase"]), "cases")


if __name__=="__main__":
    if not __debug__:
        raise SystemExit("Run without -O so assertions are enforced")
    for item in ("daymark","blind","fresh"):
        check(item)
    result = json.loads((ROOT/"results/calibration.json").read_text(encoding="utf-8-sig"))
    assert set(result["detectedBy"]) == {"security-reviewer","code-reviewer"}
    print("Both reviewers detected the seeded defect")
