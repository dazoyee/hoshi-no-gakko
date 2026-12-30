import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  // 正解の演出を待つ時間が長く、CPU をあまり使わないため、多めに並べる。
  fullyParallel: true,
  workers: 4,
  use: {
    baseURL: 'http://localhost:4173/hoshi-no-gakko/',
    locale: 'ja-JP',
  },
  projects: [
    // 横向きと小さい画面の配置は、layout.spec.ts の中で画面の大きさを変えて確かめる。
    { name: 'iPhone', testIgnore: 'sound.spec.ts', use: { ...devices['iPhone 15'] } },
    // Windows 版の WebKit には Web Audio がないため、音は Chromium で確かめる。
    { name: 'sound', testMatch: 'sound.spec.ts', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173/hoshi-no-gakko/',
    reuseExistingServer: !process.env.CI,
  },
});
