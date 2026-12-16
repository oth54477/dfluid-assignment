import type { Locator, Page } from '@playwright/test'
import { expect, open, rect, test } from './fixtures'

/**
 * 모션(결정 11 + 9단계 전 개선) — jsdom 은 전환을 못 보므로 실브라우저에서 "지금 도는 CSS 전환의 속성"을 읽는다.
 * 전환 중 computed 값을 재면 시점에 따라 흔들리므로, 값이 아니라 Element.getAnimations() 의 CSSTransition 을 본다.
 * 재생 속도를 1/10 로 늦춰 클릭 → 읽기 사이에 전환이 끝나 버리지 않게 한다.
 */
async function slowMotion(page: Page) {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Animation.enable')
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.1 })
}

/** 이 요소에서 지금 도는 CSS 전환의 속성 이름(정렬) */
function runningTransitions(locator: Locator) {
  return locator.evaluate((el) =>
    el
      .getAnimations()
      .filter((a): a is CSSTransition => a instanceof CSSTransition && a.playState === 'running')
      .map((a) => a.transitionProperty)
      .sort(),
  )
}

/** 이 요소에서 지금 도는 CSS 전환의 곡선 */
function transitionEasings(locator: Locator) {
  return locator.evaluate((el) =>
    el
      .getAnimations()
      .filter((a): a is CSSTransition => a instanceof CSSTransition && a.playState === 'running')
      .map((a) => a.effect?.getTiming().easing ?? ''),
  )
}

async function expectTransitions(locator: Locator, expected: string[], label: string) {
  await expect
    .poll(() => runningTransitions(locator), { message: label, timeout: 2000 })
    .toEqual(expected)
}

function newsletter(page: Page) {
  const form = page.locator('section[aria-labelledby="newsletter-title"] form')
  return { form, input: form.getByPlaceholder('Enter your email') }
}

for (const reduced of [false, true]) {
  test.describe(reduced ? '동작 줄이기' : '기본', () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
      await open(page)
      await slowMotion(page)
    })

    test('다이얼로그 열림 — 기본은 투명도+크기, 줄이기는 투명도만', async ({ page }) => {
      await page.getByRole('list', { name: 'Places' }).getByRole('button').first().click()
      await expectTransitions(
        page.getByRole('dialog'),
        reduced ? ['opacity'] : ['opacity', 'transform'],
        '다이얼로그 전환',
      )
    })

    test('안내 문구 등장 — 기본은 투명도+이동, 줄이기는 투명도만. 아래 섹션은 밀리지 않는다', async ({
      page,
    }) => {
      const { form, input } = newsletter(page)
      const next = page.locator('section').filter({ has: page.getByRole('radio') })
      const before = (await rect(next)).top
      await input.fill('emaildomaincom')
      await input.blur()
      const error = form.getByText('Please enter a valid email!')
      await expectTransitions(error, reduced ? ['opacity'] : ['opacity', 'transform'], '오류 문구')
      expect((await rect(next)).top, '문구가 생겨도 다음 섹션 위치 그대로').toBe(before)
    })

    test('구독 완료 문구 등장', async ({ page }) => {
      const { form, input } = newsletter(page)
      await input.fill('email@domain.com')
      await input.press('Enter')
      const text = form.getByText("Thanks! You're subscribed.")
      await expectTransitions(text, reduced ? ['opacity'] : ['opacity', 'transform'], '완료 문구')
    })

    test('탭 선택 — 색 전환은 줄이기에서도 남는다', async ({ page }) => {
      const label = page
        .getByRole('radio', { name: 'Asia' })
        .locator('xpath=following-sibling::*[1]')
      await page.getByRole('radio', { name: 'Asia' }).check({ force: true })
      await expectTransitions(label, ['background-color', 'color'], '탭 색')
      expect(await transitionEasings(label), '색 바뀜 곡선은 ease').toEqual(['ease', 'ease'])
    })

    test('연도 선택 구간 — 기본은 transform 으로 늘고 줄고, 줄이기는 바로 바뀐다', async ({
      page,
    }) => {
      const years = page.getByRole('group', { name: 'Year range' })
      const range = years.locator('[aria-hidden="true"] > span')
      await years.getByRole('button', { name: '1000' }).click()
      await years.getByRole('button', { name: '1300' }).click()
      if (reduced) {
        // 전환이 있었다면 재생 속도 1/10 에서 2초 동안 돈다 — 지금 없어야 한다
        expect(await runningTransitions(range), '구간 이동 없음').toEqual([])
      } else {
        await expectTransitions(range, ['transform'], '구간 전환')
        expect(await transitionEasings(range), '화면 위 모양 바뀜 — ease-in-out').toEqual([
          'cubic-bezier(0.77, 0, 0.175, 1)',
        ])
      }
    })
  })
}

/** 이 요소에서 지금 도는 CSS 전환의 길이(ms)·곡선 */
function transitionTimings(locator: Locator) {
  return locator.evaluate((el) =>
    el
      .getAnimations()
      .filter((a): a is CSSTransition => a instanceof CSSTransition && a.playState === 'running')
      .map((a) => {
        const t = a.effect?.getTiming()
        return { property: a.transitionProperty, duration: t?.duration, easing: t?.easing }
      }),
  )
}

test('링크 hover — 색이 150ms ease 로 바뀐다', async ({ page }) => {
  await open(page)
  await slowMotion(page)
  const link = page.getByRole('link', { name: /^Learn more about/ }).first()
  await link.hover()
  await expect
    .poll(() => transitionTimings(link), { timeout: 2000 })
    .toEqual([{ property: 'color', duration: 150, easing: 'ease' }])
})

/*
 * 누름 크기 — :active 는 headless 합성 입력으로 안정적으로 만들 수 없어(리뷰 확인) 값을 정하는 토큰을 본다.
 * 전역 규칙이 전환 시간을 더는 0 으로 만들지 않으므로, 줄이기에서 크기 변화를 막는 것은 이 토큰 하나다.
 */
for (const [reduced, scale] of [
  [false, 0.97],
  [true, 1],
] as const) {
  test(`누름 크기 토큰 — ${reduced ? '동작 줄이기' : '기본'} ${scale}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
    await open(page)
    const value = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--press-scale').trim(),
    )
    expect(Number(value), '빌드가 0.97 → .97 로 줄이므로 숫자로 비교').toBe(scale)
  })
}
