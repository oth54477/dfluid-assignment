import type { Place } from './places'
import styles from './PlaceCard.module.css'

/** 카드 기본형 — 레일 스냅·드래그·Read more 다이얼로그는 6단계 */
export function PlaceCard({ place }: { place: Place }) {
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
      />
      <p className={styles.body}>{place.body}</p>
    </article>
  )
}
