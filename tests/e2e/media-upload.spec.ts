import { test, expect } from '@playwright/test';
import path from 'node:path';

test('dashboard uploads a validated image to MinIO', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('admin-a@example.invalid');
  await page.getByLabel('Kata sandi').fill('demo-password-123');
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto('/dashboard/invitations/00000000-0000-4000-8000-000000000007');
  await page.locator('input[type=file]').setInputFiles(path.resolve('static/themes/art-sunda/photo-1.jpg'));
    await page.locator('input[name=position]').fill(String(100 + (Date.now() % 800)));
  const upload = page.waitForResponse(response => response.url().includes('dashboard/invitations') && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Unggah media' }).click();
  const result = await upload;
  console.log('upload-response', result.status(), await result.text());
  await expect(page.getByText('Media berhasil diunggah.')).toBeVisible();
});
