import { useState } from 'react'
import layout from '../../styles/layout.module.css'
import { shuffle } from '../../lib/shuffle'
import { PROFILES } from './profiles'
import styles from './ProfileSection.module.css'

export function ProfileSection() {
  // 초기화 함수라 첫 렌더 전에 한 번만 섞인다 — 다시 렌더해도 순서가 흔들리지 않는다.
  const [profiles] = useState(() => shuffle(PROFILES))

  return (
    <section className={styles.section} aria-labelledby="profiles-title">
      <div className={layout.container}>
        <h1 id="profiles-title" className={styles.title}>
          {/* br 앞 공백 — 좁은 폭에서 br 을 숨겨도 "like never" 로 띄어지게(1680 에선 줄 끝 공백이라 영향 없음) */}
          Snap photos and share like <br />
          never before
        </h1>
        <ul className={styles.list}>
          {profiles.map((profile) => (
            <li key={profile.id} className={styles.card}>
              <img
                className={styles.photo}
                src={profile.image}
                alt={profile.imageAlt}
                width={108}
                height={108}
                decoding="async"
              />
              <h2 className={styles.cardTitle}>{profile.title}</h2>
              <p className={styles.body}>{profile.body}</p>
              <a className={styles.link} href="#places">
                Learn more<span className="visually-hidden"> about {profile.title}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
