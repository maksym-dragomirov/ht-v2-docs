# opus-review-2 — Claude solution report (Challenge F, Elf Onboarding)

A self-contained copy of everything produced on branch `claude-solution-report`, laid out like `astra-review-2/` in [bstefatc/hackathon_v2 PR 17](https://github.com/bstefatc/hackathon_v2/pull/17) so the two reviews can be compared side by side.

```text
opus-review-2/
├── README.md       This guide
├── deliverables/   01 Business Statement (v0.3), 02 Technical Solution Overview (v0.3), 8 ADRs, 6 C4/sequence diagrams (Mermaid)
├── discovery/      Interview summaries, synthesis, JTBD canvas, opportunity solution tree, prioritized assumptions,
│                   sample-data analysis (+ data-tables/ aggregates), solution brief, PRD-lite, UX notes,
│                   independent critiques and revision logs for both deliverables
└── evidence/       Evidence register, source index, assumptions register (A-001..A-050), scripts/ (analysis code)
```

## Start here
1. [deliverables/01-business-statement.md](deliverables/01-business-statement.md) — Gate A document.
2. [deliverables/02-technical-solution-overview.md](deliverables/02-technical-solution-overview.md) — Gate B document.
3. [discovery/critique-business-statement.md](discovery/critique-business-statement.md) and [discovery/critique-technical-solution-overview.md](discovery/critique-technical-solution-overview.md) — independent adversarial reviews (P0–P3) with the fixes logged in the two `revision-log-*.md` files.

## Status
- Gate A and Gate B are **not approved**. Both headers read DRAFT with approver and date empty; a human must record them.
- Stakeholders are AI-played personas and all sample data is synthetic (A-001).
- Nothing here is committed or pushed.

## Known gaps
- `discovery/sample-data-analysis.md` lists `hollow_page_text_classes.csv`, but that file is not in `discovery/data-tables/` (the other 37 listed tables are present). The classification of the 203 wiki texts therefore exists only as prose in that analysis.
- `evidence/scripts/` are the exploratory analysis scripts. They hard-code absolute paths: input `inputs/raw/hackathon-repo/sample_data/`, output `discovery/data-tables/` at the repo root. Adjust `common.py` to rerun. `inputs/raw/` is git-ignored and is not copied here.
- The six Mermaid diagrams parse but were not checked rendered.

## Provenance
This folder is a copy. The working files remain in `deliverables/`, `discovery/` and `evidence/` at the repo root; if the two diverge, those are the live versions.
