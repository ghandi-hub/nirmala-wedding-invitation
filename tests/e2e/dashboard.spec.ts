import { test, expect } from '@playwright/test';

test('dashboard protects routes and supports fixture login', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login\?redirect=%2Fdashboard/);
  await page.getByLabel('Email').fill('admin-a@example.invalid');
  await page.getByLabel('Kata sandi').fill('demo-password-123');
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText('Selamat datang')).toBeVisible();
  await page.getByRole('link', { name: 'Undangan', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard\/invitations$/);
  const row = page.locator('.table tbody tr').filter({ hasText: 'Awan dan Embun' });
  await expect(row).toBeVisible();
  await row.getByRole('link', { name: /Kelola/ }).click();
  await expect(page.getByRole('heading', { name: 'Mempelai' })).toBeVisible();
});
