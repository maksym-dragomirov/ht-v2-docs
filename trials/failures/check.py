"""Gate double. Inspect the artifact values without knowing the injected scenario."""
import json
import os
from pathlib import Path
import xml.etree.ElementTree as ET


def main():
    key = os.environ["PROOF_SUITE"]
    out = Path(os.environ["PROOF_DIR"])
    api = json.loads(Path("api.txt").read_text())
    if key == "build":
        return int(api["schema"] != 1)
    if key not in ("unit", "api", "ui", "security"):
        return 0
    tests = Path("tests.txt").read_text().splitlines()
    report = ET.Element("testsuite")
    for case in json.loads(Path("story.json").read_text(encoding="utf-8"))["cases"]:
        if key not in case["suites"]:
            continue
        tag = "[" + case["id"] + "]"
        if key == "unit" and "unit owner [AC-01]" not in tests:
            tag = "untagged"
        test = ET.SubElement(report, "testcase", name=f"{tag} {key}")
        wrong = ((key == "api" and tag == "[AC-01]" and api["status"] != "open")
                 or (key == "ui" and tag == "[AC-01]" and Path("ui.txt").read_text() != "Open")
                 or (key == "security" and api["scope"] != "owner"))
        if wrong:
            ET.SubElement(test, "failure").text = "PRIVATE_DETAIL"
    ET.ElementTree(report).write(out / (key + ".xml"))
    if key == "ui":
        (out / "ui-html").mkdir()
        (out / "ui-html/index.html").write_text("<p>Scripted gate fixture only</p>")
    # Even on a zero exit the verifier must reject failing XML or missing tags.
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
