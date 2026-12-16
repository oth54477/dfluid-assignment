import { useCallback, useEffect, useRef, useState } from 'react'
import layout from '../../styles/layout.module.css'
import { DEFAULT_FILTERS, filterPlaces } from '../../lib/placeFilters'
import { useDragScroll } from '../../lib/useDragScroll'
import { useUrlFilters } from '../../lib/useUrlFilters'
import { ContinentTabs } from './ContinentTabs'
import { PlaceCard } from './PlaceCard'
import { PlaceDialog } from './PlaceDialog'
import { PLACES, type Place } from './places'
import styles from './PlacesSection.module.css'
import { YearRangeSlider } from './YearRangeSlider'

export function PlacesSection() {
  const [filters, setFilters] = useUrlFilters()
  const places = filterPlaces(PLACES, filters)
  const listRef = useRef<HTMLUListElement>(null)
  const focusListAfterReset = useRef(false)
  const resetRef = useRef<HTMLButtonElement>(null)
  const [detail, setDetail] = useState<Place | null>(null)
  const opener = useRef<HTMLButtonElement | null>(null)
  useDragScroll(listRef, places.length > 0)

  const openDetail = (place: Place, button: HTMLButtonElement) => {
    opener.current = button
    setDetail(place)
  }
  // 닫히면 연 버튼으로 포커스를 돌려준다(브라우저 복원에 기대지 않음). 열린 동안 그 버튼이 사라졌으면
  // (뒤로 가기로 필터가 바뀜·창 폭이 넓어져 더 이상 잘리지 않음) body 로 떨어지지 않게 목록·결과 없음 상자로
  const closeDetail = useCallback(() => {
    setDetail(null)
    const button = opener.current
    opener.current = null
    if (button?.isConnected) button.focus()
    else (listRef.current ?? resetRef.current)?.focus()
  }, [])

  // Reset 버튼은 결과가 돌아오면 사라진다 — 포커스가 body 로 떨어지지 않게 돌아온 목록으로 옮긴다
  useEffect(() => {
    if (!focusListAfterReset.current) return
    focusListAfterReset.current = false
    listRef.current?.focus()
  })

  const reset = () => {
    focusListAfterReset.current = true
    setFilters(DEFAULT_FILTERS, 'push')
  }

  return (
    <section id="places" className={styles.section} aria-labelledby="places-title">
      <div className={layout.container}>
        <h2 id="places-title" className={styles.title}>
          Duis tincidunt ut ligula vitae mollis.
        </h2>
        <div className={styles.filters}>
          <ContinentTabs
            value={filters.continent}
            onChange={(continent) => setFilters({ ...filters, continent }, 'push')}
          />
          <YearRangeSlider
            from={filters.from}
            to={filters.to}
            onChange={(from, to) => setFilters({ ...filters, from, to }, 'none')}
            onCommit={(from, to) => setFilters({ ...filters, from, to }, 'replace')}
          />
        </div>
        <p role="status" className="visually-hidden">
          {places.length} {places.length === 1 ? 'place' : 'places'}
        </p>
        {places.length > 0 ? (
          // 가로로 넘치는 목록 — 키보드 사용자도 스크롤할 수 있게 포커스를 받는다
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          <ul ref={listRef} className={styles.list} aria-label="Places" tabIndex={0}>
            {places.map((place) => (
              <li key={place.id} className={styles.item}>
                <PlaceCard place={place} onReadMore={openDetail} />
              </li>
            ))}
          </ul>
        ) : (
          <div className={styles.empty}>
            <p className={styles.emptyText}>No places match these filters.</p>
            <button ref={resetRef} type="button" className={styles.reset} onClick={reset}>
              Reset filters
            </button>
          </div>
        )}
      </div>
      {detail && <PlaceDialog place={detail} onClose={closeDetail} />}
    </section>
  )
}
