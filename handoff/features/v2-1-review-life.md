# 2.1 화면 재사용 독립 검수 (생활·결산 쪽)

## 독립 검수

검수자: tester-v2-1-a (제작에 참여하지 않음). 기준 origin/main 5c7b791ae62a66b5f6864f7b91451cbc700e6d4e, 검수 대상 codex/v2.1 8798550f. 이전 빌드는 origin/main 5c7b791a를 따로 빌드해 같은 시드·390×844로 대조했다. 캡처는 `docs/screens/game-2.0/v2-1-review/life/`.

### 통과
- 설정·게임 나가기 확인 창: 버튼 154x52, 22px, 처음 초점 모두 이전과 같다. 안내 한 줄만 추가.
- 생활 카드 선택(19:40): 선택 버튼 166x56, 17px, 배경색이 이전과 같다. 고른 뒤 흐름과 21시대 결산 창 배치 동일, 날짜 라벨만 의도대로 변경.
- 수첩 자산 탭, 지난 장 결산 카드: 이전과 줄 배치가 같고 배경 하늘만 다르다.
- 지켜보기 버튼: SceneActionButton 하나로 그려진다. 이전 빌드에 없어 이전 홈 장면과 대조.
- 기존 검사 통과: chapter-settlement-focus, chapter-settle-over-card, chapter-settle-close-back, chapter-recovery-scenes, chapter-budget, life-cards-v3, interlude-art-play, chapter-news-return, chapter-reopen-life-events, chapter-daily-play, chapter-recovery-play, life-v3-evening-check(390·320), blind-date-life-play, chapter-clock-rules-check.

### 결함 (재현됨, 제품 회귀인지 낡은 검사인지 미확정)
- `tests/lunch-bet-play.mjs` 실패(exit 1). 88~90행이 `.guide.on`의 「동료는」을 기다리지만 화면은 같은 창에 결과와 「확인」을 보여 준다. 같은 창 결과로 바뀐 뒤 검사가 갱신되지 않은 것으로 보인다. 재현: `node tests/lunch-bet-play.mjs`.
- `tests/early-retirement-play.mjs` 실패(2회 재현). stay 시나리오는 통과, morning 시나리오가 108행 `마감 날 카드`에서 실패한다. setStoryTime 후 이어하기하면 22:05 마감 전날 밤에 머물고 다음 날 카드가 열리지 않는다. 시간 덮어쓰기 회귀인지 검사 문제인지 미확정. 재현: `node tests/early-retirement-play.mjs`(약 4분).
- 이전 빌드의 chapter-budget-check는 새 시드와 맞지 않아 실패한다. 제품 결함 아님.

### 미검증
- 속보 읽기 창의 닫기 버튼과 버튼 순서(EventModal)를 캡처로 보지 못했다. 근거 JSON의 해당 항목은 결산 창 캡처로 대체했고 동작 검사로만 뒷받침된다.
- 돈이 모자란 생활 카드(꺼진 선택, 부족 경고), 소개팅 결과 창과 희망퇴직 확인 창의 외형.
- 돌아온 요약(BackView)의 이전 캡처. 저녁 생활과 수첩 생활비 표의 이전 대조 캡처.
- 알려진 미완(장소 결과 미연결, 임시 창 결과), 승인 대기 항목은 결함으로 세지 않았다.

### 근거 연결 정리 (최종)

- 행동 10개 중 10개가 검사를 통과한다. 장 일정의 「오늘의 주목 거리」는 호출 파일을 ChapterMore.tsx로 두었고 DailyAttention.tsx는 이 행동에 연결했다. 별도 캡처는 없고 chapter-daily-play 통과로만 확인했다.
- 로직 파일(game.ts, pixel.ts, blindDate.ts, lifeStoryBundle.ts, chapterPlay.ts, chapterStore.ts, chapterInterludeStory.ts)은 해당 화면 행동에 import 관계로 연결했으며, 화면 캡처가 아니라 회귀 검사 통과가 근거다.
- 아래 파일은 화면 부품이 직접 import하지 않아 어느 행동에도 연결하지 못했다. 거짓 연결을 적지 않고 비워 둔다. 메인 판단 필요.
  - src/ui/lunchBet.ts, src/ui/placeScenes.ts, src/ui/proofRoomText.ts: 컴포넌트가 아닌 이야기 데이터 모듈(다른 모듈에서만 import)
  - src/ui/gameCommands.ts: StockDetail.tsx(시장 쪽 담당 범위)에서 쓰며 이쪽에는 캡처가 없음
  - docs/screens/game-2.0/result-at-place/preview.js, preview.tsx: 미연결 상태인 「장소에서 결과 보기」 시안 (실제 부품 src/ui/PlaceResult.tsx가 생겨 2차 검수 뒤 지움)
  - docs/screens/game-2.0/street/sky-capture.mjs: 캡처 도구 (2차 검수 뒤 tests/sky-capture.mjs로 옮김)
