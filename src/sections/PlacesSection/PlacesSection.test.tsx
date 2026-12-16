import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { PLACES } from './places'
import { PlacesSection } from './PlacesSection'

function goTo(url: string) {
  window.history.replaceState(null, '', url)
}

beforeEach(() => goTo('/'))

function setup() {
  const user = userEvent.setup()
  const utils = render(<PlacesSection />)
  const list = () => screen.queryByRole('list', { name: 'Places' })
  const titles = () =>
    list()
      ? within(list()!)
          .getAllByRole('heading', { level: 3 })
          .map((h) => h.textContent)
      : []
  const point = (year: number) =>
    within(screen.getByRole('group', { name: 'Year range' })).getByRole('button', {
      name: String(year),
    })
  const black = () =>
    within(screen.getByRole('group', { name: 'Year range' }))
      .getAllByRole('button')
      .filter((b) => b.dataset.inRange === 'true')
      .map((b) => b.textContent)
  return { user, list, titles, point, black, ...utils }
}

test('섹션 구조: #places, 제목 h2, 대륙 라디오 5개(All 선택), 연도 지점 4개(전체 선택)', () => {
  const { black } = setup()
  const section = screen.getByRole('region', { name: 'Duis tincidunt ut ligula vitae mollis.' })
  expect(section).toHaveAttribute('id', 'places')
  const group = screen.getByRole('group', { name: 'Continent' })
  // 이름은 낭독되는 접근 이름으로 본다 — 흰 글자 층(aria-hidden 복제)은 이름에 들어가지 않아야 한다
  const radios = within(group).getAllByRole('radio')
  const names = ['All', 'Asia', 'Europe', 'America', 'Oceania']
  expect(radios).toHaveLength(names.length)
  names.forEach((name, i) => {
    expect(within(group).getByRole('radio', { name })).toBe(radios[i])
  })
  expect(screen.getByRole('radio', { name: 'All' })).toBeChecked()
  const years = within(screen.getByRole('group', { name: 'Year range' })).getAllByRole('button')
  expect(years.map((b) => b.textContent)).toEqual(['1000', '1300', '1700', '2000'])
  expect(black()).toEqual(['1000', '1300', '1700', '2000'])
})

test('기본값이면 카드 전부를 데이터 순서대로, 결과 수를 상태로 알린다', () => {
  const { titles } = setup()
  expect(titles()).toEqual(PLACES.map((p) => p.title))
  expect(screen.getByRole('status')).toHaveTextContent(`${PLACES.length} places`)
})

test('카드: 제목 h3·연도·본문·이미지 alt 와 lazy 로딩', () => {
  const { list } = setup()
  const pisa = PLACES[0]
  const card = within(list()!).getAllByRole('listitem')[0]
  expect(within(card).getByRole('heading', { level: 3 })).toHaveTextContent(pisa.title)
  expect(within(card).getByText(String(pisa.year))).toBeInTheDocument()
  expect(within(card).getByText(pisa.body)).toBeInTheDocument()
  const img = within(card).getByRole('img', { name: pisa.image.alt })
  expect(img).toHaveAttribute('src', pisa.image.small)
  expect(img).toHaveAttribute('loading', 'lazy')
})

test('카드 목록은 키보드로 스크롤할 수 있게 포커스를 받는다', () => {
  const { list } = setup()
  expect(list()).toHaveAttribute('tabindex', '0')
})

test('대륙 탭을 누르면 걸러지고 URL 에 pushState 로 남는다', async () => {
  const { user, titles } = setup()
  const before = window.history.length
  await user.click(screen.getByRole('radio', { name: 'Asia' }))
  expect(titles()).toEqual([
    'Cambodia, Angkor Wat',
    'China, Forbidden City',
    'Japan, Himeji Castle',
    'India, Taj Mahal',
  ])
  expect(window.location.search).toBe('?continent=asia')
  expect(window.history.length).toBe(before + 1)
  expect(screen.getByRole('status')).toHaveTextContent('4 places')

  await user.click(screen.getByRole('radio', { name: 'All' }))
  expect(window.location.search).toBe('')
})

test('연도 — 두 지점을 차례로 누르면 그 사이로 걸러지고 URL 에 pushState 로 남는다', async () => {
  const { user, point, black, titles } = setup()
  const before = window.history.length
  await user.click(point(1000))
  // 첫 누름은 시작점만 — 카드·URL 은 그대로, 안내만
  expect(black()).toEqual(['1000'])
  expect(titles()).toHaveLength(PLACES.length)
  expect(screen.getByText('From 1000. Choose the end year.')).toBeInTheDocument()
  expect(window.location.search).toBe('')

  await user.click(point(1300))
  expect(black()).toEqual(['1000', '1300'])
  expect(titles()).toEqual(['Italy, Pisa', 'Cambodia, Angkor Wat'])
  expect(window.location.search).toBe('?to=1300')
  expect(window.history.length).toBe(before + 1)

  await user.click(point(1000))
  await user.click(point(1700))
  expect(black()).toEqual(['1000', '1300', '1700'])
  expect(titles()).toEqual(PLACES.filter((p) => p.year <= 1700).map((p) => p.title))
  expect(window.location.search).toBe('?to=1700')
})

test('연도 — 거꾸로 눌러도 범위, 같은 지점을 다시 누르거나 Esc 면 취소', async () => {
  const { user, point, black, titles } = setup()
  await user.click(point(1700))
  await user.click(point(1300))
  expect(black()).toEqual(['1300', '1700'])
  expect(window.location.search).toBe('?from=1300&to=1700')
  const range = titles()

  await user.click(point(2000))
  await user.click(point(2000))
  expect(black()).toEqual(['1300', '1700'])
  expect(titles()).toEqual(range)

  await user.click(point(1000))
  await user.keyboard('{Escape}')
  expect(black()).toEqual(['1300', '1700'])
  expect(window.location.search).toBe('?from=1300&to=1700')
  expect(screen.queryByText(/Choose the end year/)).toBeNull()
})

test('연도 — 시작점 대기 중 Esc 는 포커스가 지점 밖에 있어도 취소한다(Safari 는 클릭에 포커스를 안 줌)', async () => {
  const { user, point, black } = setup()
  await user.click(point(1700))
  act(() => point(1700).blur())
  expect(document.activeElement).toBe(document.body)
  await user.keyboard('{Escape}')
  expect(black()).toEqual(['1000', '1300', '1700', '2000'])
  expect(screen.queryByText(/Choose the end year/)).toBeNull()
})

test('연도 — 스크린리더: 눌림은 범위의 끝점만, 고르고·적용하고·취소할 때 안내한다', async () => {
  const { user, point, black } = setup()
  const group = () => screen.getByRole('group', { name: 'Year range' })
  const pressedNames = () =>
    within(group())
      .getAllByRole('button', { pressed: true })
      .map((b) => b.textContent)
  // 기본 1000~2000 — 사이 지점은 검정이지만 눌림은 끝점 둘
  expect(pressedNames()).toEqual(['1000', '2000'])
  expect(black()).toEqual(['1000', '1300', '1700', '2000'])

  await user.click(point(1700))
  expect(pressedNames()).toEqual(['1700'])
  expect(within(group()).getByText('From 1700. Choose the end year.')).toBeInTheDocument()

  await user.click(point(1300))
  expect(pressedNames()).toEqual(['1300', '1700'])
  expect(within(group()).getByText('Showing 1300 to 1700.')).toBeInTheDocument()

  await user.click(point(1000))
  await user.keyboard('{Escape}')
  expect(pressedNames()).toEqual(['1300', '1700'])
  expect(within(group()).getByText('Cancelled.')).toBeInTheDocument()

  // 범위가 다른 길(뒤로 가기·Reset)로 바뀌면 낡은 안내는 남지 않는다
  await user.click(point(1000))
  await user.click(point(2000))
  expect(within(group()).getByText('Showing 1000 to 2000.')).toBeInTheDocument()
  act(() => {
    goTo('/?to=1300')
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  expect(pressedNames()).toEqual(['1000', '1300'])
  expect(within(group()).queryByText(/Showing|Cancelled/)).toBeNull()
})

test('연도 — 시작점 대기는 바깥을 누르거나, 포커스가 나가거나, 뒤로 가기면 풀린다', async () => {
  const { user, point, black, titles, list } = setup()
  // 바깥 누름(대륙 탭) — 지점 표시가 실제 범위와 어긋나지 않는다
  await user.click(point(1300))
  await user.click(screen.getByRole('radio', { name: 'Asia' }))
  expect(black()).toEqual(['1000', '1300', '1700', '2000'])
  expect(titles()).toHaveLength(4)

  // 포커스가 지점 밖으로(Tab 등)
  await user.click(point(1300))
  act(() => list()!.focus())
  expect(black()).toEqual(['1000', '1300', '1700', '2000'])

  // 뒤로 가기
  await user.click(point(1700))
  act(() => {
    goTo('/?continent=asia&to=1300')
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  expect(black()).toEqual(['1000', '1300'])
  expect(screen.queryByText(/Choose the end year/)).toBeNull()
})

test('URL 초기값을 읽어 반영하고, 잘못된 값은 보정해 URL 도 바로잡는다(다른 쿼리·해시는 유지)', () => {
  goTo('/?continent=AMERICA&from=1690&to=9999&utm=x#places')
  const { titles, black } = setup()
  expect(screen.getByRole('radio', { name: 'America' })).toBeChecked()
  // from 1690 은 아래 지점 1300 으로 감싼다
  expect(black()).toEqual(['1300', '1700', '2000'])
  expect(titles()).toEqual(['US, Fallingwater', 'Peru, Machu Picchu', 'US, Empire State Building'])
  expect(window.location.search).toBe('?utm=x&continent=america&from=1300')
  expect(window.location.hash).toBe('#places')
})

test('뒤로/앞으로 가기(popstate)면 URL 을 다시 읽는다', async () => {
  const { user, titles } = setup()
  await user.click(screen.getByRole('radio', { name: 'Oceania' }))
  expect(titles()).toHaveLength(2)

  act(() => {
    goTo('/?continent=asia')
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  expect(screen.getByRole('radio', { name: 'Asia' })).toBeChecked()
  expect(titles()).toHaveLength(4)
})

test('결과가 없으면 안내와 Reset filters, 누르면 기본값으로 돌아간다', async () => {
  goTo('/?continent=oceania&to=1700')
  const { user, list, titles } = setup()
  expect(list()).toBeNull()
  expect(screen.getByText('No places match these filters.')).toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('0 places')

  await user.click(screen.getByRole('button', { name: 'Reset filters' }))
  expect(titles()).toHaveLength(PLACES.length)
  // 버튼이 사라져도 포커스가 body 로 떨어지지 않고 돌아온 목록으로 간다
  expect(list()).toHaveFocus()
  expect(screen.getByRole('radio', { name: 'All' })).toBeChecked()
  expect(window.location.search).toBe('')
})

test('결과가 1개면 단수로 알린다', () => {
  goTo('/?continent=europe&to=1200')
  setup()
  expect(screen.getByRole('status')).toHaveTextContent(/^1 place$/)
})

test('필터가 기본값이면 다른 쿼리를 한 글자도 바꾸지 않는다', () => {
  goTo('/?flag&q=a%20b#x')
  setup()
  expect(window.location.search).toBe('?flag&q=a%20b')
  expect(window.location.hash).toBe('#x')
})

// ── 6단계: 카드를 누르면 상세 다이얼로그·레일 드래그 ──────────────────────────────

const cardOf = (title: string) =>
  screen.getByRole('heading', { level: 3, name: title }).closest('li') as HTMLElement
/** 카드 전체를 덮는 열기 버튼(제목) — 이름은 장소 제목 */
const openButton = (title: string) => within(cardOf(title)).getByRole('button', { name: title })

test('모든 카드에 열기 버튼(제목)이 하나씩 있고 Read more 는 없다', () => {
  setup()
  for (const place of PLACES) {
    const button = openButton(place.title)
    expect(button).toHaveAttribute('aria-haspopup', 'dialog')
    expect(button.closest('h3')).not.toBeNull()
  }
  expect(screen.queryByRole('button', { name: /Read more/ })).toBeNull()
})

test('카드를 누르면 상세 다이얼로그(제목·연도·전체 본문·원본 이미지), 닫으면 그 카드로 포커스가 돌아온다', async () => {
  const { user } = setup()
  const pisa = PLACES[0]
  const button = openButton(pisa.title)
  await user.click(button)

  const dialog = screen.getByRole('dialog', { name: pisa.title })
  expect(dialog).toHaveAttribute('open')
  expect(within(dialog).getByText(String(pisa.year))).toBeInTheDocument()
  expect(within(dialog).getByText(pisa.body)).toBeInTheDocument()
  expect(within(dialog).getByRole('img', { name: pisa.image.alt })).toHaveAttribute(
    'src',
    pisa.image.full,
  )
  // 과제 제공 이미지는 출처 표기 없음
  expect(within(dialog).queryByText(/Wikimedia Commons/)).toBeNull()

  await user.click(within(dialog).getByRole('button', { name: 'Close' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(button).toHaveFocus()
})

test('Commons 이미지 상세에는 작가·라이선스·원본 링크를 표기한다', async () => {
  const { user } = setup()
  const angkor = PLACES.find((p) => p.id === 'angkor-wat')!
  await user.click(openButton(angkor.title))
  const dialog = screen.getByRole('dialog', { name: angkor.title })
  expect(within(dialog).getByRole('link', { name: angkor.credit!.author })).toHaveAttribute(
    'href',
    angkor.credit!.source,
  )
  expect(within(dialog).getByRole('link', { name: angkor.credit!.license })).toHaveAttribute(
    'href',
    angkor.credit!.licenseUrl,
  )
  expect(dialog).toHaveTextContent(/via Wikimedia Commons/)
})

test('다이얼로그 바깥(배경)을 누르면 닫히고, 안쪽을 누르면 닫히지 않는다', async () => {
  const { user } = setup()
  await user.click(openButton('Italy, Pisa'))
  const dialog = screen.getByRole('dialog')
  await user.click(within(dialog).getByText(PLACES[0].body))
  expect(screen.getByRole('dialog')).toBeInTheDocument()
  // 모달의 ::backdrop 클릭은 target 이 dialog 자신으로 온다
  await user.click(dialog)
  expect(screen.queryByRole('dialog')).toBeNull()
})

function drag(target: Element, dx: number) {
  fireEvent.pointerDown(target, { pointerType: 'mouse', button: 0, pointerId: 1, clientX: 500 })
  fireEvent.pointerMove(target, {
    pointerType: 'mouse',
    pointerId: 1,
    buttons: 1,
    clientX: 500 + dx,
  })
  fireEvent.pointerUp(target, { pointerType: 'mouse', pointerId: 1, clientX: 500 + dx })
  fireEvent.click(target)
}

test('레일을 마우스로 끌고 놓은 뒤의 click 은 무시한다(드래그 ≠ 클릭)', () => {
  setup()
  const button = openButton('Italy, Pisa')
  drag(button, -40)
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('임계값보다 작게 움직인 클릭은 그대로 클릭이다', () => {
  setup()
  const button = openButton('Italy, Pisa')
  drag(button, 3)
  expect(screen.getByRole('dialog')).toBeInTheDocument()
})

test('드래그 뒤 click 이 오지 않았어도 다음 클릭은 먹지 않는다', () => {
  const { list } = setup()
  const button = openButton('Italy, Pisa')
  fireEvent.pointerDown(list()!, { pointerType: 'mouse', button: 0, pointerId: 1, clientX: 500 })
  fireEvent.pointerMove(list()!, { pointerType: 'mouse', pointerId: 1, buttons: 1, clientX: 400 })
  fireEvent.pointerUp(list()!, { pointerType: 'mouse', pointerId: 1, clientX: 400 })
  drag(button, 0)
  expect(screen.getByRole('dialog')).toBeInTheDocument()
})

test('다이얼로그가 열린 동안 뒤 페이지 스크롤을 잠그고, 닫으면 원래 값으로 되돌린다', async () => {
  const html = document.documentElement
  html.style.overflow = 'clip'
  const { user } = setup()
  await user.click(openButton('Italy, Pisa'))
  expect(html.style.overflow).toBe('hidden')
  await user.click(screen.getByRole('button', { name: 'Close' }))
  expect(html.style.overflow).toBe('clip')
  expect(html.style.paddingRight).toBe('')
  html.style.overflow = ''
})

test('버튼을 뗀 채(레일 밖에서 놓아 pointerup 을 못 받은 뒤) 움직이면 끌기가 아니다', () => {
  const { list } = setup()
  const button = openButton('Italy, Pisa')
  fireEvent.pointerDown(list()!, { pointerType: 'mouse', button: 0, pointerId: 1, clientX: 500 })
  // pointerup 은 레일 밖에서 일어나 오지 않음 → 버튼 없이 hover
  fireEvent.pointerMove(list()!, { pointerType: 'mouse', pointerId: 1, buttons: 0, clientX: 300 })
  expect(list()).not.toHaveAttribute('data-dragging')
  fireEvent.pointerUp(list()!, { pointerType: 'mouse', pointerId: 1, clientX: 300 })
  fireEvent.click(button)
  expect(screen.getByRole('dialog')).toBeInTheDocument()
})

test('다이얼로그 안에서 누르고 배경에서 뗀 click(글 선택 등)으로는 닫히지 않는다', async () => {
  const { user } = setup()
  await user.click(openButton('Italy, Pisa'))
  const dialog = screen.getByRole('dialog')
  fireEvent.pointerDown(within(dialog).getByText(PLACES[0].body))
  // 누름·뗌 대상이 다르면 click 은 공통 조상(dialog)으로 간다
  fireEvent.click(dialog)
  expect(screen.getByRole('dialog')).toBeInTheDocument()
})

test('연 카드가 열린 동안 사라졌으면(뒤로 가기로 필터 변경) 닫을 때 목록으로 포커스', async () => {
  const { user, list } = setup()
  await user.click(openButton('Italy, Pisa'))
  act(() => {
    goTo('/?continent=asia')
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  await user.click(screen.getByRole('button', { name: 'Close' }))
  expect(list()).toHaveFocus()
})
