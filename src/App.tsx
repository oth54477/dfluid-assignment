import { useEffect } from 'react'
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

/** 링크로 처음 들어왔나 — 새로고침·뒤로 가기는 브라우저가 직전 스크롤을 스스로 되살린다 */
function isFreshNavigation() {
  const [nav] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  return !nav || nav.type === 'navigate'
}

export default function App() {
  // 브라우저는 문서를 읽자마자 #해시 위치로 가려 하지만 그땐 React 가 섹션을 아직 그리지 않았다 —
  // 공유한 필터 링크(?continent=asia#places)가 맨 위에 머물지 않게 첫 렌더 뒤 한 번 맞춘다.
  // 새로고침엔 하지 않는다: 되살린 위치와 겹쳐 섹션 3 으로 한 프레임 튀었다가 돌아온다(12-16 Aside 실측)
  useEffect(() => {
    const id = hashId(window.location.hash)
    if (id && isFreshNavigation()) document.getElementById(id)?.scrollIntoView()
  }, [])

  return (
    <main>
      <ProfileSection />
      <BackgroundSection />
      <PlacesSection />
    </main>
  )
}
