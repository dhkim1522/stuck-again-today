# 종목 탐색과 첫날 뉴스, 일정 정리

## 범위와 결정

- 2.0에서 새 게임 → 주식 열기 → 종목 목록 → 종목 상세와 주문으로 이어진다. 첫 기본 탭은 종목이며 하단은 종목 · 내 주식 · 뉴스 순서다. 상장 기업을 나타내는 건물 아이콘을 사용해 검색창의 돋보기와 구별한다. 내 주식의 빈 보유·관심 목록에서는 종목 보기로 이동한다. 주식을 접었다가 열 때 마지막 탭을 유지한다. 기사·투자 알림 등 특정 목적지가 있는 경로와 상세에서 돌아오는 위치는 지킨다.
- 뉴스 전체·내 종목 관련과 종목 상세의 최근 소식은 각 장의 시작일 자정부터 실제 공개된 기사만 보여 준다. 자정 이후의 공개 시각과 휴일 기사는 달력 기준이다. 이전 시세와 기사 원본, 주가 계산, 체결과 저장 기록은 보존한다. 이후 발표될 일정의 근거가 되는 예고는 유지한다.
- 일정에는 선택할 생활 이벤트, 오늘, 다가오는 일정 중 항목이 있는 구역만 표시한다. 전부 비면 일정 없음 한 번으로 끝낸다. 발표 당일은 일정에서 결과를 확인하고 자정이 지나면 뉴스에서 확인한다. 뉴스와 일정의 열람 상태, 관련 종목 이동, 초점 복귀를 함께 검수한다.

## 검토 근거

기준 14d431d에서 1월 12일 07시 22분에 연 한 판은 뉴스 27건 중 25건이 1월 12일 이전에 발행됐다. 그중 두 개의 1월 9일 발표가 오늘 일정 없음과 예정된 일정 없음 사이에도 나타났다. 게임을 시작하기 전의 기사를 읽지 않았다는 이유로 일정 화면 구성이 달라졌다.

## 진행

사용자는 탭과 뉴스·일정 정리안의 전부 적용을 요청하고 같은 조건의 시안을 본 뒤 건물 아이콘을 선택했다. 상단의 주식 그래프와 구별한다.

## 화면 비교

실제 2.0의 같은 시각과 계좌를 각 쌍에 사용했다. 화면마다 왼쪽 링크는 기존, 오른쪽 링크는 변경 시안이다. 1월 12일 주식과 뉴스는 09시 50분, 발표만 남은 일정은 1월 15일 07시, 발표와 월급이 함께 있는 일정은 1월 21일 07시다.

| 화면 | 320×568 | 390×844 |
|---|---|---|
| 첫 진입 | [기존](../../docs/screens/game-2.0/stocks-and-agenda/preview/320-first-before.png) · [시안](../../docs/screens/game-2.0/stocks-and-agenda/preview/320-first-after.png) | [기존](../../docs/screens/game-2.0/stocks-and-agenda/preview/390-first-before.png) · [시안](../../docs/screens/game-2.0/stocks-and-agenda/preview/390-first-after.png) |
| 내 주식 | [기존](../../docs/screens/game-2.0/stocks-and-agenda/preview/320-mine-before.png) · [시안](../../docs/screens/game-2.0/stocks-and-agenda/preview/320-mine-after.png) | [기존](../../docs/screens/game-2.0/stocks-and-agenda/preview/390-mine-before.png) · [시안](../../docs/screens/game-2.0/stocks-and-agenda/preview/390-mine-after.png) |
| 첫날 뉴스 | [기존](../../docs/screens/game-2.0/stocks-and-agenda/preview/320-news-before.png) · [시안](../../docs/screens/game-2.0/stocks-and-agenda/preview/320-news-after.png) | [기존](../../docs/screens/game-2.0/stocks-and-agenda/preview/390-news-before.png) · [시안](../../docs/screens/game-2.0/stocks-and-agenda/preview/390-news-after.png) |
| 지난 발표만 있는 일정 | [기존](../../docs/screens/game-2.0/stocks-and-agenda/preview/320-missed-before.png) · [시안](../../docs/screens/game-2.0/stocks-and-agenda/preview/320-missed-after.png) | [기존](../../docs/screens/game-2.0/stocks-and-agenda/preview/390-missed-before.png) · [시안](../../docs/screens/game-2.0/stocks-and-agenda/preview/390-missed-after.png) |
| 월급이 예정된 일정 | [기존](../../docs/screens/game-2.0/stocks-and-agenda/preview/320-missed-future-before.png) · [시안](../../docs/screens/game-2.0/stocks-and-agenda/preview/320-missed-future-after.png) | [기존](../../docs/screens/game-2.0/stocks-and-agenda/preview/390-missed-future-before.png) · [시안](../../docs/screens/game-2.0/stocks-and-agenda/preview/390-missed-future-after.png) |

목록 기준은 [화면 유형](../../docs/pixel/SCREEN_PATTERNS.md)의 뉴스, 발표 예정과 [화면 목록](../../docs/pixel/SCREEN_INDEX.md)의 주식 열기와 일정이다. 격리된 미리보기에서 실제 Phone, StockList의 두 목록, NewsTab, ArticleRow, ChapterSchedule, UiChrome의 TabBar·TabButton·EmptyState와 art의 Icon을 렌더했다. 검색은 기존 돋보기를 사용하고 새 종목 아이콘은 24×24 투명 SVG의 한 경로에 사무실 건물의 윤곽과 창문, 출입구를 그렸다. 기존 제목의 선 그래프는 유지한다.

## 구현과 자동 검사

- 앱은 2.0의 현재 판 식별자로 기기의 마지막 주식 목록 탭을 읽는다. 새 판과 읽기 오류 때는 종목을 먼저 열고 기사·속보로 여는 상세는 원래 목적지를 우선한다. 이전 판의 저장 형식과 1.x 탭은 바꾸지 않는다.
- [건물 아이콘](../../src/assets/ui-icons/building.svg)은 외부 에셋 없이 직접 작성했다. [제작 기록](../../docs/screens/game-2.0/stocks-and-agenda/icon/manifest.json)과 [18px·24px 대조](../../docs/screens/game-2.0/stocks-and-agenda/icon/icon-sizes.png)에서 기존 그래프·뉴스 아이콘과 단일 경로, 1.7px 선과 투명도를 비교했다.
- 게임 빌드 `index-Dqt8f3jJ.js`에서 전체 86파일 933건과 디자인 시스템 21건, 320×568·390×844 공통 부품 18개와 행동 21개, UI 기준·레이아웃 검사를 통과했다. 320·360·390px 읽기 검사도 통과했다.
- [첫날과 발표 시각](../../tests/chapter-scheduled-company-news-check.mjs), [빈 상태와 탭](../../tests/chapter-ui-polish-check.mjs), [기사·종목·주문 복귀](../../tests/chapter-news-return-check.mjs), [금요일과 월요일](../../tests/chapter-overnight-schedule-check.mjs)을 재생했다. 첫날 시작 전과 당일 새벽, 장중 첫 소문 공개 전후, 자정 넘김과 휴일은 [뉴스 단위 검사](../../src/ui/news.test.ts)로 보완했다.
- 과거 발표를 일정에서 읽었다는 임시 기록을 없앴다. [23시 59분](../../docs/screens/game-2.0/stocks-and-agenda/verified/2359-320.png)과 [자정](../../docs/screens/game-2.0/stocks-and-agenda/verified/0000-320.png), [월요일](../../docs/screens/game-2.0/stocks-and-agenda/verified/monday-320.png) 사이에서 지난 공시가 빠지고 예정된 월급이 남는다. [뉴스로 돌아온 상태](../../docs/screens/game-2.0/stocks-and-agenda/verified/confirmed-390.png)에서 기존 읽음과 행 초점을 확인했다.

## 독립 검수

stocksqa 검수 통과. 후보 빌드에서 [320px 종목](../../docs/screens/game-2.0/stocks-and-agenda/verified/320-first.png), [390px 보유](../../docs/screens/game-2.0/stocks-and-agenda/verified/390-hold-empty.png), [관심](../../docs/screens/game-2.0/stocks-and-agenda/verified/320-watch-empty.png)과 [뉴스](../../docs/screens/game-2.0/stocks-and-agenda/verified/390-news.png)를 직접 열었다. 두 폭에서 첫 진입, 종목 보기 두 경로, 접기와 이어하기, 상세 유지에 성공했다. 기본·선택 탭과 업종 선택은 Phone·StockList에서 UiChrome의 TabButton·CompactFilterButton을 쓴다. [키보드 초점](../../docs/screens/game-2.0/stocks-and-agenda/verified/320-keyboard.png)과 비활성 매도 스타일이 두 진입에서 일치했다.

NewsTab·StockDetail의 ArticleRow와 일정의 AnnouncementArticle → ArticleRow는 article-row.css와 공통 console-ui.css를 쓴다. 3px 금색 초점과 행 스타일을 대조했다. 예정은 AnnouncementPending을 유지하고 일정 날짜와 배치 이외에 새로운 내부 스타일 차이는 없다. 첫날 뉴스와 빈 일정, 금요일 공시의 자정 이후 뉴스 복귀를 확인했다. 소리는 기존 체결과 자동 속보 재생 경로를 확인했다. 음소거된 자동 검사 환경에서 실제 청감은 검증하지 않았다.

## 시각 차이

[PR #280](https://github.com/dhkim1522/stuck-again-today/pull/280)에 기록한 [기기별 탭 비교](stocks-visual-diff.md)를 적용했다. macOS와 Linux의 108쌍에서 각각 320px와 390px 기본·확대의 하단 왼쪽과 가운데 탭에만 의도한 차이가 있었다. [검사 경로](stocks-visual-approval.md)와 두 빌드의 PNG를 함께 확인했다. 제품 변경에서 사용한 여덟 건의 일회성 승인 항목을 제거한다.
