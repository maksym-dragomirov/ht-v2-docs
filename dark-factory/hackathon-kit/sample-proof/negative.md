## BLOCKED · SYNTHETIC ONLY

This negative control preserves the result summary. The linked report bundle in pr.md belongs to the separate positive run.

Git revision `67eeac83c8737ecb247d79eed6b69014731434cb`

Run `pickup-001-53eaf2724555` · Story and checks SHA-256 `46fea002889a5490c69183582e348606b0168837f68cae27445c8fa4c305a858`

- **lint**  PASS
- **build**  PASS
- **secrets**  PASS
- **sast**  PASS
- **dependencies**  PASS
- **unit**  PASS · 3 tests · unit.xml
- **api**  PASS · 2 tests · api.xml
- **ui**  PASS · 2 tests · ui.xml · Playwright report
- **security**  PASS · 2 tests · security.xml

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
| AC-90 | ui | **MISSING** |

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
- **AC-90** Given Four seats remain, when I check a group of four, then The whole group fits (ui).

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
