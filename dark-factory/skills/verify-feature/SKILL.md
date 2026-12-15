---
name: verify-feature
description: Review observable behavior and security using the supplied cases and verified evidence.
---

# Review a verified slice

Cite an exact case ID or supplied path in the reason. Return findings=[] for a clean pass or blocked review.

- **blocked** means a material input is unavailable or ambiguous. Name it. Never invent a requirement.
- **repair** needs a confirmed defect or missing required assertion. Give its case, exact file to correct, observed mismatch, impact and smallest verification step. Critical covers exposure, high covers broken requirements, medium covers missing coverage or reliability failures.
- **pass** allows low or suggestion findings for optional improvements only. Missing required coverage and confirmed security defects must be at least medium severity. Mark organization, naming and style as preference. Project lint owns placement rules. Report broken test discovery as coverage with evidence. Count regressions separately from current cases.

Return at most eight distinct findings. Block if more would be needed. Exclude secrets, identities and raw responses.
