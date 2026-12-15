"""Local story planner and fail-closed evidence collector. Python 3.11+."""
import argparse
from datetime import date
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import uuid
import xml.etree.ElementTree as ET

SUITES = ("unit", "api", "ui", "security")
GATES = ("lint", "build", "secrets", "sast", "dependencies", *SUITES)
SLUG = re.compile(r"[a-z][a-z0-9-]{1,48}")
CASE = re.compile(r"AC-[0-9]{2,}")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def fields(obj, names):
    for name in names.split():
        require(isinstance(obj.get(name), str) and obj[name].strip(), f"Missing {name}")


def validate(s):
    fields(s, "id title user opportunity hypothesis requirement architecture demo")
    require(SLUG.fullmatch(s["id"]), "Invalid story slug")
    require(type(s["synthetic"]) is bool, "Declare synthetic true or false")
    fields(s["metric"], "name baseline target timeframe method")
    require(isinstance(s["sources"], list) and s["sources"] and
            all(isinstance(x, str) and x.strip() for x in s["sources"]), "Missing sources")
    require(isinstance(s["blockedBy"], list) and
            all(SLUG.fullmatch(x) and x != s["id"] for x in s["blockedBy"]), "Invalid blockers")
    ids, suites = set(), set()
    for c in s["cases"]:
        fields(c, "id given when then")
        require(CASE.fullmatch(c["id"]) and c["id"] not in ids, "Invalid or duplicate case ID")
        ids.add(c["id"])
        required = c["suites"]
        require(isinstance(required, list) and required and set(required) <= set(SUITES),
                f"Invalid suites for {c['id']}")
        suites.update(required)
    require(suites == set(SUITES), "Story needs unit, api, ui and security coverage")


def check_approvals(story, path, through='B'):
    if story["synthetic"]:
        return
    gates = json.loads(path.read_text(encoding="utf-8-sig"))
    dates = {}
    for gate, roles in (("A", ("pm", "customerFacing")), ("B", ("pm", "techLead"))):
        entry = gates[gate]
        fields(entry, "file sha256 date " + " ".join(roles))
        require(entry.get("approved") is True, f"Gate {gate} pending")
        require(re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", entry["date"]), "Use YYYY-MM-DD")
        dates[gate] = date.fromisoformat(entry["date"])
        require(dates[gate] <= date.today(), f"Gate {gate} is future dated")
        document = (path.parent / entry["file"]).read_bytes()
        require(document.strip() and hashlib.sha256(document).hexdigest() == entry["sha256"],
                f"Gate {gate} document missing or changed")
        if gate == "A" and through == "A":
            return
    require(dates["B"] >= dates["A"], "Gate B predates A")


def revision():
    def git(*args):
        return subprocess.check_output(["git", *args], stderr=subprocess.DEVNULL,
                                       timeout=15, text=True).strip()
    try:
        sha = git("rev-parse", "--verify", "HEAD")
        dirty = git("status", "--porcelain", "--untracked-files=normal")
        return sha + (" (modified checkout, local only)" if dirty else "")
    except (OSError, subprocess.SubprocessError):
        return "Unavailable (local only)"


def ticket(s):
    metric = s["metric"]
    result = [
        f"# {s['title']}", "",
        "**SYNTHETIC REHEARSAL ONLY**" if s["synthetic"] else "**Draft for review**",
        "", f"Label `kit-{s['id']}`", "", s["user"], "",
        f"**Scope**  {s['requirement']}", "",
        f"**Blocked by**  {', '.join(s['blockedBy']) or 'None'}", "",
        "## Acceptance criteria", ""
    ]
    for c in s["cases"]:
        result.append(f"- **{c['id']}** Given {c['given']}, when {c['when']}, then {c['then']} "
                      f"({', '.join(c['suites'])}).")
    result += ["", "## Business case", "", s["opportunity"], "", s["hypothesis"], ""]
    result += [f"- **{k.capitalize()}**  {metric[k]}" for k in
               ("name", "baseline", "target", "timeframe", "method")]
    result += ["", "## Implementation and demo", "", s["architecture"], "", s["demo"],
               "", "## Source references", "", *["- " + x for x in s["sources"]]]
    return "\n".join(result) + "\n"


def read_junit(path):
    raw = path.read_bytes()
    require(b"<!DOCTYPE" not in raw and b"<!ENTITY" not in raw, "Unsupported XML")
    root = ET.fromstring(raw)
    require(root.tag in ("testsuite", "testsuites"), "Expected JUnit XML")
    tests = list(root.iter("testcase"))
    require(tests, "No test cases")
    bad = {"failure", "error", "skipped", "flakyFailure", "flakyError", "rerunFailure", "rerunError"}
    for node in root.iter():
        require(node.tag not in bad, "Failed, skipped or flaky tests")
        if node.tag == "testcase":
            for attr in ("retry", "retries", "reruns"):
                require(int(node.get(attr, "0")) == 0, "Test was retried")
        if node.tag in ("testsuite", "testsuites"):
            for attr in ("failures", "errors", "skipped", "disabled"):
                require(int(node.get(attr, "0")) == 0, f"JUnit reports {attr}")
    hits = {}
    for test in tests:
        name = test.get("name", "").strip()
        require(name and test.get("status", "passed").lower() in {"passed", "run", "success"},
                "Missing test name or unsuccessful status")
        for code in re.findall(r"\[(AC-\d{2,})\]", name):
            hits.setdefault(code, []).append(name)
    return len(tests), hits


def check_config(config):
    require(set(config) == set(GATES), "Expected checks: " + ", ".join(GATES))
    for key, args in config.items():
        require(isinstance(args, list) and args and all(isinstance(x, str) and x for x in args),
                f"{key} must be an argument array")


def execute(key, command, folder):
    report = folder / (key + ".xml")
    args = [a.replace("{xml}", str(report)).replace("{out}", str(folder)) for a in command]
    args[0] = sys.executable if args[0] == "{python}" else shutil.which(args[0]) or args[0]
    env = dict(os.environ, PROOF_DIR=str(folder), PROOF_SUITE=key, CI="true")
    for secret in ("ATLASSIAN_API_TOKEN", "ATLASSIAN_EMAIL", "GH_TOKEN", "GITHUB_TOKEN",
                   "ANTHROPIC_API_KEY", "OPENAI_API_KEY"):
        env.pop(secret, None)
    with (folder / (key + ".log")).open("wb") as log:
        proc = subprocess.run(args, stdout=log, stderr=subprocess.STDOUT, env=env,
                              stdin=subprocess.DEVNULL, timeout=300, check=False)
    require(proc.returncode == 0, f"Exit {proc.returncode}. Inspect {key}.log locally")
    if key in SUITES:
        require(report.is_file() and not report.is_symlink(), "Missing fresh " + report.name)
        if key == "ui":
            html = folder / "ui-html" / "index.html"
            require(html.is_file() and html.stat().st_size, "Missing Playwright HTML report")
        return read_junit(report)


def verify(s, config, folder):
    check_config(config)
    before = revision()
    errors, results, summary = [], {}, []
    for key in GATES:
        try:
            outcome = execute(key, config[key], folder)
            note = "PASS"
            if outcome:
                count, results[key] = outcome
                noun = "test" if count == 1 else "tests"
                note += f" · {count} {noun} · [{key}.xml]({key}.xml)"
                if key == "ui":
                    note += " · [Playwright report](ui-html/index.html)"
        except (ValueError, OSError, subprocess.TimeoutExpired, ET.ParseError) as exc:
            note = "BLOCKED · " + str(exc)
            errors.append(key)
        print(key, note, flush=True)
        summary.append(f"- **{key}**  {note}")

    matrix = ["| Case | Suite | Passing test |", "|---|---|---|"]
    for c in s["cases"]:
        for suite in c["suites"]:
            names = results.get(suite, {}).get(c["id"], [])
            if not names:
                errors.append(f"{c['id']}/{suite}")
            safe = ", ".join(names).replace("|", r"\|").replace("\n", " ")
            matrix.append(f"| {c['id']} | {suite} | {safe or '**MISSING**'} |")
    if revision() != before:
        errors.append("revision changed")
        summary.append("- **BLOCKED**  Checkout changed during verification")
    status = "BLOCKED" if errors else "AUTOMATED CHECKS PASSED"
    if s["synthetic"]:
        status += " · SYNTHETIC ONLY"
    digest = hashlib.sha256(json.dumps([s, config], sort_keys=True).encode()).hexdigest()
    lines = [f"## {status}", "", f"Git revision `{before}`", "", f"Run `{folder.name}` · Story and checks SHA-256 `{digest}`",
             "", *summary, "", *matrix, "", "Human review and business impact remain unverified.",
             "", ticket(s)]
    (folder / "pr.md").write_text("\n".join(lines), encoding="utf-8")
    print(status, *errors)
    return int(bool(errors))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["plan", "verify"])
    parser.add_argument("story", type=Path)
    parser.add_argument("checks", type=Path, nargs="?")
    args = parser.parse_args()
    s = json.loads(args.story.read_text(encoding="utf-8-sig"))
    validate(s)
    check_approvals(s, args.story.with_name("approvals.json"))
    root = Path(".delivery").resolve()
    root.mkdir(exist_ok=True)
    folder = root / (s["id"] + "-" + uuid.uuid4().hex[:12])
    folder.mkdir()
    print(folder, flush=True)
    (folder / "jira.md").write_text(ticket(s), encoding="utf-8")
    if args.mode == "plan":
        return 0
    require(args.checks, "Supply the reviewed checks JSON")
    return verify(s, json.loads(args.checks.read_text(encoding="utf-8-sig")), folder)


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (ValueError, OSError, KeyError, TypeError, AttributeError) as error:
        sys.exit(f"BLOCKED · {error}")
