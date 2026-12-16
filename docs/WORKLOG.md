# 작업 로그

날짜별로 한 일·결정·막힌 점을 남긴다. 최신이 아래.

## 2026-12-16

- 과제 페이지·명세(spec.json)·Zeplin·Figma 확인. Figma 에만 `@Input validation` 패널이 있음, Zeplin 엔 메인 화면 1장.
- 시안 관찰: 카드 4번째가 1680 프레임 밖으로 잘림(카드 ~400px × 4 + 간격 > 1520px), 연도 슬라이더 원 4개(1000·1300 검정, 1700·2000 회색).
- 인터뷰로 스택·결정 확정 → `docs/PLAN.md`.
- 사용자 지시: **명세의 정확한 값은 무조건 지킨다** → 레일 카드 폭을 400px 에서 365px(1680 에서 정확히 4열)로 변경.
- 1단계 뼈대: create-vite 9.4.1(react-ts, ESLint 선택) → pnpm, Vitest 5 + jsdom + RTL, ESLint 10 + jsx-a11y + Prettier, GitHub Actions.
  - 네거티브 컨트롤: alt 없는 `<img>` → lint 실패(jsx-a11y 가 peer 범위 밖 ESLint 10 에서도 동작 확인), 틀린 단언 → 시험 실패, 타입 오류 → tsc 실패.
- Zeplin 레이어 데이터(1680×2400)를 로그인 세션으로 받아 `docs/spec/zeplin-snapshot.json`(로컬 전용, gitignore)에 보관. 텍스트 스타일은 명세와 일치(예: 48px 에 자간 -0.72px = -0.015em).
- **명세 값과 Zeplin 좌표가 다른 곳**(사용자 결정: 명세대로 적용 + 제출 메모에 근거 기록):
  - 섹션1 제목→카드: 명세 134px / Zeplin 70px (제목 120+144=264 → 카드 334)
  - 섹션2 보조 문구→폼: 명세 106px / Zeplin 95px (보조 문구 끝 408 → 폼 503, 섹션 기준)
  - 섹션3 제목→필터 59 / 60, 필터→카드 67 / 68 (제목 상자 71 vs 줄간격 72 의 1px 반올림 차)
  - 슬라이더 핸들 숫자 자간: 명세 '기본' / Zeplin -0.015em
- 명세에 없는 값은 Zeplin 좌표에서: 섹션1 아래 여백 110px, 섹션3 아래 여백 80px, 카드 이미지→본문 20px. 토큰에 `[zeplin]` 표시.
- 2단계: `src/styles/tokens.css`(명세 토큰), `typography.module.css`(역할별 11종), `layout.module.css`(1680/80 컨테이너), 폰트 4종 자체 호스팅.
  - 전역 CSS 를 App 보다 먼저 import(컴포넌트 CSS 가 리셋에 덮이지 않게).
  - 카드 이미지 webp 변환: 800w + full(원본 폭 이하, 업스케일 금지 — 처음엔 1400 으로 960px 원본을 키워 242KB 가 됐던 것을 바로잡음). 프로필 webp.
- 3단계 섹션 1: `src/lib/shuffle.ts`(Fisher-Yates, 난수 주입), `src/sections/ProfileSection/`(데이터·컴포넌트·CSS Module). 셔플은 `useState` 초기화 함수 안 — 첫 렌더 전에 한 번만 섞고 다시 렌더해도 유지.
  - 사진↔카드 짝은 시안 순서(1 여성·2 남성·3 고양이). 제목 h1(줄바꿈은 시안대로 `<br>`), 카드 제목 h2, LEARN MORE 는 `#places`(섹션 3에서 id 부여 예정) + 스크린리더용 "about {제목}".
  - 시험: 셔플 6개(원소 보존·불변·순열 6가지 균등 6000회 ±15%) + 섹션 5개(구조·alt·링크·Math.random 모킹 순서·재렌더 유지).
  - 네거티브 컨트롤: `sort(() => random()-0.5)` 셔플 → 2개 실패, 섞지 않음 → 2개 실패, 링크 `#nowhere` → 1개 실패. 원복 후 12/12 통과.
  - 1680px 실측(Playwright headless, `vite preview`): 제목 y120 h144, 카드 y398(=264+134), 카드 폭 493.3(Zeplin 493/494), 사진→제목 40, 제목→본문 24, 본문→링크 24, 카드 높이 352(Zeplin 과 같음), 섹션 높이 860(=120+144+134+352+110). 폰트·크기·줄간격·자간(-0.72/-0.36/-0.27px)·색·hover(#087dc3) 모두 명세 값. 본문 줄바꿈 위치도 시안과 같음.
- 4단계 섹션 2: `src/lib/background.ts`(로더·저장·srcset), `src/lib/email.ts`, `src/sections/BackgroundSection/`(섹션·뉴스레터 폼).
  - Unsplash 앱 `dfluid-assignment`(Demo 50회/시간) 키는 `.env.local`(gitignore). 키 확인 요청 1회 200.
  - 배경: localStorage `dfluid:background:v1` 에 있으면 요청 없이 사용(첫 렌더부터 → 재방문 깜빡임 없음). 없으면 `/photos/random` 1회 → 저장 → `download_location` 호출(기다리지 않음). 키 없음·실패면 Picsum, seed 를 브라우저마다 무작위로 만들어 저장 — 대체 경로에서도 "랜덤 + 고정". 같은 로더는 요청을 한 번만(StrictMode 이중 effect 대비).
  - 작가 표기 "Photo by X on Unsplash"(UTM) 를 섹션 오른쪽 아래에 — 시안에 없지만 Unsplash 가이드 필수. Picsum 일 땐 표시 안 함.
  - 뉴스레터: 첫 검증은 blur(빈 값 제외)·submit, 이후 입력마다. invalid 면 `aria-invalid`·`aria-describedby`, 제출 시 입력창 포커스. 유효 제출은 "Thanks! You're subscribed."(role=status, 전송 없음).
  - Figma `@Input validation` 을 Aside(로그인 없는 보기 모드)로 147% 확대해 측정: 입력창 50×500, 글자 시작 16px, 오류 문구 Exo 2 16px·입력창 아래 약 8px·왼쪽 16px, invalid 아이콘 반투명. 명세에 없는 값이라 CSS 에 `[figma]` 표시.
  - 시험 환경에서 `fetch` 를 막음(setup.ts) — 시험이 Unsplash 한도를 쓰지 않게.
  - 시험 47개. 네거티브 컨트롤: 저장 무시 → 1 실패, download 트래킹 제거 → 1 실패, 느슨한 정규식(`/@/`) → 6 실패, 타이핑 중 즉시 검증 → 3 실패. 원복 후 47/47.
  - 1680px 실측(headless, `vite preview`): 섹션 y860 h740, 제목 152, 본문 211(+23), 구분선 333(+32) 1px rgba(255,255,255,.5), 보조 문구 366(+32), 라벨 494(+106), 입력창 529(+16) 500×50 x590 가운데, 전송 56 / 아이콘 32, 오버레이 rgba(0,0,0,.5), cover·가운데. 글꼴·색 명세 값. 상태: 기본 흰 테두리 / 타이핑 중 idle / invalid #ff6633 테두리·문구, 아이콘 0.5 / valid #00c300, 아이콘 1.
  - 고정 확인: 새로고침 뒤 API 요청 0회·같은 src, 같은 브라우저 새 탭 같은 사진, 다른 브라우저(새 컨텍스트) 다른 사진. Unsplash 차단 시 Picsum seed 저장·새로고침 유지·작가 표기 없음.
  - 보조 문구는 1680 에서 한 줄(시안 이미지도 한 줄, Zeplin 상자 h43 은 상자 크기). 폼 위치는 명세 106 기준 494(Zeplin 503) — 이미 기록한 차이.
