import { test, expect } from '@playwright/test';
import { asRole, freezeClock, resetDb } from './helpers.mjs';

const santa = { headers: asRole('santa') };
const limit = 'Only questions put to the responsible are counted, not those put to a veteran directly. Fewer new questions is not yet success: newcomers may simply not dare to ask.';
const visible = count => ({ suppressed: false, count });
const hidden = { suppressed: true, count: null };

test.beforeEach(async ({ request }) => {
  await resetDb(request);
  await freezeClock(request, '2026-12-15T10:00:00Z');
});

test('[AC-7021] [AC-7022] returns the hall’s guide figures and limit', async ({ request }) => {
  const response = await request.get('/api/report/halls/1/guide', santa);
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({
    hall: { id: 1, name: 'Electronics' },
    min_group_size: 5,
    min_group_size_source: 'default',
    months: [
      { month: '2026-10', new: visible(14), already_there: visible(5) },
      { month: '2026-11', new: visible(7), already_there: visible(16) },
      { month: '2026-12', new: hidden, already_there: visible(9) }
    ],
    sheets_in_binders: 17,
    open_questions: 4,
    limit
  });
});

test('[AC-7021] [AC-7022] returns visible zeros when the hall has no asks', async ({ request }) => {
  const response = await request.get('/api/report/halls/3/guide', santa);
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({
    hall: { id: 3, name: 'Textiles' },
    min_group_size: 5,
    min_group_size_source: 'default',
    months: ['2026-10', '2026-11', '2026-12'].map(month =>
      ({ month, new: visible(0), already_there: visible(0) })),
    sheets_in_binders: 0,
    open_questions: 0,
    limit
  });
});

test('[AC-7023] returns a hall error for unknown or malformed ids', async ({ request }) => {
  for (const id of ['99', 'x', '0', '-1', '1.5', 'all']) {
    const response = await request.get(`/api/report/halls/${id}/guide`, santa);
    expect(response.status()).toBe(404);
    expect(await response.json()).toEqual({ error: 'Hall not found' });
  }
});
