import { render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { ProfileSection } from './ProfileSection'
import { PROFILES } from './profiles'

afterEach(() => {
  vi.restoreAllMocks()
})

function renderedTitles() {
  return screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
}

test('섹션 제목(h1)과 프로필 카드 3장을 렌더한다', () => {
  render(<ProfileSection />)
  expect(
    screen.getByRole('heading', { level: 1, name: /snap photos and share like\s*never before/i }),
  ).toBeInTheDocument()
  const list = screen.getByRole('list')
  expect(within(list).getAllByRole('listitem')).toHaveLength(3)
  expect([...renderedTitles()].sort()).toEqual(PROFILES.map((p) => p.title).sort())
})

test('제목은 줄바꿈(<br>)을 숨겨도 단어가 붙지 않는다 — 1024 이하에서 br 을 display:none 으로 숨김', () => {
  render(<ProfileSection />)
  // textContent 는 br 을 글자로 치지 않는다 — br 앞뒤에 실제 공백이 있어야 숨겼을 때도 "like never"
  expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('like never')
})

test('카드마다 사진(alt 포함)·본문·#places 로 가는 LEARN MORE 링크가 있다', () => {
  render(<ProfileSection />)
  for (const item of screen.getAllByRole('listitem')) {
    const title = within(item).getByRole('heading', { level: 2 }).textContent
    const profile = PROFILES.find((p) => p.title === title)
    expect(profile).toBeDefined()
    expect(within(item).getByRole('img', { name: profile!.imageAlt })).toHaveAttribute(
      'width',
      '108',
    )
    expect(within(item).getByText(profile!.body)).toBeInTheDocument()
    const link = within(item).getByRole('link', { name: new RegExp(`learn more.*${title}`, 'i') })
    expect(link).toHaveAttribute('href', '#places')
  }
})

test('첫 렌더 순서가 Math.random 으로 섞인다', () => {
  // 0 만 나오면 Fisher-Yates 결과는 [2, 3, 1]
  vi.spyOn(Math, 'random').mockReturnValue(0)
  render(<ProfileSection />)
  expect(renderedTitles()).toEqual([PROFILES[1].title, PROFILES[2].title, PROFILES[0].title])
})

test('난수가 다르면 순서도 다르다 (매 방문마다 새로 섞음)', () => {
  vi.spyOn(Math, 'random').mockReturnValue(0.999)
  const { unmount } = render(<ProfileSection />)
  const first = renderedTitles()
  unmount()

  vi.spyOn(Math, 'random').mockReturnValue(0)
  render(<ProfileSection />)
  expect(renderedTitles()).not.toEqual(first)
})

test('다시 렌더해도 순서가 바뀌지 않는다', () => {
  const { rerender } = render(<ProfileSection />)
  const first = renderedTitles()
  rerender(<ProfileSection />)
  expect(renderedTitles()).toEqual(first)
})
