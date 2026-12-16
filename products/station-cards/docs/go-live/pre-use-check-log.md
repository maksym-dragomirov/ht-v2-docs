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
| `[GL-375]` | No horizontal overflow at 375 px across 29 representative addresses and five roles (NFR-06). Redirected or unavailable combinations are counted separately. | Seeded product |
| `[GL-PRINT]` | K-014 and K-100 each render one sheet in print emulation. The check measures the 15 cm maximum width, 22 pt minimum title, 16 pt minimum steps and 3 pt minimum border. Chromium also checks one page per PDF (NFR-04). | Seeded cards and E2 print view |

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
| 2026-12-16 | `3fc4d5c` with the layout checks in this log's commit | 713 passed | 713 passed | 711 passed, 1 timed out, 1 failed | 69 per engine | 2 passed per engine, 0 skipped | Codex |

**FACT** On 2026-12-16, Codex ran `PORT=43298 npx playwright test -c playwright.golive.config.mjs --grep '\[GL-'` on Windows with Node 24.18.0 and Playwright 1.64.1. Chromium 156.0.8078.4, Firefox 157.0 and WebKit 27.2 each passed all three layout tests. Each engine measured 69 of 145 role and address combinations across every concrete screen in the list. The remaining 76 redirected or were unavailable for the role. Both cards met the print dimensions on all three engines. Chromium generated a one-page PDF for each card. Smoke results are in `.delivery/e8-golive-smoke.json`.

**FACT** With `PORT=43298`, the full `npx playwright test -c playwright.golive.config.mjs` run executed 2,139 tests across the same three engines. It recorded 2,137 passes, two unsuccessful tests and zero skips. Each engine covered the same 69 accessible role and address combinations. The full run is archived at `.delivery/e8-golive-full.json`. All browser binaries were already installed.

- **FACT** WebKit timed out at 30 seconds in the paper-only address check `[J-2] 4`. Commit `3839f74` allows 60 seconds for that test. The targeted rerun with `PORT=43298` and `npx playwright test -c playwright.golive.config.mjs --project webkit --grep '\[J-2\] 4'` passed in 32.2 seconds with every address and assertion exercised. Results are in `.delivery/e8-golive-webkit-rerun.json`.
- **FACT** WebKit `[P-S7]` still reports a stylesheet Content Security Policy violation on startup, reproducing A1 finding 1. This is the remaining automated failure. The behavior on real Safari is UNKNOWN and needs B3.
- **FACT** PDF pagination was checked on Chromium. Firefox and WebKit ran the print dimensions check in emulation. The real-paper, screen-reader, real Safari and Firefox walkthrough, touch-device and NPE checks in section B remain open.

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
