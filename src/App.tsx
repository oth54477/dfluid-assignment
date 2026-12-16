import { useLayoutEffect } from 'react'
import { navigationType, savedScrollY } from './lib/scrollRestoration'
import { BackgroundSection } from './sections/BackgroundSection/BackgroundSection'
import { PlacesSection } from './sections/PlacesSection/PlacesSection'
import { ProfileSection } from './sections/ProfileSection/ProfileSection'

/** 잘린 공유 링크의 깨진 퍼센트 인코딩(#%)에 decodeURIComponent 가 던져 앱이 내려가지 않게 */
function hashId(hash: string) {
  try {
    return decodeURIComponent(hash.slice(1))
  } catch {
    return ''
  }
}

export default function App() {
  // 첫 커밋 직후, 그리기 전에 한 번 스크롤을 맞춘다(lib/scrollRestoration).
  // - 새로고침·뒤로 가기: 브라우저 복원에 맡기되, 떠날 때 적어 둔 위치로 먼저 맞춰 둔다(복원이 늦으면 0 으로 떨어졌음).
  //   해시 이동은 하지 않는다 — 되살린 위치와 겹쳐 섹션 3 으로 튀었다(12-16 Aside 실측).
  // - 링크로 처음 들어옴: 브라우저는 문서를 읽자마자 #해시로 가려 하지만 그땐 섹션이 아직 없다 —
  //   공유한 필터 링크(?continent=asia#places)가 맨 위에 머물지 않게 해시 요소로.
  useLayoutEffect(() => {
    const type = navigationType()
    if (type === 'reload' || type === 'back_forward') {
      const y = savedScrollY()
      if (y !== null) window.scrollTo(0, y)
      return
    }
    const id = hashId(window.location.hash)
    if (id) document.getElementById(id)?.scrollIntoView()
  }, [])

  return (
    <main>
      <ProfileSection />
      <BackgroundSection />
      <PlacesSection />
    </main>
  )
}
