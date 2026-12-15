"""Portable factory entry point. Run from the application workspace."""
import argparse
from contextlib import contextmanager
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
sys.path[:0] = [str(ROOT / d) for d in ("orchestrator", "integrations", "quality-gates")]
from dispatch import load, require
from workflow import deliver, gates, ledger_for, new_session, prepare
import json
import usage
from atlassian import Cloud
import confluence
import github
import jira


@contextmanager
def session_boundary(session):
    try:
        yield
    except Exception as exc:
        # Keep raw provider and test errors out of shared event logs.
        session.record(stopped=type(exc).__name__, intervention_required=True)
        raise


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    for name in ("prepare", "run", "review"):
        command = commands.add_parser(name)
        command.add_argument("path", type=Path, help="Feature folder for prepare, otherwise flow.json")
        command.add_argument("--routing", type=Path, default=ROOT / "orchestrator/model-routing.yaml")
        if name != "prepare":
            command.add_argument("--rehearsal", action="store_true")
    init = commands.add_parser("init", help="Compile a reviewed project adapter into a flow")
    init.add_argument("feature", type=Path)
    init.add_argument("adapter", type=Path)
    commands.choices["run"].add_argument("--resume", type=Path, help="Local interrupted flow folder")
    commands.choices["review"].add_argument("--publish-with", type=Path,
        help="After fresh real review, open a draft using these explicit GitHub settings")
    meter = commands.add_parser("usage", help="Show cumulative provider counters for a feature folder")
    meter.add_argument("path", type=Path)
    pull = commands.add_parser("confluence", help="Download a single page for local redaction")
    pull.add_argument("site")
    pull.add_argument("page_id")
    pull.add_argument("destination", type=Path)
    ticket = commands.add_parser("jira", help="Render locally or explicitly publish one reviewed Story")
    ticket.add_argument("path", type=Path)
    ticket.add_argument("--site")
    ticket.add_argument("--project")
    ticket.add_argument("--publish", action="store_true")
    pr = commands.add_parser("pr", help="Inspect a local draft or publish an approved one")
    pr.add_argument("path", type=Path)
    for field in ("repo", "base", "head", "evidence", "jira"):
        pr.add_argument("--" + field)
    pr.add_argument("--publish", action="store_true")
    args = parser.parse_args()
    if args.action == "confluence":
        return confluence.fetch(Cloud(args.site), args.page_id, args.destination)
    if args.action == "jira":
        story = load(args.path)
        gates.validate(story)
        gates.check_approvals(story, args.path.with_name("approvals.json"))
        if not args.publish:
            return print(gates.ticket(story))
        require(not story["synthetic"], "Do not publish rehearsal stories")
        require(args.site and args.project, "Specify approved site and project")
        require(not story["blockedBy"], "Resolve dependencies before publishing")
        ledger = Path(".delivery")
        ledger.mkdir(exist_ok=True)
        print(jira.publish(Cloud(args.site), args.project, story, ledger / (story["id"] + ".jira")))
        return
    if args.action == "pr":
        if not args.publish:
            return print((args.path / "pr.md").read_text(encoding="utf-8"))
        require(args.repo and args.base and args.head and args.evidence, "Missing publication target")
        print(github.publish(args.path, args.repo, args.base, args.head, args.evidence, args.jira))
        return
    if args.action == "init":
        from adapter import initialize
        return print(initialize(args.feature, args.adapter))
    if args.action == "usage":
        return print(json.dumps(usage.totals(ledger_for(args.path)), indent=2))
    feature = args.path if args.action == "prepare" else Path(load(args.path)["story"]).parent
    publish = getattr(args, "publish_with", None)
    if publish:
        require(not args.rehearsal, "Do not publish rehearsal results")
        target = load(publish)
        gates.fields(target, "repo base head evidence")
    session = new_session(args.routing, feature)
    if args.action == "prepare":
        prepare(session, args.path)
    else:
        with session_boundary(session):
            deliver(session, args.path, args.rehearsal, args.action == "review", getattr(args, "resume", None))
        if publish:
            print(github.publish(session.folder, target["repo"], target["base"], target["head"],
                                 target["evidence"], target.get("jira")))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    try:
        main()
    except (OSError, KeyError, TypeError, ValueError, AttributeError, subprocess.SubprocessError) as error:
        sys.exit(f"BLOCKED · {error}")
