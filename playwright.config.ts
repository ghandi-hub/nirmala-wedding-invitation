import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

if (existsSync('.env')) loadEnvFile();
const baseURL = 'http://127.0.0.1:4178';
const target = URL.parse(process.env.TEST_DATABASE_URL ?? '');
if (!target || !['127.0.0.1', 'localhost'].includes(target.hostname) ||
  target.pathname !== '/wedding_test' || target.search) throw Error('Database uji lokal wajib diisi.');

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  workers: 2,
  use: { baseURL, channel: process.env.PLAYWRIGHT_CHANNEL },
  webServer: {
    command: 'pnpm dev --host 127.0.0.1 --port 4178 --strictPort --bypass-lock',
    env: { DATABASE_URL: target.href },
    url: baseURL
  }
});
