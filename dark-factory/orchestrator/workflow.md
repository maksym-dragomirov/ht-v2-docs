# Run one slice

Use Python 3.11 or newer from the application root. The examples assume the kit is at `dark-factory/` there. An absolute path to the script also works. Ignore `.delivery/` in the application repo.

## 1. Set the model and permissions

Use the installed Claude CLI with an individual login or supply your own CLI adapter. Model calls consume quota. The [default routing](model-routing.yaml) uses Haiku for analysis, QA and implementation and Sonnet for architecture and review. [Economy](economy.yaml) routes every role to Haiku. Pass `--routing dark-factory/orchestrator/economy.yaml` on prepare, run or review to opt in.

Routing files are JSON-form YAML so the runner needs only the Python standard library. Change the per-role aliases for your provider. For another CLI set `provider` to `command`, supply a reviewed argument array like `["/opt/team/model", "--model", "{model}"]` and optionally list the provider's environment variables in `pass_env`. Use an executable path, never a shell expression. The child receives the prompt on stdin in an empty temporary working directory. Return only the requested JSON on stdout and exit zero. The [fixture worker](../tests/fixture_worker.py) demonstrates the protocol. Custom providers must enforce their own tool and session isolation.

The coordinator caps prompt characters, calls per invocation and repairs. A model call starts a new process. No previous chat or full application tree is copied. The [role map](../README.md#who-does-what) selects skills automatically. The event file records role, skills, alias, prompt characters, usage when reported, changed paths and check status. Errors stop the run. There is no cost guarantee.

## 2. Prepare and approve

Place one redacted business and technical brief at `specs/seat/brief.md`. A [Confluence import](../integrations/README.md) is optional. Review it before passing it to a model. Run this command again after each approval.

```sh
python dark-factory/factory.py prepare specs/seat
```

1. The business analyst drafts `business.md`. The process stops at A. Obtain written PM and customer-facing approval. Put approvers, roles, dates and revision in the document header. Add only the approved A entry to `specs/seat/approvals.json`.
2. The architect drafts `technical.md` from the brief and approved business statement. Stop at B for PM and tech lead approval. Record it in the document and add B.
3. Use the [approval schema and hashing command](../quality-gates/contract.md#recorded-approvals-for-real-stories) with file names `business.md` and `technical.md`. Hash the final bytes after recording consent. Give private evidence access only to authorized reviewers. Local role names and checksums cannot authenticate human consent.
4. The analyst generates one non-synthetic `story.json`. The coordinator writes missing `spec.md`, `plan.md` and `tasks.md`. Existing files are preserved. Reconcile all source requirements with story cases, including exclusions, before starting. Use a fresh feature folder for revised scope and reopen affected gates.

## 3. Configure the application

Generate a job with the [adapter initializer](adapter.md) or create `flow.json` in the app. Adapt these paths and replace the illustrative contract with your approved Gate B decisions.

```json
{
  "story": "specs/seat/story.json",
  "checks": "checks.json",
  "contract": "GET /requests/{id} returns 200 with a state for the owner, or 404 without details for others. Show the state or an unavailable message.",
  "files": {
    "backend-engineer": ["src/status.py"],
    "frontend-engineer": ["web/status.ts"],
    "qa-engineer": ["tests/test_status.py", "tests/api.spec.ts", "tests/ui.spec.ts", "tests/security.spec.ts"]
  }
}
```

The contract should include approved operations, response examples, UI states, test fixtures and conventions. Only the data explicitly supplied in the job and story reaches the builders. Set story and checks paths relative to your working directory. Give each builder an exact, disjoint list of text file paths. Existing files are provided to their owner. Missing files may be created. Narrow writes with an optional `editable` array containing only the allowed subset. All other role files become read-only. Without it each builder can edit its owned files. Use `context_files` for explicitly selected, redacted, read-only dependency files. Avoid credentials and sensitive paths. Supply verified completed blocker IDs only in the trusted `resolved` array. Use the [checks contract](../quality-gates/contract.md) to configure all nine trusted command arrays.

**Security boundary** · Use a disposable checkout in an isolated environment without production access or credentials. Review the configuration as executable code. The built-in Claude provider disables tools and session persistence. Write restrictions guard against out-of-scope model responses. Generated code still executes during tests. A child process and a file allowlist alone do not sandbox the test commands.

## 4. Deliver and review

```sh
python dark-factory/factory.py jira specs/seat/story.json
python dark-factory/factory.py run flow.json
python dark-factory/factory.py review flow.json
```

- **Run** gives QA the cases and its test files before the builders see the slice. Backend and frontend workers each return full contents for changed owned files. Only a short service handoff crosses that boundary.
- **Verify** runs the nine commands on each attempt. A failed gate returns failing case names and a short diagnostic, never raw logs. Reviewers independently receive the selected files, contract and passing matrix. Neither gets the other's verdict. Both must pass. See [severity, evidence and advisory findings](review.md).
- **Repair** returns failures to the builders up to twice. QA can append missing coverage. Locked tests are never replaced. See [targeted repairs and checkpoints](recovery.md). A blocked review, invalid output, stale document, budget limit or unresolved dependency stops the run. Failed attempts retain local reports.
- **Review** runs checks and two fresh reviewers without implementation edits or automatic repairs. Use it after an authorized commit on a clean checkout. Use `--rehearsal` only with synthetic stories. Synthetic evidence is rejected for publication.
- **Publish** requires explicit authority. Review the successful folder, verify the approved commit was pushed and follow [the connector instructions](../integrations/README.md). A run never commits, pushes, merges or deploys.

For a stopped build inspect the local run folder, review edits and correct the blocker before starting again. Each invocation gets fresh evidence. The [story budget](budgets.md) spans invocations for the same feature folder. Inspect it with `python dark-factory/factory.py usage specs/seat`. Preparation resumes at the approved document. A fresh build starts from the current files. Pass `--resume .delivery/flow-EXAMPLE` to restore completed builders from an interrupted run. For explicitly authorized publication, a clean real review accepts [`--publish-with target.json`](recovery.md#optional-draft-creation).
