# Evidence policy

[The check runner](../hackathon-kit/hackathon/run.py) executes the nine [configured adapters](../hackathon-kit/hackathon/references/contract.md) in a fresh directory per attempt. It requires per-suite JUnit and Playwright HTML. [The coordinator](../orchestrator/workflow.py) requires passing security and code reviews after execution.

Each completed flow includes jira.md, pr.md, XML files, the HTML report and its assets, events.jsonl, and proof.json with SHA-256 digests of the selected artifacts. Logs and earlier attempts stay local. The [manifest checker](evidence.py) recalculates those hashes before draft publication and rejects changed or unversioned checkouts, rehearsal results and mismatched artifacts. The manifest is unsigned. It detects accidental changes within a trusted checkout. It cannot prove who produced a result.

Always review the approved scope against assertions. A passing tag can still cover the wrong behavior. Set the actual scan tools, severity thresholds, API authorization checks and evidence retention policy for the target stack. The shuttle example's pattern checks are illustrative.

Keep your application checkout and the trusted runner under change control. Avoid secrets in test titles, failure strings or artifacts. Review aliases, HTML attachments, logs and deployment URLs before publication. Test runs execute application code. Never use a privileged CI environment for untrusted changes.
