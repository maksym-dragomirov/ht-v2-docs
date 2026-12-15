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

## Optional five-agent rehearsal

From `dark-factory/` after installing Chromium, run `python tests/live_rehearsal.py` with an authorized Claude CLI login. This uses model quota, seeds a comparison defect and allows only one backend file to change. See the [test plan](../tests/README.md).

## Optional Docker rehearsal for the standalone verifier

Use a Linux container engine from the factory directory. The build downloads Node packages and Chromium and runs the runner's regression tests. The image omits model providers and publication adapters. The default container command runs the nine demo checks. The advisory check needs network access. The build context excludes customer inputs and Git history. Use the container with this trusted sample only. See [Playwright's Docker guidance](https://playwright.dev/docs/docker).

```sh
docker build -t hackathon-factory:local .
docker run --init --shm-size=1g --name factory-check hackathon-factory:local
docker cp factory-check:/opt/kit/demo/.delivery/. ./proof
docker rm factory-check
```

Inspect the exit status of the test container and open the newest `proof/<run>/pr.md`. A failed run can still leave diagnostic files. The container lacks Git metadata, so its output is local rehearsal evidence. For an interactive demo use a separate invocation.

```sh
docker run --rm --init -e DEMO_CONTAINER=1 -p 127.0.0.1:43179:43179 hackathon-factory:local node app/server.mjs
```
