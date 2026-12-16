import { expect, open, test } from './fixtures'

/** jsdom 이 못 보는 포인터·스크롤 동작(6단계에서 실측만 했던 것)을 회귀 시험으로 */

test.describe('연도 지점', () => {
  test('두 지점을 차례로 누르면 그 사이 카드만, URL 은 pushState 1회', async ({ page }) => {
    await open(page)
    const years = page.getByRole('group', { name: 'Year range' })
    const cards = page.getByRole('list', { name: 'Places' }).locator('article')
    const total = await cards.count()
    const before = await page.evaluate(() => history.length)

    await years.getByRole('button', { name: '1000' }).click()
    // 첫 누름 — 카드·URL 그대로
    await expect(cards).toHaveCount(total)
    await expect(page).toHaveURL(/\/$/)
    await years.getByRole('button', { name: '1300' }).click()
    await expect(page).toHaveURL(/\?to=1300$/)
    await expect(cards.locator('h3')).toHaveText(['Italy, Pisa', 'Cambodia, Angkor Wat'])
    expect(await page.evaluate(() => history.length)).toBe(before + 1)
    // 고른 구간만 검정 — 트랙 선택 구간이 1000 중심 → 1300 중심(늘고 줄며 가므로 끝난 뒤의 자리)
    const rangeBox = years.locator('[aria-hidden="true"] > span')
    await expect.poll(() => rangeBox.evaluate((el) => el.getAnimations().length)).toBe(0)
    const range = await rangeBox.boundingBox()
    const p1000 = await years.getByRole('button', { name: '1000' }).boundingBox()
    const p1300 = await years.getByRole('button', { name: '1300' }).boundingBox()
    expect(Math.abs(range!.x - (p1000!.x + 20))).toBeLessThan(0.5)
    expect(Math.abs(range!.x + range!.width - (p1300!.x + 20))).toBeLessThan(0.5)

    await page.goBack()
    await expect(cards).toHaveCount(total)
  })

  test('두 번째 누름은 시작점에서 차오른다 — 누르는 순간 시작점이 깜빡이지 않고, 구간 왼쪽 끝이 1000 에 머문다', async ({
    page,
  }) => {
    await open(page)
    const years = page.getByRole('group', { name: 'Year range' })
    await years.scrollIntoViewIfNeeded()
    await years.getByRole('button', { name: '1000' }).click()
    const p1000 = (await years.getByRole('button', { name: '1000' }).boundingBox())!
    const p1700 = (await years.getByRole('button', { name: '1700' }).boundingBox())!
    const range = years.locator('[aria-hidden="true"] > span')
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Animation.enable')
    await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.1 })
    // 누르고 있는 동안(아직 안 뗌) — 시작점 1000 은 그대로 검정
    await page.mouse.move(p1700.x + 20, p1700.y + 20)
    await page.mouse.down()
    await expect(years.getByRole('button', { name: '1000' })).toHaveAttribute(
      'data-in-range',
      'true',
    )
    await page.mouse.up()
    await expect(page).toHaveURL(/\?to=1700$/)
    // 차오르는 동안 매 표본에서 왼쪽 끝은 1000 중심, 오른쪽 끝만 늘어난다
    const left = p1000.x + 20
    for (let i = 0; i < 5; i++) {
      const r = (await range.boundingBox())!
      expect(Math.abs(r.x - left), `왼쪽 끝 고정(${i})`).toBeLessThan(1)
      await page.waitForTimeout(300)
    }
  })

  test('시작점을 고른 뒤 Esc 면 취소', async ({ page }) => {
    await open(page)
    const years = page.getByRole('group', { name: 'Year range' })
    await years.getByRole('button', { name: '1700' }).click()
    await expect(years.getByRole('button', { pressed: true })).toHaveText(['1700'])
    await page.keyboard.press('Escape')
    await expect(years.getByRole('button', { pressed: true })).toHaveText(['1000', '2000'])
  })
})

test.describe('연도 드래그(PLAN 결정 22)', () => {
  // 지점에서 눌러 끌다 다른 지점에서 놓으면 범위 — 끄는 동안은 가장 가까운 지점에 붙는 미리보기만, 놓을 때 push 1회
  async function setup(page: import('@playwright/test').Page) {
    await open(page)
    const years = page.getByRole('group', { name: 'Year range' })
    await years.scrollIntoViewIfNeeded()
    const cards = page.getByRole('list', { name: 'Places' }).locator('article')
    const center = async (year: number) => {
      const b = (await years.getByRole('button', { name: String(year) }).boundingBox())!
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
    }
    const inRange = () =>
      years
        .getByRole('button')
        .evaluateAll((els) =>
          els
            .filter((el) => el.getAttribute('data-in-range') === 'true')
            .map((el) => el.textContent),
        )
    return { years, cards, center, inRange, total: await cards.count() }
  }

  /** 끌기·취소 뒤 키보드 누름이 삼켜지지 않는다 — 1300 에 포커스를 두고 Enter 면 시작점 대기 */
  async function expectKeyboardAlive(page: import('@playwright/test').Page) {
    const years = page.getByRole('group', { name: 'Year range' })
    await years.getByRole('button', { name: '1300' }).focus()
    await page.keyboard.press('Enter')
    await expect(years.getByText('From 1300. Choose the end year.')).toBeAttached()
    await page.keyboard.press('Escape')
  }

  test('1000 에서 끌어 1700 가까이에서 놓으면 1000~1700, URL 은 pushState 1회, 대기 아님', async ({
    page,
  }) => {
    const { years, cards, center, inRange, total } = await setup(page)
    const before = await page.evaluate(() => history.length)
    const a = await center(1000)
    const c = await center(1700)
    await page.mouse.move(a.x, a.y)
    await page.mouse.down()
    // 1300 바로 위를 지날 때: 미리보기는 1000~1300, 카드·URL 은 그대로
    const b = await center(1300)
    await page.mouse.move(b.x, b.y, { steps: 8 })
    expect(await inRange(), '끄는 중 미리보기').toEqual(['1000', '1300'])
    // 끄는 동안 구간은 손을 따라가는 짧은 ease-out, 놓은 뒤엔 원래 in-out
    const range = years.locator('[aria-hidden="true"] > span')
    const timing = () =>
      range.evaluate((el) => {
        const s = getComputedStyle(el)
        return `${s.transitionDuration} ${s.transitionTimingFunction}`
      })
    expect(await timing(), '끄는 중 곡선').toBe('0.15s cubic-bezier(0.23, 1, 0.32, 1)')
    await expect(years.getByRole('button', { name: '1000' }), '끄는 중 커서').toHaveCSS(
      'cursor',
      'grabbing',
    )
    await expect(cards).toHaveCount(total)
    await expect(page).toHaveURL(/\/$/)
    // 1700 에서 조금 비켜(가장 가까운 지점에 붙는다) 놓는다
    await page.mouse.move(c.x + 12, c.y + 6, { steps: 8 })
    await page.mouse.up()
    await expect(page).toHaveURL(/\?to=1700$/)
    expect(await page.evaluate(() => history.length), 'push 1회').toBe(before + 1)
    expect(await inRange()).toEqual(['1000', '1300', '1700'])
    await expect(years.getByRole('button', { pressed: true })).toHaveText(['1000', '1700'])
    await expect(years.getByText(/Choose the end year/), '놓은 뒤 대기 아님').toHaveCount(0)
    await expect(years.getByText('Showing 1000 to 1700.')).toBeAttached()
    expect(await timing(), '놓은 뒤 곡선').toBe('0.2s cubic-bezier(0.77, 0, 0.175, 1)')
  })

  test('거꾸로(2000 → 1300) 끌어도 1300~2000 — 지점 사이 트랙에서 놓아도 가장 가까운 지점', async ({
    page,
  }) => {
    const { years, center } = await setup(page)
    const before = await page.evaluate(() => history.length)
    const a = await center(2000)
    const b = await center(1300)
    const c = await center(1700)
    await page.mouse.move(a.x, a.y)
    await page.mouse.down()
    // 1300 과 1700 사이, 1300 쪽 30% — 어느 지점 버튼 위도 아니다
    await page.mouse.move(b.x + (c.x - b.x) * 0.3, b.y, { steps: 10 })
    await page.mouse.up()
    await expect(page).toHaveURL(/\?from=1300$/)
    expect(await page.evaluate(() => history.length), 'push 1회').toBe(before + 1)
    await expect(years.getByText(/Choose the end year/), '놓은 뒤 대기 아님').toHaveCount(0)
  })

  test('끌다가 같은 지점으로 돌아와 놓으면 시작점 대기(두 번 누르기의 첫 누름과 같다)', async ({
    page,
  }) => {
    const { years, center } = await setup(page)
    const a = await center(1300)
    const b = await center(1700)
    await page.mouse.move(a.x, a.y)
    await page.mouse.down()
    await page.mouse.move(b.x, b.y, { steps: 6 })
    await page.mouse.move(a.x + 4, a.y, { steps: 6 })
    await page.mouse.up()
    await expect(years.getByText('From 1300. Choose the end year.')).toBeAttached()
    await expect(page).toHaveURL(/\/$/)
    // 이어서 2000 을 누르면 두 번 누르기대로 범위
    await years.getByRole('button', { name: '2000' }).click()
    await expect(page).toHaveURL(/\?from=1300$/)
  })

  test('끄는 중 Esc 면 취소 — 범위·URL 그대로, 놓아도 아무것도 안 고른다', async ({ page }) => {
    const { years, center, inRange } = await setup(page)
    const a = await center(1000)
    const b = await center(1300)
    await page.mouse.move(a.x, a.y)
    await page.mouse.down()
    await page.mouse.move(b.x, b.y, { steps: 6 })
    await page.keyboard.press('Escape')
    expect(await inRange(), '미리보기 걷힘').toEqual(['1000', '1300', '1700', '2000'])
    await page.mouse.up()
    await expect(page).toHaveURL(/\/$/)
    await expect(years.getByText(/Choose the end year/), '대기도 아님').toHaveCount(0)
    await expect(years.getByRole('button', { pressed: true })).toHaveText(['1000', '2000'])
    await expect(years.getByText('Cancelled.')).toBeAttached()
    await expectKeyboardAlive(page)
  })

  test('빠르게 휙 끌어도(한 프레임 안에 누르고 끌고 놓기) 범위가 적용된다', async ({ page }) => {
    const { years, center } = await setup(page)
    const a = await center(1000)
    const c = await center(1700)
    const cdp = await page.context().newCDPSession(page)
    const send = (
      type: 'mousePressed' | 'mouseMoved' | 'mouseReleased',
      p: { x: number; y: number },
    ) =>
      cdp.send('Input.dispatchMouseEvent', {
        type,
        x: p.x,
        y: p.y,
        button: 'left',
        buttons: type === 'mouseReleased' ? 0 : 1,
        clickCount: 1,
      })
    await Promise.all([send('mousePressed', a), send('mouseMoved', c), send('mouseReleased', c)])
    await expect(page).toHaveURL(/\?to=1700$/)
    await expect(years.getByText(/Choose the end year/)).toHaveCount(0)
  })

  test('마우스로 끌어 적용한 뒤에도 키보드 Enter 는 그대로 두 번 누르기', async ({ page }) => {
    const { center } = await setup(page)
    const a = await center(1000)
    const c = await center(1700)
    await page.mouse.move(a.x, a.y)
    await page.mouse.down()
    await page.mouse.move(c.x, c.y, { steps: 6 })
    await page.mouse.up()
    await expect(page).toHaveURL(/\?to=1700$/)
    await expectKeyboardAlive(page)
  })

  test('터치: 세로 스크롤은 브라우저에 남기고 가로 끌기만 받는다', async ({ page }) => {
    const { years } = await setup(page)
    await expect(years.locator('[aria-hidden="true"]').locator('xpath=..')).toHaveCSS(
      'touch-action',
      'pan-y',
    )
  })
})

test.describe('연도 드래그 — 터치(PLAN 결정 22)', () => {
  test.use({ hasTouch: true })

  // 터치는 움직이면 click 을 만들지 않는다 — 판정이 click 에 기대면 안 된다(리뷰 4)
  async function touchDrag(
    page: import('@playwright/test').Page,
    path: { x: number; y: number }[],
  ) {
    const cdp = await page.context().newCDPSession(page)
    const [first, ...rest] = path
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first] })
    for (const p of rest) {
      for (let i = 1; i <= 4; i++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p] })
      }
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }

  async function setup(page: import('@playwright/test').Page) {
    await open(page)
    const years = page.getByRole('group', { name: 'Year range' })
    await years.scrollIntoViewIfNeeded()
    const center = async (year: number) => {
      const b = (await years.getByRole('button', { name: String(year) }).boundingBox())!
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
    }
    return { years, center }
  }

  test('터치로 끌어 적용 — 범위가 걸리고, 그 뒤 키보드 Enter 가 삼켜지지 않는다', async ({
    page,
  }) => {
    const { years, center } = await setup(page)
    const a = await center(1000)
    const c = await center(1700)
    await touchDrag(page, [a, { x: (a.x + c.x) / 2, y: a.y }, c])
    await expect(page).toHaveURL(/\?to=1700$/)
    await years.getByRole('button', { name: '1300' }).focus()
    await page.keyboard.press('Enter')
    await expect(years.getByText('From 1300. Choose the end year.')).toBeAttached()
  })

  test('터치로 끌다 같은 지점으로 돌아와 놓으면 시작점 대기', async ({ page }) => {
    const { years, center } = await setup(page)
    const a = await center(1300)
    const b = await center(1700)
    await touchDrag(page, [a, b, { x: a.x + 2, y: a.y }])
    await expect(years.getByText('From 1300. Choose the end year.')).toBeAttached()
    await expect(page).toHaveURL(/\/$/)
  })
})

test.describe('공유 링크', () => {
  // 섹션 3(863) 보다 낮은 창 — 문서 끝에 막히지 않고 섹션 맨 위가 정확히 창 맨 위에 와야 한다
  test.use({ viewport: { width: 1680, height: 600 } })

  test('#places 로 열면 필터를 적용한 채 섹션 3 으로 간다', async ({ page }) => {
    await open(page, '/?continent=asia#places')
    await expect(page.getByRole('radio', { name: 'Asia' })).toBeChecked()
    await expect
      .poll(() =>
        page.locator('#places').evaluate((el) => Math.round(el.getBoundingClientRect().top)),
      )
      .toBe(0)
    const max = await page.evaluate(
      () => document.documentElement.scrollHeight - window.innerHeight - window.scrollY,
    )
    expect(max, '문서 끝까지 내려간 것이 아님').toBeGreaterThan(0)
  })

  test('#places 주소를 새로고침하면 브라우저가 되살린 위치에서 튀지 않는다', async ({ page }) => {
    await open(page, '/?continent=asia#places')
    await expect
      .poll(() => page.locator('#places').evaluate((el) => el.getBoundingClientRect().top))
      .toBe(0)
    await page.evaluate(() => window.scrollTo(0, 300))
    // 새로고침 순간부터 스크롤이 거쳐 간 위치를 모두 모은다
    await page.addInitScript(() => {
      const seen: number[] = ((window as unknown as { __seen: number[] }).__seen = [])
      addEventListener('scroll', () => seen.push(Math.round(scrollY)), true)
    })
    // 느린 기기 — React 가 load 뒤에 그려 브라우저 자동 복원이 짧은 문서에서 0 으로 떨어지는 경쟁을 매번 만든다
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 20 })
    await page.reload()
    await expect.poll(() => page.evaluate(() => Math.round(scrollY))).toBe(300)
    await page.waitForTimeout(300)
    const seen = await page.evaluate(() => (window as unknown as { __seen: number[] }).__seen)
    expect(
      seen.filter((y) => y !== 300),
      '섹션 3 으로 갔다가 돌아오지 않음',
    ).toEqual([])
  })

  test('같은 문서 안 앵커(LEARN MORE)로 내려갔다가 뒤로 가면 원래 위치로 돌아온다', async ({
    page,
  }) => {
    await open(page, '/')
    await page.evaluate(() => window.scrollTo(0, 200))
    await page.locator('a[href="#places"]').first().click()
    await expect
      .poll(() =>
        page.locator('#places').evaluate((el) => Math.round(el.getBoundingClientRect().top)),
      )
      .toBe(0)
    await page.goBack()
    await expect.poll(() => page.evaluate(() => Math.round(scrollY))).toBe(200)
  })

  test('다른 문서로 갔다가 뒤로 오면 떠날 때의 위치로 돌아온다', async ({ page }) => {
    await open(page, '/')
    await page.evaluate(() => window.scrollTo(0, 700))
    // 다른 문서로 실제 이동(필터 pushState 가 아님). Playwright 의 Chromium 은 bfcache 를 끈 채 떠서 돌아오면 새 문서다
    await open(page, '/?continent=europe')
    await page.goBack()
    await expect.poll(() => page.evaluate(() => Math.round(scrollY))).toBe(700)
  })
})

// 카드 위에서 끌어도 다이얼로그가 열리지 않는지까지만 본다. Chromium 은 끌기 시작 때의 setPointerCapture 로
// 놓은 뒤 click 이 카드가 아니라 목록으로 가서, useDragScroll 의 click 차단(다른 브라우저 대비)은 여기서 관찰되지 않는다
// (그 차단을 꺼도 통과 — 네거티브 컨트롤로 확인). 그 축은 단위 시험(useDragScroll)이 맡는다.
test('레일 — 마우스로 끌면 다음 카드에 맞추고, 카드 위에서 끌어도 열리지 않는다', async ({
  page,
}) => {
  await open(page)
  const list = page.getByRole('list', { name: 'Places' })
  await list.scrollIntoViewIfNeeded()
  const box = (await list.boundingBox())!
  // 첫 카드 가운데(이미지)에서 시작 — 카드 전체가 누를 자리라 끌기와 클릭을 구분해야 한다
  const start = (await list.locator('article').first().locator('img').boundingBox())!
  const y = start.y + start.height / 2
  await page.mouse.move(start.x + 200, y)
  await page.mouse.down()
  await page.mouse.move(start.x, y, { steps: 10 })
  await page.mouse.up()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  // 카드 폭 365 + 간격 20 — 한 장 넘어감
  await expect.poll(() => list.evaluate((el) => el.scrollLeft)).toBe(385)
  expect(box.width).toBe(1520)
})

test('카드 어디를 눌러도(이미지·본문·연도) 그 카드 상세가 열린다', async ({ page }) => {
  await open(page)
  const card = page.getByRole('list', { name: 'Places' }).locator('article').nth(1)
  const title = (await card.locator('h3').textContent())!
  await card.scrollIntoViewIfNeeded()
  for (const part of [card.locator('img'), card.locator('p').last(), card.locator('h3 + p')]) {
    // 열기 버튼의 ::after 가 카드 전체를 덮어 그 자리의 실제 클릭을 받는다 — 요소가 아니라 좌표를 누른다
    const b = (await part.boundingBox())!
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2)
    const dialog = page.getByRole('dialog', { name: title })
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(card.getByRole('button', { name: title })).toBeFocused()
  }
})

test('레일 스크롤바는 숨긴다(12-16 사용자 결정) — 끄는 동안에도 그대로', async ({ page }) => {
  await open(page)
  const list = page.getByRole('list', { name: 'Places' })
  await expect(list).toHaveCSS('scrollbar-width', 'none')
  // 스크롤바 자리가 없다 — 클래식 스크롤바 환경이면 offsetHeight 가 그 폭만큼 크다
  const gap = () => list.evaluate((el) => (el as HTMLElement).offsetHeight - el.clientHeight)
  expect(await gap()).toBe(0)
  await list.evaluate((el) => el.setAttribute('data-dragging', ''))
  await expect(list).toHaveCSS('scrollbar-width', 'none')
  expect(await gap()).toBe(0)
})

test.describe('뉴스레터 문구 자리', () => {
  // 좁은 폭에선 섹션 2 높이가 내용에 따라 정해져, 문구가 생길 때 아래 섹션이 밀렸다(390 실측 27px·19px)
  test.use({ viewport: { width: 390, height: 844 } })

  test('오류·구독 완료 문구가 나타나고 사라져도 아래 섹션이 움직이지 않는다', async ({ page }) => {
    await open(page)
    const input = page.getByPlaceholder('Enter your email')
    const next = () =>
      page.locator('#places').evaluate((el) => el.getBoundingClientRect().top + window.scrollY)
    const before = await next()
    await input.fill('emaildomaincom')
    await input.blur()
    await expect(page.getByText('Please enter a valid email!')).toBeVisible()
    expect(await next(), '오류 문구').toBe(before)
    await input.fill('email@domain.com')
    expect(await next(), '오류 사라짐').toBe(before)
    await input.press('Enter')
    await expect(page.getByText("Thanks! You're subscribed.")).toBeVisible()
    expect(await next(), '구독 완료 문구').toBe(before)
  })
})
