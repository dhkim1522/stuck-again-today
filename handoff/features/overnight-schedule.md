# 자정의 날짜와 놓친 발표

## 플레이 흐름

- 2.0 상단 시계와 메뉴의 일정 날짜가 같은 게임 달력을 쓴다. 금요일 23:59 다음 분에 둘 다 토요일 00:00으로 바뀐다. 잠자기나 02:00 강제 취침으로 주말을 건너뛰면 월요일 07:00을 표시한다.
- 금요일의 `오늘`에서 읽을 수 있던 예고된 공식 발표를 자정 이후에는 `놓친 발표`에서 확인한다. 발표 날짜와 시각은 원래 기사 그대로다. 1월 16일 배달이요 14:22 실적은 토요일 00:05와 다음 플레이 날짜인 1월 19일 월요일에도 읽을 수 있다.
- 결과를 누르면 기존 기사에서 발표 시점 시세·평가 손익·수채화를 읽고 관련 종목을 열 수 있다. 닫기, Escape, 브라우저 뒤로 가기를 누르면 읽은 행에 초점이 돌아오고 `확인함`이 표시된다. 메뉴를 닫고 새로 열면 읽은 발표 행은 사라진다.

## 기록과 경계

- 공개 예고와 결과 기사의 쌍을 기존 공식 발표 일정에서 확인한다. 읽음은 기존 뉴스 기록에 저장하고 `확인함`은 열린 메뉴 세션에서만 유지한다. 발표를 놓칠 당시의 관심·보유 여부와 관계없이 같은 공시를 읽을 수 있다.
- 실제 공개일이 오늘이면 오늘 일정에서 본다. 오늘보다 앞선 공시 중 직전 거래일의 날짜부터 확인한다. 자정을 넘긴 밤에는 현재 거래일 날짜를 하한으로 쓴다. 미래칩스 1월 15일 00:26처럼 전 거래일에 묶인 공시도 실제 공개일로 계산한다.
- 시장 달력, 체결가, 시간 진행과 저장 구조에는 기존 규칙을 사용한다. 메뉴의 기존 일정·생활 약속과 다가오는 일정은 같은 자리에서 확인할 수 있다.

## 재현

- 공개 빌드를 로컬에서 확인하려면 `npm run build:chapters` 뒤 `NEWS_SHOTS=/tmp/overnight-local node tests/chapter-overnight-schedule-check.mjs`를 실행한다.
- 배포본은 `NEWS_SITE=https://stuck-again-today.dhplay.workers.dev/ NEWS_SHOTS=/tmp/overnight-public node tests/chapter-overnight-schedule-check.mjs`로 확인한다.
- Chrome 320×568과 390×844에서 금요일 23:59, 토요일 00:00·00:05, 02:00 강제 취침과 직접 잠자기, 월요일 07:00 이후 이어하기를 재생한다. 장중 발표 원본과 손익, 닫기 세 경로와 초점, 관련 종목으로 이어지는 메뉴 복귀, 읽은 발표와 기간이 지난 미열람 발표의 제외도 확인한다.
- 단위 검사는 `npx vitest run src/ui/scheduledCompanyNews.test.ts`다. 금요일·주말 경계, 00:26 공개, 6월 3일 평일 휴장과 읽음을 확인한다.

[브라우저 검사](../../tests/chapter-overnight-schedule-check.mjs) · [단위 검사](../../src/ui/scheduledCompanyNews.test.ts) · [이전 발표 표식과 일정](announcement-hud.md) · [종목 상세와 메뉴 복귀](stock-detail-menu.md)

[00:05 일정 320px](../../docs/screens/game-2.0/overnight-schedule/midnight-320.png) · [월요일 일정 320px](../../docs/screens/game-2.0/overnight-schedule/monday-schedule-320.png) · [월요일에 다시 연 기사 390px](../../docs/screens/game-2.0/overnight-schedule/monday-result-390.png)

## 공개 반영

- 2026-12-12 병합 `8bc84f3`의 빌드를 공개 Worker `43d033bd-d9e7-496c-a993-b32d966a3bdc`에 배포했다. 공개 엔트리는 `assets/index-X7TVmbYM.js`다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/) · [PR #185](https://github.com/dhkim1522/stuck-again-today/pull/185)
- 독립 검수와 공개 브라우저 재현은 320×568·390×844에서 통과했다. 메인은 별도 공개 Chrome에서 금요일 23:59 저장과 검수 시계를 사용해 00:00 근처부터 실제 버튼으로 `잠자기`, `월요일로 넘기기`, `월요일 시작하기`, `일정`을 조작했다. 월요일 07:00에 배달이요의 발표가 33,100원(−6.6%), 미보유 0주·손익 0원과 함께 열렸다. 닫기 뒤 `확인함`과 행 초점, 메뉴 재열기 뒤 읽은 행이 정리되는 것을 확인했다. 브라우저 검수는 모바일 화면 크기를 사용했다.

## 개발 검수

- `npm run typecheck`, 일정 단위 검사 24건, `git diff --check`를 통과했다. 같은 출시 후보의 기존 주식 화면·기사 회귀는 메인에서 확인했다.
- 출시 후보의 새 브라우저 검사에서 두 크기를 통과했다. `/tmp/overnight-schedule-developer`의 자정·월요일·기사·확인함 캡처를 열어 날짜, 목록, 손익·수채화와 키보드 초점을 확인했다. 공개 URL에서의 재검사와 독립 검수는 메인이 진행한다.
