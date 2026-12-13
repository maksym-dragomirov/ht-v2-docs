# AI-Augmented Product Pod Framework

A repo template that takes **raw customer research → Business Statement → Technical Solution Overview → implementation → verification**, with every claim traceable to evidence. Humans own decisions; AI agents do analysis, drafting, implementation and review.

> **Placeholders to fill in once:** `<PROJECT NAME>` in `AGENTS.md` and `.specify/memory/constitution.md`.

To turn a business proposal into an interactive prototype, start with [Proposal to prototype in Codex](#proposal-to-prototype-in-codex).

---

## 1. The big picture

```mermaid
flowchart TD
    RAW[/"inputs/raw/<br/>transcripts, surveys, docs"/] --> S1

    subgraph CI["Customer Intelligence"]
        S1["1 Ingest<br/><b>bmad-ingest</b>"] --> S2["2 Synthesize<br/>summarize-interview → discover-interview-synthesis<br/>→ define-jtbd-canvas → opportunity-solution-tree"]
    end

    subgraph BD["Business Definition"]
        S3["3 Business Statement<br/>define-problem-statement → define-hypothesis<br/>→ measure-experiment-design"]
    end

    subgraph TS["Technical Solution &amp; Delivery"]
        S4["4 Solution design<br/>bmad-agent-analyst / pm / ux-designer / architect<br/>develop-solution-brief · deliver-prd · develop-adr · C4"]
        S5["5 Technical Solution Overview"]
        S6["6 Spec-driven build<br/>/speckit-specify → plan → tasks → implement<br/>bmad-agent-dev"]
        S7["7 Review / QA<br/>bmad-code-review · utility-pm-critic<br/>bmad-qa-generate-e2e-tests"]
    end

    S8["8 Pilot &amp; measure<br/>measure-experiment-design"]

    S2 --> S3
    S3 --> GA{{"GATE A<br/>human approval"}}
    GA -->|approved| S4
    S4 --> S5
    S5 --> GB{{"GATE B<br/>human approval"}}
    GB -->|approved| S6
    S6 --> S7
    S7 --> S8
    S8 -.->|learnings, new evidence| RAW

    GA -->|rejected / gaps| S2
    GB -->|rejected / gaps| S4
```

**Gates are hard stops.** The agent drafts, then stops and asks a human to approve **in writing**, recording approver and date in the deliverable header. It never proceeds on its own.

| Gate | Deliverable | Who approves |
|---|---|---|
| **A** | `deliverables/01-business-statement.md` | PM and a customer-facing human — evidence and hypothesis |
| **B** | `deliverables/02-technical-solution-overview.md` | Tech lead and PM — scope and architecture |

---

## 2. Repo map

| Path | Purpose |
|---|---|
| `AGENTS.md` | Canonical agent instructions: pipeline, evidence rules, skill index. `CLAUDE.md` is a one-line pointer to it. |
| `inputs/raw/` | Drop customer material here. **Git-ignored** (only its README is tracked), so originals stay local. **Never edit originals** — they are the source of truth for every `S-###`. |
| `inputs/raw-private/` | Git-ignored. Sensitive or unredacted material; prefer agents work from redacted copies in `inputs/raw/`. |
| `evidence/` | `evidence-register.md` (sources `S-###`, evidence `E-###`, distinct-customer counts) and `assumptions-register.md` (`A-###`). |
| `discovery/` | Interview summaries, cross-interview synthesis, JTBD canvases, `ost.md`. |
| `deliverables/` | The two gated deliverables, `adr/` (`NNNN-title.md`), `c4/` (Mermaid). |
| `specs/` | Spec Kit feature specs, plans and tasks. |
| `docs/workflow.md` | Stage table, pod roles, reusable workflows. |
| `.claude/skills/` | Installed skills (discovery, BMAD, Spec Kit). |
| `.agents/skills/` | Codex skills for proposal discovery, visual design, implementation and QA. |
| [`prototyping/`](prototyping/AGENTS.md) | Proposal inbox, reference library instructions, reusable templates and individual prototype projects. |
| `.specify/` | Spec Kit config, templates, scripts, and `memory/constitution.md`. |
| `SETUP_PROMPT.md` | The prompt that built this setup. Re-run with "follow SETUP_PROMPT.md". |

> **Confidentiality:** treat customer data as confidential. Both `inputs/raw/` and `inputs/raw-private/` are git-ignored, so originals are never committed. Everything *derived* from them (`evidence/`, `discovery/`, `deliverables/`) **is** committed, so quotes and findings there must be redacted of PII (evidence rule 7). Because originals are local-only, back them up separately; `S-###` references point at files that will not exist on a fresh clone.

---

## 3. Evidence rules (apply to every output)

1. Every material finding cites its source: `[S-012: interview-acme.md, 14:32]`.
2. Label each statement **FACT**, **CUSTOMER OPINION**, **AI INTERPRETATION** or **ASSUMPTION** (assumptions are logged in `evidence/assumptions-register.md`).
3. Contradictory feedback is surfaced, not smoothed over.
4. Count **distinct customers**, not repeated mentions by one customer.
5. Never invent quotes, baselines, metrics or business impact. Unknowns are written `UNKNOWN — needs <how to find out>`.
6. Every proposed feature maps to an Opportunity Solution Tree node, and every hypothesis is testable (metric, baseline, target, timeframe, method).
7. Customer data is confidential: no external uploads, no secrets in commits or logs, PII redacted in derived docs.

IDs: sources `S-###`, evidence `E-###`, assumptions `A-###`, ADRs `deliverables/adr/NNNN-title.md`.

---

## 4. Skills chain, stage by stage

| # | Stage | Skills (in order) | Reads | Produces |
|---|---|---|---|---|
| 1 | Ingest | `bmad-ingest` | `inputs/raw/*` | `evidence/evidence-register.md` rows with source refs |
| 2 | Synthesize | `summarize-interview` (per interview, JTBD) → `discover-interview-synthesis` (cross-interview themes) → `define-jtbd-canvas` → `opportunity-solution-tree` / `define-opportunity-tree` | evidence register | `discovery/*`, `discovery/ost.md` |
| 2b | De-risk (optional) | `identify-assumptions-new` or `-existing` → `prioritize-assumptions` | OST, evidence | `evidence/assumptions-register.md` |
| 3 | Business Statement | `define-problem-statement` → `define-hypothesis` → `measure-experiment-design` | discovery, evidence | `deliverables/01-business-statement.md` → **GATE A** |
| 4 | Solution design | `bmad-agent-analyst` → `bmad-agent-pm` → `bmad-agent-ux-designer` → `bmad-agent-architect`; plus `develop-solution-brief`, `deliver-prd`, `develop-adr`, `deliver-acceptance-criteria`, C4 | approved Business Statement | `deliverables/02-technical-solution-overview.md`, `adr/`, `c4/` → **GATE B** |
| 5 | Build | `/speckit-specify` → (`/speckit-clarify`) → `/speckit-plan` → `/speckit-tasks` → (`/speckit-analyze`) → `/speckit-implement` → (`/speckit-converge`); `bmad-agent-dev` | approved TSO | `specs/*`, code |
| 6 | Review / QA | `bmad-code-review` and `utility-pm-critic` (independent context) → `bmad-qa-generate-e2e-tests` | code, specs, deliverables | review findings, e2e tests |
| 7 | Pilot & measure | `measure-experiment-design` | metrics, baselines | results vs. success criteria → product decision |

Parenthesised commands are optional enhancements. `bmad-retrospective`, `bmad-party-mode`, `bmad-deep-recon` and the other BMAD skills are available but are not part of the core chain.

### Traceability chain

```mermaid
flowchart LR
    S["S-### source<br/>inputs/raw"] --> E["E-### evidence<br/>evidence register"]
    E --> T["Theme<br/>distinct customers"]
    T --> O["OST opportunity"]
    O --> H["Hypothesis<br/>metric · baseline · target<br/>timeframe · method"]
    H --> M["MVP item<br/>Tech Solution Overview"]
    M --> SP["Spec<br/>specs/NNN-feature"]
    SP --> TK["Tasks + tests"]
    A["A-### assumption"] -.-> H
    A -.-> O
```

If a link in this chain is missing, the item should not be built.

---

## 5. How to run it

Prerequisites: Git, Node 22+, Python 3.11+, [`uv`](https://docs.astral.sh/uv/). On Windows, Spec Kit scripts were initialised with `--script py`, so PowerShell 7 is not required.

**One-time:** open the repo in Claude Code and say **"bmad setup"** (answers two config questions and creates `_bmad/`, which `bmad-ingest` needs). Then fill in `<PROJECT NAME>`.

Then paste these prompts in order:

1. **Ingest** — "Ingest everything in `inputs/raw/` into `evidence/evidence-register.md`. Follow AGENTS.md evidence rules."
2. **Synthesize** — "Summarize each interview (JTBD), then synthesize cross-interview themes; count distinct customers. Save in `discovery/`."
3. **OST** — "Build an Opportunity Solution Tree from the evidence for the business objective: `<objective>`. Save in `discovery/ost.md`."
4. **Business Statement** — "Draft `deliverables/01-business-statement.md` using define-problem-statement, define-hypothesis and measure-experiment-design. Flag all assumptions. Stop at GATE A."
5. **After Gate A** — "Act as bmad-agent-pm, then ux-designer, then architect to draft `deliverables/02-technical-solution-overview.md` incl. C4 diagrams and ADRs. Stop at GATE B."
6. **After Gate B** — "Run /speckit-specify for MVP item 1, then plan, tasks, implement."
7. **Review** — "Review with an independent reviewer context (bmad-code-review / pm-critic), then generate e2e tests."

Re-run stages 1–3 whenever new raw material arrives. Re-approval is needed at a gate if its deliverable changes materially.

### Proposal to prototype in Codex

Open the repository root in Codex after the one-time BMAD setup above. Use Node.js 22.12+ with npm and a browser for QA. The [`proposal-to-prototype` skill](.agents/skills/proposal-to-prototype/SKILL.md) and its four supporting skills are included. On a fresh clone, [restore the local design library](prototyping/references/README.md) once. Impeccable downloads its verified engine on first use.

**Start a proposal.** Save a redacted brief in the Git-ignored `prototyping/proposals/` folder. Replace the filename below with your own and send this prompt in Codex.

```text
$proposal-to-prototype Use prototyping/proposals/brief.md to create an interactive prototype.
```

You can also supply a non-confidential proposal directly in the prompt. Keep customer originals local. Project documents and code can be committed, so use redacted findings and synthetic data.

**Follow the project.** Codex creates `prototyping/projects/<slug>/` and records progress in `prototype-brief.md`.

| Phase | What to expect |
|---|---|
| Discovery | `product-design` helps map roles, journeys and requirements in `PRODUCT.md`. The Business Statement needs written Gate A approval. |
| Visual direction | `anti-ui-slop` and Impeccable inform an original `DESIGN.md`. The Technical Solution Overview needs written Gate B approval. |
| Implementation and QA | Codex builds the approved workflows with React, TypeScript, Vite, Tailwind CSS and shadcn/ui. It checks responsive layouts and interactions in a browser and records results and assumptions in the brief. |

**Resume after approval.** Record the required approvers and date in the relevant [gate deliverable](#1-the-big-picture). Use the same project slug so Codex continues from the existing brief.

```text
$proposal-to-prototype Resume prototyping/projects/<slug>/ and check the recorded approvals.
```

**Run the prototype.** After implementation, replace `<slug>` with the project directory name and run these commands from the repository root. Open the local URL printed by Vite.

```sh
cd prototyping/projects/<slug>
npm ci
npm run dev
```

Run `npm run build` in the same folder to type-check and build. To check the toolchain before you have a proposal, use `prototyping/templates/starter` instead. It contains a single local-state check.

---

## 6. What to expect

**The agent will**
- Cite a source for every material claim, and label it FACT / CUSTOMER OPINION / AI INTERPRETATION / ASSUMPTION.
- Show contradictions and distinct-customer counts, not just the favourable evidence.
- Write `UNKNOWN — needs <how to find out>` instead of guessing a baseline or impact.
- Stop at Gate A and Gate B and wait for written approval.
- Keep changes small and reviewable, and not commit or push unless asked.

**The agent will not**
- Invent quotes, metrics or business impact.
- Pick a tech stack before the Technical Solution Overview is approved.
- Build features that don't trace to a documented opportunity and a testable hypothesis.
- Upload customer data to external services.

**You are expected to**
- Review and approve both gates in writing (approver and date in the deliverable header).
- Validate hypotheses and baselines with real customers. The AI drafts them; it can't confirm them.
- Provide redacted inputs where possible, and keep raw sensitive material in `inputs/raw-private/`.
- Review AI output as a draft. Output quality is bounded by input quality: few interviews give weak themes, and that should be visible in the distinct-customer counts.

| Pod role | AI does | Human does |
|---|---|---|
| Product Manager | Research synthesis, hypotheses, requirements | Business priorities, customer validation |
| Designer | Journey maps, prototypes, UX alternatives | Customer experience and usability decisions |
| Tech Lead | Architecture alternatives, technical analysis | Architecture approval, accountability |
| Engineer | Implementation, refactoring, documentation | Code quality, integration |
| QA | Test generation, edge cases, regression analysis | Release readiness, quality approval |

---

## 7. Maintenance

| Task | Command |
|---|---|
| List installed skills | `npx skills list` |
| Update discovery skills | `npx skills update` |
| Check BMAD install | `npx bmad-method status` |
| Update BMAD | `npx bmad-method update` (or say "bmad update") |
| Update Spec Kit CLI | `uv tool upgrade specify-cli` |

Skills are code-like instructions from third parties (`phuryn/pm-skills`, `product-on-purpose/pm-skills`, `bmad-code-org/BMAD-METHOD`, `github/spec-kit`). Skim `SKILL.md` changes before updating. Versions are pinned in `skills-lock.json`.

Spec Kit's principles for this repo (code quality, testing, evidence traceability, data privacy, human gates) live in `.specify/memory/constitution.md`.
