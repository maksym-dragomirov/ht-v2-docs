# Hackathon delivery kit

One agent takes a business brief through approval, a working feature, Playwright evidence and a draft PR. It keeps human checkpoints for business scope, architecture and release. [Research and decisions](research.md) explains the L4 approach.

**See the result first.** Open the [example PR](sample-proof/pr.md), [Jira draft](sample-proof/jira.md) or [browser report](sample-proof/ui-html/index.html). The report opens locally after extraction. Click a test for its screenshot. The synthetic shuttle example has no connection to real customers. Unit report paths have been shortened for sharing.

## Start with your own idea

1. Share the ZIP and extract it. Keep the folder beside your application or in its root. Start your coding assistant in the application workspace. Make the kit readable there. The instructions are plain Markdown.
2. For a tool with project skill discovery, copy just the [hackathon folder](hackathon/SKILL.md) with its references and runner into the tool's skills directory, for example `.agents/skills/hackathon/`. Invoke `$hackathon` when available. Alternatively paste the prompt below and adjust the paths. No extra agents or model-specific API keys are required.
3. Put redacted inputs in a local, ignored folder. If approvals already exist, supply those dated revisions too. Ignore `.delivery/` at the application root. Keep customer originals out of the kit and tracker.

```text
Read hackathon-kit/hackathon/SKILL.md and act as our delivery lead.
Use inputs/business.md and inputs/technical.md. Respect existing project rules.
Start with the smallest meaningful user journey. Reuse valid written approvals.
Continue through the next human decision. Prepare Jira and PR drafts locally.
Use our project's language and framework. Never send customer data externally.
```

**After approval**, give the agent the written decision and say “Resume the same feature from its handoff. Check the gate headers and continue.” Gate A covers the problem and measurement. Gate B covers scope and architecture. The agent can handle backend, frontend and verification in sequence. For independent QA, start a clean session with the [review guide](hackathon/references/verify.md) and approved story.

**Connect Jira** through your own Atlassian account in the assistant. Follow [queue and sync](hackathon/references/queue.md) for a generic MCP endpoint, permissions and duplicate handling. Specify the site and project. Ask for a read-only preflight first. To publish, explicitly authorize the reviewed story IDs and destination. Each teammate signs in separately.

**Prepare a PR** with the [evidence runner](hackathon/references/contract.md) and [demo guide](hackathon/references/present.md). Run from the target app, replacing the example paths. Use your own trusted adapters.

```sh
python hackathon-kit/hackathon/run.py plan specs/feature/story.json
python hackathon-kit/hackathon/run.py verify specs/feature/story.json checks.json
```

The runner uses Python 3.11+ standard library and runs reviewed command arrays. Application code can use any stack. The runner is optional for planning by hand. Automated proof requires configured commands and JUnit output. The assistant handles interpretation, gate checks and publishing. For real stories, record the two approvals in [approvals.json](hackathon/references/contract.md#recorded-approvals-for-real-stories) beside the story. The runner checks fields and approved document hashes. It cannot authenticate human decisions, judge test quality or detect a business requirement omitted from the story.

## Rehearse locally

Use Python 3.11+, Node 24, npm and an internet connection for installation and the dependency advisory check. From this folder, use `python3` if needed on your platform. On Windows with restricted PowerShell scripts use `npm.cmd` and `npx.cmd`.

```sh
python -m unittest discover -s tests -v
cd demo
npm ci --ignore-scripts --no-audit
npx playwright install chromium
python ../hackathon/run.py plan story.json
python ../hackathon/run.py verify story.json checks.json
```

The last command starts the local app for each Playwright suite. Leave port 43179 free. Open the printed run folder under `demo/.delivery/` and inspect pr.md. Audit connectivity failures block the run. The sample uses only public npm dependencies. Choose an approved advisory service for private dependencies.

For a **live walkthrough**, run `npm start` in demo and open [Harbor shuttle](http://127.0.0.1:43179). Check 4 seats, then 5, then 2. Compare the recovery to AC-02 in the PR and show the server-side security test for AC-03. Stop with Ctrl+C. There is no stored state.

## Adapt before using on a real feature

- Replace [sample story](demo/story.json) and [commands](demo/checks.json). Map your own baseline, target and pilot method. Sample measurements are deliberately unknown.
- The example's build checks syntax for an unbundled app. Its local pattern scan and ESLint rules demonstrate wiring only. Replace these with maintained secret and static analyzers appropriate to your stack. Add permission, persistence, reliability and integration tests as applicable. Never use an untrusted checks file.
- [Optional GitHub Actions example](demo-ci.yml) runs the synthetic example on a pull request. Copy it to `.github/workflows/demo.yml` only if you want to enable it. It expects this folder at `dark-factory/hackathon-kit/`. For a real project, adapt paths and tools, pin actions to reviewed commit hashes, protect check changes, require verification in branch rules and review uploads for sensitive content.
- Commit, push, Jira publication and PR creation each require permission. Keep the latest evidence tied to the exact reviewed revision. Human QA owns release.

## What to show judges

| Question | Evidence |
|---|---|
| Whose problem is this, and what would improve? | Source → opportunity → hypothesis → baseline, target and pilot plan |
| Does it work live? | One task, one failure and a successful recovery |
| Can we trust the implementation? | Architecture decision, rollback, CI checks, case matrix and browser evidence |
| How did AI contribute? | One short decision log from brief through spec, story, code, test and review |
