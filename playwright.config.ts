import { defineConfig, devices } from '@playwright/test'

const PORT = 4317

/**
 * 실브라우저 검증(로드맵 8단계) — jsdom 이 못 보는 축: computed style·기하·포인터·dialog·접근성 트리.
 * 배포본과 같은 산출물(build + preview)을 띄워 잰다.
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1680, height: 1000 } },
    },
  ],
  webServer: {
    command: `pnpm build && pnpm preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    // 재사용하지 않는다 — 남은 서버가 옛 dist 를 내주면 소스를 바꿔도 시험이 그대로 통과한다(네거티브 컨트롤로 확인)
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
