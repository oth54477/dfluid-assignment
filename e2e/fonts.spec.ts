import type { Browser } from '@playwright/test'
import { expect, test } from './fixtures'

/**
 * 대체 글꼴 메트릭 보정(PLAN 결정 12) — 웹 글꼴이 늦게 와도 줄바꿈·높이가 같아야 새로고침 때 아래가 밀리지 않는다.
 * 12-16 사용자 제보: 새로고침하면 섹션 2 배경이 보였다 내려감 = 1280 에서 본문 3줄 → 4줄(+31px).
 * 글꼴 파일을 막은 화면(대체 글꼴만)과 정상 화면의 섹션·글자 블록 높이를 폭마다 비교한다.
 */
const WIDTHS = [1680, 1280, 1024, 768, 375]

async function layout(browser: Browser, width: number, blockFonts: boolean) {
  const context = await browser.newContext({ viewport: { width, height: 900 } })
  const page = await context.newPage()
  await page.route(/^https?:\/\/(?!localhost[:/])/, (route) => route.abort())
  if (blockFonts) await page.route(/\.woff2?(\?|$)/, (route) => route.abort())
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const result = await page.evaluate(() => ({
    loaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family),
    sections: [...document.querySelectorAll('main > section')].map((s) =>
      Math.round(s.getBoundingClientRect().height),
    ),
    blocks: [...document.querySelectorAll('main h1, main h2, main h3, main p')].map((e) =>
      Math.round(e.getBoundingClientRect().height),
    ),
  }))
  await context.close()
  return result
}

for (const width of WIDTHS) {
  test(`${width}px — 대체 글꼴만으로도 섹션·글자 높이가 같다`, async ({ browser }) => {
    const real = await layout(browser, width, false)
    const fallback = await layout(browser, width, true)
    // 대조군이 정말 갈렸는지 — 막은 쪽은 웹 글꼴 0, 대체 글꼴(Arial/Liberation 로컬)이 쓰였어야 한다
    expect(fallback.loaded.filter((f) => !f.includes('Fallback'))).toEqual([])
    expect(
      fallback.loaded.some((f) => f.includes('Fallback')),
      '대체 글꼴 로컬 파일',
    ).toBe(true)
    expect(real.loaded.some((f) => f === 'Montserrat' || f === '"Montserrat"')).toBe(true)
    expect(fallback.sections).toEqual(real.sections)
    expect(fallback.blocks).toEqual(real.blocks)
  })
}
