import { render, screen, waitFor } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { BACKGROUND_STORAGE_KEY, type Background } from '../../lib/background'
import { BackgroundSection } from './BackgroundSection'

const UNSPLASH: Background = {
  source: 'unsplash',
  id: 'abc',
  raw: 'https://images.unsplash.com/photo-1?ixid=xyz',
  color: '#264040',
  author: { name: 'Jane Doe', url: 'https://unsplash.com/@jane' },
  photoUrl: 'https://unsplash.com/photos/abc',
}

function bgImage(container: HTMLElement) {
  return container.querySelector<HTMLImageElement>('img[data-background]')
}

test('제목(h2)·본문·보조 문구·뉴스레터 폼을 렌더한다', () => {
  render(<BackgroundSection loader={() => new Promise(() => {})} />)
  expect(
    screen.getByRole('heading', { level: 2, name: 'Sed ut perspiciatis unde omnis' }),
  ).toBeInTheDocument()
  expect(screen.getByText(/^There are many variations/)).toBeInTheDocument()
  expect(screen.getByText(/^Sed ut perspiciatis unde omnis iste natus/)).toBeInTheDocument()
  expect(screen.getByLabelText('Subscribe to our newsletter')).toBeInTheDocument()
})

test('불러오는 동안엔 사진 없이 어두운 배경만 둔다', () => {
  const { container } = render(<BackgroundSection loader={() => new Promise(() => {})} />)
  expect(bgImage(container)).toBeNull()
})

test('Unsplash 사진을 장식 이미지로 깔고 작가·Unsplash 표기를 링크로 단다', async () => {
  const { container } = render(<BackgroundSection loader={() => Promise.resolve(UNSPLASH)} />)
  await waitFor(() => expect(bgImage(container)).not.toBeNull())
  const img = bgImage(container)!
  expect(img).toHaveAttribute('alt', '')
  expect(img.getAttribute('src')).toContain('images.unsplash.com/photo-1')
  expect(img).toHaveAttribute('srcset')

  const author = screen.getByRole('link', { name: 'Jane Doe' })
  expect(author.getAttribute('href')).toMatch(
    /^https:\/\/unsplash\.com\/@jane\?utm_source=.+&utm_medium=referral$/,
  )
  const unsplash = screen.getByRole('link', { name: 'Unsplash' })
  expect(unsplash.getAttribute('href')).toMatch(/^https:\/\/unsplash\.com\/\?utm_source=/)
})

test('Picsum 대체 사진엔 Unsplash 표기를 달지 않는다', async () => {
  const { container } = render(
    <BackgroundSection loader={() => Promise.resolve({ source: 'picsum', id: 'k3' })} />,
  )
  await waitFor(() => expect(bgImage(container)).not.toBeNull())
  expect(bgImage(container)!.getAttribute('src')).toMatch(/^https:\/\/picsum\.photos\/seed\/k3\//)
  expect(screen.queryByRole('link', { name: 'Unsplash' })).not.toBeInTheDocument()
})

test('저장된 배경이 있으면 첫 렌더부터 그 사진을 쓴다 (재방문 깜빡임 없음)', () => {
  localStorage.setItem(BACKGROUND_STORAGE_KEY, JSON.stringify(UNSPLASH))
  const loader = vi.fn(() => new Promise<Background>(() => {}))
  const { container } = render(<BackgroundSection loader={loader} />)
  expect(bgImage(container)).not.toBeNull()
  expect(loader).not.toHaveBeenCalled()
})
