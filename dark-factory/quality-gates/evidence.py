"""Evidence integrity checks for a trusted local workspace."""
import hashlib
import re
from dispatch import load, require
import run as gates


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def proof_files(folder):
    paths = [folder / "pr.md", folder / "jira.md", folder / "events.jsonl",
             *(folder / (suite + ".xml") for suite in gates.SUITES),
             *(p for p in (folder / "ui-html").rglob("*") if p.is_file())]
    require(all(not p.is_symlink() and p.resolve().is_relative_to(folder.resolve()) for p in paths),
            "Unsafe evidence file")
    return {p.relative_to(folder).as_posix(): digest(p) for p in paths}


def validate_proof(folder):
    proof = load(folder / "proof.json")
    require(proof["synthetic"] is False, "Rehearsal proof cannot be published")
    require(re.fullmatch(r"[a-f0-9]{40,64}", proof["revision"]) and
            gates.revision() == proof["revision"], "Use a clean checkout at the tested revision")
    require(proof["artifacts"] == proof_files(folder), "Proof artifacts changed")
    return proof
