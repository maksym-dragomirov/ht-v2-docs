"""One ticket per run. Role prompts do not own the state machine."""
import hashlib
import json
import shutil
from pathlib import Path
import uuid

from dispatch import BUILDERS, REVIEWERS, Session, load, read, require, save
import run as gates
from review import assess
import recovery
from evidence import digest, proof_files


def ledger_for(feature):
    # One stable scope across prepare, run, review and retries in the same workspace.
    key = hashlib.sha256(str(feature.resolve()).encode()).hexdigest()[:24]
    return Path(".delivery").resolve() / "budgets" / (key + ".jsonl")


def new_session(routing, feature=None):
    folder = Path(".delivery").resolve() / ("flow-" + uuid.uuid4().hex[:12])
    folder.mkdir(parents=True)
    print(folder, flush=True)
    return Session(folder, routing, ledger_for(feature) if feature is not None else None)


def prepare(session, folder):
    """Resume by validating the last approved document. Only humans supply approval records."""
    brief = read(folder / "brief.md")
    approvals = folder / "approvals.json"
    documents = {}
    for key, role, name in (("A", "business-analyst", "business.md"),
                            ("B", "architect", "technical.md")):
        path = folder / name
        if not path.exists():
            answer = session.ask(role, "Draft Gate " + key + " for human review.",
                                 {"brief": brief, **documents}, '{"markdown":"complete gate document"}')
            gates.fields(answer, "markdown")
            with path.open("x", encoding="utf-8") as out:
                out.write(answer["markdown"])
        if not approvals.exists() or key not in load(approvals):
            raise ValueError(f"Gate {key} pending. Review {path} and record written approval.")
        require(load(approvals)[key]["file"] == name, f"Gate {key} approval refers to a different file")
        gates.check_approvals({"synthetic": False}, approvals, through=key)
        documents[key] = read(path)
    path = folder / "story.json"
    if not path.exists():
        answer = session.ask("business-analyst",
                             "Write one vertical story. Use a lowercase slug for id and blocker IDs. "
                             "Use the supplied approved documents only. Use synthetic=false.",
                             documents, '{"id":"slug","synthetic":false,"title":"...","user":"...",'
                             '"opportunity":"...","hypothesis":"...","requirement":"...",'
                             '"sources":["source and locator"],"architecture":"...","demo":"...",'
                             '"metric":{"name":"...","baseline":"...","target":"...","timeframe":"...",'
                             '"method":"..."},"blockedBy":[],"cases":[{"id":"AC-01","given":"...",'
                             '"when":"...","then":"...","suites":["unit","api","ui","security"]}]}')
        require(answer.get("synthetic") is False, "Real stories cannot bypass approvals")
        gates.validate(answer)
        save(path, answer)
    story = load(path)
    gates.validate(story)
    require(not story["synthetic"], "A prepared feature must use the approval gates")
    outputs = {"spec.md": gates.ticket(story), "plan.md": documents["B"],
               "tasks.md": "\n".join(f"- [ ] {c['id']} · {c['then']} ({', '.join(c['suites'])})"
                                     for c in story["cases"])}
    for name, body in outputs.items():
        dest = folder / name
        if not dest.exists():
            dest.write_text(body, encoding="utf-8")
    print("Prepared", path, "· reconcile scope and configure the project checks before delivery.")


def checked_path(name, used):
    p = Path(name)
    resolved = p.resolve()
    require(not p.is_absolute() and resolved.is_relative_to(Path.cwd().resolve()) and
            not any(part.startswith(".") or ":" in part for part in p.parts) and
            not p.is_symlink() and resolved not in used and
            not (p.exists() and (not p.is_file() or p.stat().st_nlink > 1)),
            f"Unsafe or overlapping adapter path: {name}")
    used.add(resolved)
    return p


def owned_files(job, protected):
    owners = {}
    used = set(protected)
    require(set(job["files"]) == set(BUILDERS), "Declare backend, frontend and QA ownership")
    for role, names in job["files"].items():
        require(isinstance(names, list) and names, "Supply the role's exact paths")
        owners[role] = {}
        for name in names:
            owners[role][name] = checked_path(name, used)
    return owners


def contents(files):
    return {name: read(p) if p.exists() else None for name, p in files.items()}


def build(session, role, files, context):
    allowed = sorted(set(files) & set(context["editable"]))
    instruction = ("Return edits only for " + json.dumps(allowed) + ". Empty files object if already correct."
                   if allowed else "Read-only assignment. Inspect the files and return files={} with a brief summary. Do not edit.")
    append = {name for name in allowed if role == recovery.QA and files[name].exists()}
    if append:
        instruction += (" APPEND MODE for " + json.dumps(sorted(append)) +
                        ". Return ONLY the extra test code for these keys, appended verbatim by the runner."
                        " Never repeat existing code or imports. Add separate tests even when an existing"
                        " table could be extended. You cannot edit existing tests.")
    instruction += " Focus on the required cases only. Prefer table-driven examples. Use at most 35 lines per file where practical. One sentence handoff."
    answer = session.ask(role, instruction,
                         {**context, "owned": contents(files)},
                         '{"files":{"relative/path":"new text or append-only suffix"},"summary":"short handoff"}')
    edits = answer["files"]
    require(type(edits) is dict and edits.keys() <= set(allowed), "Write outside assigned paths")
    require(all(isinstance(v, str) and v.strip() for v in edits.values()), "Empty edit")
    gates.fields(answer, 'summary')
    for name in append.intersection(edits):
        require(not read(files[name]).strip() or read(files[name]).strip() not in edits[name],
                "Append only new tests, never repeat a locked test file")
    for name, data in edits.items():
        files[name].parent.mkdir(parents=True, exist_ok=True)
        with files[name].open("a" if name in append else "w", encoding="utf-8") as out:
            separator = "\n" if name in append and not read(files[name]).endswith("\n") else ""
            out.write(separator + data)
    session.record(role=role, changed=list(edits))
    return str(answer["summary"])[:600]


def diagnostics(folder, summary):
    # Return failing case names only. Full logs and arbitrary response bodies stay local.
    import xml.etree.ElementTree as ET
    rows = [line for line in summary.splitlines() if "BLOCKED" in line or "MISSING" in line]
    failures = []
    for suite in gates.SUITES:
        path = folder / (suite + ".xml")
        if not path.is_file() or path.is_symlink():
            continue
        raw = path.read_bytes()
        if b"<!DOCTYPE" in raw or b"<!ENTITY" in raw:
            continue
        try:
            root = ET.fromstring(raw)
        except ET.ParseError:
            continue
        for test in root.iter("testcase"):
            if any(child.tag in ("failure", "error", "skipped") for child in test):
                failures.append(f"{suite}: {test.get('name', '')[:120]}")
    return "\n".join(failures + rows)[:1500]


def deliver(session, job_path, rehearsal=False, review_only=False, resume=None):
    job = load(job_path)
    source, checks = Path(job["story"]), Path(job["checks"])
    story, commands = load(source), load(checks)
    gates.validate(story)
    gates.check_config(commands)
    require(story["synthetic"] is rehearsal, "Synthetic stories require --rehearsal exclusively")
    approvals = source.with_name("approvals.json")
    gates.check_approvals(story, approvals)
    require(set(story["blockedBy"]) <= set(job.get("resolved", [])), "Unresolved story blockers")
    protected = {p.resolve() for p in (job_path, source, checks, approvals)}
    if not rehearsal:
        protected.update((approvals.parent / load(approvals)[key]["file"]).resolve() for key in ("A", "B"))
    reference = {name: checked_path(name, protected) for name in job.get("context_files", [])}
    require(all(p.is_file() for p in reference.values()), "Missing read-only context")
    owners = owned_files(job, protected)
    initial = {p: digest(p) for p in protected if p.exists()}
    (session.folder / "jira.md").write_text(gates.ticket(story), encoding="utf-8")
    names = {name for files in owners.values() for name in files}
    editable = job.get("editable", sorted(names))
    require(isinstance(editable, list) and set(editable) <= names, "Unknown editable file")
    context = {"story": story, "contract": job["contract"], "reference": contents(reference),
               "editable": editable}
    context["review_files"] = job.get("review_files", {})
    routes = job.get("repair_routes", {})
    recovery.validate_routes(routes, editable)
    paths = {name: p for files in owners.values() for name, p in files.items()}
    tracked = protected.union(paths.values())
    state = dict(stage="running", attempt=0, targets=editable, done=[], feedback="",
                 handoff="", previous=None, last_repair=[])
    if resume:
        require(not review_only, "Cannot resume a read-only review")
        state = recovery.restore(resume, tracked, editable, session.repairs)
        session.record(resumed=Path(resume).name)
    previous = state["previous"]
    for attempt in range(state["attempt"], session.repairs + 1):
        if not review_only:
            recovery.checkpoint(session.folder, state, tracked)
            recovery.build_targets(session, state, owners, context, build, tracked)
        require(all(p.is_file() for p in paths.values()), "An owned file is missing")
        before = {p: digest(p) for p in paths.values()}
        folder = session.folder / f"attempt-{attempt}"
        folder.mkdir()
        require(all(digest(p) == h for p, h in initial.items()), "Contract changed")
        failed = gates.verify(story, commands, folder)
        require(all(digest(p) == h for p, h in {**initial, **before}.items()),
                "Inputs changed during verification")
        session.record(attempt=attempt, checks="failed" if failed else "passed")
        summary = read(folder / "pr.md")
        if failed:
            feedback = diagnostics(folder, summary)
            lint_files = set()
            feedback += recovery.lint_hints(folder, paths, lint_files)
            targets = (recovery.route(summary, owners, editable, routes, lint_files)
                       if not review_only and attempt < session.repairs else [])
        else:
            previous = assess(session, context, contents(paths), summary, previous)
            decisions = previous["decisions"]
            feedback = previous["feedback"]
            targets = previous["targets"]
            session.record(attempt=attempt, findings=previous["findings"])
            if not feedback:
                require(all(digest(p) == h for p, h in {**initial, **before}.items()),
                        "Inputs changed during review")
                for row in previous["findings"]:
                    summary += f"\n- Advisory · {row['case']} · {row['path']} · {row['evidence']}\n"
                if not review_only:
                    recovery.checkpoint(session.folder, dict(state, stage="passed"), tracked)
                finish(session, folder, story, decisions, summary, review_only)
                return
        if review_only or attempt >= session.repairs:
            raise ValueError("Needs human review: " + feedback)
        state.update(attempt=attempt + 1, feedback=feedback, targets=targets, previous=previous,
                     last_repair=state["done"] if attempt else [], done=[])
        session.record(next="repair", attempt=attempt + 1, targets=targets)


def finish(session, folder, story, decisions, summary, review_only):
    revision = gates.revision()
    require(f"Git revision `{revision}`" in summary, "Revision changed during review")
    for name in (*[key + ".xml" for key in gates.SUITES], "ui-html"):
        src, dest = folder / name, session.folder / name
        if src.is_dir():
            shutil.copytree(src, dest, symlinks=True)
        else:
            shutil.copyfile(src, dest)
    notes = "\n".join(f"- **{role}** {verdict} · {reason}" for role, verdict, reason in decisions)
    usage = session.totals()
    summary += ("\n## Cumulative story usage\n\n" + str(usage["calls"]) + " model calls · " +
                str(usage["output_tokens"] if usage["output_tokens"] is not None else "unknown") +
                " reported output tokens.\n")
    (session.folder / "pr.md").write_text(summary + "\n## Independent model reviews\n\n" + notes + "\n",
                                          encoding="utf-8")
    save(session.folder / "proof.json", {"story": story["id"], "synthetic": story["synthetic"],
         "revision": revision, "review_only": review_only, "artifacts": proof_files(session.folder)})
    print("Proof ready for human review:", session.folder / "pr.md")
