import { describe, expect, test, vi } from 'vitest'
import {
  BACKGROUND_STORAGE_KEY,
  backgroundSrcSet,
  createBackgroundLoader,
  readStoredBackground,
  type Background,
} from './background'

const UNSPLASH_RESPONSE = {
  id: 'abc123',
  color: '#264040',
  urls: { raw: 'https://images.unsplash.com/photo-1?ixid=xyz&ixlib=rb-4.1.0' },
  links: {
    html: 'https://unsplash.com/photos/abc123',
    download_location: 'https://api.unsplash.com/photos/abc123/download?ixid=xyz',
  },
  user: { name: 'Jane Doe', links: { html: 'https://unsplash.com/@jane' } },
}

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    data,
  }
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('createBackgroundLoader', () => {
  test('저장된 배경이 있으면 요청하지 않고 그대로 쓴다 (새로고침·재방문 고정)', async () => {
    const stored: Background = { source: 'picsum', id: 'seed-42' }
    const storage = memoryStorage({ [BACKGROUND_STORAGE_KEY]: JSON.stringify(stored) })
    const fetchFn = vi.fn()
    const load = createBackgroundLoader({ fetch: fetchFn, storage, accessKey: 'key' })
    await expect(load()).resolves.toEqual(stored)
    expect(fetchFn).not.toHaveBeenCalled()
  })

  test('처음이면 Unsplash 랜덤 사진을 받아 저장하고 download 트래킹을 보낸다', async () => {
    const storage = memoryStorage()
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(UNSPLASH_RESPONSE))
      .mockResolvedValueOnce(jsonResponse({ url: 'x' }))
    const load = createBackgroundLoader({ fetch: fetchFn, storage, accessKey: 'my-key' })

    const bg = await load()

    expect(bg).toEqual({
      source: 'unsplash',
      id: 'abc123',
      raw: UNSPLASH_RESPONSE.urls.raw,
      color: '#264040',
      author: { name: 'Jane Doe', url: 'https://unsplash.com/@jane' },
      photoUrl: 'https://unsplash.com/photos/abc123',
    })
    const [url, init] = fetchFn.mock.calls[0]
    expect(String(url)).toMatch(/^https:\/\/api\.unsplash\.com\/photos\/random\?/)
    expect(new Headers(init?.headers).get('Authorization')).toBe('Client-ID my-key')
    expect(String(fetchFn.mock.calls[1][0])).toBe(UNSPLASH_RESPONSE.links.download_location)
    expect(JSON.parse(storage.data.get(BACKGROUND_STORAGE_KEY)!)).toEqual(bg)
  })

  test('Unsplash 가 실패하면 브라우저별 무작위 seed 의 Picsum 으로 대신하고 저장한다', async () => {
    const storage = memoryStorage()
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({}, 403))
    const load = createBackgroundLoader({
      fetch: fetchFn,
      storage,
      accessKey: 'key',
      random: () => 0.5,
    })
    const bg = await load()
    expect(bg.source).toBe('picsum')
    expect(bg.id).toMatch(/^[a-z0-9]+$/)
    expect(JSON.parse(storage.data.get(BACKGROUND_STORAGE_KEY)!)).toEqual(bg)
  })

  test('네트워크 오류도 Picsum 으로 대신한다', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('offline'))
    const load = createBackgroundLoader({
      fetch: fetchFn,
      storage: memoryStorage(),
      accessKey: 'k',
    })
    await expect(load()).resolves.toMatchObject({ source: 'picsum' })
  })

  test('키가 없으면 요청 없이 Picsum 을 쓴다', async () => {
    const fetchFn = vi.fn<typeof fetch>()
    const load = createBackgroundLoader({ fetch: fetchFn, storage: memoryStorage(), accessKey: '' })
    await expect(load()).resolves.toMatchObject({ source: 'picsum' })
    expect(fetchFn).not.toHaveBeenCalled()
  })

  test('동시에 여러 번 불러도 요청은 한 번 (StrictMode 이중 effect 대비)', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(UNSPLASH_RESPONSE))
      .mockResolvedValue(jsonResponse({}))
    const load = createBackgroundLoader({
      fetch: fetchFn,
      storage: memoryStorage(),
      accessKey: 'k',
    })
    const [a, b] = await Promise.all([load(), load()])
    expect(a).toBe(b)
    const randomCalls = fetchFn.mock.calls.filter(([u]) => String(u).includes('/photos/random'))
    expect(randomCalls).toHaveLength(1)
  })

  test('download 트래킹 실패는 배경 결과에 영향을 주지 않는다', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(UNSPLASH_RESPONSE))
      .mockRejectedValueOnce(new TypeError('blocked'))
    const load = createBackgroundLoader({
      fetch: fetchFn,
      storage: memoryStorage(),
      accessKey: 'k',
    })
    await expect(load()).resolves.toMatchObject({ source: 'unsplash', id: 'abc123' })
  })
})

describe('readStoredBackground', () => {
  test('깨진 값·모양이 다른 값은 무시한다', () => {
    expect(readStoredBackground(memoryStorage({ [BACKGROUND_STORAGE_KEY]: '{oops' }))).toBeNull()
    expect(
      readStoredBackground(
        memoryStorage({ [BACKGROUND_STORAGE_KEY]: JSON.stringify({ source: 'other', id: 1 }) }),
      ),
    ).toBeNull()
    expect(
      readStoredBackground(
        memoryStorage({
          [BACKGROUND_STORAGE_KEY]: JSON.stringify({ source: 'unsplash', id: 'a' }),
        }),
      ),
    ).toBeNull()
  })

  test('저장소 접근이 막혀도(사생활 보호 모드) 던지지 않는다', () => {
    const storage = {
      getItem: () => {
        throw new DOMException('denied', 'SecurityError')
      },
      setItem: () => {},
    }
    expect(readStoredBackground(storage)).toBeNull()
  })
})

describe('backgroundSrcSet', () => {
  test('Unsplash 는 raw URL 에 크기·포맷 파라미터를 붙인다 (핫링크)', () => {
    const set = backgroundSrcSet({
      source: 'unsplash',
      id: 'a',
      raw: 'https://images.unsplash.com/photo-1?ixid=xyz',
      color: '#000',
      author: { name: 'n', url: 'u' },
      photoUrl: 'p',
    })
    expect(set.src).toContain('ixid=xyz')
    expect(set.src).toMatch(/[?&]w=1920(&|$)/)
    expect(set.srcSet.split(', ')).toHaveLength(3)
  })

  test('Picsum 은 seed 경로로 같은 사진을 고정한다', () => {
    const set = backgroundSrcSet({ source: 'picsum', id: 'k3j2' })
    expect(set.src).toMatch(/^https:\/\/picsum\.photos\/seed\/k3j2\/1920\/\d+$/)
  })
})
