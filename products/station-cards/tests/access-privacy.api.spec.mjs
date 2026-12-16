import { test } from '@playwright/test';
import { inspectServedPrivacy } from './access-privacy-support.mjs';
import { resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));
test('[AC-8044] served assets and API reads expose no tracking headers or scripts', async ({ request }) => {
  await inspectServedPrivacy(request);
});
