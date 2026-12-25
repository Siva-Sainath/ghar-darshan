import { defineConfig } from '@playwright/test';

// Walkthrough, accessibility and screenshot checks on a laptop and a phone, against the built site.
export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  workers: 2,
  snapshotPathTemplate: '{testDir}/shots/{arg}-{projectName}{ext}',
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled' } },
  use: { baseURL: 'http://localhost:5199', reducedMotion: 'reduce', timezoneId: 'Asia/Kolkata', locale: 'en-IN' },
  projects: [
    { name: 'laptop', use: { viewport: { width: 1366, height: 768 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  ],
  webServer: { command: 'npx vite build && npx vite preview --port 5199 --strictPort', url: 'http://localhost:5199', reuseExistingServer: false },
});
