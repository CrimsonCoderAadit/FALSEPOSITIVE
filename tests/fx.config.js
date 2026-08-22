import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: '.',
  testMatch: /fx-.*\.spec\.js/,
  timeout: 90000,
  expect: { timeout: 10000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  webServer: {
    command: 'python3 -m http.server 8899 --directory public --bind 127.0.0.1',
    url: 'http://127.0.0.1:8899/index.html',
    reuseExistingServer: true,
  },
  use: { video: 'off', screenshot: 'off', trace: 'off', actionTimeout: 10000 },
  projects: [
    { name: 'webkit', testIgnore: /fx-perf|fx-score/, use: { ...devices['Desktop Safari'], viewport: { width: 1600, height: 1000 } } },
    // Frame-time measurement only. Headless WebKit paces rAF at ~14fps whatever
    // the page costs, so it cannot answer the 60fps question.
    { name: 'chromium', testMatch: /fx-perf/, use: { ...devices['Desktop Chrome'], viewport: { width: 1600, height: 1000 } } },
    // Audio runs with the real autoplay policy so the "nothing before a gesture"
    // guarantee is actually exercised rather than assumed.
    { name: 'audio', testMatch: /fx-score/, use: { ...devices['Desktop Chrome'], viewport: { width: 1600, height: 1000 },
        launchOptions: { args: ['--autoplay-policy=user-gesture-required'] } } },
  ],
});
