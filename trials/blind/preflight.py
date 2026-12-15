"""Small demonstration checks for the blind rehearsal only."""
from pathlib import Path
import re
import subprocess
import sys

if sys.argv[1] == "build":
    for path in Path("app").glob("*.mjs"):
        subprocess.run(["node", "--check", path], check=True)
    if not Path("app/index.html").stat().st_size:
        sys.exit("Missing page")
elif sys.argv[1] == "secrets":
    patterns = re.compile(r"-----BEGIN (?:\w+ )?PRIVATE KEY-----|"
                          r"(?:ghp_|github_pat_|sk_live_)[a-zA-Z0-9_]{20,}|"
                          r"""(?i:password|api_key|secret)\s*[:=]\s*['"][^'"]{8,}""")
    for folder in (Path("."), Path("app"), Path("tests"), *Path("stories").glob("*")):
        for path in folder.iterdir():
            if path.is_file() and (path.name.startswith(".env") or
                                   patterns.search(path.read_text(encoding="utf-8"))):
                sys.exit(f"Potential secret in {path.name}")
else:
    sys.exit("Unknown check")
