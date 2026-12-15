---
name: secure-design
description: Review implementation and negative tests against approved actors, ownership, data visibility and failure handling.
---

# Review a trust decision

For each operation identify the actor, resource, action and allowed fields from the approved case. Find the server-side decision and its test. Check that the actor comes from trusted identity and the operation applies to the correct owner. Hiding a control does not enforce a permission.

Trace sensitive fields through reads, writes, response shaping, logs, caches and evidence. Limit each output to its intended audience. Check that malformed input and unavailable identity services leave protected state unchanged and return safe errors.

Look for a positive case and a denial using distinct synthetic identities when access differs. Verify the denied response omits private fields and the legitimate owner sees unchanged state. Check safe handling of repeated actions and partial failures where relevant.

Return a finding with case, path, expected decision, observed behavior and smallest corrective test. Block when the policy, implementation or material evidence is missing. Keep review read-only and within supplied artifacts.
