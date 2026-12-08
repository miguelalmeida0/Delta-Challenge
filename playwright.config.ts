import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  outputDir: process.env.AVA_TEST_SEMANTIC === 'true' ? 'test-results/semantic' : 'test-results/local',
  testDir: './tests/browser', fullyParallel: false, workers: 1,
  timeout: 30000, expect: { timeout: 10000 },
  reporter: [['list'], ['json', { outputFile: process.env.AVA_TEST_SEMANTIC === 'true' ? 'output/verification/semantic-browser-results.json' : 'output/verification/browser-results.json' }]],
  use: { baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3000', trace: 'retain-on-failure', channel: process.env.PLAYWRIGHT_CHANNEL },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } } }],
});
