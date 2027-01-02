# 화면을 고칠 때 찾는 곳

[실제 화면과 유형별 기준](SCREEN_PATTERNS.md)에서 같은 행동이 있는 화면을 먼저 열어 본다. 아래 표는 파일 수를 화면 수로 세지 않고, 한 파일에서 열리는 여러 상태와 공유 부품을 함께 분류한다. 2.0 진입점은 [src/main](../../src/main.tsx)이다. 구판 전용 기능과 테스트 도구도 코드 목록에 포함하되 새 공개 화면의 기준으로 삼지 않는다.

## 플레이 흐름별 구현

파일은 모두 [src/ui](../../src/ui) 아래에 있다. 화면을 추가하거나 합치면 같은 변경에서 해당 행을 갱신한다. 한 화면 안에서 목록 → 상세 → 확인 → 결과가 이어질 때는 각 단계의 기준을 따르고 불필요한 단계를 새로 넣지 않는다.

| 어디서 무엇을 하는가 | 유형과 이어지는 행동 | 구현 | 배치 |
|---|---|---|---|
| 시작과 이어하기 | 목록·확인. 기록 선택, 새로 시작, 이름 입력, 실패 시 재시도 | `ChapterApp.tsx` · `App.tsx` | `lobby.css` · `chapterJourney.css` |
| 새 게임의 내 모습 | 목록·상세. 착장 미리보기 → 시작하기 | `CharacterSetup.tsx` · `CharacterWardrobe.tsx` · `CharacterPortrait.tsx` · `LobbyWardrobe.tsx` | `character-setup.css` · `character-wardrobe.css` · `wardrobe-options.css` |
| 첫 출근과 도움말 | 진행·알림. 장면 → 실제 조작 | `Opening.tsx` · `FirstDayCoach.tsx` · `GuideNote.tsx` | `onboard.css` |
| 선택 뒤 장소와 쓴 돈 | 진행. 시계 감기 → 결과 자막 → 장면 복귀 | `App.tsx` · `PlaceResult.tsx` · `SceneClock.tsx` | `life-choice.css` · `onboard.css` |
| 하루 장면과 시간 | 진행·알림. 오늘 할 일 → 시계와 다음 행동 | `App.tsx` · `SceneClock.tsx` · `DailyAttention.tsx` · `SpeedSeg.tsx` | `daily-play.css` · `hud-controls.css` |
| 메뉴와 설정 | 목록·확인. 탭, 게임 나가기, 취소 시 원래 조작으로 복귀 | `ChapterMore.tsx` · `Settings.tsx` | `chapter-more.css` · `settings.css` |
| 일정과 랭킹 | 목록·상세. 약속·발표. 자산 순위는 싱글 게임으로 바꾸며 진입을 껐다 | `ChapterSchedule.tsx` · `ChapterRanking.tsx`(보관) | `chapter-more.css` · `chapterRanking.css` |
| 직업과 채용 | 내 정보 → 직업 → 공고 지원·지원 현황. 면접과 제안은 생활과 일정에서 답변 | `ChapterMore.tsx` · `EmploymentPanel.tsx` · `ArticleRow.tsx` · `BlindDateCard.tsx` | `employment-panel.css` · `article-row.css` · `event-layout.css` |
| 내 정보와 내 모습 | 상세·목록. 착용 → 저장 → 닫기 | `CharacterInfo.tsx` · `CharacterPortrait.tsx` · `CharacterWardrobe.tsx` | `character-info.css` · `character-portrait.css` · `character-wardrobe.css` · `wardrobe-options.css` |
| 상점 | 목록·상세·확인·결과. 상품 → 구매 → 내 모습 | `WardrobeShop.tsx` · `WardrobeItemImage.tsx` | `wardrobe-shop.css` |
| 주식 열기 | 목록·상세. 종목·내 주식·뉴스 → 종목 상세·기사 → 원래 탭. 전량 매도한 종목의 위쪽 시세 알림 → 내 주식 탭의 종목 상세 | `Phone.tsx` · `App.tsx` · `StockList.tsx` · `NewsTab.tsx` · `ArticleRow.tsx` | `investment-readability.css` · `article-row.css` |
| 종목과 주문 | 상세·확인·결과. 차트 → 주문 → 체결 또는 거절, 신용과 상환 | `StockDetail.tsx` · `StockChart.tsx` · `CreditView.tsx` | `stock-chart.css` · `broker-trade.css` |
| 기업 발표와 속보 | 알림·이벤트. 발표 표식·상단 배너 → 기사·종목 | `AnnouncementMarker.tsx` · `CompanyAnnouncement.tsx` · `EventModal.tsx` | `company-announcement.css` · `event-layout.css` |
| 인생 선택 | 이벤트. 사연·시간·비용 → 선택(되돌리기 어려운 선택은 확인 창) → 후속 이야기. 판 종목을 산 동기의 성적 카드는 속보처럼 닫기·관련 종목 보기 | `BlindDateCard.tsx` · `LifeCard.tsx` · `ForkCard.tsx` · `ChoiceDuration.tsx` · `LifeChoiceActions.tsx` · `LifeChoiceDialog.tsx` · `ConfirmationDialog.tsx` | `life-choice.css` · `lifeContinuity.css` |
| 오늘의 생활 | 목록·상세·결과. 부업 시작 또는 절약 적용 | `EveningLife.tsx` | `evening-life.css` |
| 대리운전과 가게 마감 | 진행·결과. 경과 시간 → 퇴근 또는 자정 → 정산 | `ShiftScene.tsx` · `SideJobCompletion.tsx` | `shift-scene.css` · `side-job-completion.css` |
| 주말 | 이벤트·진행·결과. 장소 선택, 경마 관전·베팅, 복귀 | `WeekendPlaceCard.tsx` · `WeekendRace.tsx` | `weekend-place.css` · `weekend-race.css` |
| 하루 정리와 돌아오기 | 결과·상세. 결산·지난 소식·공유 카드 → 원래 장면 | `Settle.tsx` · `BackView.tsx` · `CardPreview.tsx` | `back.css` · `reading-layout.css` |
| 가계부와 기록 | 목록·상세. 항목 펼치기, 일기와 도감. 2.0 자산 탭과 결산의 접고 펴는 요약 | `Notebook.tsx` · `DexView.tsx` · `SummaryDetails.tsx` | `notebook.css` · `dex.css` · `summaryDetails.css` |
| 생활비와 회복 | 상세·알림·결과. 예산, 부족액, 파산과 상환 상태 | `RecoveryBudget.tsx` · `RecoverySettlement.tsx` | `recoveryBudget.css` · `recovery-settlement.css` |
| 나이 전환과 엔딩 | 진행·결과. 지난 선택 → 새 아침 또는 완주 기록과 「내 주식 인생」 카드 공유·저장 | `ChapterInterlude.tsx` · `ChapterEnding.tsx` · `EndingCardButton.tsx` | `chapterInterlude.css` · `chapterEnding.css` |
| 전체 버전 열기 | 결제. 29세 다음 아침 결산 닫기 또는 로비 이어하기 → 멈춘 방 위 전용 창(가격·구매·구매 복원·나중에, 웹 체험판은 앱 받기) → 같은 판의 다음 아침 | `FullVersionDialog.tsx` · `ChapterApp.tsx` | `full-version.css` |
| 계정·기록과 알림 권한 | 상세·확인. 인증·복구, 저장본 비교, 허용 여부 | `Account.tsx` · `SaveRecords.tsx` · `NotifyAsk.tsx` | 설정과 공통 창 |
| 친구와 초대 보상 | 목록·이벤트·진행·결과. 친구, 보상 카드, 복권 | `Friends.tsx` · `JoinCard.tsx` · `Lottery.tsx` | `friends.css` |
| 개발용 조작 | 목록·상세. 테스트판 상태와 재현 도구 | `TestPanel.tsx` | 설정과 공통 창 |
| 공통 표현 | 패널·버튼·탭·확인 창·빈 상태·아이콘 | `UiChrome.tsx` · `ConfirmationDialog.tsx` · `BackButton.tsx` · `art.tsx` | `style.css` · `console-ui.css` · `console-dialogs.css` · `back-button.css` · `fontSubsets.css` |

## 재사용 순서

[같은 행동으로 들어가는 경로](../design-system/actions.json)는 실제 부품의 선언 파일과 호출 파일, 확인할 상태, 허용된 차이를 기록한다. 경로를 추가하거나 호출부를 옮기면 이 표와 함께 갱신한다.

1. 같은 플레이 행동을 찾고 [유형별 캡처](SCREEN_PATTERNS.md)를 연다. 같은 정보와 조작 순서를 유지한다.
2. 기존 기능을 확장할 수 있으면 해당 화면에 데이터나 선택지만 추가한다. 예를 들어 새 부업은 두 부업이 공유하는 진행·정산 화면을 쓴다.
3. 공통 조작은 [UiChrome](../../src/ui/UiChrome.tsx)에서 고른다. 두 가지 답 중 하나를 고르는 일반 확인은 [ConfirmationDialog](../../src/ui/ConfirmationDialog.tsx)를 사용한다. 내부의 `ConfirmationPanel`과 키보드 처리를 화면마다 따로 조합하지 않는다. 수량 입력이나 구매 후 잔액 같은 별도 판단이 필요한 거래는 기존 주문·구매 상세 구조를 따른다.
4. 별도 연출이 필요한 경마 같은 콘텐츠도 닫기, 포커스 복귀, 결과 표시 규칙을 공유한다. [변경 검수 방법](UI_RULES.md#화면-변경-검수)을 따른다.
