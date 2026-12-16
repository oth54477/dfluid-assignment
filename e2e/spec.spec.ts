import type { Locator } from '@playwright/test'
import { expect, expectPx, open, rect, test } from './fixtures'

/**
 * docs/spec/spec.json 대조 — 1680px 에서 명세의 정확한 값을 항목별로 확인한다(절대 제약).
 * 각 단언의 라벨은 spec.json 의 항목(fonts 의 role, layout 의 item, colors 의 name)을 따른다.
 * 클래스 이름은 빌드에서 해시되므로 역할·구조로 고른다.
 */

const TRACKING = -0.015

interface Typo {
  family: 'Exo 2' | 'Montserrat'
  weight: number
  size: number
  /** px, 또는 명세의 '기본' */
  lineHeight: number | 'normal'
  /** 명세의 '기본' 이면 normal */
  tracking?: 'normal'
}

async function expectTypo(locator: Locator, typo: Typo, label: string) {
  const s = await locator.evaluate((el) => {
    const c = getComputedStyle(el)
    return {
      family: c.fontFamily,
      weight: c.fontWeight,
      size: c.fontSize,
      lineHeight: c.lineHeight,
      tracking: c.letterSpacing,
    }
  })
  expect(s.family, `${label} 글꼴`).toMatch(new RegExp(`^"?${typo.family}"?,`))
  expect(s.weight, `${label} 굵기`).toBe(String(typo.weight))
  expect(s.size, `${label} 크기`).toBe(`${typo.size}px`)
  if (typo.lineHeight === 'normal') expect(s.lineHeight, `${label} 줄 높이`).toBe('normal')
  else expectPx(parseFloat(s.lineHeight), typo.lineHeight, `${label} 줄 높이`)
  if (typo.tracking === 'normal') expect(s.tracking, `${label} 자간`).toBe('normal')
  // -0.015em 을 다른 em(±0.001em)과 구분할 만큼 좁게 — 14px 에서 0.014px
  else expectPx(parseFloat(s.tracking), typo.size * TRACKING, `${label} 자간`, 0.005)
}

function css(locator: Locator, prop: string, pseudo?: string) {
  return locator.evaluate((el, [p, ps]) => getComputedStyle(el, ps || null).getPropertyValue(p), [
    prop,
    pseudo ?? '',
  ] as const)
}

test.beforeEach(async ({ page }) => {
  await open(page)
  // 실제로 명세 글꼴 파일을 받아 그렸는지 — fonts.check() 는 없는 글꼴에도 true 를 돌려줘(리뷰 실측) 못 쓴다
  const loaded = await page.evaluate(() =>
    [...document.fonts]
      .filter((f) => f.status === 'loaded')
      .map((f) => `${f.family.replace(/["']/g, '')} ${f.weight}`),
  )
  for (const face of ['Exo 2 400', 'Exo 2 700', 'Montserrat 400', 'Montserrat 700']) {
    expect(loaded, `글꼴 ${face} 로드`).toContain(face)
  }
})

test('폰트와 타이포그래피 — 역할별 11종', async ({ page }) => {
  const s1 = page.locator('section[aria-labelledby="profiles-title"]')
  const s2 = page.locator('section[aria-labelledby="newsletter-title"]')
  const s3 = page.locator('#places')
  const card = s3.getByRole('list', { name: 'Places' }).locator('article').first()

  const title = { family: 'Exo 2', weight: 400, size: 48, lineHeight: 72 } as const
  await expectTypo(page.locator('#profiles-title'), title, '섹션 제목(1)')
  await expectTypo(page.locator('#places-title'), title, '섹션 제목(3)')

  const cardTitle = { family: 'Montserrat', weight: 700, size: 24, lineHeight: 36 } as const
  await expectTypo(s1.locator('li h2').first(), cardTitle, '카드 제목')
  await expectTypo(page.locator('#newsletter-title'), cardTitle, '배경 섹션 제목')

  const body = { family: 'Montserrat', weight: 400, size: 18, lineHeight: 30 } as const
  await expectTypo(s1.locator('li p').first(), body, '본문(프로필)')
  await expectTypo(s2.locator('p').first(), body, '본문(배경 섹션)')

  const link = s1.locator('li a').first()
  await expectTypo(link, { family: 'Exo 2', weight: 700, size: 18, lineHeight: 30 }, 'LEARN MORE')
  expect(await css(link, 'text-transform'), 'LEARN MORE 대문자').toBe('uppercase')

  await expectTypo(
    s2.locator('hr + p'),
    { family: 'Montserrat', weight: 400, size: 14, lineHeight: 22 },
    '배경 섹션 보조 문구',
  )
  await expectTypo(
    s2.locator('form label'),
    { family: 'Exo 2', weight: 700, size: 16, lineHeight: 'normal' },
    '뉴스레터 라벨',
  )
  const input = s2.getByPlaceholder('Enter your email')
  const inputTypo = { family: 'Exo 2', weight: 400, size: 16, lineHeight: 'normal' } as const
  await expectTypo(input, inputTypo, '입력창 텍스트')
  // placeholder — 의사 요소는 evaluate 로
  expect(await css(input, 'font-family', '::placeholder')).toMatch(/^"?Exo 2"?,/)
  expect(await css(input, 'font-weight', '::placeholder'), 'placeholder 굵기').toBe('400')
  expect(await css(input, 'font-size', '::placeholder'), 'placeholder 크기').toBe('16px')
  expectPx(
    parseFloat(await css(input, 'letter-spacing', '::placeholder')),
    16 * TRACKING,
    'placeholder 자간',
    0.005,
  )

  await expectTypo(
    s3.locator('fieldset label span').first(),
    { family: 'Exo 2', weight: 400, size: 16, lineHeight: 'normal' },
    '대륙 필터 탭',
  )
  await expectTypo(
    s3.getByRole('button', { name: '1000', exact: true }),
    { family: 'Exo 2', weight: 400, size: 14, lineHeight: 'normal', tracking: 'normal' },
    '연도 슬라이더 핸들 숫자',
  )
  for (const [el, label] of [
    [card.locator('h3'), '카드 제목행(제목)'],
    [card.locator('h3 button'), '카드 제목행(제목 = 열기 버튼)'],
  ] as const) {
    await expectTypo(
      el,
      { family: 'Montserrat', weight: 700, size: 16, lineHeight: 'normal' },
      label,
    )
  }
  await expectTypo(
    card.locator('h3 + p'),
    { family: 'Montserrat', weight: 400, size: 16, lineHeight: 'normal' },
    '카드 제목행(연도)',
  )
  const placeBody = card.locator('img + p')
  await expectTypo(
    placeBody,
    { family: 'Montserrat', weight: 400, size: 14, lineHeight: 'normal' },
    '카드 본문',
  )
  expect(await css(placeBody, '-webkit-line-clamp'), '카드 본문 6줄까지').toBe('6')
  // 속성만이 아니라 실제로 6줄에서 잘리는지 — 잘린 본문의 높이 = 6 × 줄 높이(첫 카드 Pisa 는 6줄을 넘는 글)
  const lines = await placeBody.evaluate((el) => {
    const probe = document.createElement('span')
    probe.textContent = 'x'
    el.append(probe)
    const line = probe.getBoundingClientRect().height
    probe.remove()
    return { clipped: el.scrollHeight > el.clientHeight + 1, count: el.clientHeight / line }
  })
  expect(lines.clipped, '카드 본문이 잘림').toBe(true)
  expect(Math.round(lines.count), '카드 본문 보이는 줄 수').toBe(6)
})

test('색상 — 명세 16종', async ({ page }) => {
  const s1 = page.locator('section[aria-labelledby="profiles-title"]')
  const s2 = page.locator('section[aria-labelledby="newsletter-title"]')
  const s3 = page.locator('#places')

  await expect(page.locator('body'), '배경(1·3번째 섹션)').toHaveCSS(
    'background-color',
    'rgb(255, 255, 255)',
  )
  await expect(s1, '배경(섹션 1)').toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(s3, '배경(섹션 3)').toHaveCSS('background-color', 'rgb(255, 255, 255)')
  const card = s3.locator('article').first()
  for (const [name, el] of [
    ['섹션 제목(1)', page.locator('#profiles-title')],
    ['섹션 제목(3)', page.locator('#places-title')],
    ['프로필 카드 제목', s1.locator('li h2').first()],
    ['장소 카드 제목', card.locator('h3')],
    ['장소 카드 연도', card.locator('h3 + p')],
  ] as const) {
    await expect(el, `기본 글자 — ${name}`).toHaveCSS('color', 'rgb(0, 0, 0)')
  }
  await expect(s1.locator('li p').first(), '본문 글자').toHaveCSS('color', 'rgba(0, 0, 0, 0.8)')

  const link = s1.locator('li a').first()
  await expect(link, '링크').toHaveCSS('color', 'rgb(24, 160, 251)')
  await link.hover()
  await expect(link, '링크 hover').toHaveCSS('color', 'rgb(8, 125, 195)')
  await page.mouse.move(0, 0)

  await expect(s3.locator('article').first(), '카드 배경').toHaveCSS(
    'background-color',
    'rgb(236, 236, 236)',
  )
  const years = s3.getByRole('group', { name: 'Year range' })
  const track = years.locator('[aria-hidden="true"]')
  await expect(track, '슬라이더 트랙').toHaveCSS('background-color', 'rgb(153, 153, 153)')
  await expect(track.locator(':scope > span'), '슬라이더 선택 구간').toHaveCSS(
    'background-color',
    'rgb(0, 0, 0)',
  )
  // 시안 상태(1000→1300 선택) — 범위 안 지점 검정, 밖은 기본 트랙색
  await years.getByRole('button', { name: '1000' }).click()
  await years.getByRole('button', { name: '1300' }).click()
  for (const [year, color] of [
    ['1000', 'rgb(0, 0, 0)'],
    ['1300', 'rgb(0, 0, 0)'],
    ['1700', 'rgb(153, 153, 153)'],
    ['2000', 'rgb(153, 153, 153)'],
  ]) {
    await expect(years.getByRole('button', { name: year }), `지점 ${year}`).toHaveCSS(
      'background-color',
      color,
    )
  }

  for (const [i, name] of ['대륙 필터', '연도 슬라이더'].entries()) {
    expect(await css(s3.locator('fieldset').nth(i), 'box-shadow'), `필터 테두리(${name})`).toBe(
      'rgba(0, 0, 0, 0.5) 0px 0px 0px 1px inset',
    )
  }
  // 활성 탭의 검정은 탭 아래에서 미끄러지는 표시 요소가 그린다 — 색과 함께 자리·크기가 활성 탭과 같아야 한다
  const active = s3.locator('fieldset input:checked + span')
  const indicator = s3.locator('fieldset').nth(0).locator('[data-indicator]')
  await expect(indicator, '활성 탭 배경').toHaveCSS('background-color', 'rgb(0, 0, 0)')
  // 흰 글자도 배경과 함께 움직이는 층(data-ink)이 그린다 — 바탕 글자는 검정 그대로
  await expect(active.locator('[data-ink]'), '활성 탭 글자').toHaveCSS(
    'color',
    'rgb(255, 255, 255)',
  )
  // 글꼴 도착(fonts.ready) 직후 한 프레임은 ResizeObserver 가 아직 다시 재기 전이다 — 화면에 그려지기 전엔 맞춰지므로 맞춰질 때까지 기다린다
  const gap = async () => {
    const [a, ind] = [await rect(active), await rect(indicator)]
    return Math.max(
      ...(['left', 'top', 'width', 'height'] as const).map((k) => Math.abs(a[k] - ind[k])),
    )
  }
  await expect.poll(gap, { message: '활성 탭 배경 자리', timeout: 2000 }).toBeLessThan(0.05)
  const [a, ind] = [await rect(active), await rect(indicator)]
  for (const k of ['left', 'top', 'width', 'height'] as const) {
    expectPx(ind[k], a[k], `활성 탭 배경 ${k}`)
  }

  expect(await css(s2, 'background-color', '::before'), '배경 오버레이').toBe('rgba(0, 0, 0, 0.5)')
  await expect(s2.locator('p').first(), '배경 섹션 본문').toHaveCSS(
    'color',
    'rgba(255, 255, 255, 0.8)',
  )
  await expect(s2.locator('hr + p'), '배경 섹션 보조 문구').toHaveCSS(
    'color',
    'rgba(255, 255, 255, 0.6)',
  )
  await expect(s2.locator('hr'), '구분선').toHaveCSS('background-color', 'rgba(255, 255, 255, 0.5)')

  const input = s2.getByPlaceholder('Enter your email')
  await expect(input, '입력창 배경').toHaveCSS('background-color', 'rgba(255, 255, 255, 0.1)')
  await expect(input, '입력창 backdrop blur 5px').toHaveCSS('backdrop-filter', 'blur(5px)')
  await expect(input, '입력창 테두리').toHaveCSS('border-color', 'rgb(255, 255, 255)')
  await expect(input, '입력창 글자').toHaveCSS('color', 'rgb(255, 255, 255)')
  expect(await css(input, 'color', '::placeholder'), 'placeholder 글자').toBe('rgb(255, 255, 255)')
})

test('유효성 검사 — 기본·Valid·Invalid', async ({ page }) => {
  const form = page.locator('section[aria-labelledby="newsletter-title"] form')
  const input = form.getByPlaceholder('Enter your email')
  const icon = form.getByRole('button', { name: 'Subscribe' }).locator('img')
  const error = form.getByText('Please enter a valid email!')

  // 기본 — 흰 테두리, 반투명, placeholder
  await expect(input).toHaveAttribute('placeholder', 'Enter your email')
  await expect(input).toHaveCSS('border-color', 'rgb(255, 255, 255)')
  await expect(icon).toHaveCSS('opacity', '1')
  await expect(error).toHaveCount(0)
  // 빈 채로 떠나도 다그치지 않는다(첫 검증은 입력이 있을 때 blur·submit)
  await input.focus()
  await input.blur()
  await expect(input).toHaveCSS('border-color', 'rgb(255, 255, 255)')
  await expect(error).toHaveCount(0)

  // Invalid — 예: emaildomaincom → 테두리·문구 #FF6633, 아이콘 흐려짐
  await input.fill('emaildomaincom')
  await input.blur()
  await expect(input).toHaveCSS('border-color', 'rgb(255, 102, 51)')
  await expect(error).toBeVisible()
  await expect(error).toHaveCSS('color', 'rgb(255, 102, 51)')
  await expect(icon).toHaveCSS('opacity', '0.5')
  expectPx(
    (await rect(error)).top - (await rect(input)).bottom,
    8,
    '입력창 → 안내 문구(입력창 아래)',
  )

  // Valid — 예: email@domain.com → 테두리 #00C300, 아이콘 흰색 그대로, 문구 없음
  await input.fill('email@domain.com')
  await expect(input).toHaveCSS('border-color', 'rgb(0, 195, 0)')
  await expect(icon).toHaveCSS('opacity', '1')
  await expect(error).toHaveCount(0)
})

test('유효성 검사 — 처음부터 올바른 값이면 blur 에 Valid', async ({ page }) => {
  const form = page.locator('section[aria-labelledby="newsletter-title"] form')
  const input = form.getByPlaceholder('Enter your email')
  await input.fill('email@domain.com')
  await expect(input, '입력 중엔 검증 전').toHaveCSS('border-color', 'rgb(255, 255, 255)')
  await input.blur()
  await expect(input).toHaveCSS('border-color', 'rgb(0, 195, 0)')
  await expect(form.getByText('Please enter a valid email!')).toHaveCount(0)
})

test('레이아웃 — 섹션 1 프로필', async ({ page }) => {
  const s1 = page.locator('section[aria-labelledby="profiles-title"]')
  const title = await rect(page.locator('#profiles-title'))
  const cards = s1.locator('li')
  await expect(cards).toHaveCount(3)

  expectPx(title.top, 120, '섹션 1: 위 여백')
  expectPx(title.left, 80, '최대 콘텐츠 폭: 좌 여백 80')
  const list = await rect(s1.locator('ul'))
  expectPx(list.width, 1520, '콘텐츠 폭 1680 - 80×2')
  expectPx(list.top - title.bottom, 134, '섹션 1: 제목 → 카드 영역')

  const boxes = await Promise.all([0, 1, 2].map((i) => rect(cards.nth(i))))
  expectPx(boxes[1].left - boxes[0].right, 20, '프로필 카드 열 간격(1-2)')
  expectPx(boxes[2].left - boxes[1].right, 20, '프로필 카드 열 간격(2-3)')
  expectPx(boxes[2].right, 1600, '카드 3열이 콘텐츠 폭을 채움')

  for (let i = 0; i < 3; i++) {
    const card = cards.nth(i)
    const photo = card.locator('img')
    const p = await rect(photo)
    expectPx(p.width, 108, `프로필 사진 지름(${i})`)
    expectPx(p.height, 108, `프로필 사진 지름(${i})`)
    expect(await css(photo, 'border-radius'), '원형').toBe('50%')
    const h = await rect(card.locator('h2'))
    const b = await rect(card.locator('p'))
    const a = await rect(card.locator('a'))
    expectPx(h.top - p.bottom, 40, `프로필: 제목 위 간격(${i})`)
    expectPx(b.top - h.bottom, 24, `프로필: 본문 위 간격(${i})`)
    expectPx(a.top - b.bottom, 24, `프로필: 링크 위 간격(${i})`)
  }
})

test('레이아웃 — 섹션 2 배경과 뉴스레터', async ({ page }) => {
  const s2 = page.locator('section[aria-labelledby="newsletter-title"]')
  const section = await rect(s2)
  expectPx(section.height, 740, '섹션 2: 높이')
  expectPx(section.width, 1680, '섹션 2: 전체 폭')

  const bg = s2.locator('img[data-background]')
  await expect(bg).toHaveCSS('object-fit', 'cover')
  await expect(bg).toHaveCSS('object-position', '50% 50%')
  expect(await rect(bg)).toEqual(section)

  const title = await rect(page.locator('#newsletter-title'))
  const body = await rect(s2.locator('p').first())
  const hr = await rect(s2.locator('hr'))
  const sub = await rect(s2.locator('hr + p'))
  const form = await rect(s2.locator('form'))
  expectPx(title.top - section.top, 152, '섹션 2: 내용 시작 위치')
  expectPx(body.top - title.bottom, 23, '섹션 2: 제목 → 본문')
  expectPx(hr.top - body.bottom, 32, '본문 → 구분선')
  expectPx(hr.height, 1, '구분선 1px')
  expectPx(sub.top - hr.bottom, 32, '구분선 → 보조 문구')
  expectPx(form.top - sub.bottom, 106, '섹션 2: 보조 문구 → 폼')
  expectPx(form.width, 500, '폼 최대 폭')
  expectPx(form.left + form.width / 2, 840, '가운데 정렬(폼)')
  expectPx(title.left + title.width / 2, 840, '가운데 정렬(제목)')
  await expect(s2).toHaveCSS('text-align', 'center')

  const label = await rect(s2.locator('form label'))
  const inputLocator = s2.getByPlaceholder('Enter your email')
  const input = await rect(inputLocator)
  expectPx(input.height, 50, '뉴스레터 입력창 높이')
  await expect(inputLocator).toHaveCSS('border-radius', '7px')
  await expect(inputLocator).toHaveCSS('border-top-width', '1px')
  expectPx(input.top - label.bottom, 16, '라벨과 입력창 간격')
  const send = s2.getByRole('button', { name: 'Subscribe' })
  const sendBox = await rect(send)
  expectPx(sendBox.width, 56, '전송 버튼 폭')
  expectPx(sendBox.right, input.right, '전송 버튼은 입력창 오른쪽 끝')
  const icon = await rect(send.locator('img'))
  expectPx(icon.width, 32, '아이콘 32px')
  expectPx(icon.height, 32, '아이콘 32px')
})

test('레이아웃 — 섹션 3 필터와 카드', async ({ page }) => {
  const s3 = page.locator('#places')
  const section = await rect(s3)
  const title = await rect(page.locator('#places-title'))
  expectPx(title.top - section.top, 120, '섹션 3: 위 여백')

  const tabsLocator = s3.locator('fieldset').nth(0)
  const sliderLocator = s3.locator('fieldset').nth(1)
  const tabs = await rect(tabsLocator)
  const slider = await rect(sliderLocator)
  expectPx(tabs.top - title.bottom, 59, '섹션 3: 제목 → 필터')

  // 대륙 필터 — 높이 50, 알약, 안쪽 여백 5, 탭 높이 40·좌우 여백 16
  expectPx(tabs.height, 50, '대륙 필터 높이')
  await expect(tabsLocator).toHaveCSS('padding', '5px')
  expect(parseFloat(await css(tabsLocator, 'border-top-left-radius'))).toBeGreaterThanOrEqual(25)
  const tabLabels = tabsLocator.locator('label input + span')
  await expect(tabLabels).toHaveCount(5)
  for (let i = 0; i < 5; i++) {
    const t = await rect(tabLabels.nth(i))
    expectPx(t.height, 40, `탭 높이(${i})`)
    expectPx(t.top - tabs.top, 5, `안쪽 여백(${i})`)
    await expect(tabLabels.nth(i)).toHaveCSS('padding-left', '16px')
    await expect(tabLabels.nth(i)).toHaveCSS('padding-right', '16px')
  }

  // 연도 슬라이더 — 높이 50, 최대 폭 408, 범위 1000~2000, 트랙 10, 핸들 40
  expectPx(slider.height, 50, '연도 슬라이더 높이')
  expectPx(slider.width, 408, '연도 슬라이더 최대 폭')
  expectPx(slider.top, tabs.top, '필터 한 줄')
  expectPx(slider.left - tabs.right, 20, '필터 사이 간격')
  // 네 지점 — 지름 40 원, [zeplin] 중심이 틀 왼쪽에서 25·141·265·383, 트랙 10 은 첫 중심 → 끝 중심
  const points = sliderLocator.getByRole('button')
  await expect(points).toHaveText(['1000', '1300', '1700', '2000'])
  for (const [i, center] of [25, 141, 265, 383].entries()) {
    const p = await rect(points.nth(i))
    expectPx(p.width, 40, `지점 지름(${i})`)
    expectPx(p.height, 40, `지점 지름(${i})`)
    expectPx(p.left + 20 - slider.left, center, `지점 중심(${i})`)
    expectPx(p.top - slider.top, 5, `지점 위 여백(${i})`)
    await expect(points.nth(i)).toHaveCSS('border-radius', '50%')
  }
  const track = await rect(sliderLocator.locator('[aria-hidden="true"]'))
  expectPx(track.height, 10, '트랙 높이')
  expectPx(track.left - slider.left, 25, '트랙 시작 = 첫 지점 중심')
  expectPx(track.right - slider.left, 383, '트랙 끝 = 끝 지점 중심')
  expectPx(track.top + 5 - slider.top, 25, '트랙 세로 가운데')

  // 장소 카드 — 4열, 간격 20, 모서리 10, 최소 높이 415, 안쪽 여백 15/20/20/20
  const list = s3.getByRole('list', { name: 'Places' })
  const listBox = await rect(list)
  expectPx(listBox.top - tabs.bottom, 67, '섹션 3: 필터 → 카드')
  const cards = list.locator('article')
  const boxes = await Promise.all([0, 1, 2, 3].map((i) => rect(cards.nth(i))))
  for (const [i, b] of boxes.entries()) {
    expectPx(b.width, 365, `카드 폭(4열) ${i}`)
    expect(b.height, `카드 최소 높이 ${i}`).toBeGreaterThanOrEqual(415 - 0.05)
    if (i > 0) expectPx(b.left - boxes[i - 1].right, 20, `카드 간격 ${i}`)
  }
  expectPx(boxes[0].left, 80, '첫 카드 왼쪽')
  expectPx(boxes[3].right, 1600, '4장째가 콘텐츠 오른쪽 끝')
  // 5장째는 화면(콘텐츠 폭) 밖 — 정확히 4장 보임
  expect((await rect(cards.nth(4))).left).toBeGreaterThanOrEqual(1600)

  const card = cards.first()
  await expect(card).toHaveCSS('border-radius', '10px')
  await expect(card).toHaveCSS('min-height', '415px')
  await expect(card).toHaveCSS('padding', '15px 20px 20px')

  // 카드 이미지 — 360:227, 모서리 5, 카드 너비에 맞춰 cover
  const count = await cards.count()
  for (let i = 0; i < count; i++) {
    const img = cards.nth(i).locator('img')
    const box = await rect(img)
    expectPx(box.width, 365 - 40, `카드 이미지 폭 ${i}`)
    expect(Math.abs(box.height - (box.width * 227) / 360), `비율 360:227 ${i}`).toBeLessThan(0.5)
    await expect(img).toHaveCSS('border-radius', '5px')
    await expect(img).toHaveCSS('object-fit', 'cover')
  }
})

test.describe('최대 콘텐츠 폭 — 1680 보다 넓은 화면', () => {
  test.use({ viewport: { width: 1920, height: 1000 } })

  test('콘텐츠는 1680 틀(좌우 80) 안 가운데, 배경 섹션만 화면 끝까지', async ({ page }) => {
    const side = (1920 - 1680) / 2
    for (const sel of ['#profiles-title', '#places-title']) {
      expectPx((await rect(page.locator(sel))).left, side + 80, `${sel} 왼쪽`)
    }
    const profiles = await rect(page.locator('section[aria-labelledby="profiles-title"] ul'))
    expectPx(profiles.width, 1520, '프로필 목록 폭')
    const list = await rect(page.getByRole('list', { name: 'Places' }))
    expectPx(list.left, side + 80, '레일 왼쪽')
    expectPx(list.width, 1520, '레일 폭')
    const card = await rect(page.getByRole('list', { name: 'Places' }).locator('article').first())
    expectPx(card.width, 365, '카드 폭(1680 과 같음)')
    const s2 = await rect(page.locator('section[aria-labelledby="newsletter-title"]'))
    expectPx(s2.width, 1920, '배경 섹션은 전체 폭')
    expectPx(s2.height, 740, '배경 섹션 높이')
  })
})
