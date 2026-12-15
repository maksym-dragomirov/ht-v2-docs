from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
import json
import contextlib
import io
import hashlib

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "quality-gates"))
import run


class RunnerTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.out = Path(tmp.name)
        self.path = self.out / "unit.xml"
        self.story = json.loads((ROOT / "demo/story.json").read_text(encoding="utf-8"))
        self.config = json.loads((ROOT / "demo/checks.json").read_text(encoding="utf-8"))

    def junit(self, body):
        self.path.write_text("<testsuite>" + body + "</testsuite>", encoding="utf-8")
        return run.read_junit(self.path)

    def test_gate_records(self):
        story = dict(self.story, synthetic=False)
        path = self.out / "approvals.json"
        with self.assertRaises(FileNotFoundError):
            run.check_approvals(story, path)
        documents = {}
        for role, gate in (("customerFacing", "A"), ("techLead", "B")):
            doc = self.out / (gate + ".md")
            doc.write_text("test fixture " + gate)
            documents[gate] = {"approved": True, "pm": "fixture", role: "fixture",
                               "date": "2025-01-01", "file": doc.name,
                               "sha256": hashlib.sha256(doc.read_bytes()).hexdigest()}
        path.write_text(json.dumps(documents))
        run.check_approvals(story, path)
        (self.out / "A.md").write_text("revised")
        with self.assertRaisesRegex(ValueError, "Gate A"):
            run.check_approvals(story, path)

    def test_gate_requires_calendar_date(self):
        path = self.out / "approvals.json"
        gate = {"approved": True, "pm": "fixture", "techLead": "fixture", "customerFacing": "fixture",
                "date": "20250102", "file": "brief.md", "sha256": hashlib.sha256(b"fixture").hexdigest()}
        (self.out / "brief.md").write_bytes(b"fixture")
        path.write_text(json.dumps({"A": gate, "B": gate}))
        with self.assertRaisesRegex(ValueError, "YYYY-MM-DD"):
            run.check_approvals(dict(self.story, synthetic=False), path)

    def test_reported_retry(self):
        with self.assertRaisesRegex(ValueError, "retried"):
            self.junit('<testcase name="[AC-01]" retries="1"/>')

    def test_revision_change_blocks_proof(self):
        def execute(key, *_):
            if key in run.SUITES:
                return 3, {c["id"]: [c["id"]] for c in self.story["cases"]}
        with patch.object(run, "execute", execute), patch.object(run, "revision", side_effect=["old", "new"]):
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(run.verify(self.story, self.config, self.out), 1)
        self.assertIn("Checkout changed", (self.out / "pr.md").read_text(encoding="utf-8"))

    def test_exact_tag(self):
        count, hits = self.junit('<testcase name="[AC-010] test"/><testcase name="control"/>')
        self.assertEqual(count, 2)
        self.assertNotIn("AC-01", hits)
        self.assertIn("AC-010", hits)

    def test_skipped_failed_empty_or_flaky(self):
        for tag in ["skipped", "failure", "error", "flakyFailure", "rerunError"]:
            with self.subTest(tag=tag), self.assertRaises(ValueError):
                self.junit(f'<testcase name="[AC-01]"><{tag}/></testcase>')
        with self.assertRaises(ValueError):
            self.junit("")
        with self.assertRaises(ValueError):
            self.junit('<testsuite failures="1"><testcase name="test"/></testsuite>')

    def test_duplicate_case(self):
        self.story["cases"].append(self.story["cases"][0])
        with self.assertRaises(ValueError):
            run.validate(self.story)

    def test_security_required(self):
        del self.config["sast"]
        with self.assertRaises(ValueError):
            run.check_config(self.config)
        for case in self.story["cases"]:
            case["suites"] = [suite for suite in case["suites"] if suite != "security"] or ["unit"]
        with self.assertRaises(ValueError):
            run.validate(self.story)

    def test_nonzero_command(self):
        with self.assertRaisesRegex(ValueError, "Exit 2"):
            run.execute("lint", ["{python}", "-c", "raise SystemExit(2)"], self.out)

    def test_no_report(self):
        with self.assertRaisesRegex(ValueError, "Missing fresh"):
            run.execute("unit", ["{python}", "-c", "pass"], self.out)

    def test_missing_html(self):
        with self.assertRaisesRegex(ValueError, "HTML"):
            run.execute("ui", ["{python}", "-c",
                        "import os,pathlib; pathlib.Path(os.environ['PROOF_DIR'],'ui.xml').touch()"],
                        self.out)

    def test_wrong_suite_cannot_fill_gap(self):
        def execute(key, *_):
            if key in run.SUITES:
                hits = {c["id"]: [c["id"]] for c in self.story["cases"]}
                if key == "ui":
                    del hits["AC-02"]
                return len(hits), hits
        with patch.object(run, "execute", execute), contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(run.verify(self.story, self.config, self.out), 1)
        pr = (self.out / "pr.md").read_text(encoding="utf-8")
        self.assertIn("BLOCKED", pr)
        self.assertIn("AC-02 | ui | **MISSING**", pr)


if __name__ == "__main__":
    unittest.main()
