"""Compile a reviewed application adapter into one local job. No tools or model calls."""
import json
import re
from pathlib import Path

from dispatch import BUILDERS, REVIEWERS, load, read, require
import run as gates


def _path(name):
    """Reject alternate streams, hidden metadata, links and ambiguous parent paths."""
    require(isinstance(name, str) and name.strip(), "Expected an application-relative path")
    path = Path(name)
    require(path.parts and not path.anchor and "\\" not in name and
            all(not part.startswith(".") and ":" not in part and part.rstrip(". ") == part
                and not re.fullmatch(r"(?i)(?:aux|con|prn|nul|com[0-9]|lpt[0-9])(?:\..*)?", part)
                for part in path.parts), f"Unsafe adapter path {name}")
    require(path.resolve() == Path.cwd().resolve() / path and
            not any(p.is_symlink() for p in (path, *path.parents)) and
            all(not p.exists() or p.is_dir() for p in path.parents) and
            (not path.exists() or (path.is_file() and path.stat().st_nlink == 1)),
            f"Unsafe adapter path {name}")
    return path


def _contract(story, feature):
    approvals = feature / "approvals.json"
    if story["synthetic"]:
        design = story["architecture"]
    else:
        entries = load(_path(approvals.as_posix()))
        for gate, name in (("A", "business.md"), ("B", "technical.md")):
            require(entries[gate]["file"] == name, f"Unexpected Gate {gate} document")
            _path((feature / name).as_posix())
        gates.check_approvals(story, approvals)
        design = read(feature / "technical.md").split("<!-- factory:contract -->")[-1].strip()
        require(design, "Empty technical contract")
        for gate, role in (("A", "pm"), ("A", "customerFacing"), ("B", "pm"), ("B", "techLead")):
            name = re.escape(entries[gate][role])
            design = re.sub(r"(?<!\w)" + name + r"(?!\w)", "[redacted]", design)
    cases = [f"{c['id']} Given {c['given']}, when {c['when']}, then {c['then']}" for c in story["cases"]]
    return "\n".join([story["requirement"], design, *cases])


def initialize(feature: Path, adapter_path: Path):
    """Write missing scaffolds, then create a new flow beside story.json. Never overwrite."""
    root = Path.cwd()
    feature = feature.absolute().relative_to(root)
    adapter_path = _path(adapter_path.absolute().relative_to(root).as_posix())
    source = _path((feature / "story.json").as_posix())
    output = _path((feature / "flow.json").as_posix())
    require(not output.exists(), f"Already initialized: {output}")
    story, adapter = load(source), load(adapter_path)
    gates.validate(story)
    optional = {"context_files", "review_files", "repair_routes", "editable", "resolved"}
    require(adapter.keys() <= optional | {"checks", "conventions", "files", "templates"},
            "Unknown adapter field")
    gates.fields(adapter, "conventions checks")
    checks = _path(adapter["checks"])
    gates.check_config(load(checks))
    contract = _contract(story, feature) + "\n" + adapter["conventions"]
    job = {key: adapter[key] for key in sorted(optional) if key in adapter}
    job.update(story=source.as_posix(), checks=checks.as_posix(), files=adapter["files"], contract=contract)
    require(set(job["files"]) == set(BUILDERS), "Declare all builder roles")
    protected = {adapter_path, checks, source, output}
    protected.update(feature / name for name in ("brief.md", "business.md", "technical.md",
                                                  "approvals.json", "spec.md", "plan.md", "tasks.md"))
    templates = adapter.get("templates", {})
    require(type(templates) is dict, "Expected target to template map")
    protected.update(_path(name) for name in templates.values())
    owned, used = {}, set(protected)
    for role, names in job["files"].items():
        require(type(names) is list and names, f"Missing owner paths for {role}")
        for name in names:
            path = _path(name)
            require(path not in used, f"Protected or overlapping owner path {name}")
            used.add(path)
            owned[name] = path

    references = job.get("context_files", [])
    require(type(references) is list, "Expected context file list")
    for name in references:
        path = _path(name)
        require(path.is_file() and path not in used, f"Missing or overlapping context {name}")
        used.add(path)
    require(not any(p in used for path in used for p in path.parents), "Nested file targets")
    editable = job.get("editable", list(owned))
    require(type(editable) is list and set(editable) <= owned.keys(), "Unknown editable file")
    for key, allowed, paths in (("repair_routes", gates.GATES, editable),
                                ("review_files", REVIEWERS, references)):
        mapping = job.get(key, {})
        require(type(mapping) is dict and mapping.keys() <= set(allowed), f"Invalid {key} keys")
        for targets in mapping.values():
            require(type(targets) is list and (targets or key == "review_files") and
                    set(targets) <= set(paths), f"Invalid {key} targets")
    resolved = job.get("resolved", [])
    require(type(resolved) is list and all(isinstance(s, str) and gates.SLUG.fullmatch(s) for s in resolved)
            and set(story["blockedBy"]) <= set(resolved), "Unresolved blockers")
    require(templates.keys() <= set(editable), "Scaffold must target an editable owned file")
    scaffolds = {owned[name]: read(template) for name, template in templates.items()}
    for path, body in scaffolds.items():
        if not path.exists():
            path.parent.mkdir(parents=True, exist_ok=True)
            with path.open("x", encoding="utf-8") as file:
                file.write(body)
    with output.open("x", encoding="utf-8") as file:
        json.dump(job, file, ensure_ascii=False, indent=2)
        file.write("\n")
    return output
