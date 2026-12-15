import { defineConfig } from '@playwright/test';
import { env } from 'node:process';

const root = env.PROOF_DIR ?? '.delivery/manual';
const suite = env.PROOF_SUITE ?? 'all';
const baseURL = 'http://127.0.0.1:43284';
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.mjs',
  forbidOnly: true,
  retries: 0,
  workers: 1,
  outputDir: root + '/' + suite + '-results',
  reporter: [
    ['./strict-reporter.mjs'],
    ['junit', { outputFile: root + '/' + suite + '.xml' }],
    ['html', { open: 'never', outputFolder: root + '/' + suite + '-html' }]
  ],
  use: { baseURL, screenshot: 'on', viewport: { width: 1120, height: 780 } },
  webServer: { command: 'node app/server.mjs', url: baseURL, reuseExistingServer: false }
});
