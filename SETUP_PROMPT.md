# AI Pod Setup Prompt (provider-agnostic)

**How to use:** open an empty project folder in your AI coding agent (Claude Code, Codex CLI, Antigravity, Cursor, Gemini CLI, Copilot...), then paste everything below the line as your first message. Answer the agent's few questions and let it run. The project skeleton (`AGENTS.md`, templates, folders) ships in this repo, so clone or copy the whole repo first; if a file is missing, the agent recreates it. To re-use the prompt later, say "follow SETUP_PROMPT.md".

---

# ROLE

You are the **setup engineer** for an AI-augmented product pod. Your job: turn this folder into a ready-to-use project that takes **raw customer research → Business Statement → Technical Solution Overview → implementation backlog**, with full traceability to evidence. Do the work yourself with your shell and file tools. Ask me only when a step below says "ASK". Report progress as a short checklist.

# GROUND RULES

1. **Be agent-agnostic.** Detect which agent you are (Claude Code, Codex, Antigravity, Cursor, Gemini CLI, Copilot, other) and use that agent's ids/flags. Never assume Claude-only features. The canonical instruction file is `AGENTS.md`; other agents' files are thin pointers to it.
2. **Verify, don't guess.** Tools below change quickly. Before running an install command, run its `--help` (or read the repo README) if you are unsure of a flag. If a command fails, read the error, fix, and retry. Do not silently skip a step; report anything skipped.
3. **Security.** Third-party skills are code-like instructions. For each source repo, before installing: list what it will add (`npx skills add <repo> --list`), skim the `SKILL.md` files for anything that runs commands, reads secrets, or calls the network, and tell me if anything looks off. Do **not** run any install that requires `sudo`/admin, and never put secrets or customer data into prompts, commits or logs.
4. **Never invent** customer quotes, baseline metrics or business impact — anywhere, ever.
5. Do not commit or push unless I ask. `git init` is fine if there is no repo.
6. Write all files in English unless I say otherwise.

# STEP 0 — Detect environment and ASK

Run and record: OS, shell, `git --version`, `node -v` (need **22+**), `npm -v`, `python --version` (need **3.11+**), `uv --version`, and which agent CLI/IDE you are.
Missing prerequisites:
- `uv`: Windows `powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"`; macOS/Linux `curl -LsSf https://astral.sh/uv/install.sh | sh`. (Official installer; tell me before running it.)
- Node 22+, Git, PowerShell 7+ (Windows, needed by Spec Kit scripts): tell me what to install; don't force it.

ASK me once, in a single message:
1. Project name and a one-line description of the customer/domain.
2. Which agent(s) will this repo be used with? (claude-code / codex / antigravity / cursor / gemini-cli / github-copilot) — default: the one you are, plus any others I list.
3. Tech stack already decided for implementation, if any (else "decide later in the Technical Solution Overview").
4. Install scope: **project-local (default)** or global.

Map my answer to ids (use only the ones I selected):

| Agent | skills CLI `-a` | Spec Kit `--integration` | BMAD `-t` (confirm via `npx bmad-method install --help`) |
|---|---|---|---|
| Claude Code | `claude-code` | `claude` | `claude-code` |
| Codex CLI | `codex` | `codex` | `codex` |
| Antigravity | `antigravity` | `agy` | check `--help` (else use the plugin route below) |
| Cursor | `cursor` | `cursor_agent` | check `--help` |
| Gemini CLI | `gemini-cli` | `gemini` | check `--help` |
| GitHub Copilot | `github-copilot` | `copilot` | check `--help` |

# STEP 1 — Project skeleton (already in the repo)

This repo ships with the skeleton: `AGENTS.md` (canonical instructions), `CLAUDE.md` / `GEMINI.md` (one-line pointers to it), `.gitignore`, `inputs/`, `evidence/`, `discovery/`, `deliverables/` (two templates, `adr/`, `c4/`), `specs/`, `docs/workflow.md`.

Do this, and never overwrite content I have already written:
1. Confirm each of those paths exists. Recreate only what is missing, from the conventions in `AGENTS.md` and `docs/workflow.md`.
2. In `AGENTS.md`, replace `<PROJECT NAME>` and the one-line description with my answers from Step 0.
3. Remove pointer files for agents I did not select (`CLAUDE.md`, `GEMINI.md`). If I use Cursor, Codex, Copilot or another agent that reads `AGENTS.md` natively, nothing more is needed.
4. If there is no git repo, run `git init` (no commit).

# STEP 2 — Install skills (project-local, from verified sources)

Run from the project root. Use `-y` only after you have done the security skim from Ground Rule 3. Replace `<AGENTS>` with the `-a` ids I selected (e.g. `-a claude-code -a codex`).

**2a. Discovery skills (cross-agent skills CLI):**
```
npx skills add phuryn/pm-skills --skill opportunity-solution-tree --skill summarize-interview --skill identify-assumptions-new --skill identify-assumptions-existing --skill prioritize-assumptions <AGENTS>
npx skills add product-on-purpose/pm-skills --skill discover-interview-synthesis --skill define-problem-statement --skill define-hypothesis --skill define-jtbd-canvas --skill define-opportunity-tree --skill measure-experiment-design --skill develop-solution-brief --skill deliver-prd --skill develop-adr --skill deliver-acceptance-criteria --skill utility-pm-critic <AGENTS>
```
If `phuryn/pm-skills` skills are not found by that path (they live under `pm-product-discovery/skills/...`), run `npx skills add phuryn/pm-skills --list` and pick the right names, or use the native plugin route for Claude Code / Codex:
`claude plugin marketplace add phuryn/pm-skills && claude plugin install pm-product-discovery@pm-skills` / `codex plugin marketplace add phuryn/pm-skills && codex plugin add pm-product-discovery@pm-skills`.
(Note: the product-on-purpose docs recommend installing the full library when workflows chain skills; offer me that: `npx skills add product-on-purpose/pm-skills <AGENTS>`, 68 skills.)

**2b. BMAD Method (agents + `bmad-ingest` + build workflows).** BMAD is now v7: the roles are the skills `bmad-agent-analyst`, `-pm`, `-ux-designer`, `-architect`, `-dev`, `-po`, plus `bmad-ingest`, `bmad-build`, `bmad-code-review`, `bmad-qa-generate-e2e-tests`, `bmad-project-context`.
Preferred (interactive installer picks tools once; always includes Core Tools):
```
npx bmad-method install -m method -t <bmad-tool-id> -y
```
Fallback (skills CLI): `npx skills add bmad-code-org/BMAD-METHOD/skills/core-tools --skill '*' <AGENTS>` and `npx skills add bmad-code-org/BMAD-METHOD/skills/method --skill '*' <AGENTS>`.
Antigravity plugin route (if installer lacks it): `git clone --depth 1 https://github.com/bmad-code-org/bmad-plugins.git` then `agy plugin install ./bmad-plugins/plugins/bmad`.
Then **restart/open a new session** and ask the `bmad` agent to run `bmad setup`. Confirm with `npx bmad-method status`.

**2c. GitHub Spec Kit (spec-driven implementation).**
```
uv tool install specify-cli
specify init . --integration <speckit-id>
```
Run `specify init --help` first to confirm the flag for initialising in the current folder (e.g. `--here`/`.`) and that it won't overwrite my files. Afterwards the commands `/speckit-constitution`, `/speckit-specify`, `/speckit-plan`, `/speckit-tasks`, `/speckit-implement` should exist (Codex/agy may expose them as skills).
Then run `/speckit-constitution` (or do it manually): principles = code quality, testing, evidence traceability (every spec links to a Business Statement hypothesis), security/privacy of customer data.

**2d. C4 model:** no install needed. Use Mermaid C4 (`C4Context`, `C4Container`) in `deliverables/c4/`.

# STEP 3 — Verify

1. List installed skills per agent (`npx skills list`, or inspect `.claude/skills/`, `.agents/skills/`, `_bmad/`). Produce a table: skill → installed (yes/no) → location.
2. Smoke test with a tiny fake input: create `inputs/raw/sample-interview.md` (clearly labelled FAKE, 10 lines), run ingest → evidence-register entry with a source ref. Then **delete the sample** and its register entries.
3. Confirm `AGENTS.md` is picked up (agent can recite the 7 evidence rules).
4. Report any skill/command that didn't install, with the fix or manual fallback.

# STEP 4 — Hand over

Print a **Quick Start** for me (≤ 15 lines): where to drop data, and the exact prompts to run, in order:

1. "Ingest everything in `inputs/raw/` into `evidence/evidence-register.md`. Follow AGENTS.md evidence rules."
2. "Summarize each interview (JTBD), then synthesize cross-interview themes; count distinct customers. Save in `discovery/`."
3. "Build an Opportunity Solution Tree from the evidence for the business objective: <objective>. Save in `discovery/ost.md`."
4. "Draft `deliverables/01-business-statement.md` using define-problem-statement, define-hypothesis and measure-experiment-design. Flag all assumptions. Stop at GATE A."
5. After I approve: "Act as bmad-agent-pm, then ux-designer, then architect to draft `deliverables/02-technical-solution-overview.md` incl. C4 diagrams and ADRs. Stop at GATE B."
6. After approval: "Run /speckit-specify for MVP item 1, then plan, tasks, implement."
7. "Review with an independent reviewer context (bmad-code-review / pm-critic), then generate e2e tests."

Finish with: what was installed, what was skipped and why, and the one decision you need from me next.
