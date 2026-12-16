import { readFileSync } from 'node:fs'
import { test as base, expect, type Locator, type Page } from '@playwright/test'

/** 섹션 2 배경 대역 — 외부 사진 서비스 대신 저장소의 이미지(요청 수·429·사진마다 다른 결과를 없앰) */
const BACKGROUND_STUB = readFileSync(
  new URL('../src/assets/images/card-pisa-800.webp', import.meta.url),
)

/**
 * 모든 시험의 공통 준비:
 * - localhost 밖 요청은 picsum 만 대역 이미지로, 나머지는 끊는다(Unsplash API 호출 없음)
 * - 배경은 저장된 picsum 사진으로 시작(재방문 경로) — 첫 렌더부터 같은 화면
 * - 프로필 셔플을 고정해 실행마다 같은 순서
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route(/^https?:\/\/(?!localhost[:/])/, (route) => {
      const url = route.request().url()
      if (url.startsWith('https://picsum.photos/')) {
        return route.fulfill({ body: BACKGROUND_STUB, contentType: 'image/webp' })
      }
      return route.abort()
    })
    await page.addInitScript(() => {
      localStorage.setItem('dfluid:background:v1', JSON.stringify({ source: 'picsum', id: 'e2e' }))
      let seed = 42
      Math.random = () => {
        seed = (seed * 16807) % 2147483647
        return (seed - 1) / 2147483646
      }
    })
    await use(page)
  },
})

export { expect }

/** 글꼴까지 다 뜬 뒤 — 글자 기하는 대체 글꼴로 재면 다르다 */
export async function open(page: Page, path = '/') {
  await page.goto(path)
  await page.evaluate(() => document.fonts.ready)
}

/** 문서 기준 사각형(스크롤과 무관) */
export async function rect(locator: Locator) {
  return locator.evaluate((el) => {
    const r = el.getBoundingClientRect()
    return {
      top: r.top + window.scrollY,
      bottom: r.bottom + window.scrollY,
      left: r.left + window.scrollX,
      right: r.right + window.scrollX,
      width: r.width,
      height: r.height,
    }
  })
}

/** px 값 비교 — 기본은 부동소수 반올림 0.05px 까지(자간처럼 작은 값은 tolerance 를 좁힌다) */
export function expectPx(actual: number, expected: number, label: string, tolerance = 0.05) {
  expect(Math.abs(actual - expected), `${label}: ${actual} ≠ ${expected}`).toBeLessThan(tolerance)
}
