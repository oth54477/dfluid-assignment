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

  test('시작점을 고른 뒤 Esc 면 취소', async ({ page }) => {
    await open(page)
    const years = page.getByRole('group', { name: 'Year range' })
    await years.getByRole('button', { name: '1700' }).click()
    await expect(years.getByRole('button', { pressed: true })).toHaveText(['1700'])
    await page.keyboard.press('Escape')
    await expect(years.getByRole('button', { pressed: true })).toHaveText(['1000', '2000'])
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
