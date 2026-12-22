import { defineConfig, devices } from '@playwright/test';

const isCI = Boolean(process.env.CI);

// The tests start their own copy of the app, on different ports and with a
// temporary database, so they never change the votes in your local one.
const apiPort = '3101';
const webPort = '5273';

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: isCI,
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${webPort}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      name: 'API',
      command: 'npm start -w @idea-voting/api',
      env: { PORT: apiPort, DATABASE_FILE: ':memory:' },
      url: `http://127.0.0.1:${apiPort}/api/health`,
    },
    {
      name: 'Web',
      command: 'npm run dev -w @idea-voting/web',
      env: { WEB_PORT: webPort, API_PORT: apiPort },
      url: `http://127.0.0.1:${webPort}`,
    },
  ],
});
