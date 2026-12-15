"""Run one stage's original Daymark tests against a snapshot of the current application."""
import argparse
from collections import Counter
from contextlib import chdir
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from xml.etree import ElementTree

TRIALS = Path(__file__).resolve().parent
APP = TRIALS / "daymark"
sys.dont_write_bytecode = True
sys.path.insert(0, str(TRIALS.parent / "dark-factory" / "quality-gates"))
import run as gates

BASES = {
    "capture": "37dbb6fe1df7c8efb94778f76d349861312f8d40",
    "progress": "6112f3c50ff815f8683b0a2285668f413b541586",
    "focus": "7ede4db2c0e83820486e4da9ae2a962e33c36dcf",
}


def pinned(revision, file):
    return subprocess.check_output(["git", "show", f"{revision}:daymark/{file}"], cwd=TRIALS)


def names(xml):
    return Counter(t.attrib["name"] for t in ElementTree.fromstring(xml).iter("testcase"))


def replay(stage):
    revision = BASES[stage]
    delivery = APP / ".delivery"
    delivery.mkdir(exist_ok=True)
    root = Path(tempfile.mkdtemp(prefix=f"holdout-{stage}-", dir=delivery))
    print(root, flush=True)
    cli = APP / "node_modules/@playwright/test/cli.js"
    gates.require(cli.is_file(), "Install Daymark dependencies first")
    shutil.copytree(APP / "app", root / "app")
    snapshot = {p.relative_to(root).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
                for p in (root / "app").rglob("*") if p.is_file()}
    files = subprocess.check_output(
        ["git", "ls-tree", "-r", "--name-only", revision, "--", "daymark/tests"],
        text=True, cwd=TRIALS.parent).splitlines()
    (root / "tests").mkdir()
    for path in ["playwright.config.mjs", "strict-reporter.mjs",
                 *(p.removeprefix("daymark/") for p in files)]:
        (root / path).write_bytes(pinned(revision, path))

    results = {}
    with chdir(root):
        for suite in gates.SUITES:
            expected = names(pinned(revision, f"stories/{stage}/evidence/{suite}.xml"))
            command = (["node", "--test", "--test-reporter=junit",
                        "--test-reporter-destination={xml}", "tests/*.unit.test.mjs"]
                       if suite == "unit" else
                       ["node", str(cli), "test", f"{suite}.spec.mjs"])
            result = results[suite] = {"expected": expected.total(), "passed": False}
            try:
                gates.execute(suite, command, root)
                actual = names((root / (suite + ".xml")).read_bytes())
                gates.require(actual == expected, "Pinned and executed test names differ")
                result["passed"] = True
            except (OSError, ValueError, ElementTree.ParseError, subprocess.SubprocessError) as error:
                result["error"] = str(error)
            print(suite, result, flush=True)

    report = {"stage": stage, "testsFrom": revision, "appSha256": snapshot, "suites": results}
    (root / "summary.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    if not all(r["passed"] for r in results.values()):
        raise SystemExit("Holdout failed. Check suite logs and JUnit reports in the printed directory.")
    print("PASS", sum(r["expected"] for r in results.values()), "original tests")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage", choices=BASES)
    replay(parser.parse_args().stage)
