"""Stage a fresh comparison from the three immutable trial commits. No generated answers copied."""
from pathlib import Path
import subprocess
import json
import sys

REVS = {"capture":"37dbb6fe1df7c8efb94778f76d349861312f8d40",
        "progress":"6112f3c50ff815f8683b0a2285668f413b541586",
        "focus":"7ede4db2c0e83820486e4da9ae2a962e33c36dcf"}

def fetch(name, path):
    return subprocess.check_output(["git","show",REVS[name]+":daymark/"+path])

def declare_native_test_globals():
    config = Path("eslint.config.mjs")
    text = config.read_text(encoding="utf-8-sig")
    if "structuredClone" not in text:
        anchor = "  js.configs.recommended,"
        assert anchor in text
        config.write_text(text.replace(anchor, anchor +
            "\n  { files: ['tests/*.ui.spec.mjs'], languageOptions: { globals: { document: 'readonly' } } },"
            "\n  { files: ['tests/*.mjs'], languageOptions: { globals: { structuredClone: 'readonly' } } },"),
            encoding="utf-8")


def stage(name, recorded=False):
    here = Path("stories", name)
    here.mkdir(exist_ok=False, parents=True)
    for path in ["package.json","package-lock.json","checks.json","preflight.py","eslint.config.mjs",
                 "playwright.config.mjs","strict-reporter.mjs","app/server.mjs","app/client.mjs",
                 "app/style.css","app/index.html",f"stories/{name}/brief.md",f"stories/{name}/story.json"]:
        Path(path).parent.mkdir(exist_ok=True,parents=True)
        Path(path).write_bytes(fetch(name,path))
    # Node 24 supplies structuredClone as a read-only global in the test runtime.
    if name != "capture":
        declare_native_test_globals()
    job = json.loads(fetch(name,f"stories/{name}/flow.json").decode("utf-8-sig"))
    job["contract"] += (" Mandatory integration notes: tag each suite exactly as specified. Keep each test "
                        "short. Assert individual task fields (future stories extend the response). "
                        "Use getByRole with exact names. JavaScript length counts UTF-16 code units. "
                        "Capture HTML-like text with textContent. No Playwright import in unit tests. "
                        "Use only own object keys and reject inherited inputs. No unused error bindings.")
    job["context_files"].append("app/style.css")
    if name != "capture":
        Path("tests/helpers.mjs").write_bytes(Path(__file__).with_name("helpers.mjs").read_bytes())
        job["context_files"].append("tests/helpers.mjs")
        job["contract"] += (" In Playwright import named helpers from ./helpers.mjs as needed. "
                            "Use table-driven tests with short names. Use one test per required "
                            "case-suite pair where practical. Cover every given example. "
                            "Use concise idiomatic files with no narration.")
    (here/"flow.json").write_text(json.dumps(job, indent=2),encoding="utf-8")
    if recorded:
        for files in job["files"].values():
            for path in files:
                dest = Path(path)
                dest.parent.mkdir(exist_ok=True, parents=True)
                with dest.open("xb") as out:
                    out.write((Path(__file__).parent / "replayed" / path).read_bytes())

if __name__=="__main__":
    stage(sys.argv[1], "--recorded" in sys.argv)
