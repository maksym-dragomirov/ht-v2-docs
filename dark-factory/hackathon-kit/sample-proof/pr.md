## AUTOMATED CHECKS PASSED · SYNTHETIC ONLY

Git revision `f51349ee0663d48736dd8876dabe6e5e57add5df`

Run `attempt-0` · Story and checks SHA-256 `82600589a2d691993578f86ae241828a6ffdab857072fcb4567c7b0134b19307`

- **lint**  PASS
- **build**  PASS
- **secrets**  PASS
- **sast**  PASS
- **dependencies**  PASS
- **unit**  PASS · 3 tests · [unit.xml](unit.xml)
- **api**  PASS · 2 tests · [api.xml](api.xml)
- **ui**  PASS · 2 tests · [ui.xml](ui.xml) · [Playwright report](ui-html/index.html)
- **security**  PASS · 2 tests · [security.xml](security.xml)

| Case | Suite | Passing test |
|---|---|---|
| AC-01 | unit | [AC-01] exact capacity |
| AC-01 | api | [AC-01] exact capacity |
| AC-01 | ui | [AC-01] whole group fits |
| AC-02 | unit | [AC-02] decline over-capacity and accept smaller groups |
| AC-02 | api | [AC-02] availability is unchanged |
| AC-02 | ui | [AC-02] recover from a large group |
| AC-03 | unit | [AC-03] validate shape and bounds |
| AC-03 | security | [AC-03] reject client overrides and invalid inputs |
| AC-04 | security | [AC-04] reject non-JSON, malformed and oversized requests |

Human review and business impact remain unverified.

# Check whether a group fits the next shuttle

**SYNTHETIC REHEARSAL ONLY**

Label `kit-pickup-001`

As a trip organizer I want to check group size before walking to the pickup point.

**Scope**  MVP-001 • Check only. No reservation or live data.

**Blocked by**  None

## Acceptance criteria

- **AC-01** Given Four seats remain, when I check a group of four, then The whole group fits (unit, api, ui).
- **AC-02** Given Four seats remain, when I check five and then two, then Five is declined and two still fit (unit, api, ui).
- **AC-03** Given The API accepts a group size only, when An invalid count or client capacity override is submitted, then The server rejects the request without revealing internals (unit, security).
- **AC-04** Given The quote API only accepts small JSON requests, when I send a wrong media type, malformed JSON or a body over 512 characters, then The API returns a generic 400 (security).

## Business case

O-001 • Avoid a trip to a full shuttle

H-001 • Showing available places may reduce failed pickup attempts.

- **Name**  Failed pickups per attempted pickup
- **Baseline**  UNKNOWN — needs observation of the current route
- **Target**  UNKNOWN — needs agreement before a pilot
- **Timeframe**  UNKNOWN — needs a pilot window
- **Method**  Compare counts of unsuccessful and total arrivals before and during a pilot

## Implementation and demo

Browser → local quote API → pure capacity rule. Static availability can go stale. Recheck before boarding.

Enter 4, try 5, then recover with 2. Show that the failed check did not change availability.

## Source references

- S-001 • brief.md, Synthetic brief
- S-002 • brief.md, Technical sketch

## Independent model reviews

- **security-reviewer** pass · app/rule.mjs:3 rejects extra keys (AC-03 client capacity override), non-integers and strings, and sizes outside 1..99. app/server.mjs:10-18 sets nosniff, CSP and no-store on every response, and returns the generic 'Invalid group' 400 for media-type, JSON and 512-character failures (AC-04). Tests tests/security.spec.mjs cover AC-03 and AC-04 negative cases. Observation only, not a repair request: app/server.mjs:24 binds 0.0.0.0 when DEMO_CONTAINER=1, exposing the unauthenticated read-only endpoint beyond localhost, and no test covers that mode. The 512 limit is enforced after each chunk, so a single large chunk is read before rejection.
- **code-reviewer** pass · All four cases map to passing assertions that check the stated behavior. AC-01 (app/rule.mjs fits at 4; tests/unit.test.mjs, tests/api.spec.mjs, tests/ui.spec.mjs). AC-02 (5 declined, 2 accepted; tests/ui.spec.mjs recover test). AC-03 (tests/unit.test.mjs rejects capacity extra key via Object.keys length check; tests/security.spec.mjs checks 400, nosniff, and fixed body). AC-04 (app/server.mjs rejects non-JSON media type, malformed JSON, and bodies over 512 chars; tests/security.spec.mjs covers all three). No test-only shortcuts found. Minor, non-blocking: the AC-02 api test in tests/api.spec.mjs only re-checks stateless fits, which is sufficient since the rule holds no state.
