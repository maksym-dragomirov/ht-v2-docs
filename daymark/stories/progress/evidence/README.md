## AUTOMATED CHECKS PASSED · SYNTHETIC ONLY

Git revision `bbefa16f2c26e55f75c022bc4d5c81c308a073a6`

Run `attempt-0` · Story and checks SHA-256 `ad7c356337cb3d2c9b66a94d24a86c85211985894d13efc9b64981ee4b0c0389`

- **lint**  PASS
- **build**  PASS
- **secrets**  PASS
- **sast**  PASS
- **dependencies**  PASS
- **unit**  PASS · 18 tests · [unit.xml](unit.xml)
- **api**  PASS · 9 tests · [api.xml](api.xml)
- **ui**  PASS · 7 tests · [ui.xml](ui.xml) · [Playwright screenshots](#playwright-screenshots)
- **security**  PASS · 9 tests · [security.xml](security.xml)

| Case | Suite | Passing test |
|---|---|---|
| AC-11 | unit | [AC-11] marks an active task done without mutating the input, [AC-11] a repeated done true keeps the task complete |
| AC-11 | api | [AC-11] completed task stays complete on a repeated true |
| AC-11 | ui | [AC-11] completed task stays complete after refresh, [AC-11] repeating a completion keeps one finished task after reload |
| AC-12 | unit | [AC-12] reopens a finished task without mutating the input, [AC-12] a repeated done false keeps the task active |
| AC-12 | api | [AC-12] reopened task is active and no task remains done |
| AC-12 | ui | [AC-12] reopened task returns progress to zero |
| AC-13 | unit | [AC-13] rejects non-boolean done values, [AC-13] rejects inputs without exactly one own done key, [AC-13] rejects non-plain-object inputs including inherited done |
| AC-13 | security | [AC-13] rejects invalid done input and leaves the task unchanged, [AC-13] another session cannot change my task, [AC-13] missing and other-session tasks get the same generic 404 |
| AC-14 | ui | [AC-14] an empty day has zero progress |

Human review and business impact remain unverified.

# Finish and reopen tasks

**SYNTHETIC REHEARSAL ONLY**

Label `kit-daymark-progress`

As a maker I want to mark a task complete and undo that action so my progress stays accurate. Show the completed count, total and progress bar, including an empty day. Persist after reload. A repeated request for the same state is harmless. Reject invalid states and prevent changing another browser’s task.

**Scope**  MVP-02 · Finish and reopen tasks

**Blocked by**  daymark-capture

## Acceptance criteria

- **AC-11** Given A list with two tasks, when I complete one and refresh, then It stays complete, progress is 1 of 2 and a repeated true keeps it complete (unit, api, ui).
- **AC-12** Given A finished task, when I reopen it, then It is active and progress returns to zero (unit, api, ui).
- **AC-13** Given An invalid flag or another session, when I try to change a task, then Invalid input or missing task is rejected and owner state is unchanged (unit, security).
- **AC-14** Given A new session, when I open my empty list, then Progress shows 0 of 0 and zero percent (ui).

## Business case

O-02 Correct mistakes

H-02 · Undo may help correct progress

- **Name**  Successful corrections per attempt
- **Baseline**  UNKNOWN — observe current workflow
- **Target**  UNKNOWN — agree before pilot
- **Timeframe**  UNKNOWN — schedule pilot
- **Method**  Observe a scripted activity before and after the change with consenting participants.

## Implementation and demo

Loopback Node server → per-browser in-memory list → vanilla JS. Restart or idle expiry clears the list.

Complete a task, reload, reopen it and inspect progress.

## Source references

- S-002 · brief.md

## Independent model reviews

- **security-reviewer** pass · AC-11 to AC-14 map to tests in tests/progress.unit.test.mjs, progress.api.spec.mjs, progress.ui.spec.mjs and progress.security.spec.mjs, and each required suite is present. app/server.mjs PATCH applies the session-scoped findIndex before progress() in app/progress.mjs, which enforces a strict own-key boolean check and returns a new object. Invalid input returns the generic 400, and foreign and missing tasks return the same generic 404. completion.mjs and meter() match the contract. Limitations: the missing-task case uses id 999999, which hits the unmatched-route branch rather than a valid-format lookup miss; the report counts (unit 18, api 9, ui 7, security 9) do not match the supplied files (7, 2, 4, 3) and no XML or run log was supplied to reconcile them.
- **code-reviewer** pass · AC-11 to AC-14 each map to named passing tests in progress.unit.test.mjs, progress.api.spec.mjs, progress.ui.spec.mjs and progress.security.spec.mjs, with suites matching the case list. progress() in app/progress.mjs rejects non-plain, inherited, extra-key and non-boolean input, and server.mjs returns 400 for bad input and a identical generic 404 for other-session and missing tasks. No mocks or test hooks. Limits: the report's counts (unit 18, api 9, ui 7, security 9) do not match the supplied spec files (7, 2, 4, 3), so the run scope is unverified; the missing-task security case uses id 999999, which fails the UUID regex and skips the findIndex path; disabling during request, the check mark and the update error message have no test; I did not run any suite.

## Playwright screenshots

[AC-01-1.png](AC-01-1.png) · [AC-02-1.png](AC-02-1.png) · [AC-03-1.png](AC-03-1.png) · [AC-03-2.png](AC-03-2.png) · [AC-11-1.png](AC-11-1.png) · [AC-12-1.png](AC-12-1.png) · [AC-14-1.png](AC-14-1.png) · [AC-11-2.png](AC-11-2.png)

Exported from the local HTML report. JUnit file paths and attachment links were made relative. Re-run the verifier to generate the interactive report.
