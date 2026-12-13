---
name: proposal-to-prototype
description: Turn a supplied business proposal into a runnable, browser-tested React prototype in this repository. Use for new proposal prototypes and for resuming one after written approvals. Skip for proposal-only reviews and workspace setup.
---

# Proposal to prototype

Work from the repository root. Read `AGENTS.md`, `docs/workflow.md` and
`prototyping/AGENTS.md` before acting. Follow the latter's four phases and quality
criteria. Read design skills from `.agents/skills/<name>/SKILL.md` and repository
workflow skills from `.claude/skills/<name>/SKILL.md` when needed. Run scaffold
commands from the repository root. Project files live in `prototyping/projects/<slug>/`.

On resume, match the existing brief, proposal version, decisions and approval headers
first. Continue at the first incomplete step. Skip completed scaffold commands.
Never reuse approval for another scope or proposal.

1. For a new project, identify the supplied proposal or request it if absent.
   Never invent one. Choose a short, non-identifying lowercase slug and run
   `node prototyping/scaffold.mjs <slug> discovery`.
2. Complete intake and synthesis. Use ignored `inputs/raw/` for originals
   instead of the default BMAD raw folder. Use `product-design` to shape journeys
   and record supplied requirements. Fill `prototype-brief.md` and `PRODUCT.md`
   from evidence. Record unresolved assumptions and the Gate A deliverable.
   If written Gate A approval is missing, stop and request it.
3. After Gate A, specify interactions with `product-design` and run `node prototyping/scaffold.mjs <slug> design`.
   Inspect relevant references with `anti-ui-slop`. Use `impeccable` to
   choose a mode per screen and complete an original `DESIGN.md`.
   Complete the technical overview. Stop for written Gate B approval if missing.
4. After Gate B and the required specification work, run
   `node prototyping/scaffold.mjs <slug> build`. In the project directory
   run `npm ci`. Apply Impeccable's new-work and craft guidance and the
   `shadcn` skill. Replace the starter check with the approved interactive
   workflows, local fixtures and reachable states.
5. Run `npm run build` and `npm run dev` there. Exercise the brief's journey
   matrix in a browser. Inspect screenshots, critique with Impeccable, refine,
   and retest. Record actual results and evidence in the brief.
6. Hand off the project path, local run instructions, tested journeys, QA
   evidence, unresolved limitations and a short list of assumptions. Distinguish
   simulated behavior from integrations. Never mark blocked checks as passed.

The scaffold only copies files. Check approvals yourself before advancing.
Ask only about material decisions and mandatory approvals.
Document reversible defaults and continue.
