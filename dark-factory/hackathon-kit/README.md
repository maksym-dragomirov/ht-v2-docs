# Shuttle demo and standalone verification

For the seven agents, six skills, model routing, gated preparation, repair loop and live connectors start at the [factory entry point](../README.md). Copy the complete factory directory for that workflow. This subdirectory can also run the checks by themselves.

Open the [sample PR](sample-proof/pr.md), [Jira draft](sample-proof/jira.md) or [browser report](sample-proof/ui-html/index.html). Download the full report folder to view screenshots. The sample is synthetic and unit paths are shortened.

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
