# 저녁 생활하기

[승인한 화면](evening-preview.md) · [메인과 목록](../../docs/screens/game-2.0/evening-preview/overview.png) · [상세](../../docs/screens/game-2.0/evening-preview/details.png)

## 적용 범위

- 2.0 저녁에 할 수 있는 일이 있으면 집 화면에 생활하기와 잠자기를 한 줄로 둔다. 생활하기는 오늘 · 부업 · 절약 순으로 구성한다. 금액 통합 시안과 공통 색상 변경은 제외한다.
- 20시 결산을 닫고 생활하기 → 오늘 또는 분류 → 상세에서 시간과 효과를 확인한다. 돌아가기와 닫기로 다시 선택하거나 잠자기로 바로 다음 날을 시작한다.
- 직장인의 대리운전, 은퇴 후 가게 마감, 다음 날부터 시작하는 절약의 원래 조건과 비용·보상을 유지한다. 절약 예정액을 당일 수입으로 더하지 않는다. 주식 화면, 시장·파산 규칙, 저장 형식과 서버는 변경하지 않는다.

## 함께 확인할 흐름

목록·상세를 여는 것만으로 행동을 기록하지 않는다. 실행 시 기존 장부와 저장을 기준으로 완료를 표시한다. 결산은 바뀌지 않고 한 저녁에 한 번만 가능하다. 저장 실패와 재접속, 약속·주말과 마감 시각, 하단 투자 패널, 뒤로 가기와 잠자기를 확인한다.

## 구현과 확인

- [집 화면](../../src/ui/App.tsx)에서 사용할 수 있는 활동을 넘기고 [저녁 창](../../src/ui/EveningLife.tsx)에서 분류와 상세를 표시한다. 상세는 흐르는 시계에 맞춰 종료 시각을 갱신한다. 미실행 상태에서 23시가 되면 창이 닫히고 잠자기로 돌아간다. 당일 가게 마감과 절약은 확정 기록을 다시 볼 수 있다. 대리운전은 기존 주행과 영수증으로 이어진다.
- [자동 재생](../../tests/chapter-recovery-play.mjs)과 [대리운전](../../tests/designated-driver-play.mjs)은 격리된 저장에서 실행한다. [생애 재생](../../tests/lib/recovery-lifetime.mjs)은 29세 새 게임부터 67세 저녁과 일대기, 투자 성적 저장을 거친다.
- [저장 충돌](../../src/ui/recoveryPlay.test.ts)은 20시 결산을 저장한 뒤 두 활동을 각각 저장하지 못한 경우를 확인한다. 시간·금액·장부·완료 기록을 기존 저장과 비교한다.

### 재검사

```sh
npm run build:chapters
npm test
npm run test:ui
RECOVERY_SHOTS=out/evening-life/final/recovery node tests/chapter-recovery-play.mjs
DRIVE_SHOTS=out/evening-life/final/drive node tests/designated-driver-play.mjs
STORY_RECOVERY=1 STORY_WIDTH=320 node tests/blind-date-life-play.mjs
STORY_RECOVERY=1 STORY_WIDTH=390 node tests/blind-date-life-play.mjs
# OLD_BUILD에 변경 전 2.0 정적 빌드의 경로를 지정한다.
RECOVERY_KEEP_SW=1 RECOVERY_COMPAT_OLD_BUILD="$OLD_BUILD" node tests/chapter-recovery-compat-check.mjs
```

## 검수 빌드

- 2.0 `index-CJEXputi.js`, `index-DjTSM4mr.css`의 파일 297개를 재빌드 결과와 대조했다. 앱 70개 파일 760건, Chrome 159의 기본 화면 58개와 두 크기의 나이 전환 네 번, 가게 마감과 일대기 저장이 통과했다.
- 320×568과 390×844에서 메인 버튼과 하단 자산 띠, 키보드·브라우저 뒤로 가기, 상세 취소, 장부·완료 후 다시 열기, 잠자기, 대리운전과 약속을 확인했다. 영역 겹침·이탈·44px 누름 영역 문제는 0건이었다. 실제 픽셀 좌표의 변환 오차는 0.001px까지 허용했다.
- 390×844에서 22시 58분부터 절약 상세의 시간이 따라가고 23시에 실행 없이 잠자기로 돌아왔다. 금요일에 계획을 세우면 주말 유료 경마가 잠기고 관전할 수 있었다. 15,000원 채무에서 가게 마감 뒤 정상 결산을 거쳐 851원 1주를 다시 매수했다.
- 직전 공개판 `index-BXvv8oqS.js`의 활성 서비스 워커와 캐시를 유지해 기존 44,650원 매수와 장부, 추가 매수와 재접속을 확인했다. 실기기와 스피커 청감은 미검증이다.

| 화면 | 메인 | 오늘 | 부업 상세 | 절약 상세 |
| --- | --- | --- | --- | --- |
| 320×568 | [집](../../docs/screens/game-2.0/evening-life/home-320.png) | [목록](../../docs/screens/game-2.0/evening-life/today-320.png) | [가게 마감](../../docs/screens/game-2.0/evening-life/job-320.png) | [일주일 절약](../../docs/screens/game-2.0/evening-life/save-320.png) |
| 390×844 | [집](../../docs/screens/game-2.0/evening-life/home-390.png) | [목록](../../docs/screens/game-2.0/evening-life/today-390.png) | [가게 마감](../../docs/screens/game-2.0/evening-life/job-390.png) | [일주일 절약](../../docs/screens/game-2.0/evening-life/save-390.png) |
