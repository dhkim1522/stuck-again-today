# 2.0 창의 자리와 폭 맞추기 (#324)

기준 커밋 5c7b791a(origin/main). 브랜치 `codex/v2.1-panels`. 측정 기록은 2.0 개편 작업 폴더의 `out/handover/size-audit/report.md`를 따랐다.

## 목표

- 창이 열린 뒤 저절로 자리를 옮기지 않는다. 첫 프레임부터 마지막 자리에 있고 여는 연출은 한 방향으로만 움직인다.
- 같은 역할의 창은 같은 폭과 위치를 쓴다. 390 화면에서 확인 창·저녁 생활은 속보·생활 카드처럼 12/366이다. 요약(`.back .sum`)은 정책 등록이 먼저 필요해 보류했다(남은 일).
- 1.0(`data-chapter-edition` 없음) 모양은 그대로 둔다.

## 원인과 결정

| 항목 | 원인 | 결정 |
|---|---|---|
| A1 속보 `.modal.nw` | 그림을 700ms 늦추고 캐시를 꺼도 열린 동안 offset·rect가 고정이다. 이어서 다음 창이 열리는 것을 자리 바뀜으로 본 착시다. | 고치지 않는다. 새 검사로 고정을 지킨다. |
| A2 생활 카드 `.card-modal` | 가만히 있는 동안 고정이다. 고른 뒤 결과로 내용이 바뀌는 것만 있다. | 고치지 않는다. |
| A3 저녁 생활 패널 | 열린 동안은 고정이다. 고른 뒤 내용 높이가 바뀌고 `place-items: center`라 윗선이 움직인다. | 고른 뒤 변화라 이번 범위에서는 두었다. 위쪽 고정으로 바꾸는 것은 화면 구조 변경이라 승인이 필요하다. |
| A4 메뉴의 상점 보기 | `chapter-more.css`의 `.chapter-more:has(.wardrobe-shop-view)` 규칙이 상점을 열 때만 틀을 `inset 28px 16px`로 바꿨다. 메뉴 틀 [12,100,366,519]이 상점에서 [16,28,358,788]로 커졌다. | 규칙 두 개를 지웠다. 상점도 메뉴 틀 그대로 열리고 목록은 안에서 스크롤한다. |
| B1 여백 16/358 | 확인 창은 `.modal`의 16px, 요약(`.back .sum`)은 `width: 100%-32`, 저녁 생활은 바깥 패딩 16이었다. | `#stage[data-chapter-edition]`에 `--panel-margin: 12px`를 두고 확인 창과 저녁 생활이 이 값을 쓴다. 요약은 커밋 검사에 막혀 보류했다. |
| B2 확인 창 윗선 260 고정 | `settings.css`의 `--modal-anchor: 260px`. | 2.0에서는 `style.css`의 공통 규칙으로 높이에 맞춰 가운데에 연다. 1.0은 그대로 260이다. |
| B2 옷 구매 확인 | `wardrobe-shop-confirm`은 확인 창이 아니라 별도 Panel이고 이미 가운데 정렬이다. | 바꾸지 않았다. |
| B3 나가기 확인 닫기 | `ConfirmationDialog`가 2.0에서 취소·바깥·Esc를 `cancel.onClick`으로 바로 닫았다. | 2.0도 `useLeave`의 `close`로 닫는다. 움직임 줄이기면 바로 닫힌다. 화면 확인용(`still`)은 바로 닫는다. 모든 2.0 확인 창에 같이 적용된다. |

- UI 표준 검사기는 공통 부품 선택자에 높이·디자인 토큰을 화면 파일에서 주면 덮어쓰기로 본다. 그래서 토큰과 확인 창 규칙은 공통 구현 파일 `src/ui/style.css`에 두었다. 검사기와 등록 목록은 바꾸지 않았다.
- 속보의 `--event-margin`(12px, `event-layout.css`)은 그대로 두었다. 값이 같은 별도 토큰이다.

## 바뀐 파일

- `src/ui/style.css`: `--panel-margin` 정의, 2.0 `.modal.set-confirm` 가운데 정렬과 12px 여백
- `src/ui/evening-life.css`: 2.0 저녁 생활 바깥 여백
- `src/ui/chapter-more.css`: 상점 보기 전용 inset 규칙 삭제
- `src/ui/ConfirmationDialog.tsx`: 2.0 취소 닫기 연출
- `tests/chapter-panel-position-check.mjs`: 새 회귀 검사
- `docs/screens/game-2.0/panel-size/`: 전후 캡처(390, 320, 320 글자 크게)

## 검사

- `npm run build:chapters && node tests/chapter-panel-position-check.mjs`
  - 그림 응답을 700ms 늦추고 캐시를 끈다. 390×844, 320×568, 320×568 글자 크게(reading-scale 1.25, 움직임 줄이기).
  - 새로 시작 확인, 생활 카드, 속보, 나가기 확인, 저녁 생활, 상점 보기를 매 프레임 기록한다. offset은 고정, rect top은 한 방향, 마지막 자리 유지, 여백 12/366을 본다.
  - 나가기 확인은 닫기 연출 프레임이 있어야 하고 움직임 줄이기에서는 없어야 하며, 닫은 뒤 초점이 로비로 돌아와야 한다.
  - 상점 보기 틀은 메뉴 틀과 같아야 한다.
  - 변경 전 빌드: 여백 3건, 상점 틀 1건, 나가기 닫기 연출 1건 실패. 변경 후: 통과(52~58초). 요약 창은 이 검사의 대상이 아니다.
- tsc, vitest 전체(150파일 1957개), `test:ui:standards`(실패 0), `test:design` 통과.
- 기존 검사 통과: employment-play, early-retirement-play, blind-date-life-play, lunch-bet-play, side-job-timer-play, chapter-tab-parity-check, chapter-ui-layout-check, chapter-reading-scale-check, chapter-clock-rules-check.
- 전후 캡처: [변경 전](../../docs/screens/game-2.0/panel-size/before/), [변경 후](../../docs/screens/game-2.0/panel-size/after/) (390, 320, 320 글자 크게 × 6흐름). 화면 기준 이미지는 갱신하지 않았다.

## 남은 일

- 합친 빌드의 독립 검수 통과: [5차 확인](v2-1-review-result.md#5차-확인). 화면 비교 승인(`docs/design-system/visual-approvals.json`)은 규칙상 `main`의 선행 PR이 필요하다. `main` 병합을 결정할 때 27개 상태를 비교해 함께 처리한다.
- A3 저녁 생활을 위쪽 고정으로 할지 사용자 결정.
- `docs/pixel/UI_RULES.md`의 모달 여백은 12px로 갱신했다.
- 자산 탭의 자리 바뀜은 제품 문제가 아니다. 검수 스크립트의 `scrollIntoView` 때문이고, Tab·Enter로만 펼치면 `#stage`는 움직이지 않는다(390·320).
- `CreditView.tsx`의 `.sum`은 `.back` 밖이라, `StockDetail.tsx`의 요약은 주식창이라 이번 변경에서 뺐다.
- B1의 2.0 요약 창(`.back .sum`, `.back .card`) 12/366은 보류했다. `style.css`의 `.back` 공통 정의 옆에 두어도 커밋 검사가 막는다.
  ```
  src/ui/style.css:431 [override] 공통 부품 내부 스타일을 공통 구현에서 관리하세요. #stage[data-chapter-edition] .back :is(.sum, .card) { width: calc(100% - 2 * var(--panel-margin)) }
  src/ui/style.css:432 [override] 공통 부품 내부 스타일을 공통 구현에서 관리하세요. #stage[data-chapter-edition] .back .sum { max-height: calc(100% - 2 * var(--panel-margin)) }
  ```
  - 원인: `.sum`·`.card`는 tsx에서 쓰는 클래스라 검사기의 별칭(`styleAliases`)에 들어가지만, `back`·`sum`·`card`는 `scripts/policy/ui-registry.mjs`의 `sharedClasses`에 없다. 그래서 공통 정의(`isSharedDefinition`)로 인정되지 않고 폭·최대 높이가 덮어쓰기로 판정된다.
  - 재개 조건: main에서 요약 창(`BackView.tsx`의 `Panel className="sum"`/`"card"`)을 공통 부품으로 등록한 뒤, 위 두 규칙을 `style.css`의 `.back .sum` 정의 옆에 다시 넣는다.
