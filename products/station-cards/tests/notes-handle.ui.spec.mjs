import { test, expect } from '@playwright/test';
import { resetDb, freezeClock, asRole, gotoAs } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

test('[AC-5041] open notes first, handling one greys it out with no way back', async ({ page, request }) => {
  await freezeClock(request, '2026-12-15T10:00:00Z');
  await request.post('/api/cards/K-132/notes', { data: { text: 'The button test jig is loose again' }, headers: asRole('anyone') });
  const list = await (await request.get('/api/stations/7/notes', { headers: asRole('santa') })).json();
  const newId = list.notes.find(n => n.code === 'K-132').id;
  await request.post(`/api/notes/${newId}/dealt-with`, { headers: asRole('santa') });
  await gotoAs(page, 'santa', '#/stations/7/notes');
  await expect(page.getByTestId('open-notes-count')).toHaveText('1');
  await expect(page.getByTestId(/^note-row-/).first()).toHaveAttribute('data-testid', 'note-row-2');
  const open = page.getByTestId('note-row-2');
  await expect(open.getByTestId('mark-dealt-with')).toHaveText('Dealt with');
  await open.getByTestId('mark-dealt-with').click();
  await expect(open).toHaveClass(/done/);
  await expect(open).toHaveCSS('opacity', '0.6');
  await expect(open.getByTestId('status-dealt-with')).toHaveText('dealt with');
  await expect(open.getByTestId('mark-dealt-with')).toHaveCount(0);
  await expect(page.getByTestId('open-notes-count')).toHaveText('0');
  await page.reload();
  await expect(page.getByTestId('note-row-2')).toHaveClass(/done/);
});

test('[AC-5042] Lathe says nobody reads its notes, Board intake is empty, Testing names its responsible', async ({ page }) => {
  await gotoAs(page, 'santa', '#/stations/11/notes');
  await expect(page.getByTestId('banner-no-responsible')).toHaveText('No responsible assigned. Nobody reads these notes.');
  await expect(page.getByTestId('notes-not-offered')).toHaveText('Notes are not offered at this station: with so few people a note could point to one of them.');
  await gotoAs(page, 'santa', '#/stations/1/notes');
  await expect(page.getByTestId('notes-empty')).toHaveText('No notes.');
  await gotoAs(page, 'santa', '#/stations/7/notes');
  await expect(page.getByTestId('banner-no-responsible')).toHaveCount(0);
  await expect(page.getByTestId('notes-not-offered')).toHaveCount(0);
  await expect(page.getByTestId('notes-privacy-note')).toContainText('Only the quality technician reads these notes.');
});
