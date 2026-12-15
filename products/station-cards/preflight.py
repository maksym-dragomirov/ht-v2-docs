"""Build and secrets gates for Station Cards (adapted from trials/blind/preflight.py)."""
from pathlib import Path
import re
import subprocess
import sys

SKIP = {"node_modules", ".delivery", ".git", "data", "__pycache__", "test-results", "playwright-report"}


def files(*roots, suffixes=None):
    for root in roots:
        base = Path(root)
        if not base.exists():
            continue
        for path in sorted([base] if base.is_file() else base.rglob("*")):
            if path.is_file() and not (set(path.parts) & SKIP) and (suffixes is None or path.suffix in suffixes):
                yield path


if sys.argv[1] == "build":
    for path in files("app", "tests", "scripts", "playwright.config.mjs", "strict-reporter.mjs", "eslint.config.mjs", suffixes={".mjs"}):
        subprocess.run(["node", "--check", str(path)], check=True)
    if not Path("app/index.html").stat().st_size:
        sys.exit("Missing page")
    names = sorted(p.name for p in Path("migrations").glob("*.sql"))
    if not names or names[0] != "001_core.sql":
        sys.exit("migrations/001_core.sql must come first")
    for name in names:
        if not re.fullmatch(r"(001_core|E[1-8]_\d\d_[a-z0-9_]+)\.sql", name):
            sys.exit(f"Bad migration name: {name}")
    # Migrations and seed must apply cleanly to an empty database, and every module must register.
    probe = ("import { start } from './app/server.mjs';"
             "const app = await start({ port: 0, dbPath: ':memory:', seed: true, testApi: true });"
             "if (app.db.get('SELECT COUNT(*) AS n FROM hall').n < 1) throw new Error('seed empty');"
             "await app.close();")
    subprocess.run(["node", "--input-type=module", "-e", probe], check=True)
elif sys.argv[1] == "secrets":
    patterns = re.compile(r"-----BEGIN (?:\w+ )?PRIVATE KEY-----|"
                          r"(?:ghp_|github_pat_|sk_live_)[a-zA-Z0-9_]{20,}|"
                          r"""(?i:password|api_key|secret)\s*[:=]\s*['"][^'"]{8,}""")
    for path in files(".", suffixes={".mjs", ".json", ".py", ".sql", ".html", ".css", ".md", ".env", ""}):
        if path.name == "package-lock.json":
            continue
        if path.name.startswith(".env") or patterns.search(path.read_text(encoding="utf-8", errors="ignore")):
            sys.exit(f"Potential secret in {path}")
else:
    sys.exit("Unknown check")
