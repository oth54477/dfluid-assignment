import type { ContinentFilter } from '../../lib/placeFilters'
import styles from './Filters.module.css'

const OPTIONS: { value: ContinentFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'asia', label: 'Asia' },
  { value: 'europe', label: 'Europe' },
  { value: 'america', label: 'America' },
  { value: 'oceania', label: 'Oceania' },
]

interface Props {
  value: ContinentFilter
  onChange: (value: ContinentFilter) => void
}

/** 하나만 고르는 필터라 라디오 그룹 — 화살표 키 이동·선택 상태 낭독을 브라우저가 맡는다 */
export function ContinentTabs({ value, onChange }: Props) {
  return (
    <fieldset className={styles.tabs}>
      <legend className="visually-hidden">Continent</legend>
      {OPTIONS.map((option) => (
        <label key={option.value} className={styles.tab}>
          <input
            className={styles.radio}
            type="radio"
            name="continent"
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <span className={styles.tabLabel}>{option.label}</span>
        </label>
      ))}
    </fieldset>
  )
}
