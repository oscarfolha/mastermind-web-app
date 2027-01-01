import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
/** Com BASE_URL os testes correm contra um servidor já a andar, como o container no CI. */
const external = process.env.BASE_URL;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: external ?? `http://localhost:${PORT}`, locale: 'pt-PT', colorScheme: 'dark', trace: 'on-first-retry' },
  projects: [
    { name: 'telemovel', use: devices['Pixel 7'] },
    // O Chrome do iPhone usa o motor do Safari.
    { name: 'iphone', use: devices['iPhone 14'] },
    { name: 'computador', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: external ? undefined : {
    command: `npm run build && npm start`,
    env: { PORT: String(PORT) },
    port: PORT,
    reuseExistingServer: !process.env.CI,
  },
});
