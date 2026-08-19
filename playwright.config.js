import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  /* Maximum time one test can run for. Set high because this is a full playthrough */
  timeout: 300000,
  expect: {
    timeout: 10000,
  },
  /* Do NOT run in parallel. One browser, one continuous session. */
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['html']],
  use: {
    /* video, screenshot, trace */
    video: 'on',
    screenshot: 'on',
    trace: 'on',
    actionTimeout: 10000,
  },
  projects: [
    {
      name: 'webkit',
      use: {
        ...devices['Desktop Safari'],
        viewport: { width: 1600, height: 1000 },
        launchOptions: {
          slowMo: 400,
        },
      },
    },
  ],
});
