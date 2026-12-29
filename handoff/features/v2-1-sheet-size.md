# 주식창 자리와 장면 버튼 높이

이슈 #324. 브랜치 `codex/v2.1-sheet-size` → `codex/v2.1`.

## 목표

- 주식창은 목록, 종목 상세, 주문, 갚기, 완료, 알림이 떠 있을 때 모두 위에서 96px(390 기준)인 같은 자리에서 열리고 닫힌다. 화면 키보드가 올라온 주문만 예외다. (사용자 승인 2026-12-28)
- 장면 위에 바로 놓인 버튼(경마 조작, 매장 퇴근)은 56px, 창 안의 버튼은 52px이다.

## 바꾼 것

- `keyboardPanel.ts`: `Stage`가 아는 키보드 상태를 컨텍스트로 내린다. `Phone`이 키보드가 올라온 주문에서만 머리줄과 손잡이를 숨긴다. CSS로 공통 부품을 숨기지 않는다.
- `Phone.tsx`: 주문 중에도 머리줄 X·손잡이로 닫는다. 주문을 저장하는 동안에는 닫히지 않는다. 알림은 머리줄 안에 겹치므로 시트의 마지막에 둔다. 머리를 접은 때만 앞에 두어 주문 위 자리를 쓴다.
- `broker-trade.css`, `style.css`: 주문·알림이 시트를 밀던 규칙을 없앴다. 주문을 220px에 두던 것은 1.0으로 범위를 좁혔다. 알림이 시트 밖에 있을 때 미는 규칙은 1.0용이며 2.0에서는 걸리지 않는다(알림이 늘 시트 안에 있다).
- `UiChrome.tsx`: `ActionButton`에 `size="scene"`을 더했다. `WeekendRace`, `ShiftScene`이 쓴다.
- `tests/ui-design-system.test.mjs`: 클래스 이름을 찾는 식이 CSS 변수 `--ui-…`까지 클래스로 읽던 것을 고쳤다.

[ui-unify.md](ui-unify.md)에서 보류한 주문 머리줄은 위 방식으로 해결했다.

## 검사

- `tests/chapter-order-drawer-check.mjs`: 목록·상세·주문·완료·알림에서 윗선 96과 머리줄, 키보드 예외, 닫는 동안 위로 튀지 않음
- 경마·취업·부업·희망퇴직 재생, `test:design`, `test:ui:standards`, 전체 vitest 1,957개 통과
- 캡처: `docs/screens/game-2.0/sheet-size/`

## 남은 일

- 합친 빌드의 독립 검수는 통과했다. 신용 갚기·갚기 완료·퇴근 버튼까지 확인했다: [5차 확인](v2-1-review-result.md#5차-확인).
- 화면 비교 승인(`docs/design-system/visual-approvals.json`)은 규칙상 `main`의 선행 PR이 필요하다. `main` 병합을 결정할 때 27개 상태를 비교해 함께 처리한다.
