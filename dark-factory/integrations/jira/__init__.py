import re

from dispatch import require
from workflow import gates


def description(text):
    blocks = [{"type": "paragraph", "content": [{"type": "text", "text": line}]}
              for line in text.splitlines() if line.strip()]
    return {"type": "doc", "version": 1, "content": blocks}


def publish(cloud, project, story, ledger):
    require(re.fullmatch("[A-Z][A-Z0-9_]+", project), "Invalid project key")
    require(not story["synthetic"], "Do not publish rehearsal data")
    label = "kit-" + story["id"]
    result = cloud.request("/rest/api/3/search/jql", {
        "jql": f'project = {project} AND labels = "{label}"',
        "maxResults": 2, "fields": ["summary"]})
    matches = result["issues"]
    require(len(matches) <= 1 and not result.get("nextPageToken") and result.get("isLast", True),
            "Ambiguous label. Reconcile manually.")
    fields = {"project": {"key": project}, "issuetype": {"name": "Story"},
              "summary": story["title"], "labels": [label],
              "description": description(gates.ticket(story))}
    if matches:
        key = matches[0]["key"]
    else:
        # Keep the marker after timeout or failure. Never retry an uncertain create.
        with ledger.open("x", encoding="utf-8") as mark:
            mark.write("Pending Jira write. Reconcile before another attempt.")
        key = cloud.request("/rest/api/3/issue", {"fields": fields})["key"]
    require(re.fullmatch(project + r"-\d+", key), "Unexpected issue key")
    current = cloud.request("/rest/api/3/issue/" + key)["fields"]
    require(current["summary"] == fields["summary"] and label in current["labels"] and
            current["issuetype"]["name"] == "Story" and current["description"] == fields["description"],
            "Issue content differs from local story. Reconcile manually.")
    ledger.write_text(key + "\n", encoding="utf-8")
    return cloud.base + "/browse/" + key
