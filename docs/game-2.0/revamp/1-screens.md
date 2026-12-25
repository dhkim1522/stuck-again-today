# 작업서 1 · 기존 화면 살리기

[개편 작업계획서](../revamp-plan.md) · 순서는 사용자가 확정했다.

## 화면 1 · 결산 창 오류

**왜.** 저녁 카드를 연 채 20시를 넘기고 카드를 고르면 결산이 바로 열린다. 이 결산을 닫으면 게임 밖 페이지로 나간다.

**상태.** [PR #318](https://github.com/dhkim1522/stuck-again-today/pull/318) 초안. 브랜치 `codex/settle-close-back`, 검수한 커밋 `13de241`. 구현과 독립 검수를 마쳤다. 원인과 검사 방법은 그 브랜치의 `handoff/features/settle-close-back.md`에 있다.

**남은 일**

1. 브랜치에 최신 main을 병합하고 푸시한다. 병합으로 관련 코드가 바뀌면 영향받는 검사를 다시 돌린다.
2. `gh pr ready 318`로 전체 검사를 요청하고 통과를 기다린다.
3. `npm run policy:merge -- 318`로 병합하고, 깨끗한 최신 main에서 `npm run deploy:chapters`로 배포한다.
4. 공개 주소에서 같은 순서로 결산을 닫아 집 화면에 남는지 확인하고 `HANDOFF.md`에 기록한다.

**끝 기준.** 공개판에서 닫기 단추와 뒤로 가기 모두 집 화면에 남고 잠자기로 이어진다. 안드로이드의 뒤로 버튼은 실기기 검수 때 확인한다.

## 화면 2 · 상한가 날

**왜.** 하루 +7% 이상 번 날에는 집에 치킨이 나온다. 더 크게 번 상한가 날에는 퇴근길도 집도 평소 그림이다. [대박 날과 비교](captures/2-win-day.jpg)

**플레이어가 느낄 변화.** 퇴근길에서 기쁨이 터지고 집에서 치킨으로 누린다.

**상태.** 비교 시안 완료. [비교 이미지](captures/upper-limit-day.jpg) · 브랜치 `codex/upper-limit-day`에 캡처, 다시 뽑는 스크립트, 원화 요청문 초안(`docs/screens/game-2.0/upper-limit-day/image-prompt.md`)과 인수인계가 있다.

**정한 것.** 퇴근길은 손 없는 3안 큰 달(2026-12-25). 집은 기존 `specialJackpot` 원화를 다시 쓴다. 맥주잔은 그대로 두는 것을 추천한다. 지금도 +7% 날에 나오는 그림이고 마시는 장면이 아니다.

**할 일**

1. Codex([이미지 할 일](5-art-todo.md)): 고른 안을 ImageGen 원화로 만든다. 폰은 넣지 않는다. 주인공의 손과 소매도 넣지 않아 겨울판을 따로 만들지 않는다. [제작 기록](../../art/README.md)과 `tests/fixtures/art/provenance.json`을 채운다.
2. `developer`: [원화 연결](../../../src/ui/sceneRedesign.ts)에서 `specialLimitUp`을 평소 골목(`nightClear`)으로 돌리는 줄과 원화 제외 줄을 고친다. [장면 목록](../../../src/data/scenes.ts)의 `upperDay`에 집 장면을 더한다.
3. `tester`: 실제 빌드에서 상한가 날의 퇴근길과 집을 확인한다.

**알아 둘 것.** [특별한 날 판정](../../../src/ui/moments.ts)은 상한가 > 반대매매 > 큰 손실 > 큰 이익 > 월급 순이다. 상한가 종목이 자산의 10% 이상일 때만 뜨고, 같은 장면은 7일을 쉰다. 소리는 [기존 소절](../../../src/data/music.ts) `upperDay`가 이미 재생된다.

**끝 기준.** 봄부터 겨울까지, 맑은 날과 비 오는 날, 320px와 390px에서 퇴근길과 집이 평소와 구별된다. 옷과 소품이 앞뒤로 이어진다. `npm run test:assets`가 통과한다.

## 화면 3 · 속보를 오전과 오후로 나누기

**왜.** 하루에 자동으로 뜨는 속보 두 건이 거의 매일 오전에 끝난다. 생활 카드가 없는 날은 10시 반부터 약 9시간 반이 빈다. 1배속으로 9분이 넘는다. 첫날도 09:12부터 18:30까지 빈다. [오전 속보와 퇴근길](captures/1-breaking-and-commute.jpg)

**플레이어가 느낄 변화.** 점심을 지나서도 새 소식이 하나 남아 있어 시세를 계속 보게 된다.

**상태.** 구현과 자동 검사 완료, 독립 검수 1차 통과 뒤 수정. 브랜치 `codex/v2.1-news-split`. 오후 몫 시각은 12~15시를 같은 판으로 재어 13시로 정했다. 건너뛴 시간의 머리기사가 두 번째 자리를 막던 문제도 고쳤다. 독립 검수 뒤, 그날 13~20시에 열 기사가 없으면 오후 몫을 남기지 않게 고쳤다. 재검수에서 주말 뒤 월요일과 감기 멈춤을 확인했다. 측정·결정·남은 일은 [인수인계](../../../handoff/features/news-split.md)에 있다.

**지킬 결정.** 하루 두 건과 최소 15분 간격은 그대로 둔다. 기사가 나온 시각과 시세는 바꾸지 않는다. 뉴스 탭에는 모든 기사가 나온다. [기존 결정](../../../handoff/features/event-trigger-pacing.md)

**할 일**

1. `developer`: 고치기 전에 여러 판에서 자동 속보가 뜬 시각과 오후 후보 기사 수를 잰다.
2. `developer`: 오전에는 한 건만 열고 한 건을 오후 몫으로 남긴다. 추천 경계는 12시다. 오후에는 그때 새로 나온 기사만 연다. 오전 기사를 늦게 띄우면 이미 움직인 시세와 어긋난다. 오후에 알맞은 기사가 없으면 띄우지 않는다.
3. `developer`: [첫날 진행](../../../src/ui/firstDay.ts)의 빈 시간에도 오후 소식이 닿는지 확인한다. 첫날 안내와 겹치면 안내가 먼저다.
4. `tester`: 29세 첫날, 평범한 평일 사흘, 큰 사건이 있는 날을 플레이한다.

**고칠 곳.** [속보 규칙](../../../src/ui/chapterBreaking.ts)의 `nextChapterBreakingAt`, `reservedHeadline`, `validChapterBreaking`. 쓰는 곳은 [시간 넘기기](../../../src/ui/fastForward.ts), `src/ui/App.tsx`, `src/ui/game.ts`, `src/ui/chapterPlay.ts`.

**검사.** `src/ui/chapterBreaking.test.ts`, `src/engine/lifeMarketSeries.test.ts`, `src/ui/aiInvestmentShock.test.ts`. 진행 중인 저장을 다시 열어도 그날의 속보 수가 맞는지 본다.

**끝 기준.** 오후에 알맞은 기사가 있는 날에는 오후 속보가 한 건 뜬다. 고치기 전후의 가장 긴 빈 시간을 같은 판으로 비교해 인수인계에 남긴다.

## 화면 4 · 경마 결승과 악재 속보 그림

**왜.** 경주는 볼 만한데 결승 뒤 바로 월요일 요약 표로 넘어간다. [경마 캡처](captures/5-race.jpg) · 항암제 실패 속보에는 오르는 그래프 그림이 뜬다.

**플레이어가 느낄 변화.** 결승선을 지나는 순간 이겼는지 졌는지가 그림과 소리로 먼저 온다. 나쁜 소식은 그림만 봐도 나쁘다.

**지킬 결정.** 주말에 한 번, 베팅 5천·1만·2만 원과 지금의 배당을 유지한다. 연속 베팅은 넣지 않는다. 결과와 금액은 한 번만 정산한다.

**할 일**

1. Codex([이미지 할 일](5-art-todo.md)): 결승 직후 장면의 비교 시안을 만든다. 추천은 1인칭으로 본 관중석이다. 적중은 치켜든 마권, 낙첨은 구겨 쥔 마권으로 나눈다. 관전만 한 경우는 기존 흐름을 유지한다. 사용자 승인 뒤 원화를 만든다.
2. Codex: 임상 실패용 속보 그림 한 장을 만든다. `drugVial`을 쓰는 다른 사건 가운데 나쁜 단계가 있으면 같은 그림을 쓴다.
3. `developer`: [경마 화면](../../../src/ui/WeekendRace.tsx)의 결승과 `onFinish` 사이에 장면을 넣는다. 「결과 바로 보기」와 움직임 줄이기에서는 멈춘 그림으로 보여 준다. [복귀 요약](../../../src/ui/BackView.tsx)은 유지한다. **2026-12-25 넣음.** 돈을 건 경주만 1.8초, 눌러서 넘길 수 있다. [전후 비교](../../screens/game-2.0/race-finish/compare-390.jpg) · [기록](../../art/v2-1/b1-b2-race-outcome.md)
4. `developer`: [속보 그림 목록](../../../src/data/eventArt.ts)의 `DRUG`에 단계별 그림(`stages`)을 더한다. `eventArtFor`는 단계 그림이 있으면 먼저 쓴다.

**검사.** `tests/weekend-race-play.mjs`. 적중, 낙첨, 관전, 바로 보기, 장면 도중 새로고침을 확인한다. 새로고침해도 돈이 두 번 바뀌지 않아야 한다.

**끝 기준.** 적중과 낙첨이 글을 읽기 전에 구별된다. 임상 실패, 품목 취소처럼 주가가 내리는 의약품 단계에 오르는 그래프가 나오지 않는다.

## 화면 5 · 연애 카드와 파산·복귀 날

**왜.** 소개팅 상대의 얼굴이 나오지 않고 35·45·67세 카드가 같은 휴대폰 그림이다. [29~45세](captures/7-romance-29-45.jpg) · [55~67세](captures/8-romance-55-67.jpg) · 파산한 날도 다시 주식을 산 날도 결산표의 글로 끝난다. [재기 캡처](captures/9-recovery.jpg)

**플레이어가 느낄 변화.** 누구와 만나는지 얼굴로 기억하고, 망한 밤과 돌아온 아침이 장면으로 남는다.

**할 일.** 연애와 파산·복귀를 PR 두 개로 나눈다.

1. Codex([이미지 할 일](5-art-todo.md)): 소개팅 상대의 얼굴이 보이는 장면과 35·45·67세 카드의 그림을 서로 다르게 만든다. 나이에 맞게 상대도 나이 든다. 이 인물 그림이 이야기 3의 기준이 된다.
2. Codex: 파산한 날 밤과 다시 매수한 날의 장면 시안을 만든다. 추천은 불 꺼진 방의 빈 책상, 같은 책상에 아침 빛이 드는 장면이다. 같은 방의 가구를 유지한다.
3. `developer`: [소개팅 카드](../../../src/data/blindDateCards.ts)와 [표시](../../../src/ui/blindDatePresentation.ts)에 그림을 연결한다.
4. `developer`: [재기 기록](../../../src/engine/recovery.ts)의 `bankrupt`와 `rebuy` 사건을 장면에 연결한다. 결산은 [재기 결산](../../../src/ui/RecoverySettlement.tsx)과 [재기 진행](../../../src/ui/recoveryPlay.ts)을 그대로 쓴다. `rebuy`가 처음일 때만 복귀 장면을 보여 준다.

**알아 둘 것.** 승인된 재기 규칙은 유예 결산 5회, 채무 절반 조정, 2시간 일하고 8만 원이다. 이 항목에서는 바꾸지 않는다. [재기 인수인계](../../../handoff/features/life-recovery.md) · 문구는 `src/data/recoveryStoryCopy.ts`, `src/data/recoveryCopy.ts`, 회고는 `src/ui/recoveryMemories.ts`에 있다.

**검사.** `tests/blind-date-life-play.mjs`, `tests/chapter-recovery-play.mjs`, `tests/chapter-recovery-compat-check.mjs`. 재기 검사는 탭 바탕색 확인에서 실패하고 있으므로 화면과 검사 중 어느 쪽이 맞는지 먼저 확인한다.

**끝 기준.** 소개팅 한 경로에서 같은 그림이 다른 나이에 반복되지 않는다. 파산과 첫 재매수에 각각 장면이 한 번 나오고, 새로고침해도 다시 나오거나 빠지지 않는다.
