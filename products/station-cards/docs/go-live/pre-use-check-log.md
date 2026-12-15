# Pre-use check log (US-807, NFR-12)

Status: draft for human review. Section A holds results of automated runs by a build agent; section B holds the five checks that only people can do and is EMPTY on purpose. A blank row means "not done". Nothing here is approved.

NFR-12: real printing on paper, a screen reader, Safari and Firefox, touch devices and anyone from NPE were not tested in the prototype and are needed before use. US-807 AC1: each of the five is done once and recorded with its date and result. AC2: the real-paper check covers the NFR-04 sizes.

## A. What can be automated here

Run command (from `products/station-cards`, after `npm ci --ignore-scripts --no-audit` and `npx playwright install chromium firefox webkit`):

```
PORT=43298 npx playwright test -c playwright.golive.config.mjs
```

It runs the whole existing Playwright suite plus two go-live checks (`tests/golive/`) on Chromium, Firefox and WebKit; results are in `.delivery/golive/results.json`. Skipped checks are reported as skipped, never as passed.

| Check | What it measures | Needs |
|---|---|---|
| Existing suite on 3 engines | every `*.spec.mjs` (platform and, after merge, all epics) | nothing |
| `[GL-375]` | no horizontal page overflow at 375 px wide for 5 roles on 15 addresses (NFR-06); an address that is not a page for the role, or not merged yet, is counted separately | nothing |
| `[GL-PRINT]` | in print emulation on the card page of K-014 and K-100: exactly one `.print-area`, width at most 15 cm, title at least 22 pt, steps at least 16 pt, border at least 3 pt, one sheet in the PDF (Chromium) (NFR-04) | epic E2 merged (the card print view) |

Limits to state plainly: print emulation is not a printer; WebKit here is the engine Safari uses, built by Playwright, not Safari itself; Firefox is a real Firefox build. So the automated rows narrow the human checks below, they do not replace them.

### A1. Run on 2026-12-15, platform only (epics E1 to E7 not merged)

Branch `epic/E8-access`, Node 24, Playwright 1.64.1. 33 tests per engine.

| Engine | Passed | Failed | Skipped | Note |
|---|---|---|---|---|
| Chromium | 31 | 0 | 2 | skips are `[GL-PRINT]`: no card page yet |
| Firefox | 31 | 0 | 2 | same |
| WebKit | 30 | 1 | 2 | `[P-S7]` fails, see finding 1 |

`[GL-375]` passed on all three engines but measured only the start page (5 role pages; 70 of the 75 role-by-address combinations are not pages yet), so it proves nothing about the office screens until epics are merged.

Findings:

1. **WebKit logs a Content Security Policy error when a `<select>` is created** ("Refused to apply a stylesheet because its hash, its nonce, or 'unsafe-inline' appears in neither the style-src directive nor the default-src directive"). Reproduced with an empty shell: creating one `<select>` element is enough; the shell's "Working as" switch is a `<select>`. Likely WebKit's built-in form-control stylesheet being blocked by `default-src 'self'` in the Playwright WebKit build; whether real Safari does the same and whether the switch then looks wrong: UNKNOWN — needs the Safari check in B3. The CSP is platform-owned; raise with the platform owner if Safari shows it.
2. The print check cannot run until E2 exists. Its selectors (`.print-area`, `h1, h2`, `ol li`, trigger `[data-testid="print-card"]`) are one constant in `tests/golive/print-layout.golive.mjs`; adjust them to E2's markup.
3. The print check logic was verified once against a throwaway compliant card (14 cm, 24 pt title, 17 pt steps, 4.5 pt border) on all three engines.

### A2. Run after all eight epics are merged

| Date | Commit | Chromium | Firefox | WebKit | `[GL-375]` pages measured | `[GL-PRINT]` | Who ran it |
|---|---|---|---|---|---|---|---|
| UNKNOWN — run after the merge | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN — needs the person who runs it |

## B. What still needs a human (US-807 AC1)

Each row is done once, then recorded with date, result and name. Result is one of: passed, failed (with what failed), passed with notes.

| # | Check | How | Date | Result | Done by |
|---|---|---|---|---|---|
| B1 | Real printing on paper | Print card K-014, a card with a long title, and the guide sheet on the printer used at the hall, on paper. With a ruler: card at most 15 cm wide; title at least 22 pt and steps at least 16 pt (compare with a printed 22 pt and 16 pt sample line); a 3 pt border; one card per sheet; readable at arm's length at the hook. Also the STOP-card flow if printed. (NFR-04, US-205; AC2) | UNKNOWN — not done | UNKNOWN | UNKNOWN — needs the named person |
| B2 | Screen reader | Walk the Working-as switch, the halls and station pages, a card, the request form and the notes form with NVDA on Windows (and VoiceOver if a Mac is available). Check that bells have a spoken count (`aria-label`), status chips are read, the form fields have labels, the 403 and "Not found" messages are announced. | UNKNOWN — not done | UNKNOWN | UNKNOWN — needs the named person |
| B3 | Safari and Firefox, real | The same walk-through as in B2 on real Safari (macOS or iOS) and real Firefox. Check printing from each, the "Working as" select (finding 1), and `sessionStorage` behaviour on tab close. | UNKNOWN — not done | UNKNOWN | UNKNOWN — needs the named person |
| B4 | Touch device | On a phone and a tablet: the office screens at 375 px and tablet width, tap targets, scroll inside wide tables, no horizontal page scroll. No device is needed at the bench (NFR-01), so this is the office only. | UNKNOWN — not done | UNKNOWN | UNKNOWN — needs the named person |
| B5 | Someone from NPE | A person who works at NPE, not on this team, does the flow once without help: file a change request, update the card, print and confirm, leave a note. Record what they stumbled on, in their words, without their name in any derived document. | UNKNOWN — not done | UNKNOWN | UNKNOWN — needs the named person from NPE |

## C. Done when

- [ ] Section A2 filled after the merge, no failures, `[GL-PRINT]` not skipped.
- [ ] B1 to B5 each have a date and a result (AC1); B1 covers every NFR-04 size (AC2).
- [ ] Failures found are listed somewhere a person owns; fixing them is out of scope of US-807.
