# Sequence: AI failure path (injection, hallucination, outage, wrong language, missing owner)

Status: DRAFT, part of the Technical Solution Overview (Gate B not approved; Gate A not recorded). Shows how the pipeline behaves when the model or a source misbehaves. In `replay` mode the participant "Model provider" is the store of recorded synthetic responses and the banner says REPLAY. Failure scenario IDs F1 to F12 are defined in the main document. Every branch has a named test.

```mermaid
sequenceDiagram
  autonumber
  actor Editor as Content Editor
  participant Web as Web App
  participant Core as Pipeline Core
  participant Scan as Injection Scanner
  participant GW as LLM Gateway
  participant LLM as Model provider
  participant Val as Grounding Validator
  participant Flow as Verification Workflow
  participant Audit as Audit Logger

  Editor->>Web: Request draft for a topic
  Web->>Core: Reconcile and draft
  Core->>Scan: Scan source pages
  alt F5 page text tries to instruct the system
    Scan-->>Core: Page quarantined, instruction-like text found
    Core->>Audit: Record quarantine with page id
    Core-->>Web: Page shown as flagged and excluded from the prompt
  else pages are clean
    Scan-->>Core: Clean pages
  end
  Core->>GW: Draft request with JSON schema
  GW->>LLM: Source span as data
  alt F7 model times out or returns an error
    LLM-->>GW: Timeout or server error
    GW->>GW: Two retries with jitter, then open the circuit breaker
    GW->>Audit: Record failure and mode switch to off
    GW-->>Core: Unavailable
    Core-->>Web: Banner shows assist is off. Skeleton built from spans the human selects
    Web-->>Editor: Workflow continues without drafting
  else F1 draft contains a value not in the cited span
    LLM-->>GW: Draft with an unsupported number or invented step
    GW-->>Core: Draft passed through the schema check
    Core->>Val: Validate spans and tokens
    Val-->>Core: Rejected, token not found in any cited span
    Core->>GW: Retry once with a stricter prompt
    GW->>LLM: Same span, stricter instructions
    LLM-->>GW: Second draft
    Core->>Val: Validate again
    alt still rejected
      Val-->>Core: Rejected again
      Core->>Audit: Record two rejections
      Core-->>Web: No draft. Fixed line Ask a qualified person plus the sources
    else now grounded
      Val-->>Core: Passed
      Core-->>Web: Draft with per-line sources
    end
  else F4 translation draft in the wrong language or altered safety term
    LLM-->>GW: Translation draft
    GW-->>Core: Draft
    Core->>Val: Language identification and glossary check
    Val-->>Core: Rejected, language mismatch or glossary term altered
    Core-->>Web: Draft not offered to the reviewer. Pictogram sheet stands alone
  else draft is grounded
    LLM-->>GW: Draft with spans
    Core->>Val: Validate
    Val-->>Core: Passed
    Core-->>Web: Draft with per-line sources
  end
  Editor->>Web: Print
  Web->>Flow: Check verification
  alt F6 no verification, no owner role, or valid-until passed
    Flow-->>Web: Blocked with the reason
    Web-->>Editor: Print disabled. Send to the owner role
  else F9 review done in unusually few seconds
    Flow-->>Web: Card-level fast-review flag for the Quality reviewer, nothing stored per role, never auto-publish
    Flow-->>Web: Allowed only with the verification record
  else verified and in date
    Flow-->>Web: Allowed
  end
  Core->>Audit: Record every decision with role, tier, prompt version and input hash
```

## Failure branches and where each is tested

| Branch | Scenario | Detection | Test slice (see main document) |
|---|---|---|---|
| Source scan, first branch | F5 prompt injection in a source page | Pattern scan plus schema and validator; page excluded | T-INJ |
| Model call, outage branch | F7 model outage, rate limit, malformed JSON | Gateway timeout, breaker, schema check | T-FLT |
| Model call, ungrounded draft branch | F1 hallucinated or unsupported value | Deterministic grounding validator | T-GND |
| Model call, translation branch | F4 wrong language or altered safety term | Language identification, glossary check, reviewer gate | T-LNG |
| Print check, blocked branch | F6 missing owner, unverified or expired card | State machine blocks print | T-GATE |
| Print check, fast review branch | F9 hall stops reviewing | Card-level flag, per-line tick, spot audit of cards, no auto-publish path, no per-reviewer timing kept | T-GATE |
