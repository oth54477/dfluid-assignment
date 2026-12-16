import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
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
  const from = () => screen.getByRole('slider', { name: 'From year' })
  const to = () => screen.getByRole('slider', { name: 'To year' })
  return { user, list, titles, from, to, ...utils }
}

test('섹션 구조: #places, 제목 h2, 대륙 라디오 5개(All 선택), 연도 핸들 2개', () => {
  setup()
  const section = screen.getByRole('region', { name: 'Duis tincidunt ut ligula vitae mollis.' })
  expect(section).toHaveAttribute('id', 'places')
  const group = screen.getByRole('group', { name: 'Continent' })
  const radios = within(group).getAllByRole('radio')
  expect(radios.map((r) => r.closest('label')?.textContent)).toEqual([
    'All',
    'Asia',
    'Europe',
    'America',
    'Oceania',
  ])
  expect(screen.getByRole('radio', { name: 'All' })).toBeChecked()
  expect(screen.getByRole('group', { name: 'Year' })).toBeInTheDocument()
  expect(screen.getByRole('slider', { name: 'From year' })).toHaveAttribute('aria-valuenow', '1000')
  expect(screen.getByRole('slider', { name: 'To year' })).toHaveAttribute('aria-valuenow', '2000')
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

test('연도 핸들을 키보드로 옮기면 범위로 걸러지고 URL 은 replaceState 로 바뀐다', async () => {
  const { user, from, to, titles } = setup()
  const before = window.history.length
  act(() => from().focus())
  await user.keyboard('{ArrowRight}')
  expect(from()).toHaveAttribute('aria-valuenow', '1001')
  expect(from()).toHaveTextContent('1001')
  expect(window.location.search).toBe('?from=1001')

  // PageDown 은 큰 걸음(Radix 10단계) — 2000 → 1950, Sydney Opera House(1959) 가 빠진다
  act(() => to().focus())
  await user.keyboard('{PageDown}{PageDown}{PageDown}{PageDown}{PageDown}')
  expect(to()).toHaveAttribute('aria-valuenow', '1950')
  expect(to()).toHaveTextContent('1950')
  expect(window.location.search).toBe('?from=1001&to=1950')
  expect(titles()).not.toContain('Australia, Sydney Opera House')
  expect(titles()).toHaveLength(PLACES.length - 1)
  expect(window.history.length).toBe(before)
})

test('URL 초기값을 읽어 반영하고, 잘못된 값은 보정해 URL 도 바로잡는다(다른 쿼리·해시는 유지)', () => {
  goTo('/?continent=AMERICA&from=1900&to=9999&utm=x#places')
  const { titles, from, to } = setup()
  expect(screen.getByRole('radio', { name: 'America' })).toBeChecked()
  expect(from()).toHaveAttribute('aria-valuenow', '1900')
  expect(to()).toHaveAttribute('aria-valuenow', '2000')
  expect(titles()).toEqual(['US, Fallingwater', 'US, Empire State Building'])
  expect(window.location.search).toBe('?utm=x&continent=america&from=1900')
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
  goTo('/?continent=oceania&to=1800')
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

// ── 6단계: Read more 다이얼로그·레일 드래그 ──────────────────────────────
// jsdom 은 레이아웃이 없어 scrollHeight·clientHeight 가 0 — 본문 길이로 "잘림" 을 흉내 낸다.
// 실제 잘림 여부(1680px 폰트 적용 후)는 Playwright 실측으로 확인한다.
function mockClamp(limit = 300) {
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(100)
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return (this.textContent?.length ?? 0) > limit ? 200 : 100
  })
}

afterEach(() => vi.restoreAllMocks())

const cardOf = (title: string) =>
  screen.getByRole('heading', { level: 3, name: title }).closest('li') as HTMLElement

test('본문이 실제로 잘린 카드에만 Read more 가 보인다', () => {
  mockClamp()
  setup()
  const pisa = cardOf('Italy, Pisa')
  const basil = cardOf("Russia, Saint Basil's Cathedral")
  expect(within(pisa).getByRole('button', { name: 'Read more about Italy, Pisa' })).toBeVisible()
  expect(within(basil).queryByRole('button', { name: /Read more/ })).toBeNull()
})

test('Read more → 상세 다이얼로그(제목·연도·전체 본문·원본 이미지), 닫으면 버튼으로 포커스가 돌아온다', async () => {
  mockClamp()
  const { user } = setup()
  const pisa = PLACES[0]
  const button = within(cardOf(pisa.title)).getByRole('button', { name: /Read more/ })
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
  mockClamp()
  const { user } = setup()
  const angkor = PLACES.find((p) => p.id === 'angkor-wat')!
  await user.click(within(cardOf(angkor.title)).getByRole('button', { name: /Read more/ }))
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
  mockClamp()
  const { user } = setup()
  await user.click(within(cardOf('Italy, Pisa')).getByRole('button', { name: /Read more/ }))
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
  mockClamp()
  setup()
  const button = within(cardOf('Italy, Pisa')).getByRole('button', { name: /Read more/ })
  drag(button, -40)
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('임계값보다 작게 움직인 클릭은 그대로 클릭이다', () => {
  mockClamp()
  setup()
  const button = within(cardOf('Italy, Pisa')).getByRole('button', { name: /Read more/ })
  drag(button, 3)
  expect(screen.getByRole('dialog')).toBeInTheDocument()
})

test('드래그 뒤 click 이 오지 않았어도 다음 클릭은 먹지 않는다', () => {
  mockClamp()
  const { list } = setup()
  const button = within(cardOf('Italy, Pisa')).getByRole('button', { name: /Read more/ })
  fireEvent.pointerDown(list()!, { pointerType: 'mouse', button: 0, pointerId: 1, clientX: 500 })
  fireEvent.pointerMove(list()!, { pointerType: 'mouse', pointerId: 1, buttons: 1, clientX: 400 })
  fireEvent.pointerUp(list()!, { pointerType: 'mouse', pointerId: 1, clientX: 400 })
  drag(button, 0)
  expect(screen.getByRole('dialog')).toBeInTheDocument()
})

test('다이얼로그가 열린 동안 뒤 페이지 스크롤을 잠그고, 닫으면 원래 값으로 되돌린다', async () => {
  mockClamp()
  const html = document.documentElement
  html.style.overflow = 'clip'
  const { user } = setup()
  await user.click(within(cardOf('Italy, Pisa')).getByRole('button', { name: /Read more/ }))
  expect(html.style.overflow).toBe('hidden')
  await user.click(screen.getByRole('button', { name: 'Close' }))
  expect(html.style.overflow).toBe('clip')
  expect(html.style.paddingRight).toBe('')
  html.style.overflow = ''
})

test('버튼을 뗀 채(레일 밖에서 놓아 pointerup 을 못 받은 뒤) 움직이면 끌기가 아니다', () => {
  mockClamp()
  const { list } = setup()
  const button = within(cardOf('Italy, Pisa')).getByRole('button', { name: /Read more/ })
  fireEvent.pointerDown(list()!, { pointerType: 'mouse', button: 0, pointerId: 1, clientX: 500 })
  // pointerup 은 레일 밖에서 일어나 오지 않음 → 버튼 없이 hover
  fireEvent.pointerMove(list()!, { pointerType: 'mouse', pointerId: 1, buttons: 0, clientX: 300 })
  expect(list()).not.toHaveAttribute('data-dragging')
  fireEvent.pointerUp(list()!, { pointerType: 'mouse', pointerId: 1, clientX: 300 })
  fireEvent.click(button)
  expect(screen.getByRole('dialog')).toBeInTheDocument()
})

test('다이얼로그 안에서 누르고 배경에서 뗀 click(글 선택 등)으로는 닫히지 않는다', async () => {
  mockClamp()
  const { user } = setup()
  await user.click(within(cardOf('Italy, Pisa')).getByRole('button', { name: /Read more/ }))
  const dialog = screen.getByRole('dialog')
  fireEvent.pointerDown(within(dialog).getByText(PLACES[0].body))
  // 누름·뗌 대상이 다르면 click 은 공통 조상(dialog)으로 간다
  fireEvent.click(dialog)
  expect(screen.getByRole('dialog')).toBeInTheDocument()
})

test('연 카드가 열린 동안 사라졌으면(뒤로 가기로 필터 변경) 닫을 때 목록으로 포커스', async () => {
  mockClamp()
  const { user, list } = setup()
  await user.click(within(cardOf('Italy, Pisa')).getByRole('button', { name: /Read more/ }))
  act(() => {
    goTo('/?continent=asia')
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  await user.click(screen.getByRole('button', { name: 'Close' }))
  expect(list()).toHaveFocus()
})
