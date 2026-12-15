"""Deterministic policy fixtures. No model or network access."""
from pathlib import Path
import sys
import unittest
from unittest.mock import Mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "orchestrator"))
from dispatch import load
from review import assess


REPORT = "## AUTOMATED CHECKS PASSED\n\n| AC-02 | security | denial |\n\nHuman review pending\nDUPLICATE"
PASS = {"verdict": "pass", "reason": "AC-02 owner checked", "findings": []}
LEAK = {"kind": "security", "severity": "critical", "path": "api", "case": "AC-02",
        "evidence": "Status is returned before owner check", "impact": "Other users can read status",
        "verify": "A second account must see no status"}


def repair(**changes):
    return {"verdict": "repair", "reason": "AC-02 must be verified",
            "findings": [dict(LEAK, **changes)]}


class Review(unittest.TestCase):
    def setUp(self):
        self.source = {"api": "return status", "test": "assert denied"}
        self.context = {"story": load(ROOT / "tests/story.json"), "editable": ["api", "test"],
                        "contract": "Only owners see status", "reference": {"ui": "render status"}}
        self.session = Mock()

    def assess(self, first, second=PASS, previous=None):
        self.session.ask.side_effect = [first, second]
        return assess(self.session, self.context, self.source, REPORT, previous)

    def test_seeded_disclosure_cannot_be_voted_away(self):
        result = self.assess(repair())
        self.assertEqual(result["targets"], ["api"])
        self.assertIn("A second account", result["feedback"])
        self.assertEqual(result["decisions"][0][1], "repair")
        self.assertEqual(result["decisions"][1][1], "pass")

    def test_placement_preference_never_schedules_a_repair(self):
        result = self.assess(PASS, repair(kind="preference", severity="high", path="test",
                                          evidence="UI cases live in a shared journey file",
                                          impact="Preference for a single file", verify="Move cases"))
        self.assertEqual(result["targets"], [])
        self.assertEqual(result["feedback"], "")
        self.assertEqual(result["findings"][0]["severity"], "suggestion")
        self.assertEqual(result["decisions"][1][1], "pass")

    def test_real_missing_assertion_routes_to_test_owner(self):
        result = self.assess(PASS, repair(kind="coverage", severity="medium", path="test",
                                          evidence="Denial checks only HTTP status"))
        self.assertEqual(result["targets"], ["test"])

    def test_duplicate_collapsed_without_hiding_higher_severity(self):
        result = self.assess(repair(severity="medium"), repair())
        row, = result["findings"]
        self.assertEqual(row["roles"], ["security-reviewer", "code-reviewer"])
        self.assertEqual(row["severity"], "critical")
        self.assertEqual(result["feedback"].count(LEAK["evidence"]), 1)

    def test_low_is_advisory_even_when_other_role_requests_repair(self):
        result = self.assess(repair(), dict(repair(severity="low", evidence="Naming"), verdict="pass"))
        self.assertNotIn("Naming", result["feedback"])
        self.assertEqual(len(result["findings"]), 2)

    def test_blocked_is_terminal_and_missing_information_is_not_a_defect(self):
        with self.assertRaisesRegex(ValueError, "security-reviewer blocked: need identity policy"):
            self.assess({"verdict": "blocked", "reason": "need identity policy", "findings": []})
        self.assertEqual(self.session.ask.call_count, 1)

    def test_rejects_unverifiable_claims_and_bad_responses(self):
        for bad in (None, {}, dict(PASS, verdict="repair"), dict(PASS, reason="seems good"),
                    dict(PASS, reason="AC-020 unrelated"), dict(PASS, findings=None),
                    dict(repair(), verdict="pass"), repair(kind="unknown"), repair(case="AC-99"),
                    repair(severity="unknown"), repair(path="../file"), repair(path="ui"),
                    repair(verify=" "), repair(impact=None), repair(evidence="")):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                self.assess(bad)

    def test_only_allowlisted_references_and_relevant_ticket_data(self):
        self.context["review_files"] = {"security-reviewer": []}
        self.assess(PASS)
        first, second = [call.args[2] for call in self.session.ask.call_args_list]
        self.assertEqual(first["reference"], {})
        self.assertEqual(second["reference"], self.context["reference"])
        self.assertEqual(first["source"], self.source)
        self.assertNotIn("metric", first["story"])
        self.assertNotIn("DUPLICATE", first["report"])
        self.assertIn("denial", first["report"])
        self.context["review_files"]["security-reviewer"] = ["../private"]
        with self.assertRaisesRegex(ValueError, "Unknown"):
            self.assess(PASS)

    def test_recheck_independent_changed_paths_and_prior_findings_only(self):
        previous = self.assess(repair())
        with self.assertRaisesRegex(ValueError, "No changes"):
            self.assess(PASS, previous=previous)
        self.source["api"] = "return status if owner else denied"
        result = self.assess(PASS, previous=previous)
        self.assertFalse(result["feedback"])
        first, second = [call.args[2] for call in self.session.ask.call_args_list[-2:]]
        self.assertEqual(first["changed"], ["api"])
        self.assertEqual(first["prior"], [LEAK])
        self.assertEqual(second["prior"], [])

    def test_failed_checks_never_reach_models(self):
        with self.assertRaisesRegex(ValueError, "gate report"):
            assess(self.session, self.context, self.source, "## BLOCKED")
        self.session.ask.assert_not_called()
