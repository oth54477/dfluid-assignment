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
