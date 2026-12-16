/**
 * 새로고침·뒤로 가기(다른 문서로 오감)의 스크롤 복원 보조.
 *
 * 브라우저 자동 복원은 React 가 load 뒤에 그리면 복원 순간 문서가 창 높이뿐이라 맨 위로 떨어졌다(12-17 실측, 부하 24회 중 11회).
 * - 첫 렌더를 앞당기면(flushSync) 브라우저가 먼저 #해시로 갔다 돌아와 튀었다(30/30) — 버림.
 * - 복원을 끄면(manual) 같은 문서 안 뒤로 가기(Learn more 앵커·필터 pushState)의 복원까지 사라진다(리뷰) — 버림.
 * 그래서 자동 복원은 그대로 두고, 떠날 때 위치를 적어 두었다가 첫 커밋(그리기 전)에 한 번 맞춘다.
 * 브라우저가 늦게 같은 값으로 복원해도 움직이지 않고, 브라우저가 포기한 경우만 이 값이 메운다.
 *
 * 저장은 sessionStorage, 키는 주소 — pagehide 안의 history.replaceState 는 다음 문서로 이어지지 않았다(state null).
 * 대가: 같은 주소의 히스토리 항목 여러 개는 값 하나를 함께 쓰고, 문서를 떠나지 않고 지나간 항목(pushState·앵커)은
 * 값이 없거나 예전 값일 수 있다 — 그때는 예전 값 자리로 가고 Chromium 은 바로잡지 않았다(리뷰 2 실측).
 * 보조가 없을 때도 이 경우는 맨 위(0)였으니 나빠지진 않는다. 탭 복제는 sessionStorage 를 복사해 같은 처지일 것(추정·미측정).
 */
const PREFIX = 'dfluid:scroll:'

type NavigationType = PerformanceNavigationTiming['type'] | undefined

export function navigationType(): NavigationType {
  const [nav] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  return nav?.type
}

/** 앱이 그리기 전에 한 번 — 떠날 때 위치를 적는다(브라우저 자동 복원은 그대로) */
export function rememberScrollOnLeave() {
  window.addEventListener('pagehide', () => {
    try {
      sessionStorage.setItem(PREFIX + location.href, String(Math.round(window.scrollY)))
    } catch {
      // 저장소를 못 쓰면(사생활 모드·한도) 보조만 포기 — 브라우저 복원은 남는다
    }
  })
}

/** 이 주소를 떠날 때 적어 둔 위치 */
export function savedScrollY(): number | null {
  let raw: string | null
  try {
    raw = sessionStorage.getItem(PREFIX + location.href)
  } catch {
    return null
  }
  if (raw === null) return null
  const y = Number(raw)
  return Number.isFinite(y) ? y : null
}
