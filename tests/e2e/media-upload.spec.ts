import { test, expect } from '@playwright/test';
import path from 'node:path';
import pg from 'pg';
import { DeleteObjectsCommand, ListObjectsV2Command, S3Client } from '@aws-sdk/client-s3';

const invitationId = '00000000-0000-4000-8000-000000000007';

test.afterEach(async () => {
  const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL, max: 1 });
  const storage = new S3Client({
    endpoint: `${process.env.MINIO_USE_SSL === 'true' ? 'https' : 'http'}://${process.env.MINIO_ENDPOINT}:${process.env.MINIO_PORT}`,
    region: 'us-east-1', forcePathStyle: true,
    credentials: { accessKeyId: process.env.MINIO_ACCESS_KEY ?? '', secretAccessKey: process.env.MINIO_SECRET_KEY ?? '' }
  });
  try {
    const prefix = `invitations/${invitationId}/`;
    const listed = await storage.send(new ListObjectsV2Command({ Bucket: process.env.MINIO_BUCKET, Prefix: prefix }));
    if (listed.Contents?.length) await storage.send(new DeleteObjectsCommand({ Bucket: process.env.MINIO_BUCKET, Delete: { Objects: listed.Contents.map((item) => ({ Key: item.Key })) } }));
    await pool.query('DELETE FROM invitation_media WHERE invitation_id = $1 AND asset_id IN (SELECT id FROM media_assets WHERE invitation_id = $1 AND object_key LIKE $2)', [invitationId, `${prefix}%`]);
    await pool.query('DELETE FROM media_assets WHERE invitation_id = $1 AND object_key LIKE $2', [invitationId, `${prefix}%`]);
  } finally { await pool.end(); }
});

test('dashboard uploads a validated image to MinIO', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('admin-a@example.invalid');
  await page.getByLabel('Kata sandi').fill('demo-password-123');
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto(`/dashboard/invitations/${invitationId}`);
  await page.locator('input[type=file]').setInputFiles(path.resolve('static/themes/art-sunda/photo-1.jpg'));
  await page.locator('form[action*="?/upload"] input[name=position]').fill(String(100 + (Date.now() % 800)));
  const upload = page.waitForResponse(response => response.url().includes('dashboard/invitations') && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Unggah media' }).click();
  const result = await upload;
  console.log('upload-response', result.status(), await result.text());
  await expect(page.getByText('Media berhasil diunggah.')).toBeVisible();
});
