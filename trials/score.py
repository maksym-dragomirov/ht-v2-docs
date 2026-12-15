"""Verify local synthetic proof hashes and export a small review packet without raw logs."""
import hashlib
import json
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent / "dark-factory"))
import factory
import evidence
import usage
from dispatch import load, read, save
from workflow import ledger_for, gates


def screenshot(folder, name, case):
    doc = ET.parse(folder / "ui.xml")
    test = next(x for x in doc.iter("testcase") if f"[{case}]" in x.get("name"))
    attachment = re.search(r"\[\[ATTACHMENT\|(.+?\.png)\]\]", test.findtext("system-out"))
    rel = Path(attachment[1].replace("\\","/"))
    result = next(folder.glob("attempt-*/" + rel.as_posix()))
    assert result.resolve().is_relative_to(folder.resolve())
    png = result.read_bytes()
    assert hashlib.sha256(png).hexdigest() in load(folder/"proof.json")["artifacts"].values()
    (ROOT / "results" / f"{name}-{case}.png").write_bytes(png)


def report(app, slugs, image_case):
    proofs = {}
    for p in Path(".delivery").glob("flow-*/proof.json"):
        proof = load(p)
        assert proof["synthetic"] and not proof["review_only"]
        assert evidence.proof_files(p.parent) == proof["artifacts"]
        assert proof["story"] not in proofs, "Choose one run per story"
        proofs[proof["story"]] = p.parent
    result, pairs = [], {}
    for slug in slugs:
        feature = Path("stories", slug)
        story = load(feature/"story.json")
        folder = proofs[story["id"]]
        summary = read(folder/"pr.md")
        assert all(f"**{gate}**  PASS" in summary for gate in gates.GATES)
        assert all(f"**{role}** pass" in summary for role in ("security-reviewer","code-reviewer"))
        counts = {}
        for case in story["cases"]:
            pairs[case["id"]] = case["suites"]
        for suite in gates.SUITES:
            counts[suite], hits = gates.read_junit(folder / (suite+".xml"))
            for case, suites in pairs.items():
                if suite in suites:
                    assert hits.get(case), (case, suite)
        totals = usage.totals(ledger_for(feature))
        assert f'{totals["calls"]} model calls' in summary
        events = [json.loads(row) for row in read(ledger_for(feature)).splitlines()]
        calls = [{"role":q["role"],"model":q["model"],"output":a["usage"]["output_tokens"],
                  "outcome":a["outcome"]} for q,a in zip(events[::2],events[1::2])]
        record = {"story":story["id"], "usage":totals, "calls":calls, "tests":counts,
                  "suitesByCase":dict(pairs), "nineGates":"pass",
                  "review":summary.split("## Independent model reviews\n\n")[1].strip().splitlines()}
        if app == "daymark":
            files = sorted(Path(".delivery").glob("holdout-"+slug+"-*/summary.json"),
                           key=lambda p:p.stat().st_mtime)
            report = load(files[-1])
            assert all(x["passed"] for x in report["suites"].values())
            record["holdout"] = report
        result.append(record)
        print(story["id"], totals["calls"], totals["output_tokens"], counts)
    screenshot(folder, app, image_case)
    for suite in gates.SUITES:
        root = ET.parse(folder / (suite+".xml"))
        for case in root.iter("testcase"):
            case.attrib.pop("file",None)
            for child in list(case):
                if child.tag in ("system-out","system-err"):
                    case.remove(child)
        target = ROOT / "results" / (app+"-"+suite+".xml")
        ET.indent(root, space="  ")
        root.write(target,encoding="utf-8",xml_declaration=True)
        assert gates.read_junit(target) == gates.read_junit(folder / (suite+".xml"))
    save(ROOT/"results"/(app+".json"), result)
    print("Cumulative usage", sum(r["usage"]["calls"] for r in result),
          sum(r["usage"]["output_tokens"] for r in result), "pairs", sum(map(len,pairs.values())))


if __name__ == "__main__":
    from contextlib import chdir
    (ROOT / "results").mkdir(exist_ok=True)
    for name, slugs, case in [("fresh",["pages","binding","discount"],"AC-31"),
                              ("blind",["pages","binding","discount"],"AC-31"),
                              ("daymark",["capture","progress","focus"],"AC-24")]:
        if name in sys.argv[1:] or len(sys.argv)==1:
            with chdir((ROOT/".delivery" if name == "fresh" else ROOT) / name):
                report(name, slugs, case)
