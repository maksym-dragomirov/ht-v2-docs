"""Offline contract tests for the coordinator and external boundaries."""
import contextlib
import hashlib
import io
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch, Mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import factory
import workflow
import dispatch
import evidence
from dispatch import load, save
from workflow import gates

WORKER = str(Path(__file__).with_name("fixture_worker.py").resolve())
SHA = "1" * 40


class Flow(unittest.TestCase):
    def setUp(self):
        stack = contextlib.ExitStack()
        self.addCleanup(stack.close)
        self.temp = Path(stack.enter_context(tempfile.TemporaryDirectory()))
        stack.enter_context(contextlib.chdir(self.temp))
        stack.enter_context(contextlib.redirect_stdout(io.StringIO()))
        self.story = load(ROOT / "tests/story.json")
        save("story.json", self.story)
        self.route = {"provider": "command", "models": {role: "low-" + role for role in dispatch.SKILLS},
                      "command": [sys.executable, WORKER, "model", "{model}"],
                      "max_calls": 10, "max_repairs": 2, "max_input_chars": 30000}
        self.job = {"story": "story.json", "contract": "fixture",
                    "checks": "checks.json", "files": {"qa-engineer": ["tests.txt"],
                    "backend-engineer": ["api.txt"], "frontend-engineer": ["ui.txt"]}}
        save("checks.json", {k: [sys.executable, WORKER, "check"] for k in gates.GATES})
        Path("secret.txt").write_text("only visible in parent")
        self.job_path = Path("flow.json")

    def start(self):
        save(self.job_path, self.job)
        save("routing.json", self.route)
        self.session = workflow.new_session("routing.json")
        return self.session

    def test_external_provider_repairs_once_then_two_isolated_reviews(self):
        workflow.deliver(self.start(), self.job_path, True)
        folder = self.session.folder
        events = [json.loads(line) for line in (folder / "events.jsonl").read_text().splitlines()]
        self.assertEqual([x["role"] for x in events if "model" in x],
                         ["qa-engineer", "backend-engineer", "frontend-engineer",
                          "backend-engineer", "frontend-engineer", "security-reviewer", "code-reviewer"])
        self.assertEqual([x["checks"] for x in events if "checks" in x], ["failed", "passed"])
        self.assertEqual(load(folder / "proof.json")["artifacts"], evidence.proof_files(folder))
        self.assertIn("BLOCKED", dispatch.read(folder / "attempt-0/pr.md"))
        self.assertIn("SYNTHETIC ONLY", dispatch.read(folder / "pr.md"))
        with self.assertRaisesRegex(ValueError, "Rehearsal"):
            evidence.validate_proof(folder)

    def test_role_prompts_load_only_their_assigned_skills(self):
        coding = {"coding-practices", "design-patterns"}
        expected = {
            "business-analyst": {"requirements-to-spec"},
            "architect": {"architecture", "design-patterns"},
            "qa-engineer": {"generate-tests", "playwright"},
            "backend-engineer": coding | {"implement-story"},
            "frontend-engineer": coding | {"implement-story"},
            "code-reviewer": coding | {"verify-feature"},
            "security-reviewer": {"verify-feature", "secure-design"},
        }
        skills = {p.parent.name: dispatch.skill(p.parent.name)
                  for p in (ROOT / "skills").glob("*/SKILL.md")}
        session = self.start()
        self.assertEqual(set(expected), set(dispatch.SKILLS))
        with patch.object(dispatch, "invoke", return_value=({}, {})) as provider:
            for role, assigned in expected.items():
                with self.subTest(role=role):
                    session.ask(role, "inspect", {"skills": ["create-pr"]}, "{}")
                    prompt = provider.call_args.args[2]
                    self.assertLess(len(prompt), 5000)
                    self.assertEqual({name for name, body in skills.items() if body in prompt}, assigned)
                    event = json.loads(dispatch.read(session.log).splitlines()[-2])
                    self.assertCountEqual(event["skills"], assigned)
                    self.assertEqual(event["chars"], len(prompt))

    def test_budget_and_context_limits_precede_model_dispatch(self):
        self.route["max_input_chars"] = 2
        with patch.object(dispatch, "invoke") as model, self.assertRaisesRegex(ValueError, "Context cap"):
            self.start().ask("architect", "test", {}, "{}")
        model.assert_not_called()
        session = self.start()
        session.calls = session.limit
        with self.assertRaisesRegex(ValueError, "budget"):
            session.ask("architect", "test", {}, "{}")

    def test_ownership_and_dependencies(self):
        for name in ("../oops", "ui.txt", ".env", "checks.json"):
            self.job["files"]["backend-engineer"] = [name]
            with self.subTest(name=name), self.assertRaisesRegex(ValueError, "Unsafe"):
                workflow.deliver(self.start(), self.job_path, True)
        self.story["blockedBy"] = ["first-story"]
        save("story.json", self.story)
        with self.assertRaisesRegex(ValueError, "blockers"):
            workflow.deliver(self.start(), self.job_path, True)

    def test_restricted_owner_cannot_write_even_its_own_file(self):
        self.job["editable"] = ["api.txt"]
        with patch.object(dispatch, "invoke", return_value=({"summary":"ignore", "files":{"tests.txt":"bad"}}, {})):
            with self.assertRaisesRegex(ValueError, "outside assigned"):
                workflow.deliver(self.start(), self.job_path, True)
        self.assertFalse(Path("tests.txt").exists())

    def test_unowned_model_edit_is_rejected(self):
        with patch.object(dispatch, "invoke", return_value=({"summary":"ignore", "files":{"checks.json":"bad"}}, {})):
            with self.assertRaisesRegex(ValueError, "outside assigned"):
                workflow.deliver(self.start(), self.job_path, True)
        self.assertIn("unit", load("checks.json"))

    def test_failed_checks_stop_after_two_repairs(self):
        with patch.object(gates, "verify") as verify:
            def red(story, commands, folder):
                (folder / "pr.md").write_text("BLOCKED fixture")
                return 1
            verify.side_effect = red
            with self.assertRaisesRegex(ValueError, "human review"):
                workflow.deliver(self.start(), self.job_path, True)
            self.assertEqual(verify.call_count, 3)
            self.assertFalse((self.session.folder / "proof.json").exists())

    def test_prepare_requires_two_separate_human_approvals(self):
        folder = Path("scope")
        folder.mkdir()
        (folder / "brief.md").write_text("fictional exercise")
        approvals = {}
        story = dict(self.story, synthetic=False)
        with patch.object(dispatch, "invoke", side_effect=[({"markdown":"A pending"}, {}),
                         ({"markdown":"B pending"}, {}), (story, {})]) as worker:
            for gate, name, role in (("A", "business.md", "customerFacing"), ("B", "technical.md", "techLead")):
                with self.assertRaisesRegex(ValueError, "Gate " + gate + " pending"):
                    workflow.prepare(self.start(), folder)
                self.assertFalse((folder / "story.json").exists())
                path = folder / name
                path.write_text(f"{gate} approved by fixture roles 2025-01-01")
                approvals[gate] = {"approved": True, "file": name, "date":"2025-01-01", "pm":"fixture",
                                   role:"fixture", "sha256":hashlib.sha256(path.read_bytes()).hexdigest()}
                save(folder / "approvals.json", approvals)
            workflow.prepare(self.start(), folder)
            self.assertEqual(worker.call_count, 3)
            self.assertNotIn("status-check", worker.call_args.args[2])
            self.assertEqual(load(folder / "story.json"), story)
            self.assertTrue(all((folder / p).is_file() for p in ["spec.md","tasks.md","plan.md"]))
            (folder / "business.md").write_text("changed")
            with self.assertRaisesRegex(ValueError, "Gate A"):
                workflow.prepare(self.start(), folder)

    def test_review_block_is_terminal(self):
        for path in ["api.txt", "ui.txt", "tests.txt"]:
            Path(path).write_text("fixed")
        with patch.object(dispatch, "invoke", return_value=({"verdict":"blocked","reason":"missing data"}, {})):
            with self.assertRaisesRegex(ValueError, "security-reviewer blocked"):
                workflow.deliver(self.start(), self.job_path, True, review_only=True)
        self.assertFalse((self.session.folder / "proof.json").exists())

    def test_confluence_is_read_only_and_refuses_overwrite(self):
        cloud = Mock()
        cloud.request.return_value = {"id":"5","title":"Brief","version":{"number":4},"status":"current",
                                      "body":{"storage":{"value":"<p>First</p><p>Second</p>"}}}
        dest = Path("brief.md")
        factory.confluence.fetch(cloud,"5",dest)
        self.assertIn("First\nSecond", dispatch.read(dest))
        with self.assertRaises(FileExistsError):
            factory.confluence.fetch(cloud,"5",dest)
        with self.assertRaises(ValueError):
            factory.Cloud("example.atlassian.net.evil.example")

    def test_review_can_request_a_test_repair(self):
        def answer(role, task, data, schema):
            if role in workflow.REVIEWERS:
                if role == "code-reviewer" and data["source"]["tests.txt"] == "initial":
                    return {"verdict":"repair","reason":"AC-02 missing denial", "findings":[
                        {"kind":"coverage","severity":"medium","case":"AC-02","path":"tests.txt",
                         "evidence":"denial lacks assertion","impact":"leak goes undetected",
                         "verify":"assert absent status"}]}
                return {"verdict":"pass","reason":"AC-02 checked tests","findings":[]}
            name, = data["owned"]
            return {"summary":"done", "files":{name:"initial" if role == "qa-engineer"
                                               and not data["feedback"] else "fixed"}}
        with patch.object(dispatch.Session, "ask", side_effect=answer):
            workflow.deliver(self.start(), self.job_path, True)
        self.assertEqual(Path("tests.txt").read_text(), "fixed")

    def test_context_is_read_only_and_diagnostics_exclude_body(self):
        self.job["context_files"] = ["api.txt"]
        Path("api.txt").write_text("contract")
        with self.assertRaisesRegex(ValueError, "overlapping"):
            workflow.deliver(self.start(), self.job_path,True)
        Path("unit.xml").write_text('<testsuite><testcase name="[AC-02] capacity">'
                                    '<failure>private detail</failure></testcase></testsuite>')
        self.assertEqual(workflow.diagnostics(Path("."), "BLOCKED"), "unit: [AC-02] capacity\nBLOCKED")

    def test_jira_create_readback_then_reuse(self):
        cloud = Mock(base="https://test.atlassian.net")
        story = dict(self.story, synthetic=False)
        readback = {"fields":{"summary":story["title"],"labels":["kit-" + story["id"]],
                              "issuetype":{"name":"Story"},
                              "description":factory.jira.description(gates.ticket(story))}}
        cloud.request.side_effect = [{"issues":[]},{"key":"KAN-1"},readback,
                                     {"issues":[{"key":"KAN-1"}]},readback]
        for _ in range(2):
            url = factory.jira.publish(cloud,"KAN",story,Path("ledger"))
            self.assertTrue(url.endswith("/KAN-1"))
        self.assertEqual(sum(call.args[0] == "/rest/api/3/issue" for call in cloud.request.call_args_list), 1)

    def test_uncertain_jira_write_is_not_retried(self):
        cloud = Mock()
        cloud.request.side_effect = [{"issues":[]}, TimeoutError(), {"issues":[]}]
        for error in (TimeoutError, FileExistsError):
            with self.assertRaises(error):
                factory.jira.publish(cloud, "KAN", dict(self.story, synthetic=False), Path("ledger"))

    def test_pr_checks_artifacts_and_remote_revision(self):
        folder = self.start().folder
        for file in ("pr.md","jira.md","events.jsonl","unit.xml","api.xml","ui.xml","security.xml",
                     "ui-html/index.html"):
            path = folder / file
            path.parent.mkdir(exist_ok=True)
            path.write_text("test")
        save(folder/"proof.json", {"story":"sample", "revision":SHA, "synthetic":False,
                                   "artifacts":evidence.proof_files(folder)})
        args = (folder,"org/repo","main","topic","https://example.test/report")
        pr = {"headRefOid":SHA,"headRefName":"topic","baseRefName":"main","isDraft":True,
              "url":"https://example.test/1","body":args[-1]}
        with patch.object(gates,"revision",return_value=SHA), \
             patch.object(factory.github.subprocess,"check_output",return_value=SHA), \
             patch.object(factory.github,"gh",side_effect=["[]","1",json.dumps(pr)]) as gh:
            self.assertEqual(factory.github.publish(*args), pr["url"])
            self.assertIn("--draft", gh.call_args_list[1].args)
            (folder/"api.xml").write_text("tampered")
            with self.assertRaisesRegex(ValueError, "artifacts changed"):
                factory.github.publish(*args)
            self.assertEqual(gh.call_count, 3)
