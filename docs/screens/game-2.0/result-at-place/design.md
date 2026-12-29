# 그 장소에서 읽는 결과

구현 전 시안 기록이다. 1안이 채택돼 실제 부품 [`src/ui/PlaceResult.tsx`](../../../../src/ui/PlaceResult.tsx)(스타일 `src/ui/life-choice.css`의 `.place-result`)로 만들어졌다. 시안 페이지(index.html·preview.tsx·preview.js·render.py)는 실제 부품을 렌더하지 않아 지웠다. 장소 그림을 늘어놓은 캡처는 [places-390.jpg](places-390.jpg)에 남아 있다. 지금 화면은 제품 빌드에서 `tests/life-cards-v3-check.mjs`로 잰다.

- 제품에서 바뀐 것: 자막 묶음은 아래 6%가 아니라 「내 투자 / 오늘 손익」 패널 위(`--phone-peek-height` + `--ui-gutter`)에 놓인다. 키보드로 왔을 때만 자막 상자에 `--ui-focus` 초점선이 보인다.

## 권장 1안 · 장면 아래 한 호흡

시계에서 장소를 확인하고 식탁과 복도를 먼저 본 뒤 아래에서 문장을 읽는다. 첫 문장 뒤에서 한 줄을 끊어 김밥이나 다음 달 반찬 이야기를 한 박자 늦게 읽게 한다. 가운데에 결제액을 띄워 불판을 가리지 않도록 금액은 자막 바로 위에 붙였다. 오른쪽 아래 금빛 꺾쇠와 화면 전체의 눌림 반응이 다음 동작을 알린다.

- 왼쪽 16px, 아래 6%. src/ui/Opening.tsx의 컷 자막은 독립 export가 없고 오프닝 대본과 건너뛰기가 묶여 있다. src/ui/onboard.css의 실제 .opening .cap.px6와 .ln.on을 src/ui/UiChrome.tsx의 ActionButton(bare) 안에서 쓴다. .t11은 GameUI 22/28px, 기존 자막색 #fffaea, 바탕은 기존 남색 86%. src/ui/art.tsx의 chevron-down은 20px, --sun.
- 고깃집 금액 아래끝은 바닥에서 6% + 116px. 자막 높이 106px과 10px 간격을 둔다.

## 2안 · 시계 아래 알림

src/ui/GuideNote.tsx를 placement=scene으로 직접 렌더한다. 위 --alert-top 100px, 좌우 16px. .t9 18/22px, --ink, --ui-info-surface, 아이콘과 닫기는 --ui-info. 금액은 위 176px, 오른쪽 16px. 두 줄짜리 알림 아래 22px가 남는다. X가 익숙하고 식탁 하단이 잘 보이지만 일반 안내와 모양이 같아 결과를 건너뛰기 쉽다. X와 화면 어디를 눌러도 같은 곳으로 돌아간다.

## 두 폭의 줄바꿈

390×844와 320×568 모두 내부 폭은 390px이다. 320에서는 320/390배로 줄어 1안은 약 18px, 2안은 약 14.8px이다. 아래 /는 줄 경계다. 1안은 고정이고 2안은 본문 폭 약 258px에서 keep-all과 balance로 자동 배치한 예상이다. 로컬 Chrome이 시작 중 종료되어 실제 렌더와 폰트별 경계는 미확인이다.

| 장면 | 1안 390 / 320 공통 | 2안 390 / 320 공통 예상 |
|---|---|---|
| 고깃집 | 배는 든든하다. / 내일 점심은 김밥이다. | 배는 든든하다. / 내일 점심은 김밥이다. |
| 병원 | 약 먹을 정도는 아니라고 한다. / 석 달 뒤에 또 오라고 한다. | 약 먹을 정도는 아니라고 한다. / 석 달 뒤에 또 오라고 한다. |
| 회사 | 맛있게 먹고 있다고 했다. / 엄마는 다음 달 것도 / 벌써 담갔다고 했다. | 맛있게 먹고 있다고 했다. / 엄마는 다음 달 것도 / 벌써 담갔다고 했다. |

## 시간과 조작

선택 저장과 시간 감기가 끝난 시점부터 시작한다. src/ui/SceneClock.tsx에 예시 시각을 고정했다. 배경을 읽으면 결과와 비용이 280ms 동안 6px 올라오며 나타난다. 2안은 GuideNote 자체의 --sheet-move도 적용된다. 꺾쇠는 1.6초마다 3px를 왕복한다. 시간 제한 없이 기다리고 탭 또는 키보드 활성화 후 180ms 동안 옅어지며 닫힌다. 움직임 줄이기에서는 즉시 전환한다. 복귀 장소는 시안용으로 저녁은 집, 병원은 회사로 가정했다. 통화는 회사 그림과 시각이 유지된다.

src/ui/App.tsx의 지출은 독립 부품이 없어 src/ui/format.ts의 won과 src/ui/life-choice.css의 .choice-amount(2rem, --down, --bg 외곽선)를 그대로 쓴다. 금액에만 기존 .reduce-motion을 적용해 1350ms 자동 소멸을 막았다. 무료인 두 경우에는 금액 영역 자체가 없다.

src/ui/style.css와 src/ui/console-ui.css가 공통 토큰 원본이다. 시안 페이지(지금은 지움)에 추가했던 CSS는 전체 화면 누름과 동시 퇴장, 금액 배치, 진행 아이콘 움직임을 위한 시안 전용이었다. 기존 안내는 X만 누를 수 있고 오프닝은 다음 컷으로 이동하므로 이 상호작용을 분리했다. 제품에서는 `src/ui/PlaceResult.tsx`와 `src/ui/life-choice.css`의 `.place-result`가 이 역할을 맡는다.
