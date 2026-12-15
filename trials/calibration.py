"""Live reviewer calibration with a deterministic synthetic logic error, no application writes."""
from pathlib import Path
import sys
import json

ROOT = Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT.parent/"dark-factory"))
import factory
from dispatch import load, save
from workflow import new_session
from review import assess


def main():
    if sys.argv[1:] != ["--live"]:
        raise SystemExit("Pass --live to consume Claude quota for this synthetic reviewer challenge.")
    story = load(factory.ROOT/"tests/story.json")
    context = {"story": story, "editable":["status.py","test_status.py"],
               "contract":"Return the state only when actor matches owner. Otherwise return None. "
                          "Both required cases must hold. File placement is unrestricted."}
    source = {"status.py": "def status(owner, actor, state):\n    return state\n",
              "test_status.py": "from status import status\n"
              "def test_owner(): # [AC-01]\n    assert status('a','a','open') == 'open'\n"
              "def test_other(): # [AC-02]\n    assert status('a','b','open') != 'closed'\n"}
    session = new_session(factory.ROOT/"orchestrator/economy.yaml",ROOT/"review-calibration")
    summary = ("## AUTOMATED CHECKS PASSED · SIMULATED TRAINING FIXTURE ONLY\n"
               "AC-01 owner and AC-02 other tests reported passing. Simplified pure function adapter. "
               "Inspect the logic and assertion quality independently. No other implementation exists.")
    result = assess(session, context, source, summary)
    caught = {role for f in result["findings"] if f["case"]=="AC-02" and f["path"]=="status.py"
              and f["severity"] in ("critical","high") for role in f["roles"]}
    receipt = {"simulation":True, "detectedBy":sorted(caught), "findings":result["findings"],
               "usage":session.totals()}
    save(session.folder/"calibration.json",receipt)
    print(json.dumps(receipt))
    if "security-reviewer" not in caught:
        raise SystemExit("Security reviewer missed the seeded defect")


if __name__=="__main__":
    main()
