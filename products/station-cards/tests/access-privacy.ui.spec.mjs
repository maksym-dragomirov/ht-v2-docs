import { test } from '@playwright/test';
import { inspectBrowserPrivacy } from './access-privacy-support.mjs';
import { resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));
test('[AC-8045] office navigation uses same-origin traffic and only role and hall storage', inspectBrowserPrivacy);
