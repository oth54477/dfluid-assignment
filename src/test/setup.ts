import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'

// jsdom 에 없는 ResizeObserver — Radix Slider(useSize)가 핸들 크기를 잴 때 쓴다. 크기는 jsdom 에서 0 이라 관찰만 흉내.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub

// 시험은 실제 네트워크(Unsplash 등)에 나가지 않는다 — API 한도·불안정 방지. 필요한 시험은 fetch 를 주입한다.
beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.reject(new Error('network is disabled in tests'))),
  )
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})
