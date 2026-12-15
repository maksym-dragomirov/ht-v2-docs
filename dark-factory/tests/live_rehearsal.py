"""Opt-in Haiku trial. Run from dark-factory after installing Chromium."""
import contextlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import factory  # Sets the same module search path as the CLI.
import workflow
from dispatch import load, save, require, read


def main():
    demo = ROOT / "hackathon-kit/demo"
    job = load(demo / "flow.json")
    job["editable"] = ["app/rule.mjs"]
    job["contract"] += (
        " The existing UI and tests are approved. Preserve all files except app/rule.mjs. "
        "Check the exact-capacity boundary and fix only the comparison operator if needed. "
        "If your files are correct return an empty files object. Be concise."
    )
    with tempfile.TemporaryDirectory() as work, contextlib.chdir(work):
        for name in ("app", "tests"):
            shutil.copytree(demo / name, name)
        for name in ("story.json", "checks.json", "playwright.config.mjs", "strict-reporter.mjs",
                     "package.json", "package-lock.json", "preflight.py", "eslint.config.mjs"):
            shutil.copyfile(demo / name, name)
        save("flow.json", job)
        rule = Path("app/rule.mjs")
        require("<= 4" in read(rule), "Fixture changed")
        rule.write_text(read(rule).replace("<= 4", "< 4"), encoding="utf-8")
        subprocess.run([shutil.which("npm"), "ci", "--ignore-scripts", "--no-audit", "--no-fund"],
                       timeout=180, check=True)
        red = subprocess.run(["node", "--test", "tests/unit.test.mjs"], capture_output=True, timeout=30)
        require(red.returncode != 0 and b"AC-01" in red.stdout, "Expected AC-01 failure")
        print("RED · exact-capacity failure observed", flush=True)
        session = workflow.new_session(ROOT / "orchestrator/economy.yaml")
        original = workflow.gates.verify

        def guard(*args):
            for paths in job["files"].values():
                for path in paths:
                    require(read(path).strip() == read(demo / path).strip(),
                            "Unreviewed change. Stopped before running " + path)
            return original(*args)

        with patch.object(workflow.gates, "verify", guard):
            workflow.deliver(session, Path("flow.json"), rehearsal=True)
        require(load(session.folder / "proof.json")["synthetic"], "Missing synthetic marker")
        events = [json.loads(line) for line in read(session.log).splitlines()]
        require(any(item.get("changed") == ["app/rule.mjs"] for item in events), "Expected boundary edit")
        # Save only role metadata, never provider prompts, generated files or machine-specific logs.
        dest = ROOT / ".delivery" / session.folder.name
        dest.mkdir(parents=True)
        save(dest / "trial.json", {"initial_failure": "AC-01", "expected_change": "app/rule.mjs",
                                   "events": events, "verdict": "passed"})
        print("GREEN ·", dest / "trial.json")


if __name__ == "__main__":
    main()
