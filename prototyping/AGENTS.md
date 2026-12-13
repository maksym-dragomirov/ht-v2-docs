# Business proposal prototypes

Use `$proposal-to-prototype` for every business proposal intended for prototyping.
Read [the repository instructions](../AGENTS.md) and [workflow](../docs/workflow.md).
The four phases below are mandatory. Track progress in the project's `prototype-brief.md`.
Ask only when a missing decision materially changes users, scope, risk or the primary
journey. Record reversible assumptions and proceed. Written gate approvals remain required.

## 1. Product discovery

- Accept a supplied document, text or local file in `proposals/`. Keep confidential sources
  local. Register original evidence in the repository's ignored `inputs/raw/` and
  [evidence register](../evidence/evidence-register.md). Use a non-identifying project slug.
  Never send customer data, private wording or screenshots to external services.
- Apply repository ingestion, synthesis and framing skills as appropriate. For repository
  skills absent from the agent catalog, open `.claude/skills/<name>/SKILL.md` directly.
  Use `product-design` in shape mode with its rule registry. Capture business objectives,
  success criteria, roles, responsibilities, requirements, journeys, screens and interactions
  already specified, edge cases and assumptions in the project copy of [PRODUCT.md](templates/PRODUCT.md).
- Label findings **FACT**, **CUSTOMER OPINION**, **AI INTERPRETATION** or **ASSUMPTION**.
  Cite sources as `[S-###: file, section or timestamp]`. Count distinct customers,
  keep contradictory feedback visible and log A-### entries in the
  [assumptions register](../evidence/assumptions-register.md). Use
  `UNKNOWN — needs <verification method>` for missing evidence or measures.
  Never create quotes, baselines, targets or impact. Keep fixtures separate from evidence.
- Map each proposed feature to an Opportunity Solution Tree node. Document hypotheses with
  metric, baseline, target, timeframe and method. Complete the matching
  [Business Statement](../deliverables/01-business-statement.md). Preserve unrelated
  deliverables and version per proposal when needed.
- **Gate A** requires written approval by the PM and a customer-facing human. Stop and
  request any missing approval. Record approvers and date in the deliverable header.
  Check proposal and version before relying on an existing approval.

## 2. Visual direction and solution design

- Apply the repository's solution design workflow. Refine PRODUCT.md in `product-design`
  spec mode. Map journeys to screens, controls, permissions, action scope, consequences,
  reversibility, recovery, accessible alternatives and applicable rule IDs.
- Use `anti-ui-slop` and the [local reference library](references/README.md).
  Inspect real products relevant to the specific job and industry. Prefer examples
  of the same kind of work. Distinguish screens actually seen from written descriptions.
  Use only generic, non-confidential queries for any additional public research.
  Record what each example teaches and where this product should differ.
  Never reproduce another product's interface exactly.
- **Impeccable is the primary visual design authority.** From the dedicated project,
  use the installed `impeccable` launcher and new-work guidance. Select a mode per
  surface according to the user's intent. Use **Operate** for tasks, **Read** for
  comprehension, **Persuade** for decisions and **Experience** for immersive work.
  Document the original visual identity, typography, semantic colors, spacing,
  density, responsive hierarchy and component conventions in [DESIGN.md](templates/DESIGN.md).
- Complete the matching [Technical Solution Overview](../deliverables/02-technical-solution-overview.md).
  Link every MVP item to a Business Statement hypothesis. **Gate B** requires
  written tech lead and PM approval for that scope and architecture. Stop for missing
  approval and record names and date in the header before implementation.

## 3. Prototype implementation

- Follow the root Spec Kit and development workflow. Keep changes in the dedicated
  project. Never turn the shared starter into a product. Use React, TypeScript, Vite,
  Tailwind CSS and `shadcn` with Impeccable's craft guidance. Replace the starter
  check, title and neutral tokens with the project's own choices.
- Reuse existing primitives and implement domain components around them. Run
  `npx shadcn@4.24.1 info --json` and inspect docs and registry changes before adding
  components. Install only dependencies a component uses. The starter includes
  the Base UI button. If a new component needs icons, transitions or custom state
  variants, check its imports and add the corresponding packages and CSS then.
- Implement end-to-end navigation, forms, validation, filters, dialogs and business
  actions where the journey needs them. Use realistic domain-specific synthetic
  fixtures and local state. Provide a deterministic way to trigger loading, empty,
  error, recovery and success states. Preserve edits on recoverable errors.
  Keep data local and avoid backend infrastructure unless explicitly requested.

### Design judgment throughout

Lead with the user's task. Establish hierarchy through purposeful typography, appropriate
density, alignment and consistent spacing. Use recognizable interactions, realistic
business terminology, restrained styling, readable contrast and accessible controls.

Avoid automatic use of purple gradients, glass, glows, rounded card grids, nested boxes,
meaningless badges, eyebrow headings and generic welcomes. Avoid invented KPIs,
marketing-sized type in operational tools, ornamental motion and illustrations,
placeholder copy, inert controls and repeating the same layout across unrelated products.
Treat these as design principles. Explain exceptions through a concrete user need.
No style choice justifies fabricated evidence or misleading functionality.

## 4. Visual and functional QA

- Run `npm run build` and `npm run dev` in the project. Open the reported local URL
  in a real browser. Test every primary journey end to end using representative
  mouse, keyboard and touch interactions. Check validation, retry, cancellation,
  back navigation, focus restoration, data changes, resets and console errors.
- Capture and **inspect** screenshots of every important screen and relevant state
  after fonts and data settle. Include narrow mobile and desktop sizes and inspect
  the breakpoints between them. Check overflow, text zoom, hierarchy, alignment,
  contrast, focus visibility, labels, target sizes and reduced motion.
- Use Impeccable critique and polish with the approved brief and captures.
  Run the anti-ui-slop finish checks and the repository's independent review and
  QA workflow. Fix findings, then rerun the affected checks and inspect new captures
  before handoff. Keep local evidence under `qa/captures/` with the visual receipt.
  Record actual observations, fixes, retests and any blocked checks in the brief.
  Never claim visual QA on build results alone.
- Hand off the runnable local project, verified journeys, evidence, limitations and
  concise assumptions. Do not publish, commit or push without instruction.
