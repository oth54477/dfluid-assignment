import { expect, open, rect, test } from './fixtures'

/** jsdom 이 못 보는 포인터·스크롤 동작(6단계에서 실측만 했던 것)을 회귀 시험으로 */

test.describe('연도 슬라이더', () => {
  test('핸들을 잡자마자 튀지 않고 포인터와 1:1 로 따라온다', async ({ page }) => {
    await open(page)
    const from = page.getByRole('slider', { name: 'From year' })
    const track = await rect(
      page.locator('#places fieldset').nth(1).locator(':scope > span > span').first(),
    )
    await from.scrollIntoViewIfNeeded()
    const box = (await from.boundingBox())!
    const y = box.y + box.height / 2

    // 핸들(폭 0, 원은 ::before) 중심을 누른다 — 값이 그대로여야 한다(예전엔 최대 53년 튐)
    await page.mouse.move(box.x, y)
    await page.mouse.down()
    await expect(from).toHaveAttribute('aria-valuenow', '1000')

    // 트랙의 1/4 지점으로 → 1250, 핸들 중심 = 포인터
    const target = track.left + track.width / 4
    await page.mouse.move(target, y, { steps: 8 })
    // 1px ≈ 2.8년 — 트랙 위치의 소수점 반올림이 플랫폼마다 달라 ±1년
    await expect
      .poll(async () => Math.abs(Number(await from.getAttribute('aria-valuenow')) - 1250))
      .toBeLessThanOrEqual(1)
    const after = (await from.boundingBox())!
    expect(Math.abs(after.x - target)).toBeLessThanOrEqual(1)
    await page.mouse.up()
  })

  test('끄는 동안 history 호출 0, 놓으면 replaceState 1회(히스토리 안 늘림)', async ({ page }) => {
    await page.addInitScript(() => {
      const calls = { push: 0, replace: 0 }
      Object.assign(window, { __historyCalls: calls })
      const push = history.pushState.bind(history)
      const replace = history.replaceState.bind(history)
      history.pushState = (...args) => {
        calls.push++
        return push(...args)
      }
      history.replaceState = (...args) => {
        calls.replace++
        return replace(...args)
      }
    })
    await open(page)
    const calls = () =>
      page.evaluate(() => ({
        ...(window as unknown as { __historyCalls: { push: number; replace: number } })
          .__historyCalls,
      }))
    const before = await calls()
    const lengthBefore = await page.evaluate(() => history.length)

    const to = page.getByRole('slider', { name: 'To year' })
    await to.scrollIntoViewIfNeeded()
    const box = (await to.boundingBox())!
    const y = box.y + box.height / 2
    await page.mouse.move(box.x, y)
    await page.mouse.down()
    await page.mouse.move(box.x - 150, y, { steps: 15 })
    const value = await to.getAttribute('aria-valuenow')
    expect(Number(value)).toBeLessThan(2000)
    expect(await calls(), '끄는 중').toEqual(before)

    await page.mouse.up()
    // 늦게 오는(디바운스 등) 호출도 세도록 잠시 기다린 뒤
    await page.waitForTimeout(300)
    await expect(page).toHaveURL(new RegExp(`[?&]to=${value}(&|$)`))
    expect(await calls()).toEqual({ ...before, replace: before.replace + 1 })
    expect(await page.evaluate(() => history.length)).toBe(lengthBefore)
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
})

// Read more 위에서 끌어도 다이얼로그가 열리지 않는지까지만 본다. Chromium 은 끌기 시작 때의 setPointerCapture 로
// 놓은 뒤 click 이 버튼이 아니라 목록으로 가서, useDragScroll 의 click 차단(다른 브라우저 대비)은 여기서 관찰되지 않는다
// (그 차단을 꺼도 통과 — 네거티브 컨트롤로 확인). 그 축은 단위 시험(useDragScroll)이 맡는다.
test('레일 — 마우스로 끌면 다음 카드에 맞추고, Read more 위에서 끌어도 열리지 않는다', async ({
  page,
}) => {
  await open(page)
  const list = page.getByRole('list', { name: 'Places' })
  await list.scrollIntoViewIfNeeded()
  const box = (await list.boundingBox())!
  // Read more 버튼 위에서 시작 — 끌기와 클릭을 구분해야 하는 자리
  const more = list.getByRole('button', { name: /^Read more/ }).first()
  const start = (await more.boundingBox())!
  const y = start.y + start.height / 2
  await page.mouse.move(start.x + 5, y)
  await page.mouse.down()
  await page.mouse.move(start.x - 195, y, { steps: 10 })
  await page.mouse.up()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  // 카드 폭 365 + 간격 20 — 한 장 넘어감
  await expect.poll(() => list.evaluate((el) => el.scrollLeft)).toBe(385)
  expect(box.width).toBe(1520)
})
