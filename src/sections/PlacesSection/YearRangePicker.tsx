import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { YEAR_POINTS } from '../../lib/placeFilters'
import styles from './Filters.module.css'

interface Props {
  from: number
  to: number
  onChange: (from: number, to: number) => void
}

/** [zeplin] 원 중심 위치 — 틀 408 안 25·141·265·383, 트랙(25→383, 358) 기준 비율 */
const POSITIONS = [0, 116 / 358, 240 / 358, 1]
const position = (year: number) =>
  POSITIONS[YEAR_POINTS.indexOf(year as (typeof YEAR_POINTS)[number])]

/**
 * 연도 범위 — 시안의 네 지점(1000·1300·1700·2000)을 차례로 두 번 눌러 고른다(12-16 사용자 결정).
 * 첫 누름은 시작점만 표시하고 카드는 그대로, 두 번째 누름에 그 사이를 범위로 건다(거꾸로 눌러도 됨).
 * 같은 지점을 다시 누르거나 Esc 면 취소. 고른 범위 안의 지점·트랙은 검정, 나머지는 회색.
 */
export function YearRangePicker({ from, to, onChange }: Props) {
  const [start, setStart] = useState<number | null>(null)
  /** 대기가 끝난 뒤 스크린리더에 남길 말(적용한 범위·취소) — 그 범위일 때만 보여 Reset 등 뒤에 낡은 말이 남지 않게 */
  const [notice, setNotice] = useState({ text: '', from, to })
  const ref = useRef<HTMLFieldSetElement>(null)

  // 대기(시작점만 고름)는 문서 어디서든 Esc, 지점 밖 누름·포커스 이동, 뒤로 가기에 푼다 —
  // 버튼 onKeyDown 만으론 클릭에 포커스를 안 주는 Safari 에서 Esc 가 안 먹고,
  // 대기 중 대륙·Reset·뒤로 가기로 범위가 바뀌면 지점 표시가 실제 범위와 어긋났다(12-16 리뷰)
  useEffect(() => {
    if (start === null) return
    const cancel = () => {
      setStart(null)
      setNotice({ text: 'Cancelled.', from, to })
    }
    const outside = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) cancel()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancel()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    window.addEventListener('popstate', cancel)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      window.removeEventListener('popstate', cancel)
    }
  }, [start, from, to])

  const press = (year: number) => {
    if (start === null) return setStart(year)
    setStart(null)
    if (year === start) return setNotice({ text: 'Cancelled.', from, to })
    const [a, b] = [Math.min(start, year), Math.max(start, year)]
    onChange(a, b)
    setNotice({ text: `Showing ${a} to ${b}.`, from: a, to: b })
  }

  /** 화면: 범위 안 지점은 검정. 스크린리더: 눌림은 범위의 끝점만(토글 하나하나가 아니라 두 끝을 고르는 것이라) */
  const inRange = (year: number) => (start === null ? from <= year && year <= to : year === start)
  const isEnd = (year: number) => (start === null ? year === from || year === to : year === start)
  const range = {
    '--from': start === null ? position(from) : position(start),
    '--to': start === null ? position(to) : position(start),
  } as CSSProperties

  return (
    <fieldset ref={ref} className={styles.slider}>
      <legend className="visually-hidden">Year range</legend>
      <div className={styles.points} style={range}>
        <span className={styles.track} aria-hidden="true">
          <span className={styles.range} />
        </span>
        {YEAR_POINTS.map((year) => (
          <button
            key={year}
            type="button"
            className={styles.point}
            style={{ '--pos': position(year) } as CSSProperties}
            data-in-range={inRange(year)}
            aria-pressed={isEnd(year)}
            onClick={() => press(year)}
          >
            {year}
          </button>
        ))}
      </div>
      <p className="visually-hidden" aria-live="polite">
        {start !== null
          ? `From ${start}. Choose the end year.`
          : notice.from === from && notice.to === to
            ? notice.text
            : ''}
      </p>
    </fieldset>
  )
}
