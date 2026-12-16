import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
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

/** 트랙 위 가로 비율(0~1)에 가장 가까운 지점 */
const nearest = (ratio: number) =>
  YEAR_POINTS.reduce((best, year) =>
    Math.abs(position(year) - ratio) < Math.abs(position(best) - ratio) ? year : best,
  )

/**
 * 연도 범위 — 시안의 네 지점(1000·1300·1700·2000)을 차례로 두 번 눌러 고른다(12-16 사용자 결정).
 * 첫 누름은 시작점만 표시하고 카드는 그대로, 두 번째 누름에 그 사이를 범위로 건다(거꾸로 눌러도 됨).
 * 같은 지점을 다시 누르거나 Esc 면 취소. 고른 범위 안의 지점·트랙은 검정, 나머지는 회색.
 *
 * 끌기(PLAN 결정 22): 지점에서 눌러 끌면 가장 가까운 지점까지 미리보기, 다른 지점에서 놓으면 그 범위(push 1회).
 * 움직였다가 같은 지점으로 돌아와 놓으면 시작점 대기(두 번 누르기의 첫 누름). 끄는 중 Esc·뒤로 가기는 취소.
 * 판정은 click 에 기대지 않고 pointerup 에서 끝낸다 — 터치는 움직이면 click 을 만들지 않고(리뷰 4),
 * 빠른 플릭은 pointermove 의 상태 갱신이 그려지기 전에 pointerup 이 온다. 그래서 끌기 정보는 ref 에 두고,
 * 마우스가 놓은 뒤 같은 작업(task) 안에 보내는 click 만 삼킨다(다음 작업에서 풀어 키보드 click 은 살아 있다).
 */
export function YearRangePicker({ from, to, onChange }: Props) {
  const [start, setStart] = useState<number | null>(null)
  /** 대기가 끝난 뒤 스크린리더에 남길 말(적용한 범위·취소) — 그 범위일 때만 보여 Reset 등 뒤에 낡은 말이 남지 않게 */
  const [notice, setNotice] = useState({ text: '', from, to })
  const ref = useRef<HTMLFieldSetElement>(null)
  const pointsRef = useRef<HTMLDivElement>(null)
  /** 끄는 중 상태 — 판정은 이벤트에서 바로 읽도록 ref, 화면 미리보기만 state(over) */
  const dragRef = useRef<{
    start: number
    over: number
    pointerId: number
    /** 누른 자리 — 3px 넘게 움직여야 끌기로 본다(그 전엔 click 이 처리) */
    downX: number
    moved: boolean
  } | null>(null)
  const [preview, setPreview] = useState<{ start: number; over: number } | null>(null)
  /** 끌기로 끝낸 직후 마우스가 같은 작업 안에 보내는 click 을 삼킨다 — 다음 작업에서 풀린다 */
  const swallowClick = useRef(false)
  const swallowThisTask = () => {
    swallowClick.current = true
    setTimeout(() => (swallowClick.current = false), 0)
  }

  const endDrag = () => {
    dragRef.current = null
    setPreview(null)
  }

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

  // 끄는 중 Esc·뒤로 가기 — 미리보기를 걷는다. 놓을 때 아무것도 고르지 않도록 표시만 남긴다
  const dragging = preview !== null
  useEffect(() => {
    if (!dragging) return
    const cancel = () => {
      if (dragRef.current) dragRef.current = { ...dragRef.current, start: NaN }
      setPreview(null)
      setNotice({ text: 'Cancelled.', from, to })
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancel()
    }
    document.addEventListener('keydown', onKey)
    window.addEventListener('popstate', cancel)
    return () => {
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('popstate', cancel)
    }
  }, [dragging, from, to])

  /** 그려지지 않아 폭이 0 이면(jsdom 등) 판정하지 않는다 */
  const yearAt = (clientX: number) => {
    const box = pointsRef.current?.getBoundingClientRect()
    return box && box.width > 0 ? nearest((clientX - box.left) / box.width) : null
  }

  const onPointerDown = (year: number) => (e: PointerEvent<HTMLButtonElement>) => {
    // 두 번째 손가락·오른쪽 버튼은 무시 — 끄는 중 상태도 건드리지 않는다
    if (!e.isPrimary || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = {
      start: year,
      over: year,
      pointerId: e.pointerId,
      downX: e.clientX,
      moved: false,
    }
    // 미리보기는 움직인 뒤부터 — 누르는 순간 바꾸면 두 번 누르기의 두 번째 누름에서 시작점이 꺼졌다가
    // 범위가 그 누른 지점에서 양쪽으로 차올랐다(12-17 사용자 확인)
  }

  /** 이 이벤트까지 반영한 끌기 — 움직임 판정·가장 가까운 지점 */
  const track = (e: PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current
    if (!d || e.pointerId !== d.pointerId) return null
    d.moved ||= Math.abs(e.clientX - d.downX) > 3
    if (d.moved) d.over = yearAt(e.clientX) ?? d.over
    return d
  }

  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = track(e)
    if (!d || Number.isNaN(d.start)) return
    // 놓는 이벤트를 잃었으면(컨텍스트 메뉴 등) 끝낸다
    if (e.buttons === 0) return endDrag()
    if (!d.moved) return
    setPreview((p) => (p && p.over === d.over ? p : { start: d.start, over: d.over }))
  }

  const onPointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    const d = track(e)
    if (!d) return
    endDrag()
    if (Number.isNaN(d.start)) return swallowThisTask() // Esc·뒤로 가기로 취소된 끌기
    if (!d.moved) return // 그냥 누름 — click 이 두 번 누르기로 처리
    swallowThisTask()
    if (d.over === d.start) {
      // 움직였다 돌아옴 — 두 번 누르기의 첫 누름과 같게(대기 중이었다면 새 시작점)
      setStart(d.start)
      return
    }
    setStart(null)
    const [a, b] = [Math.min(d.start, d.over), Math.max(d.start, d.over)]
    onChange(a, b)
    setNotice({ text: `Showing ${a} to ${b}.`, from: a, to: b })
  }

  // 터치가 세로 스크롤로 넘어가거나 캡처를 잃으면 — 미리보기만 걷는다
  const onPointerCancel = endDrag

  const onClick = (year: number) => {
    if (swallowClick.current) return
    press(year)
  }

  const press = (year: number) => {
    if (start === null) return setStart(year)
    setStart(null)
    if (year === start) return setNotice({ text: 'Cancelled.', from, to })
    const [a, b] = [Math.min(start, year), Math.max(start, year)]
    onChange(a, b)
    setNotice({ text: `Showing ${a} to ${b}.`, from: a, to: b })
  }

  /** 화면에 그릴 범위 — 끄는 중이면 미리보기, 대기 중이면 시작점, 아니면 적용된 범위 */
  const [lo, hi] =
    preview !== null
      ? [Math.min(preview.start, preview.over), Math.max(preview.start, preview.over)]
      : start !== null
        ? [start, start]
        : [from, to]
  /** 화면: 범위 안 지점은 검정. 스크린리더: 눌림은 범위의 끝점만(토글 하나하나가 아니라 두 끝을 고르는 것이라) */
  const inRange = (year: number) => lo <= year && year <= hi
  const isEnd = (year: number) => (start === null ? year === from || year === to : year === start)
  const range = { '--from': position(lo), '--to': position(hi) } as CSSProperties

  return (
    <fieldset ref={ref} className={styles.slider}>
      <legend className="visually-hidden">Year range</legend>
      <div
        ref={pointsRef}
        className={styles.points}
        style={range}
        data-dragging={preview !== null && preview.over !== preview.start}
      >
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
            onClick={() => onClick(year)}
            onPointerDown={onPointerDown(year)}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
            onLostPointerCapture={onPointerCancel}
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
