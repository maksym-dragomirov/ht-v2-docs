---
artifact: adr
version: "1.0"
created: 2026-12-13
status: proposed
---

# ADR-0008: Visual-first sheets; machine translation only as a draft for a reader who knows the language and the station; no per-elf language record

## Status

Proposed — awaiting Gate B human approval (not approved; Gate A is also unrecorded).

**Date:** 2026-12-13
**Deciders:** Pending. Drafted by the AI architect (Winston); the Tech Lead and PM decide at Gate B. No language reviewer has been identified.

## Context

- **FACT (sample):** 393 of 1,237 first-season rows (31.8%) have a preferred language other than English or German, spread over 17 further languages with none above 51 of 3,000 rows; the field has 30 raw spellings (E-197, E-217). Preferred language is only a proxy (A-005).
- **FACT:** Cards and the course are in English or German; nothing is offered in another language and nobody has asked Elf People for it [S-022: findings.csv, SAG-39]; peers translate informally, a possible fairness issue (E-111; [S-022: findings.csv, EIR-11]).
- **FACT:** A translated instruction must be read by someone who reads that language and knows the station; the language is named on the sheet and the hall's dated original is kept beside it so the translation comes down when the answer is withdrawn; no reader has been identified for any language; Eira could identify no rule for approving machine translation [S-022: findings.csv, SAG-36, EIR-03] E-113.
- **FACT:** Saga would not want Elf People to record which elf speaks which language [S-022: findings.csv, SAG-36].
- **CUSTOMER OPINION:** Mira would want forms in the languages people speak and short, as word-for-word translation can distort meaning (E-113); she would answer faster with a line in her own language [S-022: findings.csv, MIR-15].
- **FACT (rule):** a mistranslated safety word is a named AI failure scenario for Gate B (`deliverables/01-business-statement.md`).

## Decision

1. **Design rule: visual-first.** The first-hour sheet and cards use pictograms, numbered order, arrows and photographs or line drawings of the station, with the least text possible; the meaning must survive without the text (O-07). Text is short, in plain sentences, one instruction per line.
2. **Original language first.** The hall's English or German original is the verified artefact. A translation is a separate card version linked to it, printed beside it, with the language named and the original's date and valid-until date.
3. **Machine translation is a draft state.** The Studio can produce a draft in a requested language (Tier M, ADR-0006) only from a verified original, and marks every draft "unreviewed machine translation". It cannot print until a **language reviewer role** (reads the language and knows the station) records a verification, exactly as in ADR-0003. Where no such reviewer exists for a language, that language is not offered; the pictogram sheet stands alone.
4. **Safety words are not translated by the model.** A small glossary of fixed terms (stop, hot, do not touch, ask a qualified person, emergency, and a short list agreed with Quality) is maintained by humans with approved translations or pictograms; the draft must use glossary entries verbatim, and a deterministic check fails the draft if a glossary term is absent or altered.
5. **Back-translation and language identification are signals, not proof.** The Studio detects the language of the draft and rejects a mismatch (for example Polish text labelled Ukrainian), and shows a back-translation to the reviewer for comparison; a divergence flag raises the reviewer's attention but never replaces their decision.
6. **Which languages to print is a hall-level choice.** The hall lead sees hall-level counts of preferred language (suppressed below 5, ADR-0004) and picks which verified translations to print; nothing is recorded about which elf takes which sheet. Everybody is offered the original plus the pictogram sheet (and any translation) without being asked their language.

## Consequences

### Positive

- Serves the long tail of 17 languages without a translation programme, by design (O-07).
- The reviewer gate matches Saga's stated condition; a mistranslation of a safety word is blocked deterministically for the fixed terms and reviewer-checked for the rest.
- No language-per-person data is created (Saga's refusal respected).

### Negative

- Quality of pictograms and photographs is a design and production task nobody has estimated; in two days only a small set exists (UX notes).
- No reviewer is identified for any language (Q-08); in October many languages may have none, so translations may not ship at all. Whether pictograms alone work is untested (A-011, EXP-07).
- Back-translation can look reassuring while hiding a nuance error: reviewer overconfidence risk.
- Hall-level language counts of about 5 or fewer are suppressed, so the smallest language groups get the pictogram sheet only.

### Neutral

- The reviewer's time (even a few minutes per card) is real work; whether it counts as rostered hours is open (Q-05).

## Alternatives Considered

### Machine-translate everything into every preferred language
Rejected: no reviewer, safety words may distort, 17 languages, nobody accountable.

### Ask each elf for their language and print to order
Rejected: creates a per-elf language record (Saga), and a reading-ability inference the Council would question.

### Rely on peer translators
Status quo; unplanned, unpaid, falls on the same few people and may become a fairness issue (E-111, EIR-11).

### Translate nothing; English and German only
Fails the stated need of about a third of first-season elves in the sample; keeps as the fallback where no reviewer exists.

## References

- Assumptions: A-005, A-011 (visual-first sheet usable; reviewers exist), A-034 (comprehension 5 of 6), A-043.
- Hypotheses: H-01 (primary), H-06; opportunities O-07, O-01; SOL-01, SOL-03.
- Related: ADR-0002, ADR-0003, ADR-0006; UX notes `discovery/ux-notes.md`.
