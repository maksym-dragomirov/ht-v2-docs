"""Recovery control-plane tests use the CLI fixture and a temporary application."""
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

import test_factory
from test_factory import factory, workflow, load, save
import recovery


class Recovery(unittest.TestCase):
    setUp = test_factory.Flow.setUp
    start = test_factory.Flow.start

    def test_interruption_after_qa_resumes_without_regeneration(self):
        session = self.start()
        original = workflow.build

        def interrupt(session, role, files, context):
            if role == "backend-engineer":
                raise TimeoutError("offline")
            return original(session, role, files, context)

        with patch.object(workflow, "build", side_effect=interrupt), self.assertRaises(TimeoutError):
            workflow.deliver(session, self.job_path, True)
        self.assertEqual(load(session.folder / "checkpoint.json")["done"], ["qa-engineer"])
        second = self.start()
        workflow.deliver(second, self.job_path, True, resume=session.folder)
        self.assertNotIn('"role": "qa-engineer"', second.log.read_text())
        self.assertTrue((second.folder / "proof.json").is_file())
        with self.assertRaisesRegex(ValueError, "cannot be resumed"):
            workflow.deliver(self.start(), self.job_path, True, resume=second.folder)

    def test_checkpoint_rejects_changed_inputs(self):
        session = self.start()
        with patch.object(workflow, "build", side_effect=TimeoutError), self.assertRaises(TimeoutError):
            workflow.deliver(session, self.job_path, True)
        self.job["contract"] = "modified"
        with self.assertRaisesRegex(ValueError, "inputs changed"):
            workflow.deliver(self.start(), self.job_path, True, resume=session.folder)

    def test_qa_can_only_append(self):
        session = self.start()
        locked = Path("tests.txt")
        locked.write_bytes(b"assert original\r\n")
        with patch.object(session, "ask", return_value={"files":{"tests.txt":"assert extra"}, "summary":"ok"}):
            workflow.build(session, "qa-engineer", {"tests.txt":locked}, {"editable":["tests.txt"]})
        self.assertTrue(locked.read_bytes().startswith(b"assert original\r\n"))
        self.assertIn("assert extra", locked.read_text())

    def test_hints_allow_only_known_files_coordinates_and_rules(self):
        Path("lint.log").write_text(f"{Path('api.txt').resolve()}\n 3:14 error private detail no-undef\n")
        self.assertEqual(recovery.lint_hints(Path("."), {"api.txt":Path("api.txt")}), "\napi.txt 3:14 no-undef")

    def test_lint_targets_only_the_owner_and_stops_on_locked_tests(self):
        message = "- **lint**  BLOCKED"
        owners = {"qa-engineer": {"test": Path("test")}}
        self.assertEqual(["api"], recovery.route(message, owners, ["api","ui"], {}, {"api"}))
        with self.assertRaisesRegex(ValueError, "locked test"):
            recovery.route(message, owners, ["test","api"], {}, {"test"})

    def test_invalid_routes_stopped_before_generation(self):
        self.job["repair_routes"] = {"api":["checks.json"]}
        with self.assertRaisesRegex(ValueError, "owned editable"):
            workflow.deliver(self.start(), self.job_path, True)
        self.assertEqual(self.session.calls, 0)

    def test_synthetic_review_refuses_publish_before_call(self):
        with patch.object(sys, "argv", ["factory.py", "review", "flow.json", "--rehearsal",
                                       "--publish-with", "target.json"]):
            self.start()
            with self.assertRaisesRegex(ValueError, "Do not publish"):
                factory.main()

    def test_publish_requires_a_successful_review(self):
        self.start()
        save("publish.json",dict(repo="org/app",head="topic",base="main",evidence="https://example.test/1"))
        with patch.object(sys,"argv",["factory.py","review","flow.json","--publish-with","publish.json"]), \
                patch.object(factory.github,"publish") as publish, patch.object(factory,"deliver") as deliver:
            deliver.side_effect = ValueError("unsatisfied gate")
            with self.assertRaisesRegex(ValueError, "unsatisfied"):
                factory.main()
            publish.assert_not_called()
            deliver.side_effect = None
            factory.main()
            publish.assert_called_once()
