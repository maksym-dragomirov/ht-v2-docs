---
artifact: ux-notes
version: "1.0"
created: 2026-12-13
status: draft
---

# UX notes: Starter Kit Studio screens and the printed Hall Starter Kit

DRAFT by the AI UX designer role (Sally) for human review; no elf, hall lead or setup technician has seen these sketches (only AI personas have been heard, A-001). Gate A is not recorded as approved; Gate B is pending. Short by design: the paper matters more than the screens (ADR-0001). Labels: FACT, CUSTOMER OPINION, AI INTERPRETATION, ASSUMPTION. Synthetic sample data only.

## 1. Who sees what

| Person | Sees | Surface |
|---|---|---|
| Newcomer elf (first-season, or returner new to a hall) | The A4 first-hour sheet and A5 bench cards | **Paper only**; no account, no screen, no QR |
| Content editor, setup technician role, quality reviewer role, language reviewer role | The Studio screens below | Desktop browser in the hall office or pod laptop |
| Hall lead | Print preview, handing out | Same Studio, plus paper |
| Elf People analyst | Hall view | Same Studio |

Design principles (AI INTERPRETATION from the evidence): (1) the elf's artefact is paper at the exact spot (E-079, [S-022: findings.csv, HAL-38]); (2) every printed line has a person's confirmation behind it and says when; (3) the tool shows contradictions instead of hiding them; (4) one decision per screen; (5) nothing on any screen identifies an elf.

## 2. Studio screens (key flow: conflict to printed card)

| # | Screen | Purpose | Key elements | States to design |
|---|---|---|---|---|
| S1 | Topic list for a hall | Choose what to reconcile | Topic name, number of pages, flags: conflict, stale, no owner, quarantined; "assist" badge on or off | Empty, loading, assist off, import error |
| S2 | Conflict view | See the contradiction | Spans side by side with page id, owner status, last edited, views as grey hints; text "The Studio does not pick for you"; button "Choose this source" per span; "Write own note"; no Draft button | Two pages, three pages, no usable source (fixed line offered), page quarantined |
| S3 | Classify items | Keep unsafe items off | Each item with suggested class and the reason (keyword floor or model); only the owner role confirms; safety-critical items locked | Floor override, classifier unavailable |
| S4 | Review and verify | The accountable step | Each draft line left, its quoted source right, a tick per line; validator result (green tick and text "grounded"); "AI draft" label; Verify with valid-until (default 60 days) | Validator rejected (no draft, sources shown), assist off (hand-built from selected spans), source without owner note |
| S5 | Print preview | Paper exactly as printed | A5 card or A4 sheet at true size; Print; page-fit warning | Expired (Print disabled with reason), not verified, text too long for one page |
| S6 | Hall view | Direction without ranking | One hall at a time; metric definition beside each number; n shown; suppressed cells shown as "suppressed"; all-halls row separate; no entry field for a weekly count until the Council has read the design | Suppressed, no data, import rejected |
| S7 | Failure and status banner | Honest about the AI | Mode banner LIVE, REPLAY ("recorded responses, not a live model") or OFF ("Assist is off: drafting is unavailable, everything else works"); quarantine notices | Breaker open, recovered |

Interaction rules: plain verbs on buttons ("Choose this source", "Verify this card"), reasons in words when something is disabled, no auto-advance, keyboard-operable, focus order follows the task order, status never by colour alone, one confirmation per irreversible action (Verify, Withdraw).

## 3. Printed artefacts (layouts)

### 3.1 Bench card, A5 landscape, one lookup, laminated

```
+--------------------------------------------------------------+
| ELECTRONICS    Solder bench 1 to 12                          |
| HOW TO LOG A REJECT                                          |
|                                                              |
|  1  [icon: paper sheet]  Write it on the paper sheet         |
|     at the end of the line.                                  |
|  2  [icon: clerk]        The hall clerk types it in on       |
|     Fridays.                                                 |
|                                                              |
|  [icon: hand, stop]  DECIDING IF A BOARD IS A REJECT:        |
|  ASK A QUALIFIED PERSON.                                     |
|                                                              |
| If this looks wrong, say so now.                             |
|--------------------------------------------------------------|
| CHECKED 14 DEC 2026   VALID UNTIL 12 FEB 2027                |
| CHECKED BY: SETUP TECHNICIAN        Source note: see back    |
+--------------------------------------------------------------+
```

(Illustration only: the wording above is a sample line from a synthetic page; which source is right is the owner's decision, not ours.)

Rules: one topic per card; answers that do not change; no "but" sentences (those stay with the veteran, [S-022: findings.csv, HAL-38]); station and hall at the top; the date block is the most prominent element after the title; role, never a name; no revision meanings, no settings.

### 3.2 First-hour sheet, A4 portrait, two sides

```
SIDE 1  (SAFETY AT THE TOP)
+--------------------------------------------------------------+
| [STOP icon] DO NOT TOUCH ALONE                               |
|  [soldering icon] [lathe icon] [guillotine icon]             |
|  Ask a qualified person first.                               |
|--------------------------------------------------------------|
| YOUR FIRST HOUR   1 Arrive  2 Hang up  3 Find your station   |
|                  4 Meet the lead  5 First task with someone  |
| [simple floor map: entrance, stores, break room, your bench] |
+--------------------------------------------------------------+
SIDE 2
+--------------------------------------------------------------+
| WHO TO ASK       [icon] Lead  [icon] Setup technician        |
| write today's name here: ______________ (by hand)            |
| WHERE THINGS ARE (from the hall fact form, each line owned)  |
| STATIONS IN THIS HALL (names and pictures)                   |
| CHECKED ... VALID UNTIL ... BY ROLE ...  Language: English   |
+--------------------------------------------------------------+
```

Rules from the evidence: practical and on two sides with safety at the top (Mira, [S-022: findings.csv, MIR-19]); the same sheet for everyone, nobody recorded as a returner [S-016: 13-december-bench-guide-checks.md, §3 T1]; role titles printed, today's name hand-written so nothing is stored (names in charge are not trusted from a sheet, [S-022: findings.csv, MIR-20]); every field comes from the **hall fact form** filled by the hall; the Studio never invents a location (an empty field blocks publishing); hall facts the sample cannot supply (floor map, stores, break room) are UNKNOWN — needs the hall lead.

### 3.3 Original and translation, side by side

A translation prints as its own A5 card or on the back of the original, with the **language named at the top**, the original's date and valid-until date, "Reviewed by: language and station reviewer role", and the original beside it (Saga's condition, E-113). Pictograms and numbers carry the meaning so that the sheet works even without a reviewed translation.

## 4. Accessibility and readability

| Topic | Note | Label |
|---|---|---|
| Gloves, arm's length, light | A soldering card must be readable with gloves on at arm's length [S-022: findings.csv, HAL-23]. Proposed starting sizes: body 18 pt or larger, headings 28 pt or larger, dates 24 pt bold; test-print and read from 1 m, with a setup-technician role, before October. Starting rule, not evidence | ASSUMPTION (A-046, proposed) |
| Contrast and colour | Black on white, WCAG 2.2 AA at least for screens; paper never relies on colour (laminated, glare, colour-blind readers); icons always have text | AI INTERPRETATION |
| Plain language | One instruction per line, imperative verbs, numbers for order, no abbreviations the hall does not use, no "but" clauses | CUSTOMER OPINION (Halvard) and AI INTERPRETATION |
| Dyslexia and low literacy | Plain sans-serif font, generous spacing, left aligned, no all-caps paragraphs (headings only), pictograms with consistent meaning | AI INTERPRETATION |
| Screens | Keyboard operable, focus visible, labels on all controls, reasons for disabled controls in text, no timeouts that discard a review | AI INTERPRETATION |
| Laminate and wear | Dates are printed, not handwritten; the card back holds the source note; corner radius and hole for the hook are a hall decision | UNKNOWN — needs hall office (A-040) |

## 5. Multilingual notes

- **FACT (sample):** 31.8% of first-season elves have a preferred language other than English or German, over 17 further languages, none above 51 of 3,000 rows (E-197, E-217). The sample's languages use Latin, Greek and Cyrillic scripts (Dutch, Hungarian, French, Norwegian, Greek, Estonian, Turkish, Ukrainian, Lithuanian, Polish, Portuguese, Czech, Italian, Spanish, Romanian, Finnish, Swedish; plus English and German). No right-to-left or CJK language appears in the sample. The field has 30 raw spellings (for example "en", "English").
- **Design rule:** visual-first (ADR-0008). Meaning must survive without the text; text is a short supplement; the original English or German is the verified source.
- **Typography:** a font that covers Latin Extended (for example ő, ű, č, ł, ş, ă), Greek and Cyrillic must be chosen and test-printed with a pangram per language; this is a hard requirement for the print renderer (AC to be added in the build repository). If the real population includes other scripts, extend; UNKNOWN — needs Elf People's real language list.
- **Safety glossary:** a small fixed table (stop, hot, do not touch, ask a qualified person, emergency) with human-approved translations and pictograms; never regenerated by the model.
- **Expansion:** German and several other languages run longer than English; each translated card must still fit one A5 page, with a layout test.
- **Choice of languages to print:** by hall-level counts only, suppressed below 5; the lead never asks an elf for their language and nothing is recorded about which elf takes which sheet (ADR-0004, ADR-0008).
- **Reviewers:** none identified for any language (Q-08); a language is offered only when a reviewer who reads it and knows the station exists.

## 6. What to test with people (before October, not this week)

| Test | With | Question | Link |
|---|---|---|---|
| Walk-through of a card | A person who does not know the station | Can they answer the lookup questions from the card? | EXP-05 |
| Sheet comprehension in two languages | Mira-type returner plus a reviewer who reads the language | At least 5 of 6 questions right? Does the lead hand it out in the start-of-shift word? | EXP-07, A-011, A-012 |
| Print legibility | A setup technician role, gloves on, 1 m | Readable at the bench lighting? | A-046 |
| Review screen | An owner role | Do they read each line or just click? (time per line) | F9, H-06 |

The persona check on 15 to 16 December is an AI-played check and does not replace these tests.
