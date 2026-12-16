import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, open, test } from './fixtures'

/** 결정 13 — 3폭(명세 1680·태블릿 1024·모바일 375)에서 접근성·가로 넘침·제목 글자 */
const WIDTHS = [1680, 1024, 375] as const
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']

/**
 * 알려진 예외 하나 — 명세 링크 색 #18a0fb(LEARN MORE·Read more)는 배경 대비 2.81:1·2.38:1 로 AA 미달이지만
 * 명세 값이라 유지한다(PLAN 결정 17, 12-16 사용자 결정). 규칙을 끄지 않고 그 전경색 노드만 빼서 다른 대비 결함은 계속 잡는다.
 */
const SPEC_LINK_COLOR = '#18a0fb'
/** 실측한 배경 두 가지(흰 섹션·#ececec 카드)만 — 링크 색을 새 배경에 쓰면 다시 위반으로 잡힌다 */
const SPEC_LINK_BACKGROUNDS = ['#ffffff', '#ececec']

function isSpecLinkContrast(data: unknown) {
  const d = data as { fgColor?: string; bgColor?: string } | null
  return d?.fgColor === SPEC_LINK_COLOR && SPEC_LINK_BACKGROUNDS.includes(d.bgColor ?? '')
}

async function axeViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze()
  return violations
    .map((v) => ({
      id: v.id,
      targets: v.nodes
        .filter((n) => v.id !== 'color-contrast' || !n.any.some((c) => isSpecLinkContrast(c.data)))
        .map((n) => n.target.join(' ')),
    }))
    .filter((v) => v.targets.length > 0)
}

for (const width of WIDTHS) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 900 } })

    test('axe 위반 0', async ({ page }) => {
      await open(page)
      expect(await axeViolations(page)).toEqual([])
    })

    test('문서 가로 넘침 0', async ({ page }) => {
      await open(page)
      // 레일 안 숨김 텍스트처럼 overflow 컨테이너에 안 잘린 absolute 요소는 문서 폭에서만 드러난다(7단계 결함)
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }))
      expect(scrollWidth).toBe(clientWidth)
    })

    test('제목 글자 — 줄바꿈을 숨겨도 단어가 붙지 않음', async ({ page }) => {
      await open(page)
      const text = await page.locator('#profiles-title').innerText()
      expect(text.replace(/\s+/g, ' ').trim()).toBe('Snap photos and share like never before')
      expect(text).not.toMatch(/likenever/)
    })
  })
}

test.describe('상세 다이얼로그', () => {
  test('열림 상태 axe 위반 0, Esc 로 닫으면 연 버튼으로 포커스', async ({ page }) => {
    await open(page)
    const more = page.getByRole('button', { name: /^Read more about/ }).first()
    await more.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('button', { name: /close/i })).toBeFocused()
    expect(await axeViolations(page)).toEqual([])
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(more).toBeFocused()
  })
})
