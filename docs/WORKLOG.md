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
- 5단계 진행 중(미커밋): `src/lib/placeFilters.ts`(+시험 6, parse/serialize/filter·보정) · `src/sections/PlacesSection/places.ts`(12장) · 카드 webp 16개(Commons 8장 × 800w·full, 원본 폭 이하).
  - Commons 8장: en.wikipedia 대표 이미지(pageimages) → Commons extmetadata 로 작가·라이선스 확인(`docs/spec/commons-credits.json`). CC BY-SA 6, CC BY 1, 퍼블릭 도메인 1. Empire State 원본 846px 라 원본 폭으로. 장당 메타 요청에서 429 → 묶음 1회로 바꿔 해결.
  - 연도 = 공사 시작 해(제공 Pisa 1173·Sagrada 1882 와 같은 기준). 새 카드 본문은 직접 작성(Wikipedia 문장 복사 안 함). 시안 오타 Pica→Pisa, ameria→America 수정. alt 는 사진을 직접 보고 확인.
  - Radix Slider 1.6.4 소스 확인: 핸들 중심이 Root 양끝에서 반지름(20px) 안쪽을 오감 → 트랙 좌우 20px 안쪽이면 Zeplin 트랙 x26~383 과 1px 이내.
- 5단계 마무리: `src/lib/useUrlFilters.ts`, `src/sections/PlacesSection/`(섹션·ContinentTabs·YearRangeSlider·PlaceCard·CSS 3개), App 에 섹션 추가.
  - 대륙: `<fieldset>`+숨긴 legend, 라디오(투명, label 전체 덮음) — 화살표 이동은 브라우저 기본. 변경은 pushState, 초기화도 pushState, 슬라이더는 replaceState. 첫 렌더에 보정한 값으로 URL replace. 필터 키 3개만 바꾸고 다른 쿼리(utm 등)·해시는 유지.
  - 결과 수 `role=status`(숨김, 단수 "1 place"), 결과 없음은 카드 한 줄 높이(415) 상자 + Reset filters — 필터를 바꿔도 아래가 튀지 않게.
  - 카드 이미지는 800w 한 장(1680 에서 365px, 2배 화면 730px). full 은 6단계 다이얼로그용. 핸드오프의 srcset 계획에서 바꿈 — full 폭이 장마다 달라 w 서술자를 따로 들고 다닐 이득이 없음.
  - **실측으로 찾은 결함 2개**:
    1. Radix Slider 가 포인터를 Root 폭(398)으로 값에 옮기는데 핸들은 반지름(20)만큼 안쪽(358)을 오가 핸들을 잡고 1px 움직이면 19px(53년) 튐. → 핸들 요소 폭 0(in-bounds offset 0) + 원은 `::before`, Root 를 트랙과 같은 폭으로. 후: 1px → 1.1px(3년), 핸들 중심 = 트랙 양끝(542.8 / 900.8). 원 가장자리를 잡으면 중심이 포인터로 붙는 건 네이티브 range 와 같은 동작이라 둠.
    2. `?continent=asia#places` 를 직접 열면 scrollY 0 — React 가 섹션을 그리기 전에 브라우저 앵커 스크롤이 지나감. → App 첫 렌더 뒤 해시 요소로 `scrollIntoView`. 후: 1563(문서 끝 한계, 섹션 top 1600).
  - 별도 패스 리뷰(code-reviewer) 7건 중 5건 반영:
    - 깨진 해시(`#%`)에 `decodeURIComponent` 가 던져 앱이 내려갈 수 있음 → try/catch.
    - 슬라이더를 끄는 동안 값마다 replaceState(Safari·Firefox 는 잦으면 SecurityError) → 끄는 중엔 화면만, URL 은 놓을 때 한 번(`onValueCommit`). 실측: 100번 이동 동안 0회, 놓은 뒤 1회. 결과 수 낭독 누적도 같이 줄어듦.
    - Reset 버튼이 사라지며 포커스가 body 로 떨어짐 → 돌아온 카드 목록으로 포커스.
    - 필터가 기본값이어도 다른 쿼리를 재직렬화(`?flag` → `?flag=`) → 필터 키가 이미 맞으면 URL 을 건드리지 않음.
    - 두 핸들이 40px 안으로 붙으면 To 가 From 숫자를 가림(재현) → 조작 중인 핸들을 위로. Radix 가 감싼 span 의 transform 이 쌓임 맥락이라 z-index 는 그 span 에(`:has`).
    - 안 고침: 라디오를 화살표로 옮길 때마다 pushState — 네이티브 라디오는 화살표가 곧 선택이고 각 상태가 다른 필터라 둠.
  - 시험 67개(섹션3 11 + App 해시 3 추가). 네거티브 컨트롤: 대륙 replaceState → 1 실패, popstate 무시 → 1, 연도 무시 → 4, 초기 URL 보정 안 함 → 1, 해시 스크롤 끔 → 1, 깨진 해시 try/catch 제거 → 1, Reset 포커스 끔 → 1, 필터 키 같아도 재직렬화 → 1, `eslint-disable`(목록 tabIndex) 제거 → lint 1 오류. 원복 후 전부 통과. "끄는 중 URL 기록" 은 jsdom 이 포인터 드래그를 못 봐 시험이 못 잡음 → 실브라우저 호출 수로 확인(8단계 e2e 후보).
  - 1680px 실측(headless, `vite preview`): 섹션 y1600 h863(=120+72+59+50+67+415+80), 제목 1720 Exo 2 48/72 -0.72px, 필터 1851(+59) 높이 50·inset 1px rgba(0,0,0,.5)·알약, 탭 h40 Exo 2 16 -0.24px 활성 검정/흰 글자, 탭 사이 5, 슬라이더 408×50·트랙 358×10 #999·원 40 검정·숫자 Exo 2 14 자간 기본, 카드 1968(+67) 365×415 간격 20·#ececec·r10·안쪽 15/20/20, 제목행 h20, 이미지 +44·325×204.9 r5 cover, 본문 +20 14px 6줄 clamp. 마우스 드래그·트랙 클릭·탭 클릭(히스토리 +1씩)·뒤로 가기·라디오 화살표 동작 확인.
  - 시안과 다른 곳: 탭 틀 폭 417.8(Zeplin 408) — 시안 레이블 오타 "ameria"(81) 를 "America"(89.9) 로 고친 몫.
  - 내 실수: 새 파일로 알고 `cat >` 로 `src/App.test.tsx` 를 덮어써 기존 시험 1개가 사라짐 → 시험 수가 기대(65)보다 1 적어 알아채고 git 원본에서 복원. 재발 방지: 새 파일은 Write 도구로 만든다(읽지 않은 기존 파일은 덮어쓰기를 거부함).
  - 내 실수 2: 측정 스크립트가 상대 경로로 스크린샷을 저장해 저장소 루트에 png 2개가 생겼고, 그 사이 scratchpad 의 옛 사진을 보고 '수정이 안 먹었다' 고 오판할 뻔함. 지움. 재발 방지: 스크립트 출력은 절대 경로.
- 6단계 레일·상세 다이얼로그: `src/lib/useDragScroll.ts`, `PlaceCard`(Read more), `PlaceDialog`(+CSS), 섹션에 연결.
  - 사용자 결정: 이전/다음 버튼 없음(시안에 없음·세로 간격 명세 보존) → PLAN 결정 4 갱신. 넘기기는 마우스 드래그·키보드(목록 포커스 후 화살표, 스냅이 한 장씩 맞춤)·터치/트랙패드(브라우저 기본).
  - 레일: `scroll-snap-type: x mandatory` + 카드 `start`. 마우스만 직접 끌기(터치·펜은 기본 스크롤): 5px 넘기 전엔 클릭, 넘으면 스냅 끄고 포인터 1:1, 놓으면 가장 가까운 카드(한 장 안에서 50px 이상 끌었으면 그 방향 다음 장)로 smooth `scrollTo` 뒤 `scrollend`(없으면 700ms)에 스냅 복원. 스냅을 켠 채 smooth 하면 브라우저가 중간에 다시 맞추려 함. 드래그 뒤 click 은 캡처 단계에서 차단, 다음 pointerdown 에서 해제. 동작 줄이기면 즉시 이동.
  - Read more: 6줄 clamp 가 실제로 자른 카드에만(`scrollHeight > clientHeight`, ResizeObserver·`fonts.ready` 재측정). 1680 실측 12장 중 9장 잘림(Saint Basil's·Machu Picchu·Royal Exhibition 은 6줄 안).
  - 상세: 네이티브 모달 `<dialog>`(포커스 가두기·Esc·배경 불활성은 브라우저). 배경 클릭 닫기(dialog padding 0, 안쪽은 `.inner`), 닫으면 연 버튼으로 포커스, full 이미지, Commons 이미지는 "Photo: 작가(원본 링크), 라이선스(링크), via Wikimedia Commons (resized)" — CC BY-SA 의 변경 표시 포함. 과제 제공 이미지는 표기 없음.
  - 시험 78개(섹션3 +11, setup 에 jsdom 대역 `showModal`/`close`/`scrollTo`). 네거티브 컨트롤 12개(아래 리뷰 반영분 3개 포함): 드래그 뒤 click 안 막음·pointerdown 해제 안 함·임계값 2px·잘림 항상 true·포커스 복귀 끔·안쪽 클릭도 닫힘·작가 표기 빠짐·800w 이미지·스크롤 잠금 복원 안 함 → 각 1 실패, 원복 후 전부 통과.
  - **실측으로 찾은 결함 2개**:
    1. Read more 위 여백 4px 로 카드 418.9·섹션 866.9(명세 최소 415·기준 863 어긋남). 본문 6줄이 실측 108(Montserrat 14 normal = 18/줄)이라 남는 자리 18.1 < 22. → 여백 0, 카드 415·섹션 863·카드 아래 80 복귀.
    2. 다이얼로그 열 때 `html{overflow:hidden; scrollbar-gutter:stable}` 로 잠갔더니 오버레이 스크롤바 환경에서도 15px 자리가 생겨 뒤 레일 카드가 365 → 361.25 로 흔들림. → CSS 규칙 삭제, 열 때 `innerWidth - clientWidth` 를 재서 그만큼만 padding-right. 후: 열린 동안 365 유지.
  - 1680 실측(headless, `vite preview`): 끌기 -200 → 385(다음 장), 한 장 안 -30 → 원위치, -100 → 다음 장, +400 → 가까운 장, 끄는 중 포인터 100px = 스크롤 100px, Read more 위에서 끌고 놓아도 안 열림, 클릭 → 열림·첫 포커스 Close·html overflow hidden, Esc → 닫힘·Read more 로 포커스·잠금 해제, 배경 클릭 닫힘, 목록 포커스 + → 385 / ← 0, 콘솔 오류 0.
  - jsdom 의 접근 가능한 이름 계산은 숨긴 span 안쪽 첫 공백을 버림("Read moreabout …"). Chrome(CDP AX 트리)은 공백 유지라 제품 결함은 아님 — 공백을 span 밖으로 빼서 두 계산을 맞춤. 섹션 1 LEARN MORE 는 같은 구조지만 Chrome 에서 정상이라 그대로.
  - 스크롤바: `scrollbar-width: thin` 유지(버튼이 없어 마우스 사용자의 단서). 오버레이 스크롤바(macOS)에선 자리 0 이라 카드 아래 80 그대로, 클래식 스크롤바(Windows)에선 그 폭만큼 섹션이 길어짐 — 80 은 Zeplin 값(명세 아님)이라 허용.
  - 별도 패스 리뷰(code-reviewer) 3건 + 추정 3건 — 실브라우저로 먼저 재현:
    1. 재현됨 → 수정: 누른 채 세로로 레일 밖에서 떼면 pointerup 을 못 받아, 버튼 없이 hover 만으로 레일이 끌림(0 → 198, `data-dragging` 남음). → pointermove 에서 `buttons` 가 비었으면 끝냄. 후: 0 → 0.
    2. 재현됨 → 수정: 다이얼로그 본문을 끌어 선택하다 배경에서 떼면 닫힘(click 이 공통 조상 dialog 로 감). → pointerdown 이 dialog 자신 + 상자 밖일 때만 배경 클릭으로 인정(dialog 자체 스크롤바도 제외). 후: 안 닫힘, 배경 클릭은 닫힘.
    3. 이유로 수정: 열린 동안 연 버튼이 사라지면(뒤로 가기로 필터 변경·창이 넓어져 더 안 잘림) 닫을 때 포커스가 body 로. → `isConnected` 아니면 목록(없으면 Reset)으로.
    - 추정(스냅 조기 복원·맞추는 중 다시 잡기): 측정에선 재현 안 됨(빠른 플릭 → 385). 싼 방어로 반영 — `scrollend` 는 목표에 닿았을 때만 스냅 복원, 맞추는 중 누르면 스냅 끈 채 그 자리에서 멈춤(놓으면 가까운 장: 140 → 0).
    - 추정(가로 스크롤바 끌기 충돌): 스크롤바 영역의 pointerdown 은 무시하도록 반영. headless 는 오버레이 스크롤바라 실측 못 함 — 8단계 후보.
- 7단계 반응형·모션: `tokens.css`(1680 미만 비례 토큰·열 수·모션 토큰), 섹션별 CSS Module, `typography.module.css`(제목 크기 토큰화). JS 변경 없음.
  - 원칙: 1680 이상은 기존 px 토큰을 계산 없이 그대로, `@media (max-width: 1679.98px)` 안에서만 큰 여백·제목을 `max(하한, N × 100vw/1680)` 로 다시 정의. 본문·카드 내부 값은 그대로.
  - 폭별: 1280 미만 카드 3열 · 900 미만 2열 · 640 이하 카드 폭 `min(85%, 300px)`(다음 장이 보임) · 1024 이하 프로필 1열 + 제목 고정 `<br>` 숨기고 `text-wrap: balance`(375 에서 "like" 혼자 남던 것) · 640 이하 필터 세로, 탭 여백 8px 로 375 에서 한 줄(넘침 0), 320 은 틀 안 가로 스크롤(42px)로 대비. 섹션 2 `height` → `min-height`(1680 은 740 그대로), 내용 아래 64px(좁은 폭 작가 표기 겹침 방지).
  - **기존 결함 발견 → 수정**: 1680 에서도 문서 폭 4025(가로 스크롤 2345px). 레일 카드 Read more 안 `.visually-hidden`(absolute)이 위치 지정 조상이 없어 레일 `overflow-x` 에 안 잘리고 화면 밖 카드 자리에 놓임 — 가장 오른쪽 숨김 텍스트 끝 4025 = 문서 폭으로 확인. 레일 ul 에 `position: relative`. 후: 12개 폭(320~1920) 모두 문서 폭 = 화면 폭. 6단계 실측이 세로·카드 기하만 봐서 놓침.
  - 1680 무변화 증명: 변경 전후 175개 요소의 rect + computed style 18종 덤프(Math.random 고정, 두 번 떠서 동일 확인) 비교 → 다른 것 2건뿐(섹션 2 내용 padding-bottom 64 — 섹션 높이 740 그대로, 문서 폭 4025→1680). 1679 는 제목 47.97px·섹션 2 739.5 로 매끄럽게 이어짐.
  - 모션(animate 스킬 게이트): 다이얼로그 열림만 `@starting-style` opacity 0 + scale 0.96 → 250ms `cubic-bezier(0.23,1,0.32,1)`, 배경도 같이. 닫힘은 즉시 — 닫으면 섹션이 다이얼로그를 언마운트하는 구조라 CSS 만으론 재생 불가, 늦추면 6단계 포커스 복귀·잠금 해제 순서가 바뀜. 버튼 누름(Reset·전송·닫기·탭) `:active` scale 0.97 160ms. hover 배경은 `(hover: hover) and (pointer: fine)` 로 묶음. **필터 전환 카드 모션은 넣지 않음** — 슬라이더를 끄는 동안 값마다 바뀌는 잦은 동작이고 읽는 데이터라.
  - 동작 줄이기: 전역 규칙(시간 ≈0) + 다이얼로그 scale 빼고 투명도만 + `--press-scale: 1`.
  - 실측(headless, `vite preview`): 열림 직후 opacity 0·scale .96·배경 0 → 400ms 뒤 1·none·1, 동작 줄이기면 scale 없음, Esc 즉시 닫힘·포커스는 Read more 로, 탭 누름 scale .97(줄이기 1). 네거티브 컨트롤: `@starting-style` 끄면 열림 직후 opacity 1.00 → 원복 0.00. 위치 결함은 수정 전 값(4025)이 대조군.
  - CLS(캐시 끔, 지연 150ms·1.6Mbps, 끝까지 스크롤): 1680 = 0, 375 = 0.0006(글꼴 교체 때 텍스트 1개). 고칠 대상 아님.
  - 게이트: format·lint·typecheck·시험 78·build 초록 — 다만 전부 CSS 변경이라 jsdom 시험은 이 축을 못 봄. 판정은 위 실측.
  - 도구: 디자인 훅 캐시 `.impeccable/` 가 `format:check` 에 걸려 `.prettierignore` 에 추가(git 은 `.git/info/exclude` 로 이미 제외).
  - 별도 패스 리뷰(code-reviewer) 중요 1 + 사소 2 — 전부 반영:
    1. 재현됨 → 수정: 1024 이하에서 `<br>` 을 숨기자 제목이 "share likenever before" 로 붙음(실브라우저 innerText 확인). JSX 가 줄바꿈 공백을 지워 br 앞뒤에 공백이 없었음 — 기존 시험의 `like\s*never` 가 붙은 형태도 통과시키고 있었음. → `like{' '}<br />`, 시험 추가(수정 전 실패 확인, 79개). 1680 비교는 여전히 2건뿐(줄 끝 공백이라 기하 무변화). 내 실측이 제목 높이만 보고 글자는 안 봐서 놓침.
    2. hover 묶기 누락분(`.more`·`.link`·`.credit a` 2곳)도 `(hover: hover) and (pointer: fine)` 로 — 터치에서 탭 뒤 hover 색이 남지 않게.
    3. 죽은 CSS 정리: `.filters{min-width:0}`, 640 미디어쿼리의 중복 `.tabs{flex:none}`, `::backdrop` 의 쓰이지 않는 transform 전환, `.close` 선택자 두 벌 합침, 엇나간 주석 위치.
- 8단계 검증: Playwright(`playwright.config.ts`, `e2e/`) — build + preview 4317 을 띄워 실브라우저(chromium)로. CI 에 `e2e` 잡 추가(실패 시 리포트 업로드). e2e 는 `tsconfig.e2e.json` 으로 타입검사, eslint 는 e2e 에서 React 훅 규칙 끔(fixture `use()` 오인).
  - 공통 준비(`e2e/fixtures.ts`): localhost 밖 요청은 picsum 만 저장소 이미지로 대역, 나머지(Unsplash API)는 끊음. 배경은 저장된 picsum 으로 시작, `Math.random` 고정.
  - `spec.spec.ts` 명세 대조(1680): fonts 11종(글꼴 파일 로드·family·weight·size·line-height·자간 ±0.005px, placeholder 포함, 6줄 clamp 는 실제 보이는 줄 수까지), colors 16종(hover 포함), validation(기본·빈 blur·Invalid·Valid·처음부터 Valid), layout(섹션 1·2·3 간격·크기 전부, 4열 365, 이미지 360:227), 1920 에서 최대 콘텐츠 폭 1680.
  - `responsive-a11y.spec.ts`: 1680·1024·375 axe(wcag2a~22aa+best-practice) 위반 0, 문서 가로 넘침 0, 제목 innerText, 다이얼로그 열림 axe·Esc 포커스 복귀. `interactions.spec.ts`: 슬라이더 1:1(잡아도 안 튐·포인터=핸들 중심), 끄는 중 history 0회·놓으면 replaceState 1회·history.length 그대로, `?continent=asia#places` 직접 열기(창 600 높이에서 섹션 맨 위 = 창 맨 위), 레일 끌기 → 385.
  - **발견 → 사용자 결정**: axe color-contrast — 명세 링크 색 #18a0fb 가 흰 배경 2.81:1, #ececec(Read more) 2.38:1 로 AA 미달. 사용자: 둘 다 명세 색 유지(PLAN 결정 17). 시험은 규칙을 끄지 않고 전경 #18a0fb × 배경 #fff/#ececec 노드만 제외.
  - **내 실수**: 처음 e2e·네거티브 컨트롤 10개가 전부 통과 — 지난 세션의 `vite preview`(기록엔 "종료함")가 4317 에 살아 있었고 `reuseExistingServer` 가 그것을 써서 옛 dist 를 쟀음. 실행 1초로 알아챔. → 서버 종료, `reuseExistingServer: false`(남은 서버가 있으면 시작 오류로 멈춤). 재발 방지: NC 가 전부 통과하면 대상 산출물이 바뀌었는지부터 본다.
  - 네거티브 컨트롤 16개(각각 실패 확인, 원복): 카드 위 여백 16·valid 색·자간 -0.01em·섹션 2 제목 간격 24·본문 색 .3(axe)·레일 position static(가로 넘침 3폭)·제목 공백 제거(1024·375)·핸들 폭 40(1:1, 10px 어긋남)·끄는 중 replace·해시 스크롤 끔·Montserrat 700 import 제거·container max-width 제거·clamp 7·카드 배경 #ddd(axe 좁힌 필터)·첫 blur 검증 끔. 첫 슬라이더 NC(margin-inline 0)는 통과 — 1:1 을 지키는 건 margin 이 아니라 핸들 폭 0 이라 변형을 바꿈.
  - 별도 패스 리뷰(code-reviewer) 중요 5·사소 9 → 반영: 글꼴 가드(`fonts.check` 는 없는 글꼴에도 true — `document.fonts` 의 loaded 로), 1920 최대 폭, axe 필터 배경 2종으로 좁힘, 자간 허용 오차, placeholder 굵기·크기·자간, 기본 글자 5곳, 검증 경로 2개, clamp 실제 줄 수, history 300ms 뒤 셈, 슬라이더 ±1년, 해시 시험 창 높이 600(섹션 3 863 > 1000 창이면 문서 끝과 구분 못 함).
    - 재현됨, 안 고침(시험 이름만 정정): 레일 끈 뒤 click 차단 — Chromium 은 `setPointerCapture` 로 click 이 버튼이 아니라 ul 로 가서 차단을 꺼도 통과(NC 확인). 실입력으론 관찰 불가, 단위 시험이 맡음.
    - 못 고침(한계): 섹션 2 글자 대비는 axe 가 `incomplete`(사진 위 의사 요소)로 판정 못 함 — 사진마다 다름. 오버레이 쌓임 순서는 색만 봄. ubuntu headless 의 `(hover: hover)` 는 첫 CI 실행에서 확인 필요.
  - Lighthouse 13.8(로컬 preview, 실네트워크): 모바일 성능 100·접근성 96·모범 96·SEO 92, 데스크톱 81·96·96·92. 접근성 감점 = 위 링크 대비. 모범 감점 = 콘솔 403 — Unsplash 데모 키 시간당 50회 소진(`x-ratelimit-remaining: 0`)으로 설계대로 Picsum 폴백(Authorization 헤더 때문에 preflight 1회 더). SEO = preview 가 `/robots.txt` 에 index.html 을 줌 → `public/robots.txt` 추가. 데스크톱 LCP 3.1s = 첫 방문 배경 사진(API → 폴백 → 302 사슬) — 예비 작업으로.
  - 시안 대조(1680 전체 화면): 차이는 이미 기록된 것뿐 — 섹션 1 제목→카드 134(명세) vs 시안 70, 슬라이더 표시 해석, Read more, 오타 수정. 1024·375 레이아웃 정상.
  - 게이트: format·lint·typecheck·단위 79·build·e2e 22(3회 반복 66/66) 초록.
- 모션 개선(8단계 뒤, 사용자 요청 `/emil-design-eng`·`/animate` — 후보 1~5 승인, 탭 슬라이딩·필터 전환·stagger 는 거절 사유와 함께 제외):
  - **기록과 실제의 어긋남 발견 → 수정**: 7단계 "동작 줄이기: 투명도만" 은 실제론 전역 규칙 `transition-duration: 0.01ms !important` 때문에 투명도 전환도 사라졌음. 동작 줄이기는 움직임을 줄이자는 설정이지 전환을 없애자는 설정이 아님 → 전역 규칙에서 transition 시간 강제를 빼고, 이동·크기는 모듈이 transform 을 없애 막음(`--press-scale: 1`, `@starting-style` reduce 분기). Filters 의 `.tabLabel { transition: none }` 도 삭제(색 전환은 남김).
  - 색 바뀜(탭 배경·글자, 입력 테두리, 전송 아이콘 투명도) `150ms ease-out` → `var(--color-duration) ease`(새 토큰 150ms). 링크 hover 색(LEARN MORE·Read more·작가 표기 2곳)·닫기 hover 배경에 같은 전환 — 전엔 즉시 바뀜.
  - 배경 사진 fade 400ms 내장 ease-out → `--ease-out-strong`. 첫 방문에 한 번뿐이라 길이는 그대로.
  - 오류 문구·구독 완료 문구 등장: `@starting-style` opacity 0 + translateY(4px) → 180ms `--ease-out-strong`, 줄이기면 투명도만. 완료 문구는 항상 있는 `role=status` p 안에 조건부 span(`inline-block`)으로 넣어 등장 시점을 만듦 — live region 자체는 그대로.
  - 1680 명세 값 무변화(색·크기·간격 토큰 변경 없음, spec e2e 22 그대로 초록).
  - `e2e/motion.spec.ts` 9개: CDP `Animation.setPlaybackRate(0.1)` 로 늦추고 `getAnimations()` 의 CSSTransition 속성을 읽음(전환 중 computed 값은 시점마다 흔들려 안 씀). 기본·줄이기 × 다이얼로그·오류 문구(+다음 섹션 위치 그대로)·완료 문구·탭 색(곡선 ease 까지), 링크 hover.
  - 네거티브 컨트롤: `src` 를 변경 전으로 되돌리면 7개 실패(통과 2개 = 원래 있던 기본 다이얼로그·기본 탭 색). Filters 만 되돌리면 탭 곡선 단언으로 기본도 실패.
  - 별도 패스 리뷰(code-reviewer) 중요 1·사소 4, 차단 없음:
    1. 반영: 줄이기에서 누름 크기 변화를 막는 건 이제 `--press-scale: 1` 하나인데 시험이 안 봄(`check({force})`·`mouse.down` 은 headless 에서 `:active` 를 못 만듦) → 토큰 계산값을 기본·줄이기로 단언. 빌드가 `0.97` 을 `.97` 로 줄여 숫자로 비교. NC: reduce 블록 삭제 → 실패.
    2. 반영: 링크 hover 시험이 이름(150ms)과 달리 속성만 봄 → 길이 150·곡선 ease 까지. NC: `--color-duration` 300ms → 실패.
    3. 안 고침(기록): 전역 가드가 빠져 앞으로 토큰을 안 거치는 transform 전환을 넣으면 줄이기에서 살아남 — 지금은 해당 없음(리뷰가 src·Radix 훑음). 사고가 생기면 기계적 가드로.
    4. 한계: 줄이기에서도 `none`↔`scale(1)` 전환 객체는 생김(눈에 안 보임), `::backdrop` 전환·크레딧 링크·사진 fade 곡선은 시험 밖, chromium 만.
  - 게이트: format·lint·typecheck·단위 79·build·e2e 33(22 + 모션 11) 초록.
  - 확인 못 함: 실제 느낌(느리게 재생해 눈으로), Safari·Firefox `@starting-style`(미지원이면 모션 없이 바로 보임 — 기능 손실 없음), 실기기 터치.
- 사용자 피드백 5건(12-16):
  1. 연도 핸들 4개 → 사용자 설명: 슬라이더가 아니라 네 지점을 차례로 누르는 범위 선택. `YearRangePicker`(버튼 4·트랙·선택 구간, Zeplin 중심 25·141·265·383), `YEAR_POINTS`·가장 가까운 지점 보정, push 히스토리. `@radix-ui/react-slider` 제거. test-first(단위 15 실패 확인 후 구현).
  2. **새로고침하면 화면이 밀림 → 원인: 결정 12 의 대체 글꼴 메트릭 보정이 구현되지 않았음.** 1280 실측(느린 네트워크·스크롤 후 새로고침): 글꼴 도착 순간 섹션 2 본문이 3줄 → 4줄(90 → 120), 섹션 583 → 614 로 아래 전체가 31px 밀림. 1680 은 섹션 높이 고정이라 8단계 CLS(1680·375)에서 못 봄. → `@font-face` '… Fallback'(Arial/Liberation Sans 로컬 + size-adjust 등, 값은 페이지 글자 전체 canvas 실측). 후: 6폭(1680~375) 섹션·글자 블록 49개 높이 실제 글꼴과 동일. `e2e/fonts.spec.ts` 5폭.
     - **내 실수**: 처음 `@font-face` 를 `global.css` 의 `@import './tokens.css'` 앞에 넣어 tokens import 가 무시됨(규칙 뒤 @import 는 무효) → 화면 전체가 깨짐. 측정 숫자가 명세와 전혀 달라(1680 섹션 378/215/582) 알아채고 수정. 재발 방지: CSS 를 끼워 넣을 땐 파일 머리의 @import 묶음 뒤인지 본다.
     - 사용자의 dev 서버(5173)에서도 깨져 보였던 건 같은 원인.
  3. Read more 제거, 카드 전체 클릭 → 제목 버튼 + `::after` 덮개, 끄는 중 커서 grabbing 은 덮개까지. 레일 끌기와 클릭 구분 기존 그대로(e2e 로 카드 이미지 위 끌기 → 안 열림, 이미지·본문·연도 클릭 → 열림·Esc 뒤 제목 버튼 포커스). `useIsClamped` 삭제.
     4·5. 레일 스크롤바 숨김(결정 18). 끄는 중 바뀌는 건 커서·스냅·선택 막기뿐이고, 보이던 변화는 macOS 오버레이 스크롤바였음 — 숨김으로 같이 해결.
  - 네거티브 컨트롤: 대체 글꼴 스택 빼기 → fonts 5 실패, scrollbar thin → 실패, `::after` inset auto → 카드 클릭 실패. 연도는 test-first.
  - 게이트: format·lint·typecheck·단위 81·build·e2e 40 초록. 1680 시안 대조 스크린샷(1000→1300 선택) 시안과 같음.
  - 남은 것: 별도 패스 리뷰, 커밋 승인, push 여부, 9단계.
- 레이아웃 시프트 점검(`/fix-layout-shift`, 12-16): 하네스(Playwright, Slow 4G 562.5ms·1.6/0.75Mbps×0.9, 캐시 끔, 390 모바일 CPU×4·1440, layout-shift 관찰 + 영상, 로드 뒤 스크롤·흐름: 뉴스레터 오류→완료, Oceania→1000→1300→결과 없음→Reset, LEARN MORE hover, 카드 열기·닫기).
  - before: 로드 시프트 0·CLS 0(두 폭, 대체 글꼴 보정 효과). 흐름 390 에서 3건 — 오류 문구가 생기며 섹션 3 이 27px, 완료 문구에 19px 밀림(섹션 2 가 좁은 폭에선 내용 높이). 1440 은 min-height 가 흡수해 0.
  - 고침: `NewsletterForm` 문구 두 개를 한 칸(`.message`, grid 겹침, `min-height: 1lh`)에 — 자리를 늘 잡아 둠(숨김·페이드 아님). 대가: 문구가 없을 때도 한 줄(19px) 빈 자리. 1680 은 섹션 min-height 740 안이라 명세 기하 무변화(spec e2e 초록).
  - after: 두 폭 로드·흐름 시프트 0. 비교 영상 scratchpad(세션 한정). 회귀 e2e "뉴스레터 문구 자리"(390) — 고치기 전 2363→2390 실패 확인.
  - 게이트: 단위 81·e2e 41 초록.
- 새로고침 때 섹션 2 사진이 올라갔다 내려옴(사용자 신고, Aside, 12-16):
  - headless 로는 재현 안 됨(사진 상자 위치 매 프레임 그대로). 사용자 탭 주소가 `?from=1700#places` 였다 — 해시가 조건.
  - 원인: `App.tsx` 해시 이동(`scrollIntoView`)이 새로고침에도 돌아 섹션 3(1396)으로 갔다가, 한 프레임 뒤 브라우저가 직전 위치(예 600)를 되살림. 움직인 건 사진이 아니라 페이지 전체. Aside 새 context 에서 프레임 기록으로 확인.
  - 고침: 해시 이동은 `PerformanceNavigationTiming.type === 'navigate'`(링크로 처음 들어옴)일 때만. 새로고침·뒤로 가기는 브라우저 복원에 맡김.
  - 시험: e2e "#places 주소를 새로고침하면 … 튀지 않는다" — 고치기 전 실패(300 기대, 1600) 확인. 후 Aside 실측: 0·600·1444 에서 새로고침, 첫 프레임부터 그 위치, 1396 경유 없음.
- 별도 패스 리뷰(code-reviewer, 피드백 5건 변경분, 12-16) — 차단 0·중요 4·사소 6:
  1. 반영: Esc 취소가 지점 버튼 포커스일 때만(Safari·Firefox 는 클릭에 포커스 안 줌) → 대기 중에만 문서 keydown 으로.
  2. 반영: 대기(시작점만) 상태가 대륙 변경·Reset·뒤로 가기 뒤에도 남아 지점 표시와 실제 범위가 어긋남 → 대기 중 지점 밖 pointerdown·focusin·popstate 에 취소.
  3. 반영(사용자 결정): 지점 `aria-pressed` 는 범위의 끝점만(기본 1000·2000, 대기 중엔 시작점), 검정 표시는 `data-in-range` 로 분리(화면 무변화 — spec e2e 색 단언 초록). live region 이 적용 'Showing A to B.'·취소 'Cancelled.' 를 알림. 안내는 그 범위일 때만 보여 뒤로 가기·Reset 뒤 낡은 말이 남지 않음. 단위 1개 test-first(고치기 전 실패 확인), 게이트 단위 84·e2e 42 초록.
  4. 반영(사용자 결정): 옛 URL 을 양 끝 따로 가장 가까운 지점에 붙이면 `from=1550&to=1560` → 1700~1700(0개) → from 은 아래·to 는 위 지점으로 감쌈. 빈 결과 시험 URL 을 `to=1800` → `to=1700`(옛 규칙에서 같은 값).
  - 사소 5~10 은 기록만: fonts.spec 엄격 비교의 Linux 메트릭 차(첫 CI 에서 확인), `useUrlFilters` 의 안 쓰는 'none'·'replace', 카드 덮개로 본문 글 선택 불가, 열기 버튼 이름 = 제목, forced-colors 트랙, 320 폭 두 줄 문구.
  - test-first: 새 단위 3개가 고치기 전 실패(Esc 밖 포커스·대기 해제·감싸기) 확인. 게이트: format·lint·typecheck·단위 83·build·e2e 42 초록.
- 연도 선택 구간 모션(12-17, 사용자 승인 — 명세 유지 범위 후보 중 추천 1만): `.range` 를 `left`·`width` 대신 `transform: translateX() scaleX()` 로 그려 구간이 늘고 줄며 이동. 200ms `--ease-in-out-strong`(0.77,0,0.175,1 — 화면 위 모양 바뀜, 토큰 추가). 동작 줄이기면 전환 없음. 끝 위치는 명세 그대로(spec e2e 초록).
  - test-first: motion e2e(기본 transform·곡선 / 줄이기 전환 없음) — 기본은 구현 전 실패, 줄이기는 reduce 블록 빼면 실패(NC). interactions 의 구간 위치 단언은 전환이 끝난 뒤 재게 바꿈.
  - 게이트: format·lint·typecheck·단위 84·build·e2e 44 초록. 느낌(2~5배 느리게 눈으로)은 확인 못 함.
  - 뺀 후보와 이유: 카드 차례 등장(첫 로드 억제·측정 충돌로 비용 큼), 커서·자석·기울기(명세 밖 화면 변화), 스크롤 등장, 이미지 hover 확대(hover 결정 번복), 다이얼로그 카드 원점(모달은 가운데), #places smooth 스크롤(새로고침 튐 수정과 충돌).
- 첫 CI·배포(12-17): 공개 저장소 `oth54477/dfluid-assignment` push(사용자 승인, 히스토리 전체 키·회사 메일 0건 확인 후). 첫 CI 에서 `fonts.spec` 은 Linux 도 통과, e2e 1개 실패 — "#places 새로고침 튀지 않음"(0 기대 300).
  - Vercel production `https://dfluid-assignment-zeta.vercel.app`(사용자 승인 — CLI, 키는 `--type config` 공개 변수, 결정 15). 배포본 headless 확인: 섹션 860·740·863, 카드 12, 깨진 이미지 0, Asia 필터 4장. Unsplash 403 = 데모 키 시간당 50회 소진(`x-ratelimit-remaining: 0`) — picsum 대체로 설계대로 뜸.
- 새로고침 스크롤 복원 경쟁(12-17, 사용자 결정: 복원 직접 관리):
  - 로컬 부하(workers 8) 재현 24회 중 11회. 처음 가설 "page.reload 가 스크롤 기록 전에 떠남" → 페이지 안 `location.reload()` 로도 27/60 실패해 기각. 기록: 실패·성공 모두 load 때 문서 높이 600(창 높이) — **React 가 load 뒤 그려** 복원 순간 문서가 짧으면 0.
  - 시도 2 `flushSync` 첫 렌더(DOMContentLoaded 전 높이 2463) → 새로고침 30/30 이 0→1600→300 프레임(브라우저가 먼저 #places 로 앵커 이동) — 12-16 튐 재발이라 버림.
  - 시도 3 `history.scrollRestoration='manual'` + 앱 복원 → 부하 120 통과했으나 별도 패스 리뷰 중요: 같은 문서 안 뒤로 가기(LEARN MORE 앵커·필터 pushState) 복원이 사라짐 → 버림. 새 e2e "앵커로 내려갔다 뒤로 → 원래 위치" 가 manual 이면 실패함을 확인(NC).
  - 고침(최종): 자동 복원은 그대로, `pagehide` 에 `sessionStorage['dfluid:scroll:'+href]` 저장 → App `useLayoutEffect`(그리기 전)에서 reload·back_forward 면 그 값으로 먼저 맞춤(브라우저가 같은 값으로 늦게 복원해도 안 움직임, 포기한 경우만 메움). 첫 진입이면 해시 요소. pagehide 안 `history.replaceState` 는 다음 문서로 안 이어졌음(state null) → sessionStorage.
  - 대가: 같은 주소 항목들은 값 하나를 함께 쓰고, 문서를 떠나지 않고 지나간 항목(pushState·앵커)은 값이 없거나 낡을 수 있음 — 그땐 예전 값으로 갔다 브라우저 복원으로 옮겨질 수 있음(드묾, 실측 안 함).
  - 시험: 새로고침 시험에 CPU 20배 스로틀(경쟁 강제) — 옛 코드 10회 중 8회 실패, 새 코드 10/10. 6배는 3/10 이라 부족. 새 e2e 2개: 다른 문서 뒤로 가기(Playwright Chromium 은 bfcache 를 끈 채 뜸 — 리뷰 확인), 같은 문서 앵커 뒤로 가기. 프레임 기록(시도 3 때) 30회 모두 내용 보이는 첫 프레임부터 300.
  - 게이트: format·lint·typecheck·단위 84·build·e2e 50(탭 미끄러짐 포함) 초록.
- 대륙 탭 검정 배경 미끄러짐(12-17, 사용자 승인 — 제안 2): 활성 탭 배경을 탭 아래 표시 요소 하나(`data-indicator`, aria-hidden)로 그리고 `transform: translateX(--x)` + `width(--w)` 200ms `--ease-in-out-strong`(연도 구간과 같은 문법). 폭은 scaleX 면 둥근 끝이 찌그러져 width. 동작 줄이기면 바로. forced-colors 에선 숨기고 기존 Highlight.
  - 자리는 `getBoundingClientRect`(fieldset 기준 + scrollLeft) — `offsetLeft` 는 정수 반올림으로 0.44px 어긋났음. 후 1680·1024·375·320 다섯 탭 오차 0. 640 이하 가로 스크롤 틀 안에서도 따라감.
  - 크기 변화(반응형·글꼴 도착)는 ResizeObserver 로 전환 없이. 처음엔 값이 바뀔 때마다 관찰을 다시 걸어 곧바로 온 콜백이 막 시작한 미끄러짐을 끊었음 → 관찰은 마운트 때 한 번.
  - test-first: motion e2e(기본 transform·width·곡선 / 줄이기 없음 / 로드·공유 링크 제자리), 탭 글자 색 시험은 키보드 선택(hover 배경 전환 배제), spec e2e 활성 탭 배경 단언을 표시 요소로 옮기고 자리·크기 = 활성 탭(0.05px). 구현 전 7개 실패 확인.
  - NC: reduce 블록 빼기 → 실패, 크기 변화 때 전환 끄기 빼기 → 실패. 첫 자리 전환 막는 `data-animate` 는 빼도 통과 → 필요 없어 지움(첫 자리는 그리기 전 useLayoutEffect, 첫 스타일 계산엔 전환 없음).
- 별도 패스 리뷰 2(탭 미끄러짐 + 스크롤 보조, 12-17) — 차단 0, 5건 모두 다음 세션에 반영(아래 "리뷰 2 반영"):
  1. 중요: 미끄러지는 동안 글자 색(150ms ease)과 검정 배경(200ms ease-in-out-strong)이 어긋나 2~4프레임 글자가 안 보임(All→Oceania, 84~116ms 새 탭 글자 #d9~#f7 인데 배경 덮음 0, 옛 탭은 검정 위 회색). 시험은 속성·곡선만 봐 못 잡음. 후보: 타이밍 맞추기(부분 덮임 프레임은 남음) / 흰 글자 층을 배경 모양으로 clip / mix-blend-mode(명세 색 단언 대상 바뀜 — 명세 우선 검토).
  2. 사소: 누름 피드백 `.tab:active .tabLabel scale` 이 글자만 줄고 배경은 그대로(전엔 알약 전체).
  3. 사소: 첫 로드 미끄러짐을 막는 건 "그리기 전 배치" 가 아니라 ResizeObserver 첫 콜백의 transition none(주석 틀림). 로드 시험 본문의 slowMotion 은 로드 뒤라 무의미.
  4. 사소(추정): fonts.ready 직후 한 프레임 RO 전이라 0.72px·폭 2.45px 어긋남(12회 중 5회) — spec 0.05 단언 불안정 가능(실제 30/30 통과).
  5. 스크롤 보조: 같은 주소 여러 항목이면 낡은 값으로 가고 Chromium 이 바로잡지 않음(주석 "브라우저 복원으로 옮겨질 수 있다" 틀림) — 보조 없을 때도 0 이라 회귀는 아님. 주석 고칠 것. 탭 복제(추정).
  - 리뷰 확인: 640 이하 스크롤 틀 위치 0, hover·forced-colors·연속 선택·StrictMode 무결, 뒤로 오면 시험 NC 유효, 바닥 새로고침 1·20배 튐 없음. Firefox·Safari 못 잼.
- 리뷰 2 반영(12-17):
  1. 글자색 — PLAN 결정 23(흰 글자 층 clip). test-first: 새 e2e(한 프레임 안 배경 사각형 vs 계산된 `clip-path` 를 탭 폭으로 푼 흰 글자 구간, 6회 표본·미끄러지는 도중 확인)가 구현 전 실패. NC: clip 제거·배경만 따로 600ms 전환 — 둘 다 실패. 처음 쓴 시험은 변수값으로 구간을 계산해 NC 가 통과(동어반복) → 실제 계산된 clip-path 를 읽게 고침. 0.05배속 중간 프레임 스크린샷: 배경 안 "Ameri" 흰색·밖 "ca" 검정.
  2. 누름 — 고른 탭을 누르면 `.tabs:has(.tab:active > .radio:checked) .indicator { scale }`(개별 속성이라 자리 이동과 안 섞임). e2e 추가, NC(규칙 제거) 실패.
  3. 주석 바로잡음(첫 미끄러짐을 막는 건 RO 첫 콜백). 로드 시험의 slowMotion 을 문서 열기 전으로 — NC(RO 의 transition none 제거) 이제 실패.
  4. spec 색 시험의 배경 자리 단언을 `expect.poll` 로(글꼴 도착 직후 RO 전 한 프레임).
  5. scrollRestoration 주석: 같은 주소 여러 항목이면 낡은 값으로 가고 Chromium 은 안 바로잡음(보조 없어도 0 이라 회귀 아님), 탭 복제는 추정.
  - 단위 시험의 탭 이름을 textContent 대신 접근 이름 정확 일치로(복제 층이 'AllAll' 로 잡힘) — NC(aria-hidden 제거) 실패. spec 탭 칸 locator 를 `label input + span` 으로.
  - 게이트: format·lint·typecheck·단위 84·build·e2e 52 초록, 탭 관련 e2e `--repeat-each=10 --workers=8` 100/100. 못 함: Firefox·Safari(`@property`·`:has` 지원 범위 안이나 미측정), 실제 느낌.
  - 이전 세션이 남긴 vite preview(4399, 옛 scratchpad 빌드)가 e2e 서버를 막아 종료.
- 별도 패스 리뷰 3(clip 변경, 12-17) — 중요 3·사소 1, 모두 반영:
  1. 고른 탭 누름 때 검정 배경이 왼쪽으로 밀림(Oceania 9.7px = 0.03·x) — 개별 속성 `scale` 이 `transform: translateX()` 바깥에 적용돼 기준점이 x 만큼 왼쪽. `translate: var(--tab-x) 0` 개별 속성으로 바꿔 가운데 기준.
  2. 누름 시험이 x≈5 인 All 만 눌러 못 잡음 → Oceania 를 고르고 눌러 배경·글자 칸 가운데·폭 비교(0.5px). 고치기 전 실패 확인.
  3. 흰 글자 시험이 "흰 글자 ⊂ 배경" 한 방향만 → 멈춘 뒤 고른 탭은 흰 글자 = 탭 전체, 나머지 없음 단언 추가. NC `clip-path: inset(0 100% 0 0)` 가 처음엔 엉뚱한 단언에서 실패 — 파서가 `round` 없는 `inset()` 을 "잘림 없음" 으로 읽음. 정규식·1~4값 축약 풀이를 고친 뒤 의도한 단언에서 실패. clip 제거·배경만 600ms NC 도 다시 실패 확인.
  4. 복제 글자 `user-select: none`(페이지 내 찾기 두 번 맞음은 남음 — 미측정).
  - 리뷰 확인 무결: 320·360 폭 scrollLeft 0↔42 에서 배경·글자 칸 차 0.001px, 첫 로드 8프레임 일치·전환 0, 명세 색, forced-colors, 동작 줄이기.
  - 게이트: format·lint·typecheck·단위 84·build·e2e 52 초록, 탭 e2e `--repeat-each=10 --workers=8` 100/100.
- favicon(12-17, 사용자 선택: 검정 알약): `public/favicon.svg` — 검정 원(옅은 흰 테두리, 어두운 탭 대비)에 흰 렌즈 고리, 글꼴 없이 도형만. 이전엔 link 없음 → 배포본 `/favicon.ico` 404. e2e(link·200·image/svg+xml·같은 출처 실패 요청 0) test-first 실패 확인, NC(없는 파일) 실패. 16·32·64px 흰·어두운 바탕 눈 확인. 게이트 단위 84·e2e 53 초록.
- 배포(12-17, 사용자 승인): 1cb372f push → CI run 49843778765 초록(check·e2e — 첫 run 의 새로고침 시험 실패 해소). `vercel deploy --prod` → zeta 별칭 Ready. 배포본 headless: 탭 로드 자리 차 0·미끄러짐 중 --tab-x·--tab-w 전환·멈춘 뒤 흰 글자 Oceania 전체·누름 가운데 차 0.01px, 1200 스크롤 새로고침 1200 유지, 같은 출처 실패 요청 0·콘솔 오류 0, /favicon.svg 200 image/svg+xml.
- 연도 드래그(PLAN 결정 22, 12-17): 지점에서 눌러 끌면 가장 가까운 지점까지 미리보기, 다른 지점에서 놓으면 범위(push 1회). 3px 넘게 움직여야 끌기, 움직였다 같은 지점으로 돌아오면 시작점 대기, 끄는 중 Esc·뒤로 가기는 취소. `.points` 에 `touch-action: pan-y`·`user-select: none`.
  - test-first: 마우스 e2e 3개 구현 전 실패. 첫 구현은 jsdom(폭 0)에서 놓을 때 위치 판정이 NaN → 1000 으로 잡혀 단위 4개 실패 → "움직였을 때만 끌기" 로.
  - 별도 패스 리뷰 4(12-17) 중요 3: ① 터치 끌기 적용은 click 이 안 와 swallowClick 이 남아 다음 키보드 Enter 를 삼킴 ② 터치로 같은 지점에 돌아와 놓으면 대기 안 됨(click 에 맡겼으므로) ③ 빠른 플릭(CDP 로 누름·이동·놓음 한꺼번에)은 pointerup 이 낡은 state(moved=false)를 읽어 클릭 처리. 사소: 놓는 이벤트 잃음(lostpointercapture·buttons 0), 두 번째 손가락이 swallow 리셋, 끄는 중 popstate.
  - 반영: 판정 정보를 ref 로, pointerup 에서 그 이벤트 좌표까지 반영해 끝냄(click 에 기대지 않음). click 삼킴은 같은 작업(task)만 — setTimeout 0 에서 풀어 키보드 click 은 살아 있음. 돌아와 놓으면 직접 setStart. Esc·popstate 는 끄는 중에도 취소. isPrimary·button 검사를 먼저. lostpointercapture·buttons 0 이면 끝냄.
  - 시험 추가: 빠른 플릭(CDP), 터치 끌기 적용 뒤 키보드 Enter, 터치 같은 지점 복귀(hasTouch + CDP touch), 마우스 끌기·Esc 뒤 키보드 Enter, 거꾸로 push 1회·대기 아님. 새 3개(플릭·터치 2) 구현 전 실패 확인. NC: 삼킴을 안 풀면 4 실패, 복귀 대기 제거하면 마우스·터치 2 실패, 캡처 제거·삼킴 제거(이전 구현) 실패.
  - emil 검토 반영(사용자 요청 "명세 지키며 개선"): 끄는 동안 구간 전환을 200ms in-out → 150ms ease-out(`data-dragging`) — in-out 200ms 는 50ms 에 5%, ease-out 150ms 는 88%. 끄는 동안 `cursor: grabbing`. 두 번 누르기 전환은 그대로.
  - 게이트: format·lint·typecheck·단위 84·build·e2e 62 초록, 연도 e2e `--repeat-each=10 --workers=8` 120/120. 못 함: 실기기 터치(CDP 흉내만), Firefox·Safari.
  - 회귀(사용자 발견 12-17): 1000 누르고 1700 을 누르면 1000 이 깜빡이고 구간이 1300 쯤에서 양쪽으로 차오름 — pointerdown 에서 미리보기를 켜 누르는 순간 범위가 1700 한 점이 됐다가, 놓을 때 [1000,1700] 으로 translate·scale 이 함께 보간됨. 미리보기는 3px 넘게 움직인 뒤부터로. e2e(누르는 동안 1000 검정, 0.1배속 차오름 5표본 왼쪽 끝 1000 고정) 고치기 전 실패. 배포본(끌기 없음)은 같은 측정에서 정상(왼쪽 끝 0.0, 폭 0→204).
