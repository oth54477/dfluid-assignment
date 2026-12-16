import { useEffect, useRef } from 'react'
import layout from '../../styles/layout.module.css'
import { DEFAULT_FILTERS, filterPlaces } from '../../lib/placeFilters'
import { useUrlFilters } from '../../lib/useUrlFilters'
import { ContinentTabs } from './ContinentTabs'
import { PlaceCard } from './PlaceCard'
import { PLACES } from './places'
import styles from './PlacesSection.module.css'
import { YearRangeSlider } from './YearRangeSlider'

export function PlacesSection() {
  const [filters, setFilters] = useUrlFilters()
  const places = filterPlaces(PLACES, filters)
  const listRef = useRef<HTMLUListElement>(null)
  const focusListAfterReset = useRef(false)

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
                <PlaceCard place={place} />
              </li>
            ))}
          </ul>
        ) : (
          <div className={styles.empty}>
            <p className={styles.emptyText}>No places match these filters.</p>
            <button type="button" className={styles.reset} onClick={reset}>
              Reset filters
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
