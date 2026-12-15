# Shuttle capacity demo

A trip organizer can check a group against four available seats. The API is stateless and uses synthetic data. You can try it without a model, Jira account or credentials.

From this directory with Node 24, npm and Python 3.11+ run the following. Chromium installation and the dependency advisory check require network access.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npx playwright install chromium
npm run verify
```

Open the new `.delivery/pickup-*/pr.md` and `ui-html/index.html` in the same run directory. Keep the report's data folder with it. Run `npm start` separately to open [the demo](http://127.0.0.1:43179). Stop the server before running Playwright again.

| [Case](story.json) | Observable result | Coverage |
|---|---|---|
| AC-01 | A group of four fits | Unit, API, UI |
| AC-02 | Five is declined, then two fit | Unit, API, UI |
| AC-03 | Invalid counts and client-supplied capacity are rejected | Unit, security |
| AC-04 | Malformed, oversized or non-JSON input gets a generic 400 | Security |

[Checks](checks.json) configure the verifier. [Flow](flow.json) assigns files to agents for the [optional repair rehearsal](../tests/README.md). Replace the sample checks with maintained tools and your own policies before using them on a product.

The [optional Actions example](ci.yml) assumes this folder is `dark-factory/demo/`. Review permissions, action pins and artifact privacy before copying it to `.github/workflows/demo.yml`.
