# 화면 유형별 기준

플레이어가 하려는 행동과 가장 가까운 화면을 열고, 정보의 순서와 조작 위치를 확인한다. [구현 파일 찾기](SCREEN_INDEX.md) · [공통 부품](UI_RULES.md#부품) · [문구 기준](../../CONTENT_RULES.md#조작-설명은-기본적으로-생략한다)

## 한눈에 보기

| 목록 | 상세 | 진행 | 결과 |
|---|---|---|---|
| <img src="../screens/game-2.0/ui-standards/offer-390.png" alt="오늘의 생활" width="174"> | <img src="../screens/game-2.0/ui-standards/offer-detail-390.png" alt="대리운전 시급과 시간" width="174"> | <img src="../screens/game-2.0/job-receipts/hours-designatedDrive-390x844-000.png" alt="0시간 경과와 퇴근하기" width="174"> | <img src="../screens/game-2.0/ui-standards/receipt-390.png" alt="근무 정산" width="174"> |

| 확인 | 이벤트 | 알림 | 투자 주문 |
|---|---|---|---|
| <img src="../screens/game-2.0/ui-standards/390-exit-confirm.png" alt="나가기 확인" width="174"> | <img src="../screens/game-2.0/scheduled-company-news/opening-390.png" alt="기업 속보" width="174"> | <img src="../screens/game-2.0/ui-standards/390-phone-alert.png" alt="주식 화면 위의 생활 알림" width="174"> | <img src="../screens/game-2.0/chart-interval-scale/verified/order/buy-390.png" alt="매수 주문" width="174"> |

부업 진행은 사용자가 선택한 기준이다. 시간은 장면 중앙보다 조금 위에 두고, 0시간 경과부터 채운 시간만 표시한다. 다른 캡처는 기존 구현 참고용이다. 예시에 보이는 문구와 수치를 그대로 옮기지 않는다. 새 기준은 같은 조건에서 비교하고 승인 후 교체한다.

## 내 모습

[새 게임](../screens/game-2.0/initial-look/options/390-grid.png)과 [내 정보에서 연 화면](../screens/game-2.0/initial-look/options/390-game-grid.png)은 같은 `CharacterWardrobe`를 사용한다. 전신과 부위 탭, 하단 행동을 고정하고 두 열에 두 줄씩 보이는 의상만 세로로 넘긴다. 선택한 카드는 테두리와 체크로 구분한다. 첫날은 시작하기로 확정하고 플레이 중에는 고른 즉시 착용한다. 상점에서 넘어온 상품은 카드에 초점만 둔다.

## 일곱 유형의 적용 방법

| 유형 | 기존 화면과 부품 | 다음 기능에도 유지할 것 |
|---|---|---|
| 목록 | [오늘의 생활](../screens/game-2.0/ui-standards/offer-390.png) `EveningLife`, [뉴스](../screens/game-2.0/news-return/filtered-return-390.png) `NewsTab` | 닫기·탭·행 순서. 항목 이름과 선택에 필요한 정보만 둔다. 상세에서 돌아왔을 때 원래 목록을 찾을 수 있게 한다. |
| 상세 | [부업](../screens/game-2.0/ui-standards/offer-detail-390.png) `EveningLife`, [종목](../screens/game-2.0/stock-detail-menu/stock-restored-390.png) `StockDetail` | 대상과 비교할 수치를 묶고 아래에 실행 행동을 둔다. [주문](../screens/game-2.0/chart-interval-scale/verified/order/buy-390.png)은 가격·수량·예상 금액·잔액 순서로 확인한다. 매도는 왼쪽, 매수는 오른쪽이다. |
| 확인 | [나가기](../screens/game-2.0/ui-standards/390-exit-confirm.png)와 [새로 시작](../screens/game-2.0/ui-standards/320-restart-confirm.png) `ConfirmationDialog`, [구매](../screens/game-2.0/age-wardrobe-shop/320-67-purchase-confirm.png) `WardrobeShop` | 질문, 필요한 결과나 위험, 취소와 실행 순서. 취소하면 원래 조작으로 돌아간다. 구매 전에는 금액과 남는 현금을 보여 준다. 즉시 확정하는 생활 선택에 확인을 더하지 않는다. |
| 결과 | [부업 정산](../screens/game-2.0/ui-standards/receipt-390.png) `SideJobCompletion`, [일일 결산](../screens/game-2.0/settlement-focus/settlement-320.png) `SettleModal` | 실제 바뀐 금액과 시간을 우선한다. 부업은 확인 후 원래 장면으로, 하루 결산은 닫은 뒤 잠자기로 이어진다. |
| 진행 | [대리운전](../screens/game-2.0/job-receipts/hours-designatedDrive-390x844-000.png)과 [가게 마감](../screens/game-2.0/job-receipts/hours-shopShift-320x568-120.png) `ShiftScene` | 장면과 시계, 경과 시간, 오른쪽 아래 퇴근하기. 다음 부업도 그림과 소리로 일을 구별하고 조작은 유지한다. |
| 이벤트 | [속보](../screens/game-2.0/scheduled-company-news/opening-390.png) `EventModal`, 생활 선택 `LifeChoiceDialog` | 사건의 단서·그림·이야기와 행동을 연결한다. 저녁 약속은 시작 시각 옆에 소요 시간을 두고 선택지에는 행동과 금액을 표시한다. 작은 화면에서 긴 본문을 읽고 선택할 수 있어야 한다. |
| 결제 | [전체 버전](../screens/game-2.0/age-unlock/after-390.png) `FullVersionDialog` (승인된 전용 부품, [시안](../screens/game-2.0/age-unlock/approved-390.png)) | 도착한 방을 멈추고 어둡게 한 위에 창 하나를 띄운다. 가격은 스토어가 준 문자열만 쓰고, 받기 전에는 불러오는 중으로 둔다. 구매·복원·나중에는 44px 이상, Tab은 창 안에 가둔다. 문구에 특정 나이를 넣지 않는다. |
| 알림 | [발표 예정](../screens/game-2.0/announcement-hud/announcement-390.png) `AnnouncementMarker`, [생활 알림](../screens/game-2.0/ui-standards/390-phone-alert.png) `TopAlert` | 시계 아래 종목·시각 또는 구분·제목을 둔다. 열 수 있을 때만 화살표를 보인다. 알림이 떠도 주문 입력과 실행 버튼은 움직이지 않는다. |

새 기능은 [플레이 흐름 기준](../game-2.0/play-flow-guidelines.md)에 따라 진입 → 판단 → 행동 → 실제 기록까지 확인한다. 특정 연출을 추가할 때도 기존 조작과 결과 화면은 먼저 재사용한다.
