/* Headless config for the ending-logic regression matrix. The main config drives
 * a slowed, recorded webkit playthrough for demo purposes; this one just needs to
 * run the rules and print the table. */
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: /(ending-matrix|template-directives)\.spec\.js/,
  timeout: 120000,
  workers: 1,
  // Its own output dir: the default one holds the recorded webkit playthrough's
  // artifacts, and playwright wipes whatever dir it is pointed at on every run.
  outputDir: './test-results/ending-matrix',
  reporter: [['list']],
  use: { video: 'off', screenshot: 'off', trace: 'off' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
});
