"""Run seven offline routing checks against the real CLI and print a Markdown matrix."""
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
FACTORY = HERE.parents[1] / "dark-factory"
OWNERS = {"qa-engineer": ["tests.txt"], "backend-engineer": ["api.txt"], "frontend-engineer": ["ui.txt"]}
REVIEWERS = ["security-reviewer", "code-reviewer"]
GATES = ("lint", "build", "secrets", "sast", "dependencies", "unit", "api", "ui", "security")
ROUTES = {key: ["ui.txt" if key == "ui" else "api.txt"] for key in ("build", "unit", "api", "ui", "security")}
CASES = {
    # scenario: first failed check, expected repair calls
    "api": ("api", ["backend-engineer"]),
    "ui": ("ui", ["frontend-engineer"]),
    "isolation": ("security", ["backend-engineer"]),
    "missing-tag": ("AC-01/unit", ["qa-engineer"]),
    "preference": ("none", []),
    "build": ("build", ["backend-engineer"]),
    "permanent": ("api", ["backend-engineer"] * 2),
}


def setup(root, fault):
    (root / "story.json").write_bytes((FACTORY / "tests/story.json").read_bytes())
    files = {
        "flow": {"story": "story.json", "contract": "Open status for owner, private otherwise.",
                 "checks": "checks.json", "files": OWNERS, "repair_routes": ROUTES},
        "checks": {gate: ["{python}", str(HERE / "check.py")] for gate in GATES},
        "routing": {"provider": "command", "models": {role: role for role in [*OWNERS, *REVIEWERS]},
                    "command": [sys.executable, str(HERE / "model.py"), fault, "{model}"],
                    "max_calls": 8, "max_repairs": 2, "max_input_chars": 30000}
    }
    for name, value in files.items():
        (root / (name + ".json")).write_text(json.dumps(value), encoding="utf-8")


def scenario(fault):
    gate, repairs = CASES[fault]
    blocked = fault == "permanent"
    with tempfile.TemporaryDirectory() as temp:
        root = Path(temp)
        setup(root, fault)
        result = subprocess.run([sys.executable, str(FACTORY / "factory.py"), "run", "flow.json",
                                 "--rehearsal", "--routing", "routing.json"],
                                cwd=root, encoding="utf-8", capture_output=True, timeout=120)

        def expect(condition, message):
            if not condition:
                raise RuntimeError(f"{fault}: {message}\n{result.stdout}\n{result.stderr}")

        expect((result.returncode != 0) == blocked, "unexpected CLI exit")
        folder, = (root / ".delivery").glob("flow-*")
        events = [json.loads(row) for row in (folder / "events.jsonl").read_text().splitlines()]
        roles = [e["role"] for e in events if "model" in e]
        expected = [*OWNERS, *repairs] + ([] if blocked else REVIEWERS)
        expect(roles == expected, f"role order was {roles}, expected {expected}")
        attempts = [e["checks"] for e in events if "checks" in e]
        expect(attempts == (["failed"] * 3 if blocked else ["failed"] * len(repairs) + ["passed"]),
               f"unexpected verification history {attempts}")
        report = (folder / "attempt-0/pr.md").read_text(encoding="utf-8")
        if fault == "missing-tag":
            expect("| AC-01 | unit | **MISSING** |" in report and "**unit**  PASS" in report,
                   "missing unit tag was not distinguished from a failed command")
            expect((root / "tests.txt").read_text() == "owner\nprivacy\nunit owner [AC-01]\n",
                   "repair replaced existing tests")
        elif repairs:
            expect(f"**{gate}**  BLOCKED" in report, "wrong initial failure")
        if blocked:
            expect(not (folder / "proof.json").exists() and "human review" in result.stderr.lower(),
                   "unresolved failure must stop without proof and request intervention")
        else:
            proof = json.loads((folder / "proof.json").read_text())
            expect(proof["synthetic"] is True, "proof must remain synthetic")
            final = (folder / "pr.md").read_text(encoding="utf-8")
            expect(all(f"**{k}**  PASS" in final for k in GATES), "missing green gate")
            if fault == "preference":
                expect(any(e.get("outcome") == "repair" for e in events), "no preference was injected")
                expect(any(f["severity"] == "suggestion" and f["kind"] == "preference"
                           for e in events for f in e.get("findings", [])), "preference mishandled")
                expect("Tests are at the root." in final, "advisory disappeared from report")
        owner = repairs[0] if repairs else "none"
        outcome = "human review, no proof" if blocked else "synthetic proof"
        return f"| {fault} | {gate} | {owner} | {len(repairs)} | {len(roles)} | {outcome} | PASS |"


if __name__ == "__main__":
    with ThreadPoolExecutor(max_workers=3) as pool:
        rows = list(pool.map(scenario, CASES))
    print("| Fault | Signal | Repair owner | Repairs | Calls | Outcome | Check |")
    print("|---|---|---|---:|---:|---|---|")
    print(*rows, sep="\n")
