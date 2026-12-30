import { defineConfig } from '@playwright/test';

const PAGE = 'http://localhost:3100';

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  forbidOnly: true,
  timeout: 10_000,
  use: {
    baseURL: PAGE,
    channel: 'chrome',
    viewport: { width: 1200, height: 900 },
    colorScheme: 'light',
  },
  webServer: {
    command: 'pnpm --filter web start --port 3100',
    url: PAGE,
    reuseExistingServer: false,
  },
});
