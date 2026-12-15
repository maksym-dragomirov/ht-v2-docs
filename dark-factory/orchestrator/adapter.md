# Initialize a story from a stack adapter

Keep a reviewed adapter with your application. It assigns integration files to their owners and optionally supplies reusable text templates. Initializing a story consumes no model calls and runs no application commands.

From the application root, create a [checks configuration](../quality-gates/contract.md#trusted-checks-json), the referenced template and the read-only policy file. Use a [prepared story](workflow.md#2-prepare-and-approve) or an explicitly synthetic rehearsal story. Save this example as `adapter.json` and adapt the interface and paths.

```json
{
  "checks": "checks.json",
  "conventions": "GET /status returns state for the session owner. For other users return 404 without status details. Register routes in server/router.py and render in web/page.js.",
  "files": {
    "backend-engineer": ["server/status.py", "server/router.py"],
    "frontend-engineer": ["web/status.js", "web/page.js"],
    "qa-engineer": ["tests/test_status.py", "tests/status.api.spec.ts", "tests/status.ui.spec.ts", "tests/status.security.spec.ts"]
  },
  "templates": {"server/router.py": "templates/router.py.txt"},
  "context_files": ["docs/session-policy.md"],
  "repair_routes": {"api": ["server/status.py", "server/router.py"], "ui": ["web/page.js", "web/status.js"]}
}
```

```sh
python dark-factory/factory.py init specs/seat adapter.json
python dark-factory/factory.py run specs/seat/flow.json
```

Add `--rehearsal` to **run** for synthetic stories. Inspect the generated contract before running code. A project can also maintain a manual flow without an adapter.

- The flow uses the requirement, acceptance cases and conventions. For a synthetic story it includes the story architecture. Real work requires matching approvals for `business.md` and `technical.md`. The latter supplies the design. To exclude private headers, put `<!-- factory:contract -->` immediately before the shareable text **before approval**. Without the marker the full design is included. The initializer masks exact registered approver names. Check for other private information yourself.
- Give each builder a disjoint list of application-relative paths using forward slashes. Assign shared entry points once. Keep template sources, commands, approval files and read-only dependencies separate. Template values are UTF-8 source file paths. Templates may initialize only missing editable files. Existing application files are preserved. A pre-existing `flow.json` stops initialization.
- Only `checks`, `files` and `conventions` are mandatory. Restrict changes with `editable` and narrow [reviewer context](review.md) with `review_files`. For dependent stories supply verified completed story IDs in `resolved`. Map failing checks to editable paths using `repair_routes`.
- Treat the adapter, templates and checks as executable project inputs. Review them independently of story text. Use a disposable checkout with no concurrent writers. Validation precedes scaffolding. An interrupted write can leave partial files, so inspect the paths before retrying.
