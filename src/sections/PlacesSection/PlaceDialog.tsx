import { useEffect, useRef, type PointerEvent } from 'react'
import type { Place } from './places'
import styles from './PlaceDialog.module.css'

interface Props {
  place: Place
  /** 다이얼로그가 닫힌 뒤(Esc·Close·배경 클릭) */
  onClose: () => void
}

/** 카드 상세 — 네이티브 모달 <dialog>: 포커스 가두기·Esc·배경 불활성은 브라우저가 맡는다 */
export function PlaceDialog({ place, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  // 열려 있는 동안 뒤 페이지가 휠로 움직이지 않게 잠근다. 사라지는 스크롤바 폭만큼 오른쪽을 채워 가로로 흔들리지 않게 —
  // scrollbar-gutter: stable 은 오버레이 스크롤바 환경에서도 자리를 만들어 레일 카드가 365 → 361.25 로 줄었다(실측)
  useEffect(() => {
    const html = document.documentElement
    const scrollbar = window.innerWidth - html.clientWidth
    const prev = { overflow: html.style.overflow, paddingRight: html.style.paddingRight }
    html.style.overflow = 'hidden'
    if (scrollbar > 0) html.style.paddingRight = `${scrollbar}px`
    return () => {
      html.style.overflow = prev.overflow
      html.style.paddingRight = prev.paddingRight
    }
  }, [])

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    dialog.addEventListener('close', onClose)
    return () => dialog.removeEventListener('close', onClose)
  }, [onClose])

  const close = () => ref.current?.close()
  // 배경 클릭 = 누름과 뗌이 모두 dialog 자신(::backdrop). 안에서 누르고 밖에서 떼면(글 선택 등) click 이
  // 공통 조상인 dialog 로 오므로 누른 곳을 따로 기억한다. dialog 자체 스크롤바는 상자 안이라 제외
  const pressedOnBackdrop = useRef(false)
  const onPointerDown = (e: PointerEvent<HTMLDialogElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const inBox =
      r.width > 0 &&
      e.clientX >= r.left &&
      e.clientX <= r.right &&
      e.clientY >= r.top &&
      e.clientY <= r.bottom
    pressedOnBackdrop.current = e.target === e.currentTarget && !inBox
  }
  const titleId = `place-dialog-${place.id}`

  return (
    // 배경(::backdrop) 클릭은 target 이 dialog 자신 — 안쪽 내용은 .inner 가 받는다. 키보드는 Esc(네이티브)
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={titleId}
      onPointerDown={onPointerDown}
      onClick={(e) => e.target === e.currentTarget && pressedOnBackdrop.current && close()}
    >
      <div className={styles.inner}>
        <div className={styles.head}>
          <h2 id={titleId} className={styles.title}>
            {place.title}
          </h2>
          <p className={styles.year}>{place.year}</p>
          <button type="button" className={styles.close} onClick={close} aria-label="Close">
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" />
            </svg>
          </button>
        </div>
        <img
          className={styles.image}
          src={place.image.full}
          alt={place.image.alt}
          width={360}
          height={227}
          decoding="async"
        />
        {place.credit && (
          <p className={styles.credit}>
            Photo:{' '}
            <a href={place.credit.source} target="_blank" rel="noreferrer">
              {place.credit.author}
            </a>
            ,{' '}
            {place.credit.licenseUrl ? (
              <a href={place.credit.licenseUrl} target="_blank" rel="noreferrer">
                {place.credit.license}
              </a>
            ) : (
              place.credit.license
            )}
            , via Wikimedia Commons (resized)
          </p>
        )}
        <p className={styles.body}>{place.body}</p>
      </div>
    </dialog>
  )
}
