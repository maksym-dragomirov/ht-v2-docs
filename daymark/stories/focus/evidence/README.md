## AUTOMATED CHECKS PASSED · SYNTHETIC ONLY

Git revision `c680992a6aa15d9470d2163c1c3411ca0ecb777c`

Run `attempt-0` · Story and checks SHA-256 `a01d86c7d0386e85378437ec1382a1abeee571582982b1492b4fb52156da9257`

- **lint**  PASS
- **build**  PASS
- **secrets**  PASS
- **sast**  PASS
- **dependencies**  PASS
- **unit**  PASS · 27 tests · [unit.xml](unit.xml)
- **api**  PASS · 11 tests · [api.xml](api.xml)
- **ui**  PASS · 11 tests · [ui.xml](ui.xml) · [Playwright screenshots](#playwright-screenshots)
- **security**  PASS · 13 tests · [security.xml](security.xml)

| Case | Suite | Passing test |
|---|---|---|
| AC-21 | unit | [AC-21] starring returns a new task and keeps done unchanged, [AC-21] unstarring a starred task sets starred to false |
| AC-21 | api | [AC-21] starring a completed task keeps done and persists |
| AC-21 | ui | [AC-21] a starred completed task keeps its state after reload |
| AC-22 | unit | [AC-22] focused view keeps only starred tasks in original order, [AC-22] all view returns every task in original order, [AC-22] focused view keeps completed starred tasks, [AC-22] focused view is empty when nothing is starred |
| AC-22 | api | [AC-22] unstarring the last star keeps both tasks in the list |
| AC-22 | ui | [AC-22] Focus shows only starred rows and All restores both tasks |
| AC-23 | unit | [AC-23] rejects non-boolean starred values, [AC-23] rejects input with missing or extra keys, [AC-23] rejects non-object and inherited flags |
| AC-23 | security | [AC-23] rejects non-boolean starred flags and leaves the task unchanged, [AC-23] rejects starring a missing task, [AC-23] another session cannot star a task and the owner state is unchanged, [AC-23] one patch cannot change both completion and priority |
| AC-24 | ui | [AC-24] Daymark combined story at 390 |
| AC-25 | ui | [AC-25] Daymark combined story at 1120 |

Human review and business impact remain unverified.

# Star priorities and work in Focus view

**SYNTHETIC REHEARSAL ONLY**

Label `kit-daymark-focus`

As a maker with a busy list I want to star and unstar important tasks, then switch between All and Focus. Show only starred tasks in Focus, including completed stars. Provide a useful empty state and a way back. Reload keeps stars. Changing a star never changes completion. Reject invalid flags and prevent cross-browser changes.

**Scope**  MVP-03 · Star priorities and work in Focus view

**Blocked by**  daymark-progress

## Acceptance criteria

- **AC-21** Given A mixed list, when I star a task and reload, then Its star persists and the completed state is unchanged (unit, api, ui).
- **AC-22** Given Two tasks, one starred, when I enter Focus, remove the last star and return to All, then Only starred rows show in Focus, empty guidance appears and both remain in All (unit, api, ui).
- **AC-23** Given An invalid flag or another session, when I try to star a task, then Invalid input or missing task is rejected and owner state is unchanged (unit, security).
- **AC-24** Given A 390px wide viewport with four tasks across areas, when I complete one task, star another, reload and enter Focus, then Progress and stars persist, the page fits the viewport and one priority shows (ui).
- **AC-25** Given A 1120px wide viewport with four tasks across areas, when I complete one task, star another, reload and enter Focus, then Progress and stars persist, the page fits the viewport and one priority shows (ui).

## Business case

O-03 Surface priority tasks

H-03 · Focus may speed up finding a priority

- **Name**  Time to find a priority
- **Baseline**  UNKNOWN — observe current workflow
- **Target**  UNKNOWN — agree before pilot
- **Timeframe**  UNKNOWN — schedule pilot
- **Method**  Observe a scripted activity before and after the change with consenting participants.

## Implementation and demo

Loopback Node server → per-browser in-memory list → vanilla JS. Restart or idle expiry clears the list.

Star a task, switch to Focus, remove the star and return to All.

## Source references

- S-003 · brief.md

## Independent model reviews

- **security-reviewer** pass · AC-23 server decision in app/server.mjs PATCH path: progress() returns null for non-done input, focus() rejects non-plain, extra-key or non-boolean flags, so bad flags return 400. Missing or other-session ids return 404 via per-cookie session map. security.spec covers bad flags, missing task, other session with no leak of the title, and combined done+starred rejection. AC-21/22 unit, api and ui cases tag and assert done preservation, Focus filtering, and All restore. AC-24/25 ui cases cover persistence and one priority in Focus. Limitation: style.css was not supplied, so viewport fit rests on the scrollWidth assertion and reported PASS.
- **code-reviewer** pass · Traced AC-21 to AC-25 through app/focus.mjs, app/stars.mjs, app/server.mjs and the supplied specs. focus() rejects non-plain, extra-key, inherited and non-boolean flags (tests/focus.unit.test.mjs) and preserves done. visible() keeps order and completed stars (AC-22 unit). Server PATCH runs progress then focus, so done+starred returns 400 (tests/focus.security.spec.mjs). API and UI expectations match server newest-first order and the aria-label/aria-pressed contract. Each required suite has an exact [AC-XX] tag. Non-blocking gaps: star() glyph text and disabled-while-pending are not asserted; the AC-24/25 scrollWidth check depends on style.css, which was not supplied; runner results are taken as reported, not re-run.

## Playwright screenshots

[AC-24-all.png](AC-24-all.png) · [AC-25-all.png](AC-25-all.png) · [AC-01-1.png](AC-01-1.png) · [AC-02-1.png](AC-02-1.png) · [AC-03-1.png](AC-03-1.png) · [AC-03-2.png](AC-03-2.png) · [AC-21-1.png](AC-21-1.png) · [AC-22-1.png](AC-22-1.png) · [AC-24-1.png](AC-24-1.png) · [AC-25-1.png](AC-25-1.png) · [AC-11-1.png](AC-11-1.png) · [AC-12-1.png](AC-12-1.png) · [AC-14-1.png](AC-14-1.png) · [AC-11-2.png](AC-11-2.png)

Exported from the local HTML report. JUnit file paths and attachment links were made relative. Re-run the verifier to generate the interactive report.
