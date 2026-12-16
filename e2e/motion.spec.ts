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

    test('탭 선택 — 흰 글자는 검정 배경이 덮은 곳에만 있고, 배경과 같은 프레임에 움직인다', async ({
      page,
    }) => {
      // 글자 색을 따로 바꾸면(전환) 배경이 오기 전 흰 바탕 위 흰 글자가 되는 프레임이 생긴다(리뷰 2).
      // 그래서 바탕 글자는 늘 검정이고, 흰 글자 층을 배경과 같은 보간값으로 잘라 얹는다
      await slowMotion(page)
      const group = page.getByRole('group', { name: 'Continent' })
      await page.getByRole('radio', { name: 'All' }).focus()
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('ArrowRight')
      await expect(page.getByRole('radio', { name: 'Europe' })).toBeChecked()

      // 한 프레임 안에서: 배경 사각형과, 탭마다 흰 글자 층이 보이는 가로 구간(잘린 영역 ∩ 탭)
      const sample = () =>
        group.evaluate(
          (fs) =>
            new Promise<{
              ind: [number, number]
              tabs: {
                vis: [number, number]
                box: [number, number]
                color: string
                ink: string
                inkTransitions: number
              }[]
            }>((resolve) =>
              requestAnimationFrame(() => {
                const r = fs.querySelector('[data-indicator]')!.getBoundingClientRect()
                const tabs = [...fs.querySelectorAll('label')].map((tab) => {
                  const label = tab.querySelector('input + span') as HTMLElement
                  const ink = tab.querySelector('[data-ink]') as HTMLElement
                  const s = getComputedStyle(ink)
                  const b = label.getBoundingClientRect()
                  // 실제로 그려지는 잘린 영역 — 계산된 clip-path(inset(위 오른쪽 아래 왼쪽 round …))를 탭 폭으로 푼다.
                  // 잘림이 없으면(none) 탭 전체가 보인다
                  const px = (v: string) =>
                    Function(
                      `return ${v
                        .replace(/calc/g, '')
                        .replace(/(-?[\d.]+)%/g, (_, n) => `(${n}/100*${b.width})`)
                        .replace(/px/g, '')}`,
                    )() as number
                  const m = /^inset\((.*?)(?: round .*)?\)$/.exec(s.clipPath)
                  const v = m ? (m[1].match(/calc\([^)]*\)|\S+/g) ?? []) : ['0']
                  // 축약(1~4값)을 푼다: 오른쪽 = 2번째 ?? 1번째, 왼쪽 = 4번째 ?? 오른쪽
                  const rightInset = v[1] ?? v[0]
                  const left = b.left + px(v[3] ?? rightInset)
                  const right = b.right - px(rightInset)
                  return {
                    vis: [Math.max(left, b.left), Math.min(right, b.right)] as [number, number],
                    box: [b.left, b.right] as [number, number],
                    color: getComputedStyle(label).color,
                    ink: s.color,
                    inkTransitions: label
                      .getAnimations()
                      .filter(
                        (a) =>
                          a instanceof CSSTransition &&
                          (a as CSSTransition).transitionProperty === 'color',
                      ).length,
                  }
                })
                resolve({ ind: [r.left, r.right], tabs })
              }),
            ),
        )

      let partial = 0
      for (let i = 0; i < (reduced ? 1 : 6); i++) {
        const { ind, tabs } = await sample()
        for (const t of tabs) {
          expect(t.color, '바탕 글자는 늘 검정').toBe('rgb(0, 0, 0)')
          expect(t.ink, '덮인 곳 글자는 흰색').toBe('rgb(255, 255, 255)')
          expect(t.inkTransitions, '글자 색은 전환하지 않는다').toBe(0)
          // 흰 글자가 보이는 구간은 배경이 덮은 구간 안이다(0.5px 반올림 허용)
          if (t.vis[1] > t.vis[0]) {
            expect(t.vis[0], '흰 글자 왼쪽 ≥ 배경 왼쪽').toBeGreaterThanOrEqual(ind[0] - 0.5)
            expect(t.vis[1], '흰 글자 오른쪽 ≤ 배경 오른쪽').toBeLessThanOrEqual(ind[1] + 0.5)
          }
        }
        // 배경이 걸친 탭은 그 걸친 만큼 흰 글자가 있다(층이 늦게 따라오지 않는다)
        const covered = tabs.filter((t) => t.vis[1] - t.vis[0] > 0.5)
        if (covered.length > 1) partial++
        await page.waitForTimeout(250)
      }
      if (!reduced) expect(partial, '미끄러지는 도중을 잡았다').toBeGreaterThan(0)

      // 멈춘 뒤: 고른 탭은 흰 글자가 탭 전체에 보이고(검정 위 검정 글자 금지), 나머지 탭엔 흰 글자가 없다
      await expect
        .poll(
          async () => {
            const { tabs } = await sample()
            return tabs.map((t) => {
              const w = Math.max(0, t.vis[1] - t.vis[0])
              return w > 0.5 ? Math.round(w - (t.box[1] - t.box[0])) : null
            })
          },
          { message: '멈춘 뒤 흰 글자 구간', timeout: reduced ? 2000 : 6000 },
        )
        .toEqual([null, null, 0, null, null])
    })

    test('탭 선택 — 검정 배경이 기본은 새 탭으로 미끄러지고, 줄이기는 바로 옮긴다', async ({
      page,
    }) => {
      // 자리·폭은 탭 묶음의 등록 변수 하나로 보간된다 — 배경과 흰 글자 층이 같은 값을 읽는다
      const group = page.getByRole('group', { name: 'Continent' })
      // All·Asia 는 둘 다 최소 폭 64 라 폭이 안 바뀐다 — 폭이 다른 Europe 까지
      await page.getByRole('radio', { name: 'All' }).focus()
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('ArrowRight')
      await expect(page.getByRole('radio', { name: 'Europe' })).toBeChecked()
      if (reduced) {
        expect(await runningTransitions(group), '미끄러짐 없음').toEqual([])
      } else {
        await expectTransitions(group, ['--tab-w', '--tab-x'], '배경 미끄러짐')
        expect(await transitionEasings(group), '화면 위 이동 — ease-in-out').toEqual([
          'cubic-bezier(0.77, 0, 0.175, 1)',
          'cubic-bezier(0.77, 0, 0.175, 1)',
        ])
      }
    })

    test('탭 누름 — 고른 탭을 누르면 검정 배경도 그 탭 가운데를 기준으로 함께 눌린다', async ({
      page,
    }) => {
      // 오른쪽 끝 탭으로 — 배경 자리(x)가 커야 기준점이 어긋날 때 드러난다(0.03·x)
      const group = page.getByRole('group', { name: 'Continent' })
      const indicator = group.locator('[data-indicator]')
      await page.getByRole('radio', { name: 'All' }).focus()
      await page.keyboard.press('ArrowLeft')
      await expect(page.getByRole('radio', { name: 'Oceania' })).toBeChecked()
      const label = page
        .getByRole('radio', { name: 'Oceania' })
        .locator('xpath=following-sibling::*[1]')
      await expect.poll(() => group.evaluate((el) => el.getAnimations().length)).toBe(0)
      await label.scrollIntoViewIfNeeded()
      const box = await label.boundingBox()
      if (!box) throw new Error('Oceania 탭이 안 보인다')
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.mouse.down()
      await expect(indicator, '누르는 동안 배경 크기').toHaveCSS('scale', reduced ? '1' : '0.97')
      // 눌림 전환이 끝난 뒤 배경과 글자 칸이 같은 사각형(가운데·폭)
      await expect
        .poll(
          async () => {
            const [a, b] = [await rect(label), await rect(indicator)]
            return Math.max(
              Math.abs(a.left + a.width / 2 - (b.left + b.width / 2)),
              Math.abs(a.width - b.width),
            )
          },
          { message: '누르는 동안 배경 = 글자 칸', timeout: 3000 },
        )
        .toBeLessThan(0.5)
      await page.mouse.up()
      await expect(indicator, '떼면 제 크기').toHaveCSS('scale', 'none')
    })

    test('탭 배경 — 첫 로드와 공유 링크에선 미끄러지지 않고 제자리에 있다', async ({ page }) => {
      // 첫 자리를 잡을 때 생길 수 있는 전환을 붙잡도록 느린 재생을 문서보다 먼저 건다
      await slowMotion(page)
      await open(page, '/?continent=oceania')
      const group = page.getByRole('group', { name: 'Continent' })
      const indicator = group.locator('[data-indicator]')
      const label = page
        .getByRole('radio', { name: 'Oceania' })
        .locator('xpath=following-sibling::*[1]')
      expect(await runningTransitions(group), '로드 때 미끄러짐 없음').toEqual([])
      const [a, b] = [await rect(label), await rect(indicator)]
      expect(Math.abs(a.left - b.left), '제자리').toBeLessThan(0.5)
      expect(Math.abs(a.width - b.width), '같은 폭').toBeLessThan(0.5)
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
