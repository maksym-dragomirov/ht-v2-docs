"""Two independent, evidence-backed decisions. Only the coordinator authorizes edits."""
import hashlib
import json
import re

from dispatch import REVIEWERS, require

SCHEMA = ('{"verdict":"pass|repair|blocked","reason":"brief case or path observation",'
          '"findings":[{"kind":"behavior|security|coverage|preference","severity":'
          '"critical|high|medium|low|suggestion","case":"AC-XX","path":"supplied path",'
          '"evidence":"observed mismatch","impact":"consequence","verify":"corrective check"}]}')
BLOCKING = ("critical", "high", "medium")
RANK = (*BLOCKING, "low", "suggestion")


def _text(value, limit=400):
    require(isinstance(value, str) and value.strip() and len(value) <= limit,
            "Missing or excessive review evidence")
    return " ".join(value.split())


def _check(role, answer, cases, paths, editable):
    require(type(answer) is dict, "Expected review object")
    reason = _text(answer.get("reason"), 700)
    verdict = answer.get("verdict")
    require(verdict != "blocked", f"{role} blocked: {reason}")
    rows = answer.get("findings")
    require(verdict in ("pass", "repair") and type(rows) is list and len(rows) <= 8,
            "Invalid review result")
    require(any(p in reason for p in paths) or cases.intersection(re.findall(r"\bAC-\d+\b", reason)),
            f"{role} must cite a supplied path or case")
    findings = []
    for row in rows:
        require(type(row) is dict, "Invalid finding")
        finding = {k: _text(row.get(k)) for k in
                   ("kind", "severity", "case", "path", "evidence", "impact", "verify")}
        require(finding["kind"] in ("behavior", "coverage", "security", "preference")
                and finding["severity"] in RANK, "Invalid review category")
        require(finding["case"] in cases and finding["path"] in paths,
                "Finding cites an unknown case or file")
        if finding["kind"] == "preference":
            finding["severity"] = "suggestion"
        if finding["severity"] in BLOCKING:
            require(finding["path"] in editable, f"{role} blocked: required change outside scope")
        findings.append(finding)
    repair = any(f["severity"] in BLOCKING for f in findings)
    require(not (repair and verdict == "pass") and not (verdict == "repair" and not rows),
            "Contradictory review verdict")
    return ("repair" if repair else "pass"), reason, findings


def _merge(findings):
    """Retain the highest severity for a duplicate without losing reviewer attribution."""
    merged = {}
    for role, rows in findings.items():
        for row in rows:
            key = row["case"], row["path"], row["evidence"].casefold()
            prev = merged.get(key)
            if prev is None:
                merged[key] = dict(row, roles=[role])
                continue
            if RANK.index(row["severity"]) < RANK.index(prev["severity"]):
                prev.update(row)
            if role not in prev["roles"]:
                prev["roles"].append(role)
    return list(merged.values())


def assess(session, context, source, summary, previous=None):
    """Review a verified slice. Never infer a pass from another role or an earlier run."""
    require(summary.startswith("## AUTOMATED CHECKS PASSED"), "Missing passing gate report")
    story = context["story"]
    cases = {case["id"] for case in story["cases"]}
    # The report repeats the entire ticket. Send the gate rows and case matrix once.
    packet = {"story": {k: story[k] for k in ("requirement", "architecture", "cases")},
              "contract": context["contract"], "source": source,
              "report": summary.partition("\nHuman review")[0]}
    selection = context.get("review_files", {})
    require(type(selection) is dict and selection.keys() <= set(REVIEWERS), "Invalid review roles")
    reference = context.get("reference", {})
    hashes = {path: hashlib.sha256(body.encode()).hexdigest() for path, body in source.items()}
    changed = sorted(p for p, h in hashes.items() if not previous or previous["hashes"].get(p) != h)
    task = "Review independently. Keep the reason under 400 characters and each field under 200."
    if previous:
        require(changed, "No changes after review. Escalate unresolved findings.")
        task += " Recheck your prior findings, changed files and affected behavior against the fresh report."
    session.check_capacity(REVIEWERS)
    decisions, by_role = [], {}
    for role in REVIEWERS:
        selected = selection.get(role, list(reference))
        require(type(selected) is list and all(isinstance(p, str) and p in reference for p in selected),
                "Unknown read-only review context")
        data = dict(packet, reference={p: reference[p] for p in selected})
        if previous:
            data.update(changed=changed, prior=previous["prior"][role])
        answer = session.ask(role, task, data, SCHEMA)
        verdict, reason, rows = _check(role, answer, cases, set(source).union(selected),
                                       set(context["editable"]).intersection(source))
        by_role[role] = rows
        decisions.append((role, verdict, reason))
    findings = _merge(by_role)
    blocking = [f for f in findings if f["severity"] in BLOCKING]
    prior = {role: [f for f in rows if f["severity"] in BLOCKING] for role, rows in by_role.items()}
    return {"decisions": decisions, "findings": findings, "hashes": hashes, "prior": prior,
            "targets": sorted({f["path"] for f in blocking}),
            "feedback": json.dumps(blocking, ensure_ascii=False) if blocking else ""}
