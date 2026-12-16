# 종목 탐색과 첫날 뉴스, 일정 정리

## 범위와 결정

- 2.0에서 새 게임 → 주식 열기 → 종목 목록 → 종목 상세와 주문으로 이어진다. 첫 기본 탭은 종목이며 하단은 종목 · 내 주식 · 뉴스 순서다. 우상향 캔들 세 개로 만든 주식 그래프 아이콘을 사용해 검색창의 돋보기와 구별한다. 내 주식의 빈 보유·관심 목록에서는 종목 보기로 이동한다. 주식을 접었다가 열 때 마지막 탭을 유지한다. 기사·투자 알림 등 특정 목적지가 있는 경로와 상세에서 돌아오는 위치는 지킨다.
- 뉴스 전체·내 종목 관련과 종목 상세의 최근 소식은 각 장의 시작일 자정부터 실제 공개된 기사만 보여 준다. 자정 이후의 공개 시각과 휴일 기사는 달력 기준이다. 이전 시세와 기사 원본, 주가 계산, 체결과 저장 기록은 보존한다. 이후 발표될 일정의 근거가 되는 예고는 유지한다.
- 일정에는 선택할 생활 이벤트, 오늘, 다가오는 일정 중 항목이 있는 구역만 표시한다. 전부 비면 일정 없음 한 번으로 끝낸다. 발표 당일은 일정에서 결과를 확인하고 자정이 지나면 뉴스에서 확인한다. 뉴스와 일정의 열람 상태, 관련 종목 이동, 초점 복귀를 함께 검수한다.

## 검토 근거

기준 14d431d에서 1월 12일 07시 22분에 연 한 판은 뉴스 27건 중 25건이 1월 12일 이전에 발행됐다. 그중 두 개의 1월 9일 발표가 오늘 일정 없음과 예정된 일정 없음 사이에도 나타났다. 게임을 시작하기 전의 기사를 읽지 않았다는 이유로 일정 화면 구성이 달라졌다.

## 진행

같은 조건의 비교 시안, 사용자 확인, 구현과 검수, 시각 차이 승인 기록, 공개 2.0 배포 순으로 진행한다.

## 화면 비교

실제 2.0의 같은 시각과 계좌를 각 쌍에 사용했다. 화면마다 왼쪽 링크는 기존, 오른쪽 링크는 변경 시안이다. 1월 12일 주식과 뉴스는 09시 50분, 발표만 남은 일정은 1월 15일 07시, 발표와 월급이 함께 있는 일정은 1월 21일 07시다.

| 화면 | 320×568 | 390×844 |
|---|---|---|
| 첫 진입 | [기존](../../docs/screens/game-2.0/stocks-and-agenda/preview/320-first-before.png) · [시안](../../docs/screens/game-2.0/stocks-and-agenda/preview/320-first-after.png) | [기존](../../docs/screens/game-2.0/stocks-and-agenda/preview/390-first-before.png) · [시안](../../docs/screens/game-2.0/stocks-and-agenda/preview/390-first-after.png) |
| 내 주식 | [기존](../../docs/screens/game-2.0/stocks-and-agenda/preview/320-mine-before.png) · [시안](../../docs/screens/game-2.0/stocks-and-agenda/preview/320-mine-after.png) | [기존](../../docs/screens/game-2.0/stocks-and-agenda/preview/390-mine-before.png) · [시안](../../docs/screens/game-2.0/stocks-and-agenda/preview/390-mine-after.png) |
| 첫날 뉴스 | [기존](../../docs/screens/game-2.0/stocks-and-agenda/preview/320-news-before.png) · [시안](../../docs/screens/game-2.0/stocks-and-agenda/preview/320-news-after.png) | [기존](../../docs/screens/game-2.0/stocks-and-agenda/preview/390-news-before.png) · [시안](../../docs/screens/game-2.0/stocks-and-agenda/preview/390-news-after.png) |
| 지난 발표만 있는 일정 | [기존](../../docs/screens/game-2.0/stocks-and-agenda/preview/320-missed-before.png) · [시안](../../docs/screens/game-2.0/stocks-and-agenda/preview/320-missed-after.png) | [기존](../../docs/screens/game-2.0/stocks-and-agenda/preview/390-missed-before.png) · [시안](../../docs/screens/game-2.0/stocks-and-agenda/preview/390-missed-after.png) |
| 월급이 예정된 일정 | [기존](../../docs/screens/game-2.0/stocks-and-agenda/preview/320-missed-future-before.png) · [시안](../../docs/screens/game-2.0/stocks-and-agenda/preview/320-missed-future-after.png) | [기존](../../docs/screens/game-2.0/stocks-and-agenda/preview/390-missed-future-before.png) · [시안](../../docs/screens/game-2.0/stocks-and-agenda/preview/390-missed-future-after.png) |

목록 기준은 [화면 유형](../../docs/pixel/SCREEN_PATTERNS.md)의 뉴스, 발표 예정과 [화면 목록](../../docs/pixel/SCREEN_INDEX.md)의 주식 열기와 일정이다. 격리된 미리보기에서 실제 Phone, StockList의 두 목록, NewsTab, ArticleRow, ChapterSchedule, UiChrome의 TabBar·TabButton·EmptyState와 art의 Icon을 렌더했다. 검색은 기존 돋보기를 사용하고 새 종목 아이콘은 24×24 투명 SVG의 한 경로에 우상향하는 캔들 세 개를 그렸다. 기존 제목의 선 그래프는 유지한다.
