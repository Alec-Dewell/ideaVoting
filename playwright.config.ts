import { defineConfig, devices } from '@playwright/test';

const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: isCI,
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://127.0.0.1:5173', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Starts both halves of the app, or uses the ones you already have running.
  webServer: [
    {
      name: 'API',
      command: 'npm start -w @idea-voting/api',
      url: 'http://127.0.0.1:3001/api/health',
      reuseExistingServer: !isCI,
    },
    {
      name: 'Web',
      command: 'npm run dev -w @idea-voting/web',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: !isCI,
    },
  ],
});
