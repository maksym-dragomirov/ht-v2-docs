# Why this workflow uses L4

**FACT** Dan Shapiro puts human planning and test oversight at Level 4. Level 5 automates the transformation from specifications to software. [S-901: [Shapiro’s five levels](https://www.danshapiro.com/blog/2026/01/the-five-levels-from-spicy-autocomplete-to-the-software-factory/), Levels 4–5]

**AI INTERPRETATION** Keep approval of business value and architecture with the team. Let the agent implement a bounded story, test, repair twice and prepare the evidence. A reviewable draft is a useful finish for a hackathon. [S-901: Shapiro, Levels 4–5]

| Primary source | FACT | AI INTERPRETATION |
|---|---|---|
| [S-902: [Matt Pocock](https://github.com/mattpocock/skills/blob/main/docs/engineering/to-tickets.md), blocking edges] | Tickets describe end-to-end slices and dependencies. | Make the first ticket independently demoable. Include API, UI and tests together. |
| [S-903: [StrongDM](https://factory.strongdm.ai/), scenarios] | The factory holds scenarios outside the implementation context for evaluation. | Have a fresh reviewer try one unannounced edge case. Keep the main acceptance matrix visible. |
| [S-904: [pstack](https://github.com/cursor/plugins/blob/main/pstack/docs/guide/06-verify-and-ship.md), finish condition] | Verification starts by defining how to demonstrate completion. | Write the outcome before coding and run the real app. |
| [S-905: [pstack](https://github.com/cursor/plugins/blob/main/pstack/docs/guide/07-overnight.md), overnight contract] | Unattended work has a defined scope, tools and stop conditions. | Use a short handoff with bounded retries. Avoid a permanent agent fleet. |

**AI INTERPRETATION** The spoken “Potato” may refer to Lauren Tan (@poteto) and pstack. That identification is uncertain. This comparison uses published workflows and makes no popularity ranking. [S-906: [Pocock and Tan](https://www.youtube.com/watch?v=MN9dGgmLyso), interview description]

## Integration references

- **FACT** Playwright supports request fixtures for API testing and multiple reporters. [S-907: [API testing](https://playwright.dev/docs/api-testing), request fixture] [S-908: [Reporters](https://playwright.dev/docs/test-reporters), multiple reporters]
- **FACT** Atlassian documents the v2 MCP endpoint and client setup. [S-909: [Atlassian MCP](https://support.atlassian.com/atlassian-ai-gateway/docs/how-to-upgrade-from-atlassian-mcp-v1-to-atlassian-mcp-v2/), custom MCP]
- **FACT** OWASP ASVS catalogs application security requirements. [S-910: [ASVS](https://asvs.owasp.org/), overview]
- **FACT** GitHub documents pull request trust boundaries and artifact retention. [S-911: [GitHub Actions](https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target), security risks] [S-912: [upload-artifact](https://github.com/actions/upload-artifact), retention-days]
