// Pre-use checks that CAN be automated (US-807): the whole Playwright suite plus the golive
// layout checks, on Chromium, Firefox and WebKit. Not part of the factory checks.
//   npx playwright install chromium firefox webkit        (once)
//   PORT=43298 npx playwright test -c playwright.golive.config.mjs
// Results: .delivery/golive/results.json. Skipped tests are listed, never counted as passed.
import { defineConfig, devices } from '@playwright/test';
import { env } from 'node:process';

const port = env.PORT ?? '43290';
const baseURL = `http://127.0.0.1:${port}`;
const engines = { chromium: 'Desktop Chrome', firefox: 'Desktop Firefox', webkit: 'Desktop Safari' };

export default defineConfig({
  testDir: './tests',
  testMatch: ['**/*.spec.mjs', 'golive/*.golive.mjs'],
  forbidOnly: true,
  retries: 0,
  workers: 1,
  outputDir: '.delivery/golive/artifacts',
  reporter: [['list'], ['json', { outputFile: '.delivery/golive/results.json' }]],
  use: { baseURL, screenshot: 'off' },
  projects: Object.entries(engines).map(([name, device]) => ({
    name, use: { ...devices[device], viewport: { width: 1120, height: 780 } }
  })),
  webServer: {
    command: 'node app/server.mjs',
    url: baseURL + '/api/health',
    reuseExistingServer: false,
    env: { PORT: port, DB_PATH: ':memory:', SEED: '1', ENABLE_TEST_API: '1' }
  }
});
