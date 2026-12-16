import { test, expect } from '@playwright/test';
import { gotoAs, resetDb } from './helpers.mjs';

test.beforeEach(({ request }) => resetDb(request));

const addBoard = async (page, code, name) => {
  await page.getByTestId('field-board-code').fill(code);
  await page.getByTestId('field-board-name').fill(name);
  await page.getByTestId('save-board').click();
};

test('[AC-1051] adds TT-01 and shows a name with markup as literal text', async ({ page }) => {
  await gotoAs(page, 'halls-admin', '#/admin/catalogue');
  await addBoard(page, 'TT-01', 'Test');
  await expect(page.getByTestId('banner')).toHaveText('Board added.');
  await expect(page.getByTestId('board-row-15')).toBeVisible();
  await addBoard(page, 'TT-02', '<b>x</b>');
  await expect(page.getByTestId('board-row-16')).toContainText('<b>x</b>');
  await expect(page.getByTestId('board-row-16').locator('b')).toHaveCount(0);
});

test('[AC-1052] refuses to retire EL-03 and keeps it active', async ({ page }) => {
  await gotoAs(page, 'halls-admin', '#/admin/catalogue');
  await page.getByTestId('retire-board-3').click();
  await expect(page.getByTestId('error')).toHaveText('This board still has 19 cards. Retire or move them first.');
  await expect(page.getByTestId('board-cards-3')).toHaveText('19');
  await expect(page.getByTestId('board-row-3')).toContainText('Active');
});

test('[AC-1052] retires TT-01 and restores it', async ({ page }) => {
  await gotoAs(page, 'halls-admin', '#/admin/catalogue');
  await addBoard(page, 'TT-01', 'Test');
  await expect(page.getByTestId('board-row-15')).toBeVisible();
  await page.getByTestId('retire-board-15').click();
  await expect(page.getByTestId('banner')).toHaveText('Board retired.');
  await expect(page.getByTestId('board-row-15')).toContainText('Retired');
  await page.getByTestId('restore-board-15').click();
  await expect(page.getByTestId('banner')).toHaveText('Board restored.');
  await expect(page.getByTestId('board-row-15')).toContainText('Active');
});

test('[AC-1053] adds and renames a role and refuses a person name', async ({ page }) => {
  await gotoAs(page, 'halls-admin', '#/admin/catalogue');
  await expect(page.getByTestId('role-hint')).toHaveText(`A role is a job title, like setup technician. Never a person's name.`);
  await page.getByTestId('field-role-name').fill('night inspector');
  await page.getByTestId('save-role').click();
  await expect(page.getByTestId('banner')).toHaveText('Role added.');
  await page.getByTestId('edit-role-6').click();
  await page.getByTestId('field-role-name').fill('night auditor');
  await page.getByTestId('save-role').click();
  await expect(page.getByTestId('banner')).toHaveText('Role saved.');
  await expect(page.getByTestId('role-row-6')).toContainText('night auditor');
  await page.getByTestId('field-role-name').fill('anna@elf.pl');
  await page.getByTestId('save-role').click();
  await expect(page.getByTestId('error')).toHaveText('A role is a job title, not a person: use letters, spaces and hyphens only');
});

test('[AC-1054] refuses to delete shift lead and deletes an unused role', async ({ page }) => {
  await gotoAs(page, 'halls-admin', '#/admin/catalogue');
  await page.getByTestId('delete-role-5').click();
  await expect(page.getByTestId('error')).toHaveText('This role is still assigned to 8 stations. Assign them another role first.');
  await expect(page.getByTestId('role-row-5')).toBeVisible();
  await page.getByTestId('field-role-name').fill('night inspector');
  await page.getByTestId('save-role').click();
  await expect(page.getByTestId('role-row-6')).toBeVisible();
  await page.getByTestId('delete-role-6').click();
  await expect(page.getByTestId('banner')).toHaveText('Role deleted.');
  await expect(page.getByTestId('role-row-6')).toHaveCount(0);
});

test('[AC-1055] redirects a hall responsible away from the catalogue', async ({ page }) => {
  await gotoAs(page, 'hall-responsible', '#/admin/catalogue', { hall: 1 });
  await expect(page).toHaveURL(/#\/halls\/1$/);
  await expect(page.getByTestId('page-admin-catalogue')).toHaveCount(0);
});
