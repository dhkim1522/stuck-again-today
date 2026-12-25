# 2.1 이야기 4 「수익 인증방」

## 목표와 범위

대본 [4-proof-room.md](../../docs/game-2.0/revamp/stories/4-proof-room.md)(공통 기준 [0-bible.md](../../docs/game-2.0/revamp/stories/0-bible.md))를 life-v3 시장으로 새로 시작한 29세 장에 붙인다. 예전 판(life-v1·v2)의 시세·기사·카드 추첨은 그대로다.

- 브랜치 `codex/v2.1-story-proof`, 작업 폴더 `stuck-again-v21-story-proof`. 정책 기준 `origin/main 5c7b791`. 시장 v3(인증방 시세와 기사, [lifeV3/proofRoom.ts](../../src/data/lifeV3/proofRoom.ts))와 이야기 1·3·5 바탕은 `8479fc7`로 받았다.
- 이번 범위: 카드 9장(P1~P8, P4b), 갈래별 동료·한 달 뒤 문장, 05-26 보유 기록, 35세 전환 컷, 점심 내기 쉬는 날(05-18~05-29)과 6월 첫 내기의 「인증방 뒤 한 번」. 그림은 새로 그리지 않았다.

## 확정된 결정

- 문구는 [proofRoom.ts(데이터)](../../src/data/stories/proofRoom.ts) 한 곳에 대본 그대로 둔다. 조건 판정용 문맥 기록(`@proof-room:<정체>`, `@proof-room-stock:<종목>`, `@first-job`, `@proof-room-held:<yes|sold|never>`)은 [proofRoomStory.ts(엔진)](../../src/engine/proofRoomStory.ts)의 `proofRoomContext`가 만들고, 공통 `storyContext(ids, age, account, calendar)`(엔진 [lifeStoryBundle.ts](../../src/engine/lifeStoryBundle.ts))가 더한다. 서버 재생도 같은 함수를 지나므로 서버 코드는 고치지 않았다.
- 정체·종목은 시장 사건(`chapterProofRoom`)을 그대로 읽는다. 초대 카드가 열릴 때 `proof-room-kind:<scam|plain>`, `proof-room-stock:<ID>`를 숨은 값(`marks`)으로 남긴다. 초대를 놓친 판에는 남지 않는다.
- 본문의 `{종목}`, `{이/가}`, `{을/를}`은 화면이 채운다([proofRoomText.ts](../../src/ui/proofRoomText.ts)). 카드는 `openWindows`(화면 [lifeStoryBundle.ts](../../src/ui/lifeStoryBundle.ts)), 컷은 `storyClips`([chapterInterludeStory.ts](../../src/ui/chapterInterludeStory.ts))에서 한 줄씩 거친다. 저장되는 결과 문장도 채워진 문장이다(서버는 문장을 읽지 않는다).
- **P5 「방장이 움직인 날」은 10:45에 연다(메인 확정, 대본도 10:45로 고침).** 사기 판 시세 점은 10:40 +8%, 10:44 +3%(`lifeV3/proofRoom.ts`)인데, 화면 값은 10:44까지 +7~8%이고 10:45에 +3%로 떨어진다(분 값이 한 분 늦게 닿는다. 네 종목 모두 같다). 10:40이나 10:44에 열면 카드가 「8% 오르다 꺾였다」고 말하는 순간 화면은 아직 +8%다. 기사 뒤 한 분 늦게 시세가 움직이는 것은 자연스러워 시장은 바꾸지 않는다. 평범한 판은 같은 시각에 10:30 공시 뒤의 방장 글이 뜬다(10:45 +8% 안팎). 대본의 간격 표현도 다시 셌다(급락 기사 10:50은 「오 분 늦게」, 공시 10:30은 「십오 분 먼저」).
- P5 사기 판 본문은 「‘점심은국밥’ 혼자 글을 올렸다.」다. 대본의 「‘점심은국밥’만 글을 올렸다」는 390폭에서 닫는 따옴표 뒤 「만」이 다음 줄 첫머리로 떨어져 글을 고쳤다(CSS는 그대로, 대본도 함께).
- 보유(`@proof-room-held`)는 P5가 열리는 순간의 장부로 되짚는다. 05-18 이후 산 적이 없으면 `never`, 그 순간 들고 있으면 `yes`, 사고 판 뒤면 `sold`. 같은 분에 산 것은 그 뒤로 본다. 기록은 남은 판에만 생긴다.
- **방장이 나간 뒤 그날 산 판(독립 검수 뒤 메인 확정).** 05-26 10:45(같은 분 포함)부터 그날 안에 뽑힌 종목을 산 판은 문맥 `@proof-room-dip:bought`(엔진 `boughtAfterExit`)가 생기고, 사기·남음 판의 P7 쪽지(05-28 19:00)가 열릴 때 숨은 기록 `proof-room-dip:bought`를 남긴다. P5는 카드를 본 순간 창이 닫혀 그 뒤의 매수를 남길 수 없고, P7은 사기·남음 판에 늘 열리는 장 마감 뒤 첫 카드다(초대 뒤 그만둔 판도 열린다). 35세 컷은 held·held-vanished·sold·dip·watched 순서로 처음 맞는 것을 쓴다. `held:never`와 이 기록이 함께 있으면 「방장이 사라진 날 {종목}{을/를} 샀다. 싸 보였다.」이고, 10:45 전에 사고판 판(`sold`)은 그날 다시 사도 판 판의 문장, 10:45에 들고 있던 판(`yes`)은 더 사도 「들고 있었다」다. P5를 놓친 판도 같다. 일대기에는 카드 결과 문장만 쌓이고(이 기록은 숨은 값) 엔딩 문장은 없어, 매수와 어긋나는 다른 자리는 없다.
- 평범한 판 06-15 「방장의 사과」는 「“지난주 종목은 틀렸습니다.”」다(메인 확정). 05-26에 오른 종목이 아니라 그 뒤에 찍은 다른 종목을 두고 하는 말이다.
- 거절했지만 「그 방 얘기는 하지 마」(`proof-room-coworker:seen`)를 본 판에도 6월 첫 내기의 「인증방 뒤 한 번」이 뜬다(메인 확정, 대본에 한 줄). 동료가 잃은 것은 내가 들어갔는지와 무관하다.
- `@first-job`은 P1(초대)과 P6(다음 날의 동료)에만 조건으로 둔다. 초대 뒤 그만둔 판은 방 카드는 휴대폰으로 이어지고, 동료 카드만 뜨지 않는다. 다니던 직장은 그 시각까지 발효를 기다리는 이직·퇴사까지 센다(`employerAt`).
- 점심 내기: 초대 카드가 뜨는(조건이 맞는) 판은 05-18~05-29를 쉰다(`proofRoomPausesLunch`, 엔진 [lunchBet.ts](../../src/engine/lunchBet.ts) `isLunchScheduled`). 거절하거나 놓친 판도 쉬고, 초대 전에 그만둔 판은 쉬지 않는다. 그 밖의 인증방 카드 날짜(06-15 포함)는 공통 `bundleCardDays`로 쉰다.
- 점심 내기 「인증방 뒤 한 번」([1-lunch-bet.md](../../docs/game-2.0/revamp/stories/1-lunch-bet.md) 3절): `proof-room-kind:scam`과 `proof-room-coworker:seen`이 모두 있는 29세 첫 직장 판의 6월 첫 내기 한 번만 제안 본문을 `mood.proofRoom`으로 바꾸고, 동료(`up`)는 12:10에 내린 비우량·비방어 종목 중 가장 많이 내린 것을 고른다(엔진 `proofRoomLunch`, `rivalPicks(..., fallen)`). 판단:
  - 6월 첫 내기 날에 내린 종목이 둘 미만이면 평소대로 하고 둘째 내기로 미루지 않는다(그날 하나뿐이면 동료와 동기의 몫이 갈리지 않는다). 여덟 시드 모두 첫 내기 날에 17~50개가 내린다.
  - 3연승·5연승·3연속 꼴찌 줄과 겹치면 대본에 순서가 없어 「인증방 뒤 한 번」을 먼저 쓴다.
  - 옮긴 직장과 35세 장에서는 쓰지 않는다(동료가 첫 직장 사람이다).
  - 줄 뽑기(`lunch-bet-line`)와 동료 고르기의 시드는 그대로다. 조건이 아닌 판의 `lunchBets`는 기록 없이 돈 판과 같고, 조건이 맞는 판도 6월 첫날의 동료 종목·본문만 다르다. `mood`는 끼거나 빠지는 순간 기록해 서버 재생(`run.stories`)과 같다.
- 사흘(이야기 2) 자리: 초대 카드 조건 `none: ['@three-days:active']`(`THREE_DAYS_ACTIVE`). 사흘이 들어오면 그 엔진이 05-18 12:20 기준으로 이 문맥 기록을 `storyContext`에 더하고, 같은 판정을 `proofRoomPausesLunch`에도 넣는다(함수 주석에 적어 둠). 지금은 테스트가 기록을 직접 넣어 확인한다.
- 그림(기존 것만): 카드 9장은 대본대로 `messages`. 전환 컷은 대본의 `message`·`coworker` 대신 `desk`다. `message`에는 손과 소매가, `coworker`에는 4월 벚꽃이 보여 1인칭·5월 장면과 어긋난다. `messages`는 저녁 사무실 책상이라 점심·아침 카드와 시간대가 다르다(새 그림은 이미지 할 일).

## 완료한 작업

- 카드·컷 데이터 [proofRoom.ts](../../src/data/stories/proofRoom.ts), 문맥·보유·점심 판정 [proofRoomStory.ts](../../src/engine/proofRoomStory.ts), 화면 채우기 [proofRoomText.ts](../../src/ui/proofRoomText.ts)
- 공통 파일에 더한 줄: [index.ts](../../src/data/stories/index.ts)(`StoryId`, `STORY_CARDS`, `STORY_CLIPS`), 엔진 `lifeStoryBundle.ts`(`storyContext` 서명과 `proofRoomContext` 한 줄, 호출 세 곳), 엔진 `lunchBet.ts`(쉬는 날 한 줄, 「인증방 뒤 한 번」의 `proofRoomLunch`·`rivalPicks`·`applyLunchChoice(…, ids)`), 데이터 `lunchBet.ts`(`mood.proofRoom` 한 줄), 화면 `lunchBet.ts`(제안 본문), `chapterPlay.ts`·서버 `verifiedLife.ts`(`applyLunchChoice`에 이야기 기록 넘김 한 줄씩), 화면 `lifeStoryBundle.ts`(`openWindows`), `chapterInterludeStory.ts`(컷 문장)
- 단위 테스트 [proofRoomStory.test.ts(엔진)](../../src/engine/proofRoomStory.test.ts): 정체 2 × 종목 4 × 남음·신고·불참·초대 놓침, 카드 시각(08:10 기사 뒤 08:30 P8, 05-25 휴장, P5가 뜨는 분의 시세가 여덟 판 모두 글과 맞음), 놓침 갈래, 보유, 조건이 안 맞는 판(life-v2, 35세, 초대 전 퇴사·이직, 초대 뒤 퇴사), 점심 내기·다른 이야기와의 간격, 사흘 자리
- 단위 테스트 [proofRoomStory.test.ts(화면·서버 재생)](../../src/ui/proofRoomStory.test.ts): 종목 이름 채우기, 서버 재생과 이어 하기 기록 일치(남음·신고·불참·놓침), 6월 첫 내기의 본문·동료 종목·결과가 서버와 같음(사기 남음·신고·거절, 평범한 판, 동료 카드를 놓친 판)
- 엔진 [lunchBet.test.ts](../../src/engine/lunchBet.test.ts) 「인증방 뒤 한 번」: 6월 첫·둘째 내기, 기록 조합 다섯, 05-13 내기가 있는 판, 내린 종목이 하나뿐인 날, 연승·연패 줄과 겹침, 35세·옮긴 직장, 조건이 아닌 판의 기록 불변
- 브라우저 검사 [tests/proof-room-story-play.mjs](../../tests/proof-room-story-play.mjs). 경로마다 이 이야기의 모든 카드 문장(네 종목으로 채움)과 열린 카드를 그 폭의 카드에 놓고, 문장부호·따옴표 바로 뒤 한글 글자가 줄 첫머리로 떨어지면 실패한다.
- 독립 검수 뒤 보강(엔진 시험): 「방장이 나간 10:45부터 그날 장 마감까지 처음 산 판은 …그날 샀다는 컷을 본다」(10:45·11:00·15:20, 카드를 본 판·놓친 판), 「그다음 날 산 판은 구경만 한 판이다. 10:45 전에 사고판 판과 들고 있던 판의 컷이 먼저다」(신고 판 포함), describe 「평범한 방에서 05-26 공시 전에 판 판」(09:00·10:00·10:19에 판 판의 카드 제목·본문·결과·컷이 남은 판과 같음). 화면·서버 재생 시험: 「사기 방에서 방장이 나간 뒤 그날 처음 산 판(P5 seen|missed)」. 브라우저 매수 도구는 상승률순 목록이 움직이지 않게 검색 칸으로 종목을 좁혀 누른다.

## 확인 방법

- `npx tsc --noEmit`, `npx vitest run`, `npm run server:test`, `npx tsx src/tools/market-fingerprint.ts check`
- `npm run build:chapters` 뒤 `node tests/proof-room-story-play.mjs [scam-stay|scam-report|plain-stay|decline|scam-dip]`(인자가 없으면 다섯 다), `STORY_WIDTH=320`으로 좁은 폭.
  - `scam-stay`: 사기 방(갑옷산업)에 남고 05-19 9시에 1주 산다 → 05-26 보유 `yes` → 쪽지에 캡처를 보낸다 → 06-15 08:10 검거 기사 → 08:30 소식 → 35세 컷 「들고 있었다」.
  - `scam-report`: 사기 방(폐배터리재활용)을 05-20에 신고 → 식판을 든 동료 → 검거 기사 → 금융살핌원의 문자 → 컷 「신고하고 나왔다」.
  - `plain-stay`: 평범한 방(여행가방나라)에 남는다 → 05-22 15:00 「사흘 오르고 연휴 앞에 내려」 → 05-26 10:30 공시 → 방장의 글 → 커피를 든 동료 → 방장의 사과 → 컷.
  - `decline`: 사기 방(건강즙나라) 초대를 거절 → 말이 없는 동료 → 검거 기사만, 소식 카드는 없다 → 컷 「들어가지 않았다」.
  - `scam-dip`: 사기 방(여행가방나라)에 남고 05-19에는 사지 않는다 → 10:45 방장이 나갔다 → 10:50 급락 기사 뒤 11:00에 1주 산다 → 보유 `never`, 기록 `proof-room-dip:bought` → 컷 「방장이 사라진 날 여행가방나라를 샀다. 싸 보였다.」
  - 카드·기사·생활 카드·시세 읽기를 뜬 순서대로 `out/proof-room-story-ui/<폭>/<경로>-timeline.json`에 남기고 캡처한다. 시세는 주식창 종목 탭의 그 종목 줄을 읽어, 같은 순간 HUD 시각의 엔진 값(`src/ui/market.ts` `quote`와 같은 계산)과 대조한다. 05-19 종가와 05-20 저녁 줄은 오름, 사기 판 05-26 10:30은 +8% 안팎, P5가 뜬 분의 엔진 값과 P5 뒤 줄은 3%p 넘게 낮음, 평범한 판은 둘 다 +5% 이상이어야 한다. 공개 기사(거래량·조회공시·급락·잠적·검거, 평범한 판은 소문·연휴 앞·공시)는 그 시각 이후에 떴는지 본다.

## 다음에 할 일

- 사흘(이야기 2)이 들어오면 위 「사흘 자리」대로 `@three-days:active`를 만들고 `proofRoomPausesLunch`에 같은 판정을 더한다. 엔진 테스트 「사흘(이야기 2)이 진행 중인 판에는 초대가 뜨지 않는다」를 실제 기록으로 바꾼다.
- 그림 I1·I2 연결은 메인이 이야기 병합 뒤 따로 맡긴다.
- 이미지 할 일(Codex): 점심·아침 휴대폰 카드 그림, 1인칭 5월의 메시지·동료 컷(지금은 `messages`, 컷 `desk`).
- 무작위 생활 카드가 이야기 카드 1분 뒤에 붙는 문제(모든 이야기 공통)는 합친 뒤 따로 맡긴다. 고칠 자리: 엔진 [account/lifeCards.ts](../../src/engine/account/lifeCards.ts) `scheduledCardStep`(무작위 카드 시각 `chapterLifeMinute`, 그날 카드를 낼지 `chapterLifeCardDue`)이고, [account/sync.ts](../../src/engine/account/sync.ts)의 하루 흐름이 부르며 서버 재생(`server/src/verifiedLife.ts`의 `sync`)도 같은 함수를 지난다.

## 검수 상태

독립 검수는 조건부 통과였고, 지적한 사과 문구·방장이 나간 뒤 산 판의 컷·미확인 두 가지·10:20 전 매도 판을 고쳤다(아래 첫 기록).

### 검수 기록

- 2026-12-25, 기준 `origin/main 5c7b791`, 작업 HEAD `8bca16d` 위의 독립 검수 반영(사과 문구, 방장이 나간 뒤 산 판의 컷, 시험 보강)
  - `npx tsc --noEmit` 통과, `npx vitest run` 111개 파일 1,294개 통과(엔진 proofRoomStory 61개, 화면 proofRoomStory 25개), `npm run server:test` 12개 파일 117개 통과(전체 vitest와 함께 돌렸을 때 verifiedLifeCareer의 긴 경로 하나가 20초 한도를 넘었고, 단독 재실행은 통과), 지문 검사 「life-v1·life-v2·life-v3 지문이 모두 같다」, `npm run build:chapters` 통과
  - 브라우저: 390 `scam-dip` PASS(11:02 1주 매수, 컷 「방장이 사라진 날 여행가방나라를 샀다. 싸 보였다.」, 캡처 `out/proof-room-story-ui/390/scam-dip-cut1.png`), 매수 도구를 바꾼 뒤 390 `scam-stay` 회귀 PASS, 320 `plain-stay` PASS(사과 카드 「“지난주 종목은 틀렸습니다. 죄송합니다.”」가 한 줄에 들어가고 줄 첫머리 검사 통과, `out/proof-room-story-ui/320/plain-stay-news.png`). 사과 본문 폭은 55(한글 1, 그 밖 0.5), 새 컷은 종목 이름 여덟 자 판에서도 33이다.
- 2026-12-25, 기준 `origin/main 5c7b791`, 작업 HEAD `2a9a44a`(codex/v2.1 `52a2367`을 합친 상태) 위의 마무리 변경(P5 10:45 대본, P5 문구, 줄 첫머리 검사, 점심 「인증방 뒤 한 번」)
  - `npx tsc --noEmit` 통과, `npx vitest run` 111개 파일 1,289개 통과, `npm run server:test` 124개 통과, 지문 검사 「life-v1·life-v2·life-v3 지문이 모두 같다」, `npm run build:chapters` 통과
  - `node tests/proof-room-story-play.mjs` 390·320 네 경로 모두 PASS(줄 첫머리 검사 포함). 옛 문장으로 돌리면 P5에서 「‘점심은국밥’만」을 잡아 실패하는 것을 확인했다.
  - `node tests/lunch-bet-play.mjs` 390·320 join·pass·cut 모두 PASS
  - 브라우저 경로는 6월 내기 날을 건너뛰므로 「인증방 뒤 한 번」은 화면·서버 재생 단위 테스트로 확인했다.
- 2026-12-25, 기준 `origin/main 5c7b791`, 작업 HEAD `8479fc7` 위의 변경
  - `npx tsc --noEmit` 통과, `npx vitest run` 111개 파일 1,276개 통과, `npm run server:test` 통과, `npx tsx src/tools/market-fingerprint.ts check` 「life-v1·life-v2·life-v3 지문이 모두 같다」, `npm run build:chapters` 통과
  - `node tests/proof-room-story-play.mjs`(390×844)와 `STORY_WIDTH=320`(320×568): scam-stay·scam-report·plain-stay·decline 모두 PASS
  - 뜬 순서(390, scam-stay): 05-18 12:20 초대 → 20:30 방 구경 → 05-19 08:18 공지 → 10:30 기사 「거래량이 열 배」 → 05-20 19:00 이틀째(종목 줄 +13.7%, 엔진과 같음) → 05-21 13:20 기사 「급등 사유 묻자 "없음"」 → 05-22 14:10 금요일 → 05-26 10:30 +7.9% → 10:45 방장이 나갔다(그 분 엔진 +2.93%) → 10:50 기사 「장중 급락」 → 05-27 08:20 기사 「운영자 잠적」 → 12:20 점심을 거른 동료 → 05-28 19:00 쪽지 → 06-15 08:10 기사 「일당 검거」 → 08:30 소식 → 35세 컷 「들고 있었다」
  - 신고 판은 05-27 잠적 기사 뒤 「식판을 든 동료」(「방장이 튀었어」), 06-15 검거 기사 뒤 「금융살핌원의 문자」. 거절 판은 잠적 기사 뒤 「말이 없는 동료」, 검거 기사만 있고 소식 카드는 없다. 평범한 판은 05-22 15:00 「사흘 오르고 연휴 앞에 내려」와 05-26 10:30 공시 뒤 10:45 「방장의 글」(+8.14%), 06-15에는 기사 없이 「방장의 사과」.
  - 캡처와 순서 기록: `out/proof-room-story-ui/<390|320>/<경로>-*.png`, `<경로>-timeline.json`(커밋하지 않음)
