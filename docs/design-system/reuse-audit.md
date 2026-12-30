# 화면 재사용 조사

2026-12-16 · [화면별 파일과 스타일](../pixel/SCREEN_INDEX.md) · [행동별 진입 경로](actions.json) · [검수 근거](../../handoff/features/ui-reuse.md)

기준 커밋 `17ba6aa`의 `src/main.tsx`부터 공개 2.0, 구판 전용 분기, 테스트 도구까지 확인했다. 화면 목록의 24개 영역에서 `src/ui`의 TSX 59개와 CSS 42개를 대상으로 JSX 호출부, 반복되는 요소 구조, 스타일 선택자, 입력과 확정·복귀 처리를 대조했다. 아래는 소스 조사 범위다. 브라우저에서 재생한 범위는 별도로 기록한다.

## 이번에 합친 부분

| 같은 행동 | 기존 중복 | 공통 소유자와 호출부에 남긴 차이 |
|---|---|---|
| 선택을 취소하거나 확정하기 | 새로 시작·게임 나가기·퇴사가 각각 창 바깥과 키 입력을 처리했다. 구판의 로그아웃·친구 끊기·차단은 확인 본문과 두 버튼도 따로 그렸다. | [ConfirmationDialog](../../src/ui/ConfirmationDialog.tsx)가 창의 위치, 초점, 배경과 키 처리를 맡고 [ConfirmationPanel](../../src/ui/UiChrome.tsx)이 제목·설명·버튼을 그린다. 호출부가 위험 안내, 최초 초점, 처리 상태와 취소 후 복귀를 정한다. |
| 생활 이벤트 읽고 답하기 | 일반 생활 카드, 소개팅·채용 연락, 갈림길이 같은 창과 본문 구조를 반복했다. | [LifeChoiceDialog](../../src/ui/LifeChoiceDialog.tsx)가 헤더·본문·선택 영역과 닫기 처리를 맡는다. 카드마다 그림, 비용·시간, 후속 질문과 닫을 수 있는 시점이 다르다. |
| 주말 장소 고르기 | 약속·활동, 집·공원, 경마장이 동일한 이미지·제목·설명·화살표를 세 번 구현했다. | [WeekendPlaceButton](../../src/ui/WeekendPlaceCard.tsx)는 이 목록 안에서만 사용한다. 선택 가능 여부, 비용과 시간, 경마장 복귀 초점은 항목 데이터와 콜백으로 전달한다. |
| 새 비밀번호 입력 | 가입과 복구가 입력칸·오류·자동 완성을 각각 구현했다. | [NewPasswordField](../../src/ui/Account.tsx)를 공유한다. 복구 코드 오류 해제는 복구 호출부에서만 처리한다. 기존 비밀번호 로그인과 가입 확인의 용도는 유지한다. |

## 전체 영역별 판단

항목의 숫자는 [화면 목록](../pixel/SCREEN_INDEX.md)의 행 순서다. 공통 조작은 [기본 부품](../../src/ui/UiChrome.tsx)과 [뒤로 가기](../../src/ui/BackButton.tsx)를 먼저 사용한다.

| 영역 | 재사용할 컴포넌트 | 경계와 확인할 점 |
|---|---|---|
| 1 시작·이어하기 | StartView, ConfirmationDialog | 새 판 생성과 저장 이어하기의 실행 시점은 다르다. |
| 2 새 게임의 내 모습 | CharacterWardrobe, useCharacterPortrait | 시작하기 전에는 미리보기만 한다. |
| 3 첫 출근·도움말 | Opening, GuideNote | 조작 대상을 강조하는 FirstDayCoach는 실제 버튼 입력을 기다린다. |
| 4 하루 장면·시간 | SceneClock, SpeedSeg, TopAlert | 근무 시계와 새 아침의 시각 출처, 알림을 열 수 있는지가 다르다. |
| 5 메뉴·설정 | ChapterDialog, SoundSettings, ConfirmationDialog | 메뉴와 도구의 껍데기를 공유한다. 나가기는 저장 실패 시 복구가 필요하다. |
| 6 일정 | AppointmentRow, AnnouncementArticle | 싱글 게임으로 바꾸며 로비와 엔딩의 랭킹 진입을 껐다. ChapterRanking은 코드만 남아 있고 호출하는 화면이 없다. |
| 7 직업·채용 | EmploymentPanel, ArticleRow, LifeChoiceActions, LifeChoiceDialog | 현황은 조회 전용이다. 면접과 입사 결정은 생활 연락에서 하고 일정에서 다시 연다. |
| 8 내 정보·내 모습 | CharacterWardrobe, useCharacterPortrait | 플레이 중에는 선택 즉시 착용한다. 상점 경유 시 해당 아이템에 초점만 준다. |
| 9 상점 | WardrobeItemImage, CharacterWardrobe | 가격·잔액·구매 실패가 필요한 구매 상세와 착용 선택은 구분한다. |
| 10 주식 열기 | Phone, StockRow, SortButton, ArticleRow | 종목과 내 주식은 종목 행을 공유한다. 검색·보유 필터와 이전 탭은 유지한다. |
| 11 종목·주문 | StockDetail, StockChart, Order, DoneView | 종목 진입점이 달라도 같은 주문으로 간다. 수량·신용·상환 검증을 일반 확인 창에 넣지 않는다. |
| 12 기업 발표·속보 | EventModal, AnnouncementPending, AnnouncementArticle, ArticleRow | 발표 전과 결과 기사, 읽음 처리, 종목 연결 여부를 분리한다. |
| 13 인생 선택 | LifeChoiceDialog, LifeChoiceActions, ChoiceDuration | 일반 선택·소개팅·면접·갈림길의 확정 조건과 결과가 다르다. |
| 14 오늘의 생활 | EveningLife, ActivityDetail | 부업·절약·야근의 비용·보상은 항목으로 넣는다. |
| 15 대리운전·가게 마감 | ShiftScene, SideJobCompletion | 근무 장소, 소리, 시간과 보상을 전달한다. |
| 16 주말 | WeekendPlaceButton, ChoiceDuration | 경마장에 들어간 뒤의 출전표·베팅·경주 진행은 고유한 절차다. |
| 17 하루 정리·돌아오기 | ArticleRow, EventModal, WcCut | 결산 확정과 지난 소식 다시 읽기는 복귀·기록 시점이 다르다. |
| 18 가계부·기록 | NotebookSummary, Ledger, WcCut | 자산 요약은 메뉴와 가계부가 공유한다. 일기·도감은 기록 종류에 맞춰 읽는다. |
| 19 생활비·회복 | EssentialBudget, RetirementBudget | 55세 예상액과 67세 실제 이월금은 같은 은퇴 예산에 다른 근거를 넣는다. |
| 20 나이 전환·엔딩 | SceneClock, RetirementBudget, ChapterRanking | 장 도착을 저장하는 절차와 완주 결과는 분리한다. |
| 21 계정·기록·권한 | AccountFlow, NewPasswordField, RecordCard, ConfirmationDialog | 로그인과 복구를 공유한다. 두 저장본 비교와 브라우저 권한 요청은 각각 별도 입력이 필요하다. |
| 22 친구·초대 | AccountFlow, ConfirmationDialog, Row | 구판의 끊기·차단 확인을 통합했다. 보상 확인과 복권 진행에는 별도 결과가 있다. |
| 23 개발용 조작 | ChapterDialog, TestPane | 테스트 도구의 시각·상태 강제 설정은 공개 조작으로 제공하지 않는다. |
| 24 공통 표현 | UiChrome, BackButton, Icon, Logo | 상태·탭·헤더·빈 화면·버튼은 등록된 부품을 우선한다. |

## 추가로 확인할 디자인 문제

- 지원 완료와 면접 요청은 동일한 [ArticleRow](../../src/ui/ArticleRow.tsx)를 쓴다. 작은 화면에서 목록 글자와 라벨에는 읽기 배율이 적용되지만 [PanelHeader](../../src/ui/console-ui.css) 제목에는 동일한 보정이 없다. 320px에서 제목과 회사명 크기의 위계가 바뀌는 문제는 남는다. 공통 제목 변경 시 메뉴·지원 현황·기사·결산의 줄바꿈과 닫기 영역을 같은 폭끼리 비교한다.
- [주식 헤더](../../src/ui/investment-readability.css), [랭킹 헤더](../../src/ui/chapterRanking.css), [경마장 버튼](../../src/ui/weekend-race.css), [구판 친구 버튼](../../src/ui/friends.css)에는 각 문맥에서 내부 표현을 정하는 규칙이 남아 있다. 긴 종목명 생략, 뒤로 가기 위치, 선택·비활성 색상을 함께 비교한 뒤 공통 부품에서 지원할 표현 범위를 정한다. 이번 변경에서는 기존 CSS와 디자인 기준을 유지했다.
- 한 화면 안에서 제목·숫자·금액이 반복되더라도 지출과 평가손익의 부호, 예상과 확정, 개장 전과 장중처럼 의미와 기준 시각이 다르면 계산을 한데 묶지 않는다. 같은 행동을 추가할 때는 먼저 행동 목록의 부품을 찾아 실제로 렌더한다.
