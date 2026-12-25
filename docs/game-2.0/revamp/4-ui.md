# 작업서 4 · 화면 통일

[개편 작업계획서](../revamp-plan.md) · 현행 부품과 토큰은 [디자인 시스템](../../design-system/README.md)에서 확인한다.

## UI 1 · 표시와 버튼 통일

**왜.** 창마다 버튼 순서, 닫는 방법, 날짜 모양이 달라서 매번 다시 읽어야 한다.

| 항목 | 지금 | 맞출 모양 | 고칠 곳 |
|---|---|---|---|
| 버튼 순서 | 속보만 주 버튼(`관련 종목 보기`)이 왼쪽. 지난 소식에서 열면 `요약으로` 하나 | 주 버튼은 오른쪽. 열 너비도 함께 뒤집는다 | [EventModal.tsx](../../../src/ui/EventModal.tsx) `news-actions`, `src/ui/event-layout.css` |
| 창 닫기 | 결산은 X와 닫기, 속보는 닫기만 | 속보에도 머리줄 X를 더한다. X는 닫을 수 없는 창에서만 뺀다 | [EventModal.tsx](../../../src/ui/EventModal.tsx)의 머리줄. [Settle.tsx](../../../src/ui/Settle.tsx)는 이미 맞다 |
| 날짜 | 시계와 대부분의 창·목록은 `1월 23일 금`, 결산·예정 공시·복귀 요약·결산 카드는 `1월 20일 화요일`, 약속 문장은 `1월 20일(화)`. [한 화면에 섞인 예](captures/3-loss-day.jpg) | 시계는 `1월 23일 금`, 문장과 창은 `1월 23일(금)` | [format.ts](../../../src/ui/format.ts) `dateLabel`을 괄호형으로 바꾸고 시계용 `clockDateLabel`을 더한다. `App.tsx`의 시계 7곳, `Settle.tsx`, `scheduledCompanyNews.ts`, `lifeStoryBundle.ts`, `BackView.tsx`, `shareCard.ts`, `CardPreview.tsx`, `DexView.tsx` |
| 등락률 부호 | 2.0의 종목 상세와 공시 결과만 금액 옆 괄호 안에 부호가 있음 | 괄호 안에는 부호를 쓰지 않는다. 등락률만 따로 쓸 때는 부호를 둔다 | [StockDetail.tsx](../../../src/ui/StockDetail.tsx), `src/ui/CompanyAnnouncement.tsx` |
| 주문 화면 | 주문·상환·완료로 넘어갈 때 창이 42px 낮아지고 앱 머리줄(`주식`, X, 손잡이)이 사라짐. 주문의 머리줄(뒤로, 제목, 1주 가격)은 있음 | 창의 자리와 앱 머리줄을 상세와 같게 둔다. 키보드가 올라온 동안만 지금처럼 접는다 | `src/ui/broker-trade.css`, `src/ui/style.css`의 주문 중 알림 자리. [StockDetail.tsx](../../../src/ui/StockDetail.tsx)는 저장 중 닫기 잠금만 |
| 업종 필터 | 오른쪽에 더 있는지 알 수 없음 | 줄의 양 끝을 흐리게 하고 끝에 여백을 둔다 | `src/ui/investment-readability.css`의 업종 줄 |
| 금액 | 오늘의 생활에 `시급 20,000원`과 `하루 1만 원 절약`이 섞임. 만 원 규칙이 `RecoveryBudget.tsx`와 `employmentPlay.ts`에 따로 있음 | 잔액·결산·영수증은 전체 숫자, 선택지는 만 원 단위. 한 묶음의 선택지 가운데 하나라도 만 원으로 나누어지지 않으면 묶음 전체를 전체 숫자로 | [format.ts](../../../src/ui/format.ts)에 `choiceWon`을 두고 `EveningLife.tsx`, `RecoveryBudget.tsx`, `employmentPlay.ts`, `LifeCard.tsx`, `WeekendPlaceCard.tsx`, `BlindDateCard.tsx`에서 쓴다 |
| 하단 버튼 높이 | 390px에서 창은 52(공통 버튼, 종목 상세)·44(속보, 결산, 주문), 장면 위는 56(출근하기, 잠자기)·54(로비)·44(저녁 생활하기·잠자기). 320px에서는 창 버튼이 모두 화면상 44로 같다 | 창의 주 버튼 52, 장면 위 버튼 56 | `src/ui/console-ui.css`에 토큰 `--ui-action-size`, `--ui-scene-action-size`를 두고 각 CSS가 쓴다 |
| 작은 글자 | 나이 전환 조작 줄(`계속 재생`, `다음`)이 14px, 320px 화면에서는 11.5px | 다른 창 버튼과 같은 17px, 320px 화면에서는 15px | `src/ui/chapterInterlude.css` |

현재와 통일안의 비교 이미지, 실측, 항목별 값은 [구현 명세](../../screens/game-2.0/ui-unify/spec.md)에 있다. 표의 "지금"은 `debf26a`의 코드와 실측에 맞춰 고쳤다.

**할 일**

1. `designer`: 실제 부품으로 현재와 통일안을 320px와 390px에서 나란히 만든다. 버튼 순서, 닫기, 주문 화면, 버튼 높이는 여러 화면에 걸치므로 사용자 승인을 받는다.
2. `developer`: 공통 부품과 토큰에서 고친다. 화면별 덮어쓰기를 늘리지 않는다. [행동 목록](../../design-system/actions.json)과 카탈로그를 같은 PR에서 갱신한다.
3. `tester`: 속보, 결산, 생활 카드, 주문, 나이 전환을 같은 조건으로 비교한다.

**검사.** `npm run test:design`, `npm run test:ui:full`, `tests/design/visual.mjs`의 전후 화면 비교. 속보 버튼 순서가 바뀌면 키보드 초점 순서도 확인한다. PR 본문에 「화면 재사용 확인」을 적는다.

**끝 기준.** 표의 아홉 항목이 모든 진입 경로에서 같다. 기준 이미지를 바꾼 곳은 승인 근거가 있다.

## UI 2 · 방향을 정한 뒤 고칠 것

| 문제 | 선택지 | 추천 |
|---|---|---|
| 20시 결산이 늦게 뜬다. 저녁 카드를 21:46까지 두면 결산이 23:44에 나왔다 | 카드가 열린 동안 시계를 멈춘다 / 20시에 결산을 먼저 띄우고 카드는 뒤에 다시 연다 | **정함 (2026-12-25)**: 시계는 그대로 간다. 20시가 되면 카드를 연 채 결산을 그 위에 띄우고, 결산을 닫기 단추·뒤로 가기·Escape로 닫으면 같은 카드가 같은 상태와 초점으로 남아 있다. 시간 규칙과 서버 재생을 바꾸지 않고 결산이 제시간에 나온다. 카드 저장 중이거나 고른 결과를 보는 중이면 끝난 뒤에, 다른 창(기사·주문·이야기·주말)이 열려 있으면 지금처럼 기다린다. 장 마지막 날은 예전처럼 20시에 카드가 닫히고 그해의 마무리로 간다. [인수인계](../../../handoff/features/v2-1-settle-over-card.md) |
| 회사 화면에서 배속을 바꾸려면 메뉴와 설정을 거친다 | 지금 위치 유지 / 메인 화면으로 다시 꺼낸다 | 유지한다. 사용자가 비교를 보고 [설정 안 배치를 승인](../../../handoff/features/timespeed-settings.md)했다. 화면 3으로 빈 시간이 줄어든 뒤에도 불편하면 다시 비교한다 |

결산 시각은 화면 1을 배포한 뒤, 화면 3과 함께 확인한다. 둘 다 저녁의 시간 흐름을 다룬다.
