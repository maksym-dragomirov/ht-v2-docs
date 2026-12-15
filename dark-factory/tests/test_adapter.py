"""Run with python -B -m unittest discover -s tests -p test_adapter.py."""
import contextlib
import hashlib
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / "orchestrator"), str(ROOT / "quality-gates")]
from adapter import initialize, gates
from dispatch import load, save


class Adapter(unittest.TestCase):
    def setUp(self):
        stack = contextlib.ExitStack()
        self.addCleanup(stack.close)
        stack.enter_context(contextlib.chdir(stack.enter_context(tempfile.TemporaryDirectory())))
        self.feature = Path("specs/status")
        self.feature.mkdir(parents=True)
        self.story = load(ROOT / "tests/story.json")
        self.flow = self.feature / "flow.json"
        self.checks = {gate: ["never-run"] for gate in gates.GATES}
        self.adapter = {
            "checks": "checks.json", "conventions": "Use the status route.",
            "files": {"backend-engineer": ["app/status", "app/router"],
                      "frontend-engineer": ["app/page"], "qa-engineer": ["test/status"]},
            "templates": {"app/router": "starter", "app/page": "starter"},
            "context_files": ["policy"], "review_files": {"security-reviewer": ["policy"]},
            "repair_routes": {"api": ["app/router"]}}
        Path("starter").write_text("template")
        Path("policy").write_text("session rules")

    def initialize(self):
        save(self.feature / "story.json", self.story)
        save("checks.json", self.checks)
        save("adapter.json", self.adapter)
        return initialize(self.feature, Path("adapter.json"))

    def test_scaffolds_integration_files_preserving_existing_work(self):
        Path("app").mkdir()
        Path("app/page").write_text("existing")
        with patch("subprocess.run", side_effect=AssertionError("unexpected command")):
            self.assertEqual(self.initialize(), self.flow)
        job = load(self.flow)
        self.assertEqual(Path("app/router").read_text(), "template")
        self.assertEqual(Path("app/page").read_text(), "existing")
        for key in ("files", "repair_routes", "context_files", "review_files"):
            self.assertEqual(job[key], self.adapter[key])
        self.assertEqual(job["story"], "specs/status/story.json")
        for value in ("AC-02", self.story["architecture"], self.story["requirement"], "status route"):
            self.assertIn(value, job["contract"])
        self.assertNotIn("templates", job)
        with self.assertRaisesRegex(ValueError, "Already initialized"):
            self.initialize()
        self.assertEqual(load(self.flow), job)

    def test_real_gate_b_and_stale_hash(self):
        self.story["synthetic"] = False
        approvals = {}
        for gate, role, name in (("A", "customerFacing", "business.md"), ("B", "techLead", "technical.md")):
            path = self.feature / name
            path.write_text("Private header\n<!-- factory:contract -->\nGET /status owned by team lead")
            approvals[gate] = {"approved": True, "pm": "team PM", role: "team lead",
                               "date": "2025-01-01", "file": name,
                               "sha256": hashlib.sha256(path.read_bytes()).hexdigest()}
        save(self.feature / "approvals.json", approvals)
        path.write_text("modified")
        with self.assertRaisesRegex(ValueError, "changed"):
            self.initialize()
        self.assertFalse(Path("app").exists())
        path.write_bytes((self.feature / "business.md").read_bytes())
        text = load(self.initialize())["contract"]
        self.assertIn("GET /status", text)
        self.assertNotIn("Private header", text)
        self.assertNotIn("team lead", text)

    def test_traversal_overlap_and_metadata_before_scaffolding(self):
        frontend = self.adapter["files"]["frontend-engineer"]
        for name in ("../outside", "NUL", "app/router", "starter", "app/router/file", ".git/config",
                     "app/page:stream", "app/../escape", "specs/status/technical.md", "checks.json"):
            frontend[:] = ["app/page", name]
            with self.subTest(name=name), self.assertRaises(ValueError):
                self.initialize()
            self.assertFalse(Path("app").exists())
            self.assertFalse(self.flow.exists())

    def test_invalid_route_unknown_scaffold_and_check_fail_early(self):
        for key, value in (("repair_routes", {"unit": ["policy"]}), ("templates", {"policy": "starter"}),
                           ("review_files", {"code-reviewer": ["unknown"]}), ("editable", ["app/router"])):
            with self.subTest(key=key), patch.dict(self.adapter, {key: value}), self.assertRaises(ValueError):
                self.initialize()
        del self.checks["build"]
        with self.assertRaisesRegex(ValueError, "Expected checks"):
            self.initialize()
        self.assertFalse(Path("app").exists())

    def test_missing_template_rejects_all_writes(self):
        self.adapter["templates"]["app/page"] = "missing"
        with self.assertRaises(OSError):
            self.initialize()
        self.assertFalse(Path("app").exists())

    def test_hardlinked_template_rejected(self):
        Path("alias").hardlink_to("starter")
        with self.assertRaisesRegex(ValueError, "Unsafe"):
            self.initialize()
        self.assertFalse(self.flow.exists())
