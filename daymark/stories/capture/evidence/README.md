## AUTOMATED CHECKS PASSED · SYNTHETIC ONLY

Git revision `87bb13945139349f1b15a31f2c59c838ea116de3`

Run `attempt-0` · Story and checks SHA-256 `267e21ce3dbed403cba9a6b6a0ee4384b19525f07b0441457ef73f3358630c8a`

- **lint**  PASS
- **build**  PASS
- **secrets**  PASS
- **sast**  PASS
- **dependencies**  PASS
- **unit**  PASS · 11 tests · [unit.xml](unit.xml)
- **api**  PASS · 7 tests · [api.xml](api.xml)
- **ui**  PASS · 3 tests · [ui.xml](ui.xml) · [Playwright screenshots](#playwright-screenshots)
- **security**  PASS · 6 tests · [security.xml](security.xml)

| Case | Suite | Passing test |
|---|---|---|
| AC-01 | unit | [AC-01] trims a padded title and keeps the Home area, [AC-01] accepts each allowed area exactly |
| AC-01 | api | [AC-01] creates a trimmed Home task with the contract shape and reads it back, [AC-01] lists tasks newest first |
| AC-01 | ui | [AC-01] saves a padded Home task and restores it after reload |
| AC-02 | unit | [AC-02] accepts one- and 80-character titles at the boundaries, [AC-02] rejects an 81-character title, [AC-02] measures length after trimming padded input, [AC-02] rejects padded input whose trimmed title is 81 characters, [AC-02] rejects blank or whitespace-only titles, [AC-02] rejects unknown, differently cased or untrimmed areas, [AC-02] rejects non-objects, non-string titles and wrong keys, [AC-02] title limit counts UTF-16 code units after trimming, [AC-02] inherited title with two unrelated own keys is rejected |
| AC-02 | api | [AC-02] accepts an 80-character title at the boundary, [AC-02] rejects blank title and saves nothing, [AC-02] rejects 81-character title and saves nothing, [AC-02] rejects unknown area and saves nothing, [AC-02] accepts a corrected task after a rejected one |
| AC-02 | ui | [AC-02] recovers after blank and overlong titles |
| AC-02 | security | [AC-02] rejects extra key and saves nothing, [AC-02] rejects missing area and saves nothing, [AC-02] rejects non-string title and saves nothing, [AC-02] rejects array body and saves nothing, [AC-02] rejects uppercase area and saves nothing |
| AC-03 | security | [AC-03] stores HTML-like text literally and keeps it out of another session |
| AC-03 | ui | [AC-03] renders HTML-like text literally and keeps it out of another browser |

Human review and business impact remain unverified.

# Capture tasks into a personal day list

**SYNTHETIC REHEARSAL ONLY**

Label `kit-daymark-capture`

As a maker I want to capture a short task and choose Studio, Home or Errands so I can unload my mental checklist. Save the trimmed title and area. Reloading in the same browser session restores the list. Reject blank or over-80-character titles and unknown areas. Render punctuation and HTML-like text literally. My list must be invisible to another browser.

**Scope**  MVP-01 · Capture tasks into a personal day list

**Blocked by**  None

## Acceptance criteria

- **AC-01** Given A new browser session, when I submit a padded title and choose Home, then The trimmed task and area appear and survive reload (unit, api, ui).
- **AC-02** Given A task form, when I submit invalid data then correct it, then Blank, overlong or unknown area values are rejected and recovery succeeds (unit, api, ui, security).
- **AC-03** Given Two separate browsers, when I add HTML-like text in one browser, then It is literal text and the second list is empty (security, ui).

## Business case

O-01 Capture pending work

H-01 · Quick capture may shorten planning

- **Name**  Time to record three tasks
- **Baseline**  UNKNOWN — observe current workflow
- **Target**  UNKNOWN — agree before pilot
- **Timeframe**  UNKNOWN — schedule pilot
- **Method**  Observe a scripted activity before and after the change with consenting participants.

## Implementation and demo

Loopback Node server → per-browser in-memory list → vanilla JS. Restart or idle expiry clears the list.

Create a Home task, reload and inspect the saved row.

## Source references

- S-001 · brief.md

## Independent model reviews

- **security-reviewer** pass · AC-01 (unit, api, ui), AC-02 (unit, api, ui, security) and AC-03 (security, ui) are enforced server-side. capture.mjs requires a plain object with exactly title and area, trims before a 1-80 code-unit check, and allows only Studio, Home or Errands. server.mjs returns 400 and stores nothing on rejection, and per-cookie sessions in tasksFor isolate lists. security.spec AC-03 uses a fresh playwright request context and ui.spec AC-03 a fresh browser context to show the second list is empty against a discriminating assertion. client.mjs and composer.mjs render with textContent. Test counts (11/7/3/6) match the report and tagged names exist in source. Non-blocking limitations: the composer save-failure, pending-guard and focus behaviour in the contract has no assertion, but no listed case requires it; the owner's list is not re-read after the other-browser check; sast, secrets, dependency and lint results are summary-only and the XML artifacts were not supplied; the business metric is UNKNOWN and human review is unverified.
- **code-reviewer** pass · AC-01 (unit, api, ui), AC-02 (unit, api, ui, security) and AC-03 (security, ui) each have passing tests in the required suites, tagged with exact [AC-XX]. No test uses mocks. Reading app/capture.mjs against tests/capture.unit.test.mjs, the 81-after-trim, UTF-16 length and inherited-key cases are all asserted, and a code-point implementation would fail the 41-emoji case. Cross-session isolation in tests/capture.security.spec.mjs and tests/capture.ui.spec.mjs runs against a fresh request or browser context, and app/server.mjs scopes the cookie per session. Limits: the AC-01 UI test matches only the substring 'Milk', so trimming is proven by the unit and api tests, not the UI. The save-failure path ('Could not save. Try again.', input kept) and the pending/reentry guard in app/composer.mjs have no test in any suite. The AC-03 UI test uses browser.newContext where the contract names playwright.request.newContext. tests/capture.security.spec.mjs holds a positive AC-03 isolation case rather than a negative one. None of these changes user-visible behavior in the traced paths. I did not run the suites.

## Playwright screenshots

[AC-01-1.png](AC-01-1.png) · [AC-02-1.png](AC-02-1.png) · [AC-03-1.png](AC-03-1.png) · [AC-03-2.png](AC-03-2.png)

Exported from the local HTML report. JUnit file paths and attachment links were made relative. Re-run the verifier to generate the interactive report.
