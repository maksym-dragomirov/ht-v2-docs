"""Deterministic repair ownership and local, hash-bound restart state."""
from pathlib import Path
import re
from dispatch import load, require, save
from evidence import digest
from run import GATES

QA = "qa-engineer"
ORDER = (QA, "backend-engineer", "frontend-engineer")


def validate_routes(routes, editable):
    require(type(routes) is dict and routes.keys() <= set(GATES), "Unknown repair gate")
    for targets in routes.values():
        require(type(targets) is list and targets and set(targets) <= set(editable),
                "Repair routes require owned editable paths")


def route(summary, owners, editable, routes, lint_files=()):
    failed = re.findall(r"^- \*\*(\w+)\*\*  BLOCKED", summary, re.M)
    require('Checkout changed' not in summary, 'Needs human review: checkout changed')
    available = set(editable)
    tests = set(owners[QA]) & available
    selected = set()
    for gate in failed:
        if gate in routes:
            selected.update(routes[gate])
        elif gate == "lint" and lint_files:
            require(set(lint_files) <= (available - tests),
                    "Needs human review: lint points to a locked test or read-only file")
            selected.update(lint_files)
        elif gate == "ui":
            selected.update(owners["frontend-engineer"])
        elif gate in ("security", "api"):
            selected.update(owners["backend-engineer"])
        elif gate in ("dependencies", "secrets"):
            raise ValueError(f"Needs human review: {gate} failed without a trusted repair route")
        else:
            selected.update(available - tests)
    if not failed:
        selected = tests if "**MISSING**" in summary else available - tests
    return sorted(selected & available)


def lint_hints(folder, paths, files=None):
    """Report only rule IDs and source coordinates for declared files, never log lines."""
    log = folder / "lint.log"
    if not log.is_file() or log.is_symlink() or log.stat().st_size > 1_000_000:
        return ""
    known = {str(p.resolve()): name for name, p in paths.items()}
    active, hints = None, []
    for line in log.read_text(encoding="utf-8", errors="replace").splitlines():
        if line.strip() in known:
            active = known[line.strip()]
        elif not line.strip():
            active = None
        elif active:
            hit = re.fullmatch(r"\s*(\d{1,6}:\d{1,5})\s+error\s+.*?\s+([a-z][a-z0-9-]{1,60})\s*", line)
            if hit:
                if files is not None:
                    files.add(active)
                hints.append(f"\n{active} {hit[1]} {hit[2]}")
    return "".join(hints[:6])


def fingerprint(paths):
    return {str(p.resolve()): digest(p) if p.is_file() else None for p in paths}


def checkpoint(folder, state, tracked):
    tmp = folder / "checkpoint.tmp"
    save(tmp, dict(state, files=fingerprint(tracked)))
    tmp.replace(folder / "checkpoint.json")


def restore(folder, tracked, editable, repairs):
    folder = Path(folder).resolve()
    require(folder.parent == Path(".delivery").resolve() and folder.name.startswith("flow-"),
            "Expected a local run folder")
    state = load(folder / "checkpoint.json")
    require(state.pop("files") == fingerprint(tracked), "Checkpoint inputs changed")
    require(state["stage"] == "running" and set(state["targets"]) <= set(editable)
            and 0 <= state["attempt"] <= repairs and set(state["done"]) <= set(ORDER),
            "Checkpoint cannot be resumed")
    return state


def build_targets(session, state, owners, context, build, tracked):
    target = set(state["targets"])
    require(target, "Needs human review: no editable repair path")
    for role in ORDER:
        if role in state["done"]:
            continue
        selected = sorted(target.intersection(owners[role]))
        if state["attempt"] and not selected:
            continue
        request = dict(context, editable=selected, feedback=state["feedback"])
        if role == "frontend-engineer":
            request["service_handoff"] = state["handoff"]
        if state["attempt"] == 2 and role in state["last_repair"]:
            session.escalate(role)
        note = build(session, role, owners[role], request)
        if role == "backend-engineer":
            state["handoff"] = note
        state["done"].append(role)
        checkpoint(session.folder, state, tracked)
