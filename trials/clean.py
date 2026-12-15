"""Run a new Print Desk trial from a scaffold in one uninterrupted process."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parent
FACTORY = ROOT.parent/"dark-factory"/"factory.py"

def run(folder, *cmd):
    print(">",*cmd, flush=True)
    subprocess.run(cmd,cwd=folder,check=True,timeout=1500)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true",required=True,
                        help="Consume model quota and execute generated code in a disposable workspace")
    parser.add_argument("--name",default="fresh")
    name = parser.parse_args().name
    if not name.isalnum():
        raise ValueError("Use a new simple trial name")
    target = ROOT/".delivery"/name
    target.mkdir(parents=True)
    files = ["app/index.html","app/shell.mjs","app/server.mjs","playwright.config.mjs",
             "strict-reporter.mjs","checks.json","preflight.py","package.json","package-lock.json",
             "eslint.config.mjs","brief.md","oracle.mjs"]
    for file in files:
        (target/file).parent.mkdir(exist_ok=True,parents=True)
        shutil.copyfile(ROOT/"blind"/file,target/file)
    run(target,shutil.which("npm"),"ci","--ignore-scripts","--no-audit")
    completed = []
    for slug in ("pages","binding","discount"):
        start = time.monotonic()
        feature = Path("stories",slug)
        (target/feature).mkdir(parents=True)
        shutil.copyfile(ROOT/"blind"/feature/"story.json",target/feature/"story.json")
        shutil.copyfile(target/"brief.md",target/feature/"brief.md")
        adapter = json.loads((ROOT/"blind"/feature/"flow.json").read_text(encoding="utf-8-sig"))
        adapter.pop("story")
        adapter["conventions"] = adapter.pop("contract")
        adapter["resolved"] = completed
        (target/"adapter.json").write_text(json.dumps(adapter),encoding="utf-8")
        run(target,sys.executable,ROOT/"plan.py",slug)
        run(target,sys.executable,FACTORY,"init",feature,"adapter.json")
        run(target,sys.executable,FACTORY,"run",feature/"flow.json","--rehearsal",
            "--routing",FACTORY.parent/"orchestrator/economy.yaml")
        run(target,shutil.which("node"),"oracle.mjs",slug)
        completed.append(json.loads((target/feature/"story.json").read_text(encoding="utf-8-sig"))["id"])
        print(slug,"passed in",round(time.monotonic()-start),"seconds",flush=True)

if __name__=="__main__":
    main()
