import { render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App'

// jsdom 엔 scrollIntoView 가 없어 시험마다 붙였다 뗀다
afterEach(() => {
  window.history.replaceState(null, '', '/')
  delete (Element.prototype as Partial<Element>).scrollIntoView
})

test('앱이 main 랜드마크를 렌더한다', () => {
  render(<App />)
  expect(screen.getByRole('main')).toBeInTheDocument()
})

test('주소에 #places 가 있으면 첫 렌더 뒤 그 섹션으로 스크롤한다 (공유 링크)', () => {
  window.history.replaceState(null, '', '/?continent=asia#places')
  const scrollIntoView = vi.fn()
  Element.prototype.scrollIntoView = scrollIntoView
  render(<App />)
  expect(scrollIntoView).toHaveBeenCalledTimes(1)
  expect(scrollIntoView.mock.contexts[0]).toBe(document.getElementById('places'))
})

test('해시가 없으면 스크롤하지 않는다', () => {
  const scrollIntoView = vi.fn()
  Element.prototype.scrollIntoView = scrollIntoView
  render(<App />)
  expect(scrollIntoView).not.toHaveBeenCalled()
})

test('해시의 퍼센트 인코딩이 깨져도(잘린 링크) 앱이 내려가지 않는다', () => {
  window.history.replaceState(null, '', '/#%E0%A4%A')
  const scrollIntoView = vi.fn()
  Element.prototype.scrollIntoView = scrollIntoView
  render(<App />)
  expect(screen.getByRole('main')).toBeInTheDocument()
  expect(scrollIntoView).not.toHaveBeenCalled()
})
