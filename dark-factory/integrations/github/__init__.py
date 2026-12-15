import json
import re
import subprocess

from dispatch import read, require
from evidence import validate_proof


def gh(*args):
    return subprocess.check_output(["gh", "pr", *args], encoding="utf-8", timeout=60).strip()


def publish(folder, repo, base, head, evidence, jira=None):
    require(re.fullmatch(r"[\w.-]+/[\w.-]+", repo), "Expected owner/repository")
    require(head != base and all(re.fullmatch(r"[A-Za-z0-9][\w./-]*", s) for s in (base, head)),
            "Invalid branches")
    require(re.fullmatch(r"https://[^\s()]+", evidence), "Supply a reviewed HTTPS evidence bundle URL")
    require(not jira or re.fullmatch(r"[A-Z][A-Z0-9_]+-\d+", jira), "Invalid Jira key")
    proof = validate_proof(folder)
    # Resolve the selected remote branch before any mutation.
    branch = subprocess.check_output(["gh", "api", f"repos/{repo}/git/ref/heads/{head}",
                                      "--jq", ".object.sha"], text=True, timeout=60).strip()
    require(branch == proof["revision"], "Remote branch differs from tested revision")
    matches = json.loads(gh("list", "--repo", repo, "--state", "all", "--head", head,
                            "--base", base, "--json", "number,state"))
    require(len(matches) <= 1, "Ambiguous branch history")
    if matches:
        require(matches[0]["state"] == "OPEN", "A closed PR exists. Review the branch history.")
        ref = str(matches[0]["number"])
    else:
        marker = folder / "github.pending"
        with marker.open("x", encoding="utf-8") as mark:
            mark.write("Reconcile remote state before retrying.")
        # GitHub relative file links have no meaning outside the local report bundle.
        body = re.sub(r"\[([^\]]+)\]\((?:[a-z]+\.xml|ui-html/index\.html)\)", r"\1",
                      read(folder / "pr.md"))
        body = f"[Test bundle]({evidence}) · {jira or proof['story']}\n\n" + body
        ref = gh("create", "--draft", "--repo", repo, "--base", base, "--head", head,
                 "--title", f"{jira or proof['story']} · verified feature", "--body", body)
    pr = json.loads(gh("view", ref, "--repo", repo, "--json",
                       "headRefOid,headRefName,baseRefName,isDraft,url,body"))
    require(pr["headRefOid"] == proof["revision"] and pr["headRefName"] == head and
            pr["baseRefName"] == base and pr["isDraft"] and evidence in pr["body"],
            "Check PR head, base, draft state or evidence link manually")
    return pr["url"]
