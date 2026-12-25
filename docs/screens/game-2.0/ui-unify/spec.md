# 표시와 버튼 통일 · 구현 명세

[작업서 4 · UI 1](../../../game-2.0/revamp/4-ui.md)의 아홉 항목을 현재 빌드와 통일안 빌드에서 같은 상태로 찍어 비교했다. 통일안은 제품 소스를 잠깐 고쳐 만든 빌드이고, 그 차이는 [proposal.patch](proposal.patch)에 있다. 제품 소스는 되돌렸다. 새 부품이나 새 그림은 없다.

- 기준: 브랜치 `codex/v2.1-ui-unify`, 커밋 `debf26a`. 2.0 세로 화면 320×568과 390×844, Chrome 159 헤드리스.
- 무대는 설계 폭 390으로 그리고 화면에 맞춰 줄인다. 320px에서는 0.821배가 되고 누름 영역 토큰(`--ui-touch`)이 53.6으로 커진다. 아래 표의 "설계"는 CSS 값, "화면"은 실제로 보이는 값이다.

## 비교 이미지

| 항목 | 이미지 | 현재 → 통일안 |
|---|---|---|
| 1 버튼 순서 · 2 창 닫기 | [1-2-breaking.jpg](1-2-breaking.jpg) | 속보의 `관련 종목 보기`가 오른쪽으로 가고 머리줄에 X가 생긴다 |
| 3 날짜 | [3-date.jpg](3-date.jpg) | 결산 `1월 12일 월요일` → `1월 12일(월)`. 시계는 `1월 12일 월` 그대로 |
| 4 등락률 부호 | [4-percent.jpg](4-percent.jpg) | `+1,030원 (+18.4%)` → `+1,030원 (18.4%)` |
| 5 주문 화면 (**보류**) | [5-order-390.jpg](5-order-390.jpg) · [5-order-320.jpg](5-order-320.jpg) | 주문에서도 `주식` 머리줄과 X가 남고 창 높이가 바뀌지 않는다. 적용하지 않았다. [order-header.patch](order-header.patch)로 남겼다 |
| 6 업종 필터 | [6-sector.jpg](6-sector.jpg) | 업종 줄의 양 끝이 흐려진다 |
| 7 금액 | [7-amount.jpg](7-amount.jpg) · [7-amount-life-card.jpg](7-amount-life-card.jpg) | `시급 20,000원` → `시급 2만 원`. `-28,000원`은 그대로 |
| 8 버튼 높이 | [8-height-window.jpg](8-height-window.jpg) · [8-height-scene.jpg](8-height-scene.jpg) | 창의 주 버튼 52, 장면 위 버튼 56 |
| 9 작은 글자 | [9-interlude.jpg](9-interlude.jpg) | 나이 전환 조작 줄 14px → 17px |

다시 만들기는 [capture.mjs](capture.mjs)의 머리 주석 순서를 따른다. 화면별 원본 캡처는 `out/ui-unify/shots/`, 실측은 `out/ui-unify/measure.json`에 생긴다.

## 실측

390px (배율 1). 높이는 px.

| 화면 · 부품 | 현재 | 통일안 |
|---|---|---|
| 속보 `관련 종목 보기`·`닫기` | 44.1, 글자 17 | 52, 글자 17 |
| 속보 머리줄 X | 없음 | 44×44 |
| 결산 `닫기` | 44.1 | 52 |
| 주문 실행 (`1주 매수`) | 44.1, 글자 18 | 52, 글자 18 |
| 종목 상세 `매도`·`매수` | 52, 글자 22 | 52 |
| 나이 전환 도착 창 `닫기` | 52, 글자 22 | 52 |
| 생활 카드 선택지 (두 줄) | 56 | 56 |
| 주식 시트 높이, 상세 → 주문 (보류) | 748 → 706 | 748 → 748. 보류로 지금은 748 → 706 그대로 |
| 나이 전환 조작 줄 | 44, 글자 14 | 44, 글자 17 |
| 로비 `게임 시작` | 54 | 56 |
| 아침 `출근하기` | 56 | 56 |
| 주말 카드 `월요일로 넘기기` (검수 뒤 추가) | 44 | 52 |
| 부업 `퇴근하기` (검수 뒤 추가) | 44 | 52 (56 보류) |
| 부업 정산 `확인` (검수 뒤 추가) | 55 | 52 |
| 경마장 조작 버튼 (검수 뒤 추가) | 48 | 52. 56은 공통 부품 확장이 필요해 보류 |

320px (배율 0.821). 화면에 보이는 값.

| 화면 · 부품 | 현재 | 통일안 |
|---|---|---|
| 속보·결산·주문·종목 상세·도착 창의 주 버튼 | 44.0~44.1 | 44.0 |
| 속보 머리줄 X | 없음 | 44×44 |
| 주식 시트 높이, 상세 → 주문 (보류) | 489.2 → 446.9 | 489.2 → 489.2. 보류로 지금은 489.2 → 446.9 그대로 |
| 나이 전환 조작 줄 글자 | 11.5 | 15 |
| 로비 `게임 시작` | 44.3 | 45.9 |
| 아침 `출근하기` | 45.9 | 45.9 |

320px에서는 창의 주 버튼이 지금도 모두 화면상 44로 같다. 높이 차이는 390px에서만 보인다.

## 항목별 고칠 곳

값과 줄은 모두 [proposal.patch](proposal.patch)에 있다. `git apply`로 그대로 올릴 수 있지만 아래 "함께 고칠 것"까지 해야 검사가 통과한다.

### 1 버튼 순서

- `src/ui/EventModal.tsx` `.news-actions`: `닫기`(또는 `요약으로`)를 먼저, `관련 종목 보기`를 뒤에 렌더한다. 관련 종목이 없으면 지금처럼 버튼 하나다.
- `src/ui/event-layout.css`: `.news-actions`의 열을 `minmax(0, 1fr) minmax(0, 2fr)`로 뒤집는다. 순서만 바꾸면 `닫기`가 넓어지고 주 버튼이 좁아진다.
- 다른 두 버튼 창(나가기 확인, 친구 카드, 지난 소식의 `요약으로`·`다음 소식`)은 이미 주 버튼이 오른쪽이다.

### 2 창 닫기

- `src/ui/EventModal.tsx`: `<PanelHeader title="속보" icon="radio" closeLabel="속보 닫기" onClose={close} />`. 공통 `PanelHeader`가 X를 그린다. 새 부품은 없다.
- `Settle.tsx`는 이미 X와 `닫기`가 있다. 고칠 것이 없다.

### 3 날짜

- `src/ui/format.ts`: `dateLabel`이 `11월 16일(월)`을 내도록 바꾸고, 시계용 `clockDateLabel`(`11월 16일 월`)을 더한다. `appointmentSkipLabel`의 `요일` 접미를 뺀다.
- `src/ui/App.tsx`: 장면 시계에 날짜를 넣는 일곱 곳을 `clockDateLabel`로 바꾼다(시계 문구, 날짜 넘김 연출, 출근길·집 문구, 부업 장면 둘).
- `요일`을 붙이던 곳에서 접미를 뺀다: `Settle.tsx`, `CardPreview.tsx`, `BackView.tsx`, `shareCard.ts`(대체 글과 캔버스 글자), `scheduledCompanyNews.ts`의 `publicationLabel`.
- 형식에 기대던 코드: `lifeStoryBundle.ts`의 정규식 치환을 지운다. `DexView.tsx`의 `.slice(0, -2)`는 괄호를 떼는 `.replace(/\(.\)$/, '')`로 바꾼다. `back.ts`의 `.replace(/^\d+월 /, '')`는 그대로 동작한다.
- `dateLabel`을 쓰는 나머지 창과 목록(뉴스, 일정, 수첩, 도감, 저장 기록, 로비의 저장 줄)은 손대지 않아도 괄호형이 된다.
- 유지: 나이 전환 도착 창의 `2032.01.12`. 연도가 필요한 자리라 그대로 둔다.

### 4 등락률 부호

- `src/ui/StockDetail.tsx`: 금액 옆 괄호를 `plainPct`로. `+1,030원 (18.4%)`.
- `src/ui/CompanyAnnouncement.tsx`: 공시 결과의 괄호도 같은 모양이라 함께 바꾼다.
- 유지: 목록과 결산처럼 등락률만 따로 쓰는 곳은 부호를 둔다. 부호가 없으면 방향을 알 수 없다.

### 5 주문 화면

> **보류.** 커밋 검사(UI 재사용)에 막혀 제품에 넣지 않았다. 아래 변경은 [order-header.patch](order-header.patch)에 있고, 재개 조건은 [기능 인수인계](../../../../handoff/features/ui-unify.md#보류-주문-화면-머리줄)에 있다. 주문 화면의 버튼 높이 52는 8번으로 적용했다.

- `src/ui/broker-trade.css`: 주문·상환·완료에서 시트를 내리고 `주식` 머리줄과 손잡이를 숨기던 블록을 지운다. 시트는 상세와 같은 자리(`inset: var(--phone-top) 0 0`)에 둔다. 숨김과 위로 올리기는 `#stage[data-keyboard-panel="order"]`일 때만 남긴다.
- `src/ui/style.css`: 주문 중 알림을 시트 위로 따로 띄우던 규칙을 지우고, 2.0 알림 규칙의 예외 조건(`:not(:has(~ …))`)을 뺀다. 알림은 상세에서와 같은 자리에 뜬다.
- 주문만 바꾸면 주문 → 완료에서 다시 튀므로 상환(`.trade-repay`)과 완료(`.trade-done`)도 같이 맞췄다.
- `StockDetail.tsx`의 주문 머리줄(뒤로, 제목, 1주 가격)은 지금도 있고 그대로 둔다.

### 6 업종 필터

- `src/ui/investment-readability.css` `.discover-list .sectors`: `mask-image`로 왼쪽 20px, 오른쪽 40px을 흐리게 하고 `padding-inline-end: 44px`을 둔다. 끝까지 밀면 마지막 버튼이 흐림 밖에 놓인다.
- 버튼(`CompactFilterButton`)과 줄의 구조는 그대로다.

### 7 금액

- `src/ui/format.ts`: `choiceWon(amount, together)`와 `signedChoiceWon`을 더한다. `together`의 값이 모두 만 원으로 나누어질 때만 `2만 원`, 아니면 `20,000원`.
- 같은 규칙을 따로 갖고 있던 `RecoveryBudget.tsx`의 `compactWon`과 `employmentPlay.ts`의 `employmentMoney`를 이 함수로 바꾼다.
- 선택지에 쓴다: `EveningLife.tsx`(시급, 절약액), `WeekendPlaceCard.tsx`(비용), `BlindDateCard.tsx`(필요한 현금), `LifeCard.tsx`(선택지 금액은 한 카드의 선택지를 묶음으로).
- 유지(전체 숫자): 잔액, 결산, 영수증, 주가, 갈림길 카드의 실제 비용, 경마 판돈(5,000원이 섞인 묶음).

### 8 하단 버튼 높이

- `src/ui/console-ui.css`: 토큰 둘을 더한다.
  - `--ui-action-size: max(52px, var(--ui-touch));` 창의 주 버튼
  - `--ui-scene-action-size: max(56px, var(--ui-touch));` 장면 위 버튼
- 창: `reading-layout.css`의 속보·생활 카드·결산 버튼과 주문 `.act`, `broker-trade.css`의 주문·상환 `.act`, `investment-readability.css`의 종목 상세 `.act`가 `--ui-action-size`를 쓴다.
- 장면: `lobby.css`의 `--lobby-action-height`(54 → 56)가 `--ui-scene-action-size`를 쓴다. 저녁의 `생활하기`·`잠자기`는 나란히 놓인 작은 버튼 쌍이라 44를 유지한다(메인 결정, [승인한 배치](../../../../handoff/features/evening-preview.md)). `actions.json`의 `scene-action` 허용 차이에 적었다.
- 시안에서 손대지 않았지만 적용할 때 토큰으로 바꿀 곳: `style.css`의 `.btn { height: 52px }`와 `.sleep`·`.go`·`.act { height: 56px }`. 값이 이미 같아 화면은 달라지지 않는다.
- 글자 크기는 표에 없어 그대로 뒀다(속보·결산 17, 주문 18, 종목 상세·도착 창 22).
- 검수 뒤 고침: 속보와 생활 카드의 `event-layout.css`가 `min-height: var(--event-touch)`로 공통 높이를 덮어 390에서 44로 남았다. 덮어쓰기를 지워 52가 됐다. 같은 까닭으로 주말 카드, 부업 정산, 경마장의 최소 높이 덮어쓰기도 지웠다. 근무 장면의 `퇴근하기`도 덮어쓰기를 지워 52다. 장면 위 버튼의 56은 경마장과 함께 공통 버튼 확장이 필요해 보류했다. 자세한 까닭은 [기능 인수인계](../../../../handoff/features/ui-unify.md#결정).

### 9 작은 글자

- `src/ui/chapterInterlude.css`: `.chapter-interlude-controls { font-size: var(--reading-item); }`. 높이 44는 그대로다.

## 공통 부품과 토큰에서 고칠 곳

| 곳 | 내용 |
|---|---|
| `src/ui/console-ui.css` | `--ui-action-size`, `--ui-scene-action-size` 추가 |
| `src/ui/style.css` | `.btn`, `.sleep`, `.go`, `.act`의 높이를 위 토큰으로. 주문 중 알림 자리 규칙 정리 |
| `src/ui/format.ts` | `dateLabel` 형식, `clockDateLabel`, `choiceWon`, `signedChoiceWon` |
| `src/ui/UiChrome.tsx` | 바꾸지 않는다. 속보 X는 기존 `PanelHeader`의 `onClose`로 나온다 |

화면별 덮어쓰기는 늘리지 않았다. 5번은 오히려 주문 화면 전용 덮어쓰기를 지운다.

## 뒤로 가기와 키보드 초점

속보 (실측, 두 폭 같음)

| | 현재 | 통일안 |
|---|---|---|
| 열릴 때 초점 | 창 | 창 |
| Tab 순서 | 창 → 기사 본문 → `관련 종목 보기` → `닫기` | 창 → `속보 닫기`(X) → 기사 본문 → `닫기` → `관련 종목 보기` |
| Esc 뒤 초점 | 직전 조작(하단 투자 띠) | 같음 |

- X, 하단 `닫기`, Esc, 브라우저 뒤로 가기, 바깥 누르기가 모두 같은 `close`를 부른다. 뒤로 가기 단계 수와 우선순위(`useBackStep` 5)는 바뀌지 않는다.
- 달라지는 것은 Tab 순서뿐이다. X가 본문보다 먼저 오고, 마지막 Tab이 `닫기`가 아니라 `관련 종목 보기`에 선다. Shift+Tab으로 창에서 한 번 뒤로 가면 주 버튼이다.
- 처음 초점은 버튼이 아니라 창에 선다. 버튼 순서가 바뀌어도 열자마자 Enter로 종목 화면이 열리는 일은 없다.
- 지난 소식 경로는 `요약으로` 하나라 순서 변화가 없다. X의 이름은 그 경로에서도 `속보 닫기`가 된다. `요약으로`와 같은 동작이므로 이름을 경로에 맞출지는 적용할 때 정한다.

주문 (5번과 함께 **보류**. 저장 중 뒤로 가기를 막는 수정만 적용했다)

- 주문 중에도 `주식` 머리줄 X와 손잡이가 보이고 눌린다. Tab 순서에서 주문 머리줄보다 앞에 온다.
- 주문에서 뒤로 가기와 Esc는 지금처럼 상세로 돌아간다(`useBackStep` 3). 단계 수는 바뀌지 않는다.
- 확인할 것: 주문 중에 X나 손잡이로 시트를 닫으면 주문이 실행되지 않고 닫혀야 하고, 다시 열었을 때 어디가 보이는지 정해야 한다. 저장 중에는 주문 패널만 `inert`라서 X와 손잡이가 눌린다. 저장 중에는 둘 다 막아야 한다.

## 행동 목록과 카탈로그

- `docs/design-system/actions.json`
  - `article`: 상태에 머리줄 X를 포함해 다시 찍는다. 허용 차이 `관련 종목 유무`는 그대로다(버튼 하나 또는 둘).
  - `stock-detail`: `주문` 상태가 시트 높이와 앱 머리줄을 유지한다고 적는다. (5번과 함께 보류, `order-header.patch`에 있다)
  - `scene-clock`: 시계만 공백형 날짜를 쓴다는 것을 허용 차이로 적는다.
  - 새 행동이나 새 부품은 없다. `scripts/policy/ui-registry.mjs`에 더할 것이 없다.
- `tests/design/catalog.tsx`: 실제 부품을 그리므로 속보, 종목 상세, 장면 버튼 항목이 바뀐 모양으로 나온다. `npm run test:design`으로 확인한다.
- `docs/design-system/TOKENS.md`: 토큰 둘이 늘어 `node scripts/design/tokens.mjs`로 다시 만든다.
- `docs/design-system/visual-approvals.json`: 화면 비교 기준이 여러 장 바뀐다. 사용자 승인을 받은 뒤 README의 절차대로 선행 PR에서 조건별 승인을 적는다. 같은 PR에서 기준을 바꿔 통과시키지 않는다.
- `docs/pixel/UI_RULES.md`
  - 164행 "하단 왼쪽에 넓은 `관련 종목 보기`, 오른쪽에 `닫기`"를 새 순서로 고친다.
  - 163행 "닫기·확인·선택은 카드 하단의 버튼을 쓴다"에 속보 머리줄 X를 반영한다.
  - 166행 초점 설명에 Tab 순서를 반영한다.
  - 버튼 높이 두 가지와 날짜 두 가지, 금액 규칙을 적는다.

## 함께 고칠 검사

통일안 소스에서 `npx vitest run`: 961개 가운데 6개 실패. 모두 형식이 바뀌어서 생긴 것이다. 되돌린 소스에서는 같은 네 파일이 통과한다.

| 파일 | 실패 | 까닭 |
|---|---|---|
| `src/ui/back.test.ts` | 3 | 복귀 요약의 날짜 문자열 |
| `src/ui/blindDate.test.ts` | 1 | 약속 날짜 문자열 |
| `src/ui/romanceStory.test.ts` | 1 | 약속 날짜 문자열 |
| `tests/ui-design-system.test.mjs` | 1 | `TOKENS.md`가 CSS와 다름 |

브라우저 검사는 돌리지 않았다. 깨질 것이 확실한 곳:

- `tests/breaking-check.mjs` 186행 `relatedOnLeft`: 주 버튼이 왼쪽인지 본다.
- `tests/card-share.mjs` 87행: 미리보기 날짜가 `12월 10일 목요일` 꼴인지 본다.
- `.news-actions`나 `.news-related`를 쓰는 검사 16개는 순서에 기대는지 하나씩 확인한다: `breaking-check`, `chapter-news-return-check`, `chapter-ui-polish-check`, `chapter-scheduled-company-news-check`, `chapter-daily-play-check`, `chapter-intraday-announcements-check`, `chapter-overnight-schedule-check`, `chapter-reopen-life-events-check`, `chapter-market-row-compare`, `chapter-market-news-watercolors-check`, `chapter-market-shock-series-check`, `live-check`, `live-day`, `employment-play`, `delisting-play`, `seeded-life-play`.
- 주문 화면의 자리와 머리줄을 재는 배치 검사(`tests/chapter-ui-layout-check.mjs` 등)와 `tests/design/visual.mjs`의 기준 이미지.

## 회귀 위험

1. **주문 화면과 키보드.** (보류) 실제 기기에서 키보드가 올라온 주문 화면은 헤드리스로 확인하지 못했다. 키보드 규칙은 건드리지 않았지만 시트 자리가 바뀌었으니 iOS와 Android에서 입력칸, 예상 금액, 실행 버튼이 한 화면에 드는지 본다.
2. **주문 중 닫기.** (보류) 위 "주문"의 X·손잡이 동작과 저장 중 잠금.
3. **주문 중 알림.** (보류) 알림이 시트 위가 아니라 머리줄 자리에 뜬다. 주문 중에 속보 알림이 왔을 때 머리줄 X와 겹치지 않는지 본다.
4. **상환과 완료.** (보류) 같은 규칙으로 바뀌지만 통일안 빌드에서 찍지 않았다.
5. **날짜 형식.** 20곳이 넘는 창과 목록이 한꺼번에 괄호형이 된다. 좁은 폭에서 한 글자 늘어 줄이 바뀌는 곳(일정, 수첩, 뉴스 목록, 로비 저장 줄)을 본다. 공유 카드 캔버스의 글자 폭도 본다.
6. **금액.** `2만 원`은 `20,000원`보다 짧다. 줄바꿈이 달라지는 곳은 없었지만 은퇴 예산과 취업 화면은 함수만 바꿨고 찍지 않았다.
7. **창 높이.** 390px에서 속보·결산 창이 8px 커진다. 긴 본문 속보와 항목이 많은 결산에서 본문이 스크롤되고 버튼이 남는지 본다.
8. **저녁 장면 버튼.** 바꾸지 않는다. 승인한 44 배치를 유지한다.
9. **업종 줄.** 흐림은 스크롤 위치와 상관없이 양 끝에 걸린다. 처음 위치에서는 첫 버튼이 왼쪽 흐림 밖에 있고, 줄을 민 뒤에만 왼쪽 버튼이 옅어진다. 끝 여백 때문에 줄의 스크롤 폭이 24px 늘었다.
10. **1.x 화면.** `dateLabel`, 속보 순서와 X는 1.x 화면에도 적용된다. 등락률은 1.x가 이미 부호 없는 괄호다. 속보 버튼의 `--event-touch` 덮어쓰기는 검수 뒤 지웠다. 1.x 속보·친구 카드·알림 묻기도 390에서 52가 된다.

## 표에 없지만 본 것

시안에 넣지 않았다. 정보나 버튼이 늘어나는 것은 표에 정한 것만 했다.

- 닫을 수 있는데 머리줄 X가 없는 창이 속보 말고도 있다: 친구 카드(`JoinCard`, `확인`으로 닫음), 주말 카드(`WeekendPlaceCard`, Esc와 뒤로 가기로 닫음). "X는 닫을 수 없는 창에서만 뺀다"를 모든 창에 적용할지 정해야 한다.
- 알림 허용을 묻는 창(`NotifyAsk`)은 주 버튼이 왼쪽이다. 지금은 테스트 표시로만 열린다.
- 생활 카드의 금액은 `-28,000원`, `-45,000원`처럼 만 원으로 나누어지지 않는 값이 많아 대부분 전체 숫자로 남는다.
