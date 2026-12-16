import { useEffect, useState } from 'react'
import {
  backgroundSrcSet,
  loadBackground,
  storedBackground,
  type Background,
} from '../../lib/background'
import layout from '../../styles/layout.module.css'
import styles from './BackgroundSection.module.css'
import { NewsletterForm } from './NewsletterForm'

/** Unsplash 가이드: 작가·Unsplash 링크에 UTM 을 붙인다 */
const UTM = 'utm_source=dfluid_assignment&utm_medium=referral'

interface Props {
  /** 시험에서 주입. 기본은 localStorage 고정 + Unsplash/Picsum 로더 */
  loader?: () => Promise<Background>
}

export function BackgroundSection({ loader = loadBackground }: Props) {
  // 재방문이면 저장된 사진으로 첫 렌더부터 그린다 — 요청·깜빡임 없음
  const [background, setBackground] = useState<Background | null>(storedBackground)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (background) return
    let active = true
    loader().then((bg) => {
      if (active) setBackground(bg)
    })
    return () => {
      active = false
    }
  }, [background, loader])

  const image = background ? backgroundSrcSet(background) : null

  return (
    <section
      className={styles.section}
      aria-labelledby="newsletter-title"
      style={background?.source === 'unsplash' ? { backgroundColor: background.color } : undefined}
    >
      {image && (
        <img
          data-background
          className={styles.image}
          data-loaded={loaded}
          src={image.src}
          srcSet={image.srcSet}
          sizes="100vw"
          alt=""
          decoding="async"
          // 캐시에서 즉시 뜬 이미지는 load 이벤트를 놓칠 수 있어 complete 도 본다
          ref={(el) => {
            if (el?.complete && el.naturalWidth > 0) setLoaded(true)
          }}
          onLoad={() => setLoaded(true)}
        />
      )}
      <div className={`${layout.container} ${styles.content}`}>
        <h2 id="newsletter-title" className={styles.title}>
          Sed ut perspiciatis unde omnis
        </h2>
        <p className={styles.body}>
          There are many variations of passages of Lorem Ipsum available, but the majority have
          suffered alteration in some form, by injected humour, or randomised words which don&apos;t
          look even slightly believable. If you are going to use a passage of Lorem Ipsum, you need
          to be sure there isn&apos;t anything embarrassing hidden in the middle of text. All the
          Lorem Ipsum generators on the Internet tend to repeat predefined chunks as necessary.
        </p>
        <hr className={styles.divider} />
        <p className={styles.sub}>
          Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque
          laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore.
        </p>
        <div className={styles.form}>
          <NewsletterForm />
        </div>
      </div>
      {background?.source === 'unsplash' && (
        <p className={styles.credit}>
          Photo by <a href={`${background.author.url}?${UTM}`}>{background.author.name}</a> on{' '}
          <a href={`https://unsplash.com/?${UTM}`}>Unsplash</a>
        </p>
      )}
    </section>
  )
}
