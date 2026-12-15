"""Metering tests use temporary ledgers and never invoke a live provider."""
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch, Mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "orchestrator"))
import dispatch


class Budget(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.path = self.root / "story.jsonl"
        self.route = self.root / "routing.json"
        self.config = dispatch.load(ROOT / "orchestrator/economy.yaml")
        self.role = "architect"

    def start(self):
        folder = self.root / str(len(list(self.root.iterdir())))
        folder.mkdir()
        dispatch.save(self.route, self.config)
        return dispatch.Session(folder, self.route, self.path)

    def ask(self, session, role=None):
        return session.ask(role or self.role, "test", {}, "{}")

    def test_no_orphan_review_when_only_one_call_remains(self):
        self.config["story_calls"] = 2
        with patch.object(dispatch, "invoke", return_value=({}, {"output_tokens": 1})) as call:
            self.ask(self.start())
            with self.assertRaisesRegex(ValueError, "both independent reviews"):
                self.start().check_capacity(dispatch.REVIEWERS)
            self.assertEqual(call.call_count, 1)

    def test_limit_survives_new_invocations(self):
        self.config["story_calls"] = 2
        with patch.object(dispatch, "invoke", return_value=({}, {"output_tokens": 1})) as call:
            self.ask(self.start())
            self.ask(self.start())
            with self.assertRaisesRegex(ValueError, "story calls"):
                self.ask(self.start())
            self.assertEqual(call.call_count, 2)

    def test_legacy_config_falls_back_to_cumulative_call_limit(self):
        self.config.pop("story_calls")
        self.config["max_calls"] = 1
        with patch.object(dispatch, "invoke", return_value=({}, {"output_tokens": 1})):
            self.ask(self.start())
            with self.assertRaisesRegex(ValueError, "story calls"):
                self.ask(self.start())

    def test_role_limit_still_allows_other_roles(self):
        self.config["role_output_tokens"] = {self.role: 5}
        with patch.object(dispatch, "invoke", return_value=({}, {"output_tokens": 5})) as call:
            self.ask(self.start())
            with self.assertRaisesRegex(ValueError, "architect output"):
                self.ask(self.start())
            self.ask(self.start(), "qa-engineer")
            self.assertEqual(call.call_count, 2)

    def test_reject_overrun_and_account_for_entire_response(self):
        self.config["story_output_tokens"] = 5
        with patch.object(dispatch, "invoke", return_value=({}, {"output_tokens": 6})) as call:
            with self.assertRaisesRegex(ValueError, "story output"):
                self.ask(self.start())
            with self.assertRaisesRegex(ValueError, "story output"):
                self.ask(self.start())
            self.assertEqual(call.call_count, 1)
            self.assertEqual(self.start().totals()["output_tokens"], 6)

    def test_unknown_usage_fails_closed_for_token_budgets(self):
        with patch.object(dispatch, "invoke", return_value=({}, {"output_tokens": -2})) as call:
            for _ in range(2):
                with self.assertRaisesRegex(ValueError, "Missing usage"):
                    self.ask(self.start())
            self.assertEqual(call.call_count, 1)
            self.assertIsNone(self.start().totals()["output_tokens"])

    def test_bad_json_still_counts_reported_tokens_without_recording_text(self):
        reply = {"result": "private invalid JSON", "usage": {"output_tokens": 9, "input_tokens": 20,
                 "cache_read_input_tokens": 10, "cache_creation_input_tokens": 12}, "total_cost_usd": 0.1}
        with patch.object(dispatch.subprocess, "run", return_value=Mock(returncode=0, stdout=json.dumps(reply))) as cli:
            with self.assertRaisesRegex(ValueError, "Model response"):
                self.ask(self.start())
            self.assertEqual(cli.call_args.kwargs["env"]["MAX_THINKING_TOKENS"], "0")
            self.assertIn("--restricted", cli.call_args.args[0])
        self.assertNotIn("private", self.path.read_text())
        data = self.start().totals()
        self.assertEqual(data["cost_usd"], 0.1)
        self.assertEqual(data["role_output_tokens"], {self.role: 9})
        self.assertEqual(data["cache_creation_input_tokens"], 12)
        self.assertEqual(data["cache_read_input_tokens"], 10)
        self.assertEqual(data["input_tokens"], 20)
        self.assertGreaterEqual(data["elapsed_ms"], 0)

    def test_lock_and_interrupted_call_prevent_double_spending(self):
        with patch.object(dispatch, "invoke") as model:
            with dispatch.budget.exclusive(self.path), self.assertRaisesRegex(ValueError, "locked"):
                self.ask(self.start())
            self.path.write_text('{"role":"architect","model":"small"}\n')
            with self.assertRaisesRegex(ValueError, "Interrupted"):
                self.ask(self.start())
            model.assert_not_called()

    def test_escalation_is_explicit_and_expires_after_one_call(self):
        self.config["escalation"] = {self.role: "sonnet"}
        session = self.start()
        self.assertFalse(session.escalate("qa-engineer"))
        self.assertTrue(session.escalate(self.role))
        with patch.object(dispatch, "invoke", return_value=({}, {"output_tokens": 4})) as call:
            self.ask(session)
            self.ask(session)
            self.assertEqual([x.args[1] for x in call.call_args_list], ["sonnet", "haiku"])
