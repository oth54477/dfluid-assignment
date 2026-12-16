/**
 * 섹션 2 배경 — 브라우저마다 무작위 사진 하나를 골라 localStorage 에 고정한다.
 * 1순위 Unsplash `/photos/random`(가이드: 핫링크·download 트래킹·작가 표기),
 * 키가 없거나 실패하면 Picsum 을 브라우저별 무작위 seed 로 고정해 대신한다.
 */

export const BACKGROUND_STORAGE_KEY = 'dfluid:background:v1'

export type Background =
  | {
      source: 'unsplash'
      id: string
      /** images.unsplash.com raw URL (ixid 포함) — 크기 파라미터만 덧붙여 핫링크 */
      raw: string
      /** 사진 대표색 — 이미지가 뜨기 전 배경색 */
      color: string
      author: { name: string; url: string }
      photoUrl: string
    }
  | { source: 'picsum'; id: string }

type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>

interface LoaderDeps {
  fetch: typeof fetch
  storage: KeyValueStorage | null
  accessKey: string | undefined
  random?: () => number
}

const UNSPLASH_RANDOM_URL =
  'https://api.unsplash.com/photos/random?orientation=landscape&content_filter=high'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isBackground(value: unknown): value is Background {
  if (!isRecord(value) || typeof value.id !== 'string') return false
  if (value.source === 'picsum') return true
  return (
    value.source === 'unsplash' &&
    typeof value.raw === 'string' &&
    typeof value.color === 'string' &&
    typeof value.photoUrl === 'string' &&
    isRecord(value.author) &&
    typeof value.author.name === 'string' &&
    typeof value.author.url === 'string'
  )
}

export function readStoredBackground(storage: KeyValueStorage | null): Background | null {
  try {
    const raw = storage?.getItem(BACKGROUND_STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    return isBackground(parsed) ? parsed : null
  } catch {
    return null
  }
}

function store(storage: KeyValueStorage | null, background: Background) {
  try {
    storage?.setItem(BACKGROUND_STORAGE_KEY, JSON.stringify(background))
  } catch {
    // 저장이 막힌 브라우저에선 이번 방문만 이 사진을 쓴다
  }
}

async function fetchUnsplash(deps: LoaderDeps): Promise<Background> {
  const headers = { 'Accept-Version': 'v1', Authorization: `Client-ID ${deps.accessKey}` }
  const res = await deps.fetch(UNSPLASH_RANDOM_URL, { headers })
  if (!res.ok) throw new Error(`Unsplash ${res.status}`)
  const photo: unknown = await res.json()
  if (
    !isRecord(photo) ||
    !isRecord(photo.urls) ||
    !isRecord(photo.links) ||
    !isRecord(photo.user) ||
    !isRecord(photo.user.links)
  ) {
    throw new Error('Unsplash 응답 형식이 다름')
  }
  const background = {
    source: 'unsplash',
    id: photo.id,
    raw: photo.urls.raw,
    color: photo.color ?? '#1a1a1a',
    author: { name: photo.user.name, url: photo.user.links.html },
    photoUrl: photo.links.html,
  }
  if (!isBackground(background)) throw new Error('Unsplash 응답 형식이 다름')

  // 가이드: 사진을 "쓸" 때 download_location 을 한 번 호출. 결과는 화면과 무관하므로 기다리지 않는다.
  if (typeof photo.links.download_location === 'string') {
    deps.fetch(photo.links.download_location, { headers }).catch(() => {})
  }
  return background
}

function picsum(random: () => number): Background {
  return { source: 'picsum', id: Math.floor(random() * 36 ** 6).toString(36) }
}

/** 같은 로더를 여러 번 불러도 요청은 한 번 — React StrictMode 의 이중 effect 로 API 한도를 쓰지 않게. */
export function createBackgroundLoader(deps: LoaderDeps) {
  let pending: Promise<Background> | null = null

  return function loadBackground(): Promise<Background> {
    pending ??= (async () => {
      const stored = readStoredBackground(deps.storage)
      if (stored) return stored

      let background: Background
      try {
        if (!deps.accessKey) throw new Error('Unsplash 키 없음')
        background = await fetchUnsplash(deps)
      } catch {
        background = picsum(deps.random ?? Math.random)
      }
      store(deps.storage, background)
      return background
    })()
    return pending
  }
}

function safeLocalStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export const loadBackground = createBackgroundLoader({
  fetch: (...args) => fetch(...args),
  storage: safeLocalStorage(),
  accessKey: import.meta.env.VITE_UNSPLASH_ACCESS_KEY,
})

export function storedBackground(): Background | null {
  return readStoredBackground(safeLocalStorage())
}

const WIDTHS = [1280, 1920, 2560] as const
/** 섹션 비율 1680×740 */
const heightFor = (width: number) => Math.round((width * 740) / 1680)

function sizedUrl(background: Background, width: number): string {
  if (background.source === 'picsum') {
    return `https://picsum.photos/seed/${background.id}/${width}/${heightFor(width)}`
  }
  const url = new URL(background.raw)
  url.searchParams.set('auto', 'format')
  url.searchParams.set('fit', 'crop')
  url.searchParams.set('q', '75')
  url.searchParams.set('w', String(width))
  url.searchParams.set('h', String(heightFor(width)))
  return url.toString()
}

export function backgroundSrcSet(background: Background) {
  return {
    src: sizedUrl(background, 1920),
    srcSet: WIDTHS.map((w) => `${sizedUrl(background, w)} ${w}w`).join(', '),
  }
}
