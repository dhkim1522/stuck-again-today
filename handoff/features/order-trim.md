# 2.0 주문창과 주식창 닫기

## 범위

- 승인된 비교 화면의 2.0 주문창은 하단 매수·매도 버튼 하나가 가로 폭을 채운다. 제목 왼쪽의 뒤로가기는 종목 상세로 돌아간다. 수량, 가격, 예상 금액, 주문 후 잔액, 체결은 기존 경로를 쓴다. 1.x는 하단 주문 취소를 제공한다.
- 2.0에서 주식창 바깥을 누르면 시트가 아래로 접힌다. 시계, 상단 메뉴, 알림 좌표의 탭과 접히는 도중의 재탭을 주식창이 받는다. 이미 열린 모달은 자체 동작을 적용하고, 체결 저장을 기다리는 동안에는 주문창을 유지한다.

## 반영한 파일

- [주문창](../../src/ui/StockDetail.tsx), [주식창](../../src/ui/Phone.tsx), [장면 입력](../../src/ui/App.tsx)
- [시트 배치와 이동](../../src/ui/style.css), [주문 시트 위치](../../src/ui/broker-trade.css)
- [2.0 거래 규칙](../../docs/game-2.0/game-design.md#20-거래-규칙), [화면 규칙](../../docs/pixel/UI_RULES.md), [Chrome 회귀 검사](../../tests/chapter-order-drawer-check.mjs)

## 검수

- `npm run typecheck`, `npm test`(49파일, 467개), `npm run build:chapters`, 최종 2.0 정적 빌드 통과. 기존 Vite 청크 크기 경고가 나왔다.
- 정적 빌드 Chrome 390×844에서 상세 → 매수 → 수량 1 → 상단 뒤로 → 재진입 → 메뉴 좌표의 바깥 탭을 확인했다. 시트 top은 138px에서 728px까지 아래로 이동했고, 움직임 동안 주문 화면이 유지됐으며 접힌 위치는 728px에 머물렀다. 중복 클릭에 메뉴가 열리지 않고 거래 내역이 늘지 않았다. 실제 체결 저장이 막힌 동안 같은 탭에 주문창이 유지됐고, 저장 재개 뒤 매수 완료를 확인했다.
- 정적 빌드 Chrome 320×568에서 매도와 수량 입력을 확인했다. 수량 입력에 초점을 둔 채 뷰포트 높이를 440으로 줄인 상태에서 CDP 터치로 주식창을 닫았다. 다시 열어 1주 매도 후 장부에 1주 매수·매도 각 한 건을 확인했다. 기기 움직임 줄이기에서는 시트가 즉시 접혔다.
- `node tests/chapter-order-conflict-check.mjs`에서 두 창 중 한 건만 체결되고 충돌 창에서 이어하기 뒤 장부가 보존되는 것을 확인했다. 기존판 390×844의 `#1040-open-s0-buy-still`에서 하단 주문 취소로 종목 상세에 돌아갔다.
- 재실행은 `ORDER_FIXTURE=/tmp/order-fixture.json node tests/chapter-order-drawer-check.mjs`로 검수용 첫 장 09:30 저장을 만든 뒤, `BASE=<2.0 정적 주소> ORDER_FIXTURE=/tmp/order-fixture.json node tests/chapter-order-drawer-check.mjs`로 진행한다. `ORDER_SHOTS=<폴더>`로 화면 세 장을 남길 수 있다.

실제 휴대폰의 OS 키보드와 공개 배포 뒤 검수는 이 개발 기록에 포함되지 않았다.
