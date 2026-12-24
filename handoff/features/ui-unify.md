# 표시와 버튼 통일 (UI 1)

[작업서 4 · UI 1](../../docs/game-2.0/revamp/4-ui.md) · [구현 명세](../../docs/screens/game-2.0/ui-unify/spec.md) · [통일안 차이](../../docs/screens/game-2.0/ui-unify/proposal.patch)

2026-12-13의 넓은 조사와 시안은 [화면 통일 조사](ui-unification.md)에 있다. 이 문서는 그 가운데 아홉 항목만 다룬다.

## 목표와 범위

- 창마다 다른 버튼 순서, 닫는 방법, 날짜, 등락률 부호, 금액, 버튼 높이, 작은 글자를 하나로 맞춘다. 주문 화면은 상세와 같은 자리에 두고 업종 줄은 옆에 더 있음을 알린다.
- 새 부품, 새 그림, 새 정보는 없다. 늘어나는 것은 속보 머리줄의 X 하나다.
- 2026-12-24에 `codex/v2.1-ui-unify`에서 제품 코드에 적용했다. 공개판과 main에는 아직 없다.

## 지금 상태

- `proposal.patch`를 적용하고 메인 결정(저녁 44 유지, 로비 56, 친구·주말 카드 X 없음)에 맞춰 제품 코드, 검사, 행동 목록, 카탈로그, `UI_RULES.md`, `TOKENS.md`를 고쳤다.
- 시안 단계의 비교 이미지 11장은 그대로 두고 `8-height-scene.jpg`만 저녁을 빼고 다시 만들었다. `5-order-390.jpg`·`5-order-320.jpg`는 보류한 항목의 시안이다.
- 주문·상환·완료 화면에서 `주식` 머리줄, X, 손잡이를 유지하는 부분은 보류했다. 아래 "보류: 주문 화면 머리줄".
- 화면 기준 이미지(`tests/design/visual.mjs`)는 갱신하지 않았다. 바뀐 화면은 아래 "검수 상태"에 적었다.

## 결정

메인이 정한 것과 구현하며 정한 것이다.

| 항목 | 정한 것 | 까닭 |
|---|---|---|
| 창의 주 버튼 높이 | 52 (`--ui-action-size`). 최소 높이는 `console-ui.css`의 `.btn, .act` 한 곳에서 정한다 | 화면별 `min-height` 덮어쓰기를 지우고 공통 정의로 모았다. 속보·생활 카드·결산·주문처럼 `height: auto`로 두 줄까지 자라는 창도 52 아래로 줄지 않는다 |
| 속보·생활 카드 버튼 | `event-layout.css`의 `min-height: var(--event-touch)` 덮어쓰기를 지웠다 | 독립 검수에서 390의 속보 `닫기`·`관련 종목 보기`가 44로 남은 결함. 덮어쓰기를 지우자 공통 `--ui-action-size`가 적용돼 52가 됐다. 안쪽 여백·글자 크기 규칙은 두 줄 선택지 때문에 그대로 둔다 |
| 주말 카드 `월요일로 넘기기` | 52. `weekend-place.css`의 최소 높이 덮어쓰기를 지웠다 | 창의 주 버튼이다 |
| 부업 `퇴근하기` | 44 → 52. `shift-scene.css`의 `.shift-scene__clock-out` 최소 높이 덮어쓰기를 지웠다 | 공통 `.btn` 높이를 따른다. 근무 장면 위 버튼이라 56이 맞지만, 값을 `--ui-scene-action-size`로 바꾸는 안은 커밋 단계 UI 재사용 검사가 공통 부품 덮어쓰기로 막았다. 공통 `SceneActionButton`으로 옮기면 색과 그림자가 바뀐다. 56은 경마장과 함께 공통 버튼 확장이 필요해 사용자 승인 대상이다 |
| 경마장 버튼 | 48 → 52. `weekend-race.css`의 최소 높이 덮어쓰기를 지웠다 | 공통 `.btn` 높이를 따른다. 경마장은 배경이 게임 영역을 채우는 장면 화면이지만, 56으로 올리려면 화면 CSS에 새 높이 덮어쓰기를 둬야 해서 `test:ui:standards`가 `공통 부품 내부 스타일`로 실패한다. 56이 필요하면 `ActionButton`에 장면 크기 선택을 더하는 공통 부품 확장이라 사용자 승인 뒤 한다 |
| 부업 정산 `확인` | 55 → 52. `side-job-completion.css`의 최소 높이 덮어쓰기를 지웠다 | 창의 주 버튼이라 공통 `.btn` 높이를 따른다. 320에서는 다른 창처럼 디자인 54 · 화면 44가 된다(예전에는 카드 배율 `--completion-scale`로 디자인 67 · 화면 55). 값만 52로 바꾸는 안은 화면 CSS의 높이 덮어쓰기라 `test:ui:standards`가 실패해 쓰지 않았다. 테두리·배경·초점선 같은 정산 카드 고유 모양은 [부업 정산 기록](job-receipts.md)에서 정한 그대로 둔다 |
| 주 버튼 높이 검사 | `tests/lib/ui-layout.mjs`의 `checkLayout`이 창(`[role="dialog"]`, `.modal`, `.sheet`) 안의 `.btn`·`.act`가 52 미만이면 실패한다. `checkActionHeights`는 디자인 높이(`offsetHeight`)와 기본·비활성·초점 스타일을 `[주 버튼]` 줄로 남긴다 | 320은 화면 배율이 있어 화면 높이가 아니라 디자인 높이로 잰다. 예전 검사들은 화면 높이 `>= 43.5`로 재서 44 결함을 놓쳤다 |
| 시각 비교의 기준 빌드 | `tests/design/visual.mjs`는 기준(before) 재생에서만 `checkLayout`의 창 주 버튼 높이를 재지 않는다(`actionHeight: 0`). 후보(after)는 52로 잰다 | 기준 빌드의 주문 버튼이 44라 새 높이 검사가 기준 재생을 멈춰 390 비교 캡처가 남지 않았다(`before 플레이 실패: order-quantity`). 기준은 비교 대상일 뿐이라 후보만 판정한다 |
| 주문 `.act` | 44 → 52 (390 폭) | 창 버튼 높이와 같게. 종목 상세 `매도`·`매수`도 52. 주문 화면 머리 구조는 기준 그대로다(아래 보류) |
| 낮은 화면(`data-compact`)의 주문·종목 상세 버튼 | 44·48 → 52로 올라간다(320 폭에서는 이미 53.6이라 그대로) | 공통 최소 높이가 낮은 화면 규칙보다 우선한다. 390×700처럼 낮은 화면에서 8px 늘어난다 |
| 장면 위 버튼 높이 | 56 (`--ui-scene-action-size`). 로비 `게임 시작`, `출근하기`, `잠자기` | 메인 결정 |
| 저녁 `생활하기`·`잠자기` | 44 유지 | 메인 결정. `actions.json`의 `scene-action` 허용 차이에 적었다 |
| 친구 카드·주말 카드 X | 더하지 않음 | 메인 결정 |
| 날짜 | `dateLabel`은 `11월 16일(월)`, 장면 시계만 `clockDateLabel`(`11월 16일 월`) | 표시 전용이다. 저장 키, 기록, 서버 값은 바뀌지 않는다 |
| 금액 | `choiceWon(amount, together)` 하나로 모았다. 묶음 전체가 만 원으로 나누어질 때만 `N만 원` | 예전 `employmentMoney`가 손익의 `-` 부호를 잃던 것을 `signedChoiceWon`으로 고쳤다. 은퇴 예산은 계획·항목·월 금액을 한 묶음으로 본다 |
| 주문 중 뒤로 가기 | 저장 중에는 `StockDetail`의 뒤로 가기 단계가 `false`를 돌려 단계를 남긴다 | 예전에는 저장 중 뒤로 가기가 단계를 그냥 지워, 저장이 끝난 뒤의 뒤로 가기가 주문을 건너뛰고 아래 단계(폰 닫기)로 갔다. 머리줄과 상관없이 옳은 수정이라 남겼다(`backstep.ts`는 `false`를 돌려받으면 단계를 다시 넣는다) |
| 신용 갚기 | 시트를 닫으면 갚기 화면을 접는다 | 다시 열었을 때 상세 목록부터 보인다. 머리줄이 없어도 바깥을 눌러 닫을 수 있어 남겼다 |
| 지난 소식 X 이름 | `속보 닫기` 그대로 | 동작이 `요약으로`와 같아 이름을 바꾸지 않았다. 바꾸려면 `EventModal`의 `closeLabel`만 고치면 된다 |

## 보류: 주문 화면 머리줄

주문·상환·완료 화면에서도 `주식` 머리줄, X, 손잡이를 상세와 같은 자리에 두는 부분(명세 5번)은 제품에 넣지 않았다. 변경은 [order-header.patch](../../docs/screens/game-2.0/ui-unify/order-header.patch)에 있다. 이 브랜치의 커밋 위에 `git apply`로 그대로 적용된다. 담긴 것은 `broker-trade.css`의 머리 구조, `style.css` 알림 규칙의 `:not(:has(~ …))` 제거, `Phone.tsx`의 `closeSheet`(저장 중 X·손잡이·끌어 닫기 막기), `actions.json` `stock-detail`의 허용 차이 두 줄이다. 주문 화면은 기준과 같은 머리 구조로 돌아갔고, 버튼 52와 금액 표기 같은 다른 통일안은 주문 화면에도 남아 있다.

막힌 이유 (커밋 단계 `scripts/policy/ui.mjs check … commit`)

1. `src/ui/broker-trade.css` `[data-keyboard-panel="order"] .sheet.open:has(> .trade-order) > :is(.portfolio-header, .grip) { display: none }`: override. 공통 부품(시트 머리줄·손잡이)을 화면 CSS에서 숨긴다. 기준에도 늘 숨기는 줄이 있었지만, 조건을 키보드가 올라온 주문으로 좁히면서 새 위반이 됐다.
2. `src/ui/style.css` `#stage[data-chapter-edition] .alert[data-placement="phone"]`: duplicate-css. 기준 규칙에서 `:not(:has(~ :is(.trade-order, .trade-repay, .trade-done)))`만 뗐는데, 검사기(`scripts/policy/ui.mjs`의 `duplicateFindings`)는 같은 파일에서 선택자가 바뀐 큰 규칙을 기준 규칙의 복제로 본다.

권장안

1. 키보드 상태를 React로 넘긴다. `Stage`(App.tsx)의 `fit`이 `data-keyboard-panel`을 DOM에만 적고 있으니, 이 값을 상태나 컨텍스트로 `Phone`에 내려 `Phone`이 키보드가 올라온 주문 중에 머리줄과 손잡이를 직접 숨긴다. `useDragClose`는 손잡이 요소를 처음 한 번만 잡으므로 손잡이는 빼지 말고 숨긴다. 그러면 1번 위반이 사라진다.
2. 이름만 바뀐 선택자를 복제로 보는 검사 문제를 정책에서 다룬다. 기준의 같은 규칙이 지금 트리에서 사라졌으면 이름 변경으로 보는 식이다. 검사 규칙은 사용자 결정이라 이 브랜치에서 고치지 않았다.

재개 조건: 사용자가 위 두 가지(1번 구현 방식, 2번 검사 규칙 변경 또는 별도 구현 예외)를 승인한다. 승인 뒤 패치를 적용하고 1번을 구현해 다시 검사한다. 선택자 순서나 속성을 바꿔 검사만 피하는 방법은 쓰지 않는다.

## 사용자가 정할 것

1. 화면 기준 이미지 승인. 아래 목록의 화면이 바뀌었다. 승인 뒤 선행 PR로 `visual-approvals.json`에 적는다.
2. 보류한 주문 화면 머리줄의 재개(위 절).
3. 푸시 단계 검사는 `handoff/ui-evidence/`의 근거 파일(독립 검수 포함)을 요구한다. `node scripts/policy/ui.mjs draft <base> <head>`로 초안을 만든다.

## 다음 할 일

1. 메인: 변경을 검토해 작업 브랜치를 푸시하고 PR을 연다. 기준 이미지 승인 PR을 먼저 연다.
2. `tester`: 속보, 결산, 생활 카드, 주문(완료·상환·저장 중 뒤로 가기), 나이 전환, 지난 소식, 은퇴 예산, 취업을 두 폭에서 확인한다. 명세의 "회귀 위험"을 따라간다.

## 검수 상태

### 검수 뒤 고침 (2026-12-25)

독립 검수(조건부)에서 나온 속보 버튼 44와 화면별 높이 덮어쓰기를 고친 빌드. 기준 비교는 `debf26a` 빌드.

| 확인 | 결과 |
|---|---|
| `npx tsc --noEmit` | 통과 |
| `npx vitest run` | 통과 (90개 파일, 965개) |
| `npm run test:ui:standards` | 실패 0건 · 검토 1건(퇴사 설명의 비용 문구, 앞과 같음) |
| `npm run test:design` (320x568·390x844) | 통과 |
| 2.0 브라우저 검사 | 통과: side-job-timer-play, weekend-race-play, chapter-order-back-check(새로 추가), chapter-ui-layout-check, chapter-scheduled-company-news-check, chapter-ui-polish-check, chapter-settle-close-back-check, chapter-order-conflict-check, employment-play(320·390), blind-date-life-play(320). chapter-recovery-play, designated-driver-play, chapter-intraday-announcements-check는 아래 "기준에서도 실패하는 검사"와 같은 줄로 실패 |
| 1.x 브라우저 검사 | 통과: breaking-check, credit-check. 가입·알림 카드는 임시 측정 스크립트로 두 폭에서 쟀다 |
| 화면 기준 이미지 | **승인 필요로 실패, 44장. 이번 고침으로 늘어난 장은 0장.** 앞의 44장과 이름이 같다. 보고서는 `out/design-review/` |

잰 값(디자인 높이 / 화면 높이, px). 320은 화면 배율 0.821이라 창 버튼은 54 / 44다.

| 버튼 | 390 | 320 |
|---|---|---|
| 속보 `닫기`·`관련 종목 보기` (1.x) | 52 / 52 | 54 / 44 (320×480·320×568) |
| 가입 카드 `확인`·`종목 보기`, 알림 카드 `받을래요`·`안 받을래요` (1.x) | 52 / 52 | 54 / 44 |
| 2.0 예정 뉴스 버튼, 주문 `5주 매수`, 결산 | — | 54 / 44 |
| 생활 카드 선택지 | — | 60 / 49.4 (320×568), 82 / 67.5 (320×390, 두 줄) |
| 채용 공고 `지원하기`, 채용 제안 `수락하기`·`거절하기` | 52 / 52 | 54 / 44 |
| 주말 카드 `월요일로 넘기기` | 52 / 52 | 54 / 44 |
| 경마장 `관전만 하기`·`금액 정하기` | 52 / 52 | 54 / 44 |
| 부업 `퇴근하기` (대리운전·가게) | 52 / 52 | 54 / 44 |
| 부업 정산 `확인` (대리운전·가게) | 52 / 52 | 54 / 44 |
| 주문 `1주 매수`, 매수 완료 `확인` | 52 / 52 (390×700도 같음) | 54 / 44 |
| 게임 나가기 확인 `계속하기`·`로비로 나가기` | 52 / 52 | 54 / 44 |

같은 행동의 진입 경로별 주 버튼 스타일(`checkActionHeights`의 `[주 버튼]` 줄). 버튼 색 전환(120ms)을 끝낸 값을 읽는다.

| 행동 | 경로 | 기본 · 비활성 · 초점 |
|---|---|---|
| 기사 버튼 | 1.x 속보 = 2.0 예정 뉴스 | 같다. 안쪽 여백 6/4/8, 보조 바탕 (37,47,72), 주 바탕 (243,210,149), 안쪽 그림자 −2. 비활성은 그림자 없음. 초점은 3px 실선 (243,210,149), 안쪽 −3 |
| 선택 창 | 생활 카드 = 채용 제안 (`LifeChoiceDialog`) | 같다 |
| 부업 정산 | 대리운전 = 가게 | 같다. 정산 카드 고유 모양(테두리 2px (255,229,174), 초점 2px (23,32,56) 안쪽 −4) |
| 퇴근 | 대리운전 = 가게 | 같다. 그림자 없음, 안쪽 여백 4/10. 비활성은 `aria-disabled`라 모양이 그대로다 |
| 주문 | 종목 목록 경로 = 기사 경로 | 같다. 안쪽 여백 8/6/8, 매수 바탕 (171,57,72), 비활성 (65,78,106) 그림자 없음 |

부품끼리의 차이는 기준이 정한 것이다: 안쪽 여백은 `event-layout.css`와 `.act`·`.btn`의 규칙, 경마장은 경마장 색(초점 2px 크림색, 바깥 2px), 정산 카드는 [부업 정산 기록](job-receipts.md)의 모양.

캡처(열어서 확인):
- 부업 정산·퇴근: `out/side-job-timer-check/{designatedDrive,shopShift}-{320x568,390x844}-receipt.png`
- 주말 카드·경마장: `out/weekend-race-check/{weekend-card,entries,settlement}-{320,390}.png`, `race-390.png`. 320의 주말 목록은 스크롤되고 버튼은 늘 보인다
- 취업: `out/employment-play/{320,390}/`. 금액은 `월 실수령 290만 원`, 목록 `230~260만 원`
- 소개팅·은퇴: `out/blind-date-life-ui/`. 주말 카드 `무료 · 1시간`, 정산 `차 12,000원 지출 · 1시간`. 나이 전환 카드 날짜 `2032.01.12`는 명세대로 둔다. 은퇴 카드 D-55의 선택지에는 금액이 없다
- 주문 저장 중 뒤로 가기: `chapter-order-back-check`의 `ORDER_BACK_SHOTS` 폴더(`{390x844,390x700,320x568}-{stock,stock-back,order-saving-back,order-done}.png`). 저장 중 두 번 눌러도 주문 창이 남고 버튼은 잠긴다. 풀린 뒤 기록 1건, 현금 1번 감소, 저장 1번

남은 것:
- 경마장 버튼과 부업 `퇴근하기`를 장면 버튼 56으로 올리려면 공통 버튼 확장이 필요해 사용자 승인 대상이다. 지금은 둘 다 52.
- 주문 화면 머리줄 보류와 기준 이미지 44장 승인은 그대로다.

### 주문 머리줄을 떼어 낸 뒤 (2026-12-24)

2026-12-24, 주문 머리줄을 떼어 낸 뒤의 빌드. 기준 비교는 `debf26a` 빌드.

| 확인 | 결과 |
|---|---|
| `npx tsc --noEmit` | 통과 |
| `npx vitest run` | 통과. 날짜 형식·토큰 표로 깨지던 6개는 새 형식으로 고쳤고 `src/ui/format.test.ts`를 더했다 |
| `npm run test:ui:standards` | 실패 0건 · 검토 1건(퇴사 설명의 비용 문구, 선택에 필요한 비용이라 유지) |
| `npm run test:design` (카탈로그 320x568·390x844) | 통과 |
| `npm run test:ui:full` | 통과 |
| 주문·상환·종목 상세 브라우저 검사, 분리 뒤 | 통과: chapter-order-conflict-check, credit-check, chapter-settle-close-back-check, breaking-check, chapter-ui-polish-check, chapter-ui-layout-check. chapter-order-drawer-check는 기준과 같은 줄로 실패(아래) |
| 바뀐 경로의 브라우저 검사, 분리 전 | 통과: card-share, chapter-news-return-check, chapter-overnight-schedule-check, chapter-scheduled-company-news-check, employment-play(320·390), interlude-art-play, chapter-reopen-life-events-check, chapter-reading-scale-check, chapter-tab-parity-check, side-job-timer-play, friends-check, seeded-life-play, character-wardrobe-coverage(가게). 분리는 주문 머리줄만 건드려 이 경로에 영향이 없다 |
| 기준에서도 실패하는 검사 | `debf26a`에서 같은 줄로 실패한다. 고치지 않았다 |
| · chapter-intraday-announcements-check | `press(feedRow, rumor)`에서 `배달이요, 실적 발표 앞두고 목표가 줄상향`을 찾지 못한다. 1월 14일 뉴스 목록에 그 소문 기사가 만들어지지 않아 고정 장면과 기사 데이터가 맞지 않는다 |
| · chapter-order-drawer-check | 138줄 `접힌 자리까지 시트가 위로 튀지 않음`. 닫는 시트가 796까지 내려간 뒤 접힌 띠 자리 728로 올라온다. 두 빌드의 프레임 값이 같다 |
| · chapter-recovery-play | 532줄 `checkButtonColors(bounds[2], true)`가 `320x568 67세 가게 마감: 단추 바탕색 rgb(32, 47, 71)`로 실패한다. 가게 마감 상세의 시작 단추가 밝은 주 버튼색이어야 하는데 남색 단추가 잡힌다(시작 단추가 잠겼거나 단추 순서가 바뀜) |
| · designated-driver-play | 98줄 `대리운전 완료 뒤 같은 저녁에 다른 활동 없음`. 정산 뒤 `생활하기` 버튼이 그대로 남는다 |
| · chapter-budget-check | 261줄 `committed.account.cash`가 5,875,000이어야 하는데 이 판 6,010,000, 기준 5,763,000. 고정 장면의 현금이 실행마다 달라진다 |
| 주문·상환·완료 캡처(390x700·320x568), 분리 뒤 | 열어서 확인. 머리줄은 기준과 같다(시트 위치·높이와 숨은 `주식` 머리줄·손잡이가 기준 빌드와 같은 값). 버튼은 화면 안에 다 보인다. 390에서 주문·상환 버튼만 44 → 52 |
| 지난 소식, 은퇴 예산, 취업 캡처(320·390) | 열어서 확인. 은퇴 예산과 취업 금액은 한 줄 안에서 같은 단위 |
| 화면 기준 이미지 (`tests/design/visual.mjs`), 분리 뒤 | **승인 필요로 실패, 44장.** 네 조건(320x568·390x844 × 기본·큰 글씨)마다 lobby, lobby-name, restart-confirm, restart-focus, discover, stock, event, settlement, evening-list, evening-detail 10장, 390x844 두 조건에서 order-empty, order-quantity 2장씩. 원인은 로비 버튼 56, 날짜 괄호, 금액 괄호 부호, 주문(390)·결산 버튼 52, 속보 순서와 X, 저녁 목록의 `시급 2만 원`이다. 320의 주문 화면은 버튼이 이미 53.6이고 머리줄이 기준과 같아 차이가 없다. 저녁 버튼 높이는 그대로. 보고서는 `out/design-review/` |

## 다시 만들기

```sh
# before: debf26a 빌드, after: 이 브랜치 빌드
git worktree add ../ui-unify-base debf26a && (cd ../ui-unify-base && npm ci && npm run build:chapters)
npm run build:chapters
mkdir -p out/ui-unify && rm -rf out/ui-unify/before out/ui-unify/after
cp -R ../ui-unify-base/out/chapters out/ui-unify/before && cp -R out/chapters out/ui-unify/after
node docs/screens/game-2.0/ui-unify/capture.mjs before,after
node docs/screens/game-2.0/ui-unify/compare.mjs
```

- 1.x 판을 쓰는 검사(credit-check, breaking-check)는 `npm run build:chapters` 뒤에 돌리면 상세를 찾지 못해 실패한다. 그 전에 `npm run build`를 다시 한다.
- 보류한 머리줄을 되살릴 때: `git apply docs/screens/game-2.0/ui-unify/order-header.patch`.

## 재검수 결과 (2026-12-25, `a3c4cdc`)

- 조건부 통과. 지난번 결함은 모두 고쳐졌고 새 제품 결함은 없다.
- 하나 남은 조건은 `tests/chapter-daily-play-check.mjs`의 옛 날짜 기대값이었다. 로비 저장 줄은 `1월 12일(월)`, 장면 시계는 `1월 12일 월`이 맞으므로 기대값을 고쳤고 통과했다.
- 실제 화면으로 아직 확인하지 않은 것: 1.x 가입·알림 카드(담당자 측정만 있음), 은퇴·소개팅 금액, 경마장 320의 `베팅 금액`·`경주 중`. 29→67세 재주행 때 함께 본다.
- 실제 화면 높이 검사가 없는 곳: 로비 버튼, 생활 카드 선택지, 신용 갚기, 나이 도착 `닫기`.
- 사용자 승인 대기: 화면 기준 이미지 44장, 주문 화면 머리줄, 경마장 두 버튼과 `퇴근하기`를 56으로 올리기.
