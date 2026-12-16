import { test, expect } from '@playwright/test';
import { asRole, gotoAs, resetDb, SEED } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

test('[AC-1056] adds a hall and shows it with 0 stations', async ({ page }) => {
  await gotoAs(page, 'halls-admin', '#/admin');
  await page.getByTestId('field-hall-name').fill('Test hall');
  await page.getByTestId('field-hall-icon').selectOption('gear');
  await page.getByTestId('save-hall').click();
  await expect(page.getByTestId('banner')).toHaveText('Hall added.');
  await page.getByTestId('edit-hall-7').click();
  await expect(page.getByTestId('field-hall-icon')).toHaveValue('gear');
  await page.getByTestId('field-hall-icon').selectOption('saw');
  await page.getByTestId('save-hall').click();
  await expect(page.getByTestId('banner')).toHaveText('Hall saved.');
  await page.getByTestId('field-hall-name').fill('Test hall');
  await page.getByTestId('save-hall').click();
  await expect(page.getByTestId('error')).toHaveText('A hall with this name already exists');
  await gotoAs(page, 'halls-admin', '#/halls');
  await expect(page.getByTestId('hall-tile-7').getByTestId('stations-count')).toHaveText('0 stations');
});

test('[AC-1056] shows a hall name containing markup as literal text', async ({ page }) => {
  await gotoAs(page, 'halls-admin', '#/admin');
  await page.getByTestId('field-hall-name').fill('<i>x</i>');
  await page.getByTestId('save-hall').click();
  await expect(page.getByTestId('admin-messages')).toHaveText('Hall added.');
  await gotoAs(page, 'halls-admin', '#/halls');
  await expect(page.getByTestId('hall-tile-7')).toContainText('<i>x</i>');
});

test('[AC-1057] adds an empty station, assigns a responsible role and clears it', async ({ page }) => {
  await gotoAs(page, 'halls-admin', '#/admin');
  await page.getByTestId('field-station-hall').selectOption({ label: 'Electronics' });
  await page.getByTestId('field-station-name').fill('Test bench');
  await page.getByTestId('save-station').click();
  await expect(page.getByTestId('admin-messages')).toHaveText('Station added.');
  await expect(page.getByTestId('link-station-page-25')).toHaveAttribute('href', '#/stations/25');
  await gotoAs(page, 'halls-admin', '#/halls/1');
  const tile = page.getByTestId('station-tile-25');
  await expect(tile.getByTestId('cards-count')).toHaveText('0');
  await expect(tile.getByTestId('station-responsible')).toHaveText('No responsible assigned');
  for (const [roleId, label] of [['1', 'Responsible: setup technician'], ['', 'No responsible assigned']]) {
    await page.goto('/#/admin');
    await page.getByTestId('edit-station-25').click();
    await expect(page.getByTestId('field-station-hall')).toBeDisabled();
    await page.getByTestId('field-station-responsible').selectOption(roleId);
    await page.getByTestId('save-station').click();
    await expect(page.getByTestId('banner')).toHaveText('Station saved.');
    await page.goto('/#/halls/1');
    await expect(tile.getByTestId('station-responsible')).toHaveText(label);
  }
  await gotoAs(page, 'halls-admin', '#/halls');
  await expect(page.getByTestId('hall-tile-1').getByTestId('stations-count')).toHaveText('10 stations');
});

test('[AC-1058] refuses to retire occupied stations and halls and keeps them active', async ({ page }) => {
  await gotoAs(page, 'halls-admin', '#/admin');
  const error = page.getByTestId('admin-messages').getByTestId('error');
  await page.getByTestId('retire-station-3').click();
  await expect(error).toHaveText('This station still has 7 cards. Retire or move them first.');
  await expect(page.getByTestId('admin-station-row-3').getByText('Active', { exact: true })).toBeVisible();
  await page.getByTestId('field-station-hall').selectOption(String(SEED.halls.woodcraft));
  await page.getByTestId('retire-station-10').click();
  await expect(error).toHaveText('This station still has 1 card. Retire or move it first.');
  await expect(page.getByTestId('admin-station-row-10').getByText('Active', { exact: true })).toBeVisible();
  await page.getByTestId('retire-hall-1').click();
  await expect(error).toHaveText('This hall still has 9 stations. Retire them first.');
  await expect(page.getByTestId('admin-hall-row-1').getByText('Active', { exact: true })).toBeVisible();
  await page.goto('/#/halls/1');
  await expect(page.getByTestId('station-tile-3')).toBeVisible();
});

test('[AC-1058] retires an empty station and restores it to its hall page', async ({ page, request }) => {
  const station = await request.post('/api/admin/stations', { headers: asRole('halls-admin'), data: { hallId: 1, name: 'Test bench' } });
  expect(station.status()).toBe(201);
  await gotoAs(page, 'halls-admin', '#/admin');
  await page.getByTestId('retire-station-25').click();
  await expect(page.getByTestId('admin-messages')).toHaveText('Station retired.');
  await gotoAs(page, 'halls-admin', '#/halls/1');
  await expect(page.getByTestId('station-tile-3')).toBeVisible();
  await expect(page.getByTestId('station-tile-25')).toHaveCount(0);
  await page.goto('/#/admin');
  await page.getByTestId('restore-station-25').click();
  await expect(page.getByTestId('banner')).toHaveText('Station restored.');
  await page.goto('/#/halls/1');
  await expect(page.getByTestId('station-tile-25')).toBeVisible();
});

test('[AC-1058] retiring and restoring an empty hall updates the Working as hall choices', async ({ page, request }) => {
  const hall = await request.post('/api/admin/halls', { headers: asRole('halls-admin'), data: { name: 'Test hall' } });
  expect(hall.status()).toBe(201);
  await gotoAs(page, 'halls-admin', '#/admin');
  await page.getByTestId('retire-hall-7').click();
  await expect(page.getByTestId('banner')).toHaveText('Hall retired.');
  const role = page.getByTestId('role-switch');
  const hallOption = page.getByTestId('hall-switch').locator('option[value="7"]');
  await role.selectOption('hall-responsible');
  await expect(page.getByTestId('hall-switch')).toBeVisible();
  await expect(hallOption).toHaveCount(0);
  await role.selectOption('halls-admin');
  await page.goto('/#/admin');
  await page.getByTestId('restore-hall-7').click();
  await expect(page.getByTestId('banner')).toHaveText('Hall restored.');
  await role.selectOption('hall-responsible');
  await expect(hallOption).toHaveText('Test hall');
});
