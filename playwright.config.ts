import { defineConfig, devices } from '@playwright/test';

const PORT = 8099;

// Needs the game server on port 7350 and a web build made with `npm run e2e:build`.
export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  fullyParallel: true,
  workers: 4,
  timeout: 100_000,
  expect: { timeout: 10_000 },
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['Pixel 7'],
    baseURL: `http://127.0.0.1:${PORT}`,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `node e2e/serve.mjs dist-e2e ${PORT}`,
    port: PORT,
    reuseExistingServer: !process.env.CI,
  },
});
