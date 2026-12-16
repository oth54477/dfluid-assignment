import { act, render, screen, within } from '@testing-library/react'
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
