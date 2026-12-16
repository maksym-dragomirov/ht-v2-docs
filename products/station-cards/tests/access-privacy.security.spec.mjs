import { test } from '@playwright/test';
import { inspectBrowserPrivacy, inspectServedPrivacy } from './access-privacy-support.mjs';
import { resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));
test('[AC-8044] no tracking markers are exposed in served content or headers', async ({ request }) => {
  await inspectServedPrivacy(request);
});
test('[AC-8045] browser navigation leaves no activity trail', inspectBrowserPrivacy);
