import type { Place } from './places'
import styles from './PlaceCard.module.css'

interface Props {
  place: Place
  onOpen: (place: Place, opener: HTMLButtonElement) => void
}

/**
 * 카드 전체를 누르면 상세(12-16 사용자 결정, Read more 대체). 제목 안 버튼이 ::after 로 카드 전체를 덮어
 * 마우스는 카드 어디든, 키보드·스크린리더는 제목 버튼 하나로 연다. 레일을 끈 뒤의 click 은 useDragScroll 이 막는다.
 */
export function PlaceCard({ place, onOpen }: Props) {
  return (
    <article className={styles.card}>
      <div className={styles.head}>
        <h3 className={styles.title}>
          <button
            type="button"
            className={styles.open}
            aria-haspopup="dialog"
            onClick={(e) => onOpen(place, e.currentTarget)}
          >
            {place.title}
          </button>
        </h3>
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
      <p className={styles.body}>{place.body}</p>
    </article>
  )
}
