import { useLayoutEffect, useRef, useState } from 'react'
import type { Place } from './places'
import styles from './PlaceCard.module.css'

/** 6줄 clamp 가 실제로 글을 잘랐는지 — 폰트가 늦게 오거나 폭이 바뀌면 다시 잰다 */
function useIsClamped() {
  const ref = useRef<HTMLParagraphElement>(null)
  const [clamped, setClamped] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setClamped(el.scrollHeight > el.clientHeight + 1)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    let alive = true
    document.fonts?.ready.then(() => alive && measure())
    return () => {
      alive = false
      observer.disconnect()
    }
  }, [])
  return [ref, clamped] as const
}

interface Props {
  place: Place
  onReadMore: (place: Place, opener: HTMLButtonElement) => void
}

export function PlaceCard({ place, onReadMore }: Props) {
  const [bodyRef, clamped] = useIsClamped()
  return (
    <article className={styles.card}>
      <div className={styles.head}>
        <h3 className={styles.title}>{place.title}</h3>
        <p className={styles.year}>{place.year}</p>
      </div>
      {/* 카드는 1680 에서 365px — 2배 화면에서도 730px 라 800w 한 장으로 충분. 원본(full)은 상세 다이얼로그용 */}
      <img
        className={styles.image}
        src={place.image.small}
        alt={place.image.alt}
        width={360}
        height={227}
        loading="lazy"
        decoding="async"
        draggable={false}
      />
      <p ref={bodyRef} className={styles.body}>
        {place.body}
      </p>
      {clamped && (
        <button
          type="button"
          className={styles.more}
          onClick={(e) => onReadMore(place, e.currentTarget)}
        >
          Read more <span className="visually-hidden">about {place.title}</span>
        </button>
      )}
    </article>
  )
}
