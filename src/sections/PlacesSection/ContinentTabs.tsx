import { useLayoutEffect, useRef } from 'react'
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

/**
 * 하나만 고르는 필터라 라디오 그룹 — 화살표 키 이동·선택 상태 낭독을 브라우저가 맡는다.
 * 활성 탭의 검정 배경은 탭 아래 표시 요소 하나가 그리고, 탭을 바꾸면 그 자리로 미끄러진다(연도 구간과 같은 문법).
 * 흰 글자는 탭마다 얹은 층을 배경 모양으로 잘라 그린다 — 배경과 층이 묶음의 같은 보간값(--tab-x·--tab-w)을 읽어
 * 프레임마다 맞물린다. 글자 색을 따로 전환하면 배경이 오기 전 흰 바탕 위 흰 글자가 되는 프레임이 생겼다(리뷰 2).
 * 탭 폭이 글자마다 달라 자리·폭은 그려진 탭에서 잰다. 첫 자리는 그리기 전에 잡혀 로드·공유 링크에선 미끄러지지 않는다.
 */
export function ContinentTabs({ value, onChange }: Props) {
  const fieldsetRef = useRef<HTMLFieldSetElement>(null)

  // 탭마다 자리(--tab-l)를, 묶음에 고른 탭의 자리·폭(--tab-x·--tab-w)을 적는다 — fieldset 기준
  // (좁은 폭에선 틀이 가로로 스크롤되므로 scrollLeft 를 더함).
  // offsetLeft·offsetWidth 는 정수로 반올림돼 0.4px 어긋나서 사각형으로 잰다
  const place = () => {
    const fieldset = fieldsetRef.current
    if (!fieldset) return
    const box = fieldset.getBoundingClientRect()
    const origin = box.left + fieldset.clientLeft - fieldset.scrollLeft
    fieldset.querySelectorAll('label').forEach((tab) => {
      const r = tab.getBoundingClientRect()
      tab.style.setProperty('--tab-l', `${r.left - origin}px`)
      if (tab.querySelector('input:checked')) {
        fieldset.style.setProperty('--tab-x', `${r.left - origin}px`)
        fieldset.style.setProperty('--tab-w', `${r.width}px`)
      }
    })
  }

  // 고르면 그 자리로(전환은 CSS)
  useLayoutEffect(place, [value])

  // 폭이 바뀌면(반응형·글꼴 도착) 다시 잰다 — 고른 게 아니니 미끄러지지 않고 바로. 마운트 직후 첫 콜백도 여기로 와 첫 자리를 바로 놓는다.
  // 관찰은 마운트 때 한 번만: 다시 observe 하면 곧바로 콜백이 와 막 시작한 미끄러짐을 끊는다
  useLayoutEffect(() => {
    const fieldset = fieldsetRef.current
    if (!fieldset) return
    const observer = new ResizeObserver(() => {
      fieldset.style.transition = 'none'
      place()
      void getComputedStyle(fieldset).getPropertyValue('--tab-x') // 전환 없이 반영한 뒤 되돌린다
      fieldset.style.transition = ''
    })
    fieldset.querySelectorAll('label').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  return (
    <fieldset ref={fieldsetRef} className={styles.tabs}>
      <legend className="visually-hidden">Continent</legend>
      <span className={styles.indicator} data-indicator="" aria-hidden="true" />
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
          <span className={styles.tabLabel}>
            {option.label}
            <span className={styles.tabInk} data-ink="" aria-hidden="true">
              {option.label}
            </span>
          </span>
        </label>
      ))}
    </fieldset>
  )
}
