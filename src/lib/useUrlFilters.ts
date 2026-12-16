import { useCallback, useEffect, useState } from 'react'
import { parseFilters, serializeFilters, type Filters } from './placeFilters'

/**
 * push: 뒤로 가기로 돌아올 단위(대륙 선택·초기화). replace: 슬라이더를 놓았을 때.
 * none: 끄는 중 — 화면만 바꾸고 URL 은 건드리지 않는다(Safari·Firefox 는 history 호출이 잦으면 SecurityError 를 던진다).
 */
export type HistoryMode = 'push' | 'replace' | 'none'

function currentUrl() {
  const { pathname, search, hash } = window.location
  return `${pathname}${search}${hash}`
}

const FILTER_KEYS = ['continent', 'from', 'to']

/** 필터 키 3개만 바꾸고 다른 쿼리(utm 등)는 그대로 둔다. 필터 키가 이미 맞으면 URL 을 한 글자도 바꾸지 않는다. */
function urlFor(filters: Filters) {
  const { pathname, search, hash } = window.location
  const params = new URLSearchParams(search)
  const wanted = new URLSearchParams(serializeFilters(filters))
  const unchanged = FILTER_KEYS.every(
    (key) => params.getAll(key).join('&') === wanted.getAll(key).join('&'),
  )
  if (unchanged) return currentUrl()
  FILTER_KEYS.forEach((key) => params.delete(key))
  wanted.forEach((value, key) => params.set(key, value))
  const query = params.toString()
  return `${pathname}${query ? `?${query}` : ''}${hash}`
}

function writeUrl(filters: Filters, mode: HistoryMode) {
  if (mode === 'none') return
  const next = urlFor(filters)
  if (next === currentUrl()) return
  if (mode === 'push') window.history.pushState(window.history.state, '', next)
  else window.history.replaceState(window.history.state, '', next)
}

/** 섹션 3 필터를 URL `?continent=&from=&to=` 과 맞춘다. 잘못된 값은 보정하고 URL 도 바로잡는다. */
export function useUrlFilters() {
  const [filters, setFilters] = useState(() => parseFilters(window.location.search))

  useEffect(() => {
    // 첫 렌더에 읽은 값(보정된 값)으로 URL 을 정리 — 히스토리는 늘리지 않는다
    writeUrl(parseFilters(window.location.search), 'replace')
    const onPopState = () => setFilters(parseFilters(window.location.search))
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const update = useCallback((next: Filters, mode: HistoryMode) => {
    setFilters(next)
    writeUrl(next, mode)
  }, [])

  return [filters, update] as const
}
