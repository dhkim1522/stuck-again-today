# 2.1 큰일 뒤의 빈자리를 잇는 장면과 고친 문구 (#48)

브랜치 `codex/v2.1-bridge-impl` (시작 `eb409440`, 정책 기준 `origin/main 5c7b791`). 대본은 [8-bridge-scenes.md](../../docs/game-2.0/revamp/stories/8-bridge-scenes.md)(0절 겹침·조건표, 13절 결정 우선)와 [9-copy-fixes.md](../../docs/game-2.0/revamp/stories/9-copy-fixes.md)의 나1·나2·나3·나5·나6이다.

목표는 이렇다. 반대매매·파산·퇴사·다 갚은 날처럼 큰일이 난 뒤에도 하루가 그대로 넘어가지 않게 한다. 그날 밤이나 며칠 뒤에 곁의 사람(지안·해원·소개팅 상대·엄마)이 한 장면으로 말을 건다. 지난 판의 글 가운데 대본과 어긋난 문장은 새 판에서만 고친다.

## 확정된 결정

- 새 장면과 고친 글은 **새로 시작한 life-v3 판에만** 나온다(`isNewStoryMarket`). life-v1·v2의 글, 추첨과 시세는 그대로다. `market-fingerprint check`로 확인한다.
- 카드는 기존 이야기 카드 부품(`.scene-event-card` 묶음 카드)을 그대로 쓴다. 새 화면, 새 부품, CSS와 그림을 만들지 않았다. 그림은 대본 11절 대조표에 있는 기존 그림만 쓴다. 다8 해원 판은 그림이 없다.
- 다4의 「채용 공고를 연다」는 결과 한 줄만 남긴다. 채용 화면(`EmploymentPanel`)은 [ChapterMore.tsx](../../src/ui/ChapterMore.tsx) 안의 상태로 열리므로 카드에서 열 길이 없다. 13절이 허용한 처리다.
- 35세 재회 날짜(10절)는 다른 작업(`codex/v2.1-fixes`)이 넣는다. 그래서 이쪽 조건은 날짜 상수를 보지 않고 기록(교제 상태)으로 판정한다.

## 구현 위치

| 항목 | 파일 |
|---|---|
| 카드 데이터(다1~다9, 다2 뒤, `bridge-notice-stay`, 다6 비 날짜) | [src/data/stories/bridge.ts](../../src/data/stories/bridge.ts) |
| 여는 날·사람·놓침·숨은 기록 계획 `bridgePlan` | [src/engine/bridgeStory.ts](../../src/engine/bridgeStory.ts) |
| 카드 창에 잇기(`bundleWindows`의 bridge 분기, `bridgeCardDays`, `storyAutoFacts`의 marks) | [src/engine/lifeStoryBundle.ts](../../src/engine/lifeStoryBundle.ts) |
| 고친 글의 변형(나2 회상·45세 본문, 나6 청첩장 등) | [src/data/stories/copyFixes.ts](../../src/data/stories/copyFixes.ts), [threeDays.ts](../../src/data/stories/threeDays.ts), [returned.ts](../../src/data/stories/returned.ts), [passbook.ts](../../src/data/stories/passbook.ts) |
| 나1 집 갈래 | [src/data/blindDateCards.ts](../../src/data/blindDateCards.ts), [src/ui/blindDate.ts](../../src/ui/blindDate.ts) |
| 나3 날짜 문장, 나5 주총 | [src/ui/lifeStoryBundle.ts](../../src/ui/lifeStoryBundle.ts), [src/data/shareholderStoryCopy.ts](../../src/data/shareholderStoryCopy.ts) |
| 나6 최종 합격 | [src/data/employmentCopy.ts](../../src/data/employmentCopy.ts), [src/ui/employmentPlay.ts](../../src/ui/employmentPlay.ts) |

숨은 기록을 남긴다. 화면에는 보이지 않는다.

- `bridge-tell-with-<사람>:<나이>`: 다2를 누구에게 열었는지. 같은 상대에게 생애 한 번만 열기 위해 놓친 판도 남긴다.
- `bridge-tell-at-<나이>:<날>`: 다2 뒤를 열흘 뒤에 열 기준일
- `bridge-notice-with:<사람>`: 다8을 본 사람. 05-01 해원 글이 이 기록으로 달라진다.
- `<카드>:closed`: 조건이 맞지 않아 열지 않은 카드. 같은 나이에 다시 판정하지 않는다.

## 완료한 작업

| 커밋 | 내용 |
|---|---|
| `ea5c2337` | 나1·나2·나3·나5·나6 글 |
| `47c560e4` | 다1~다9 카드, 계획과 창 잇기, 다6 비 날짜 |
| `93638e48` | 엔진 시험 30개([bridgeStory.test.ts](../../src/engine/bridgeStory.test.ts)), 서버 재생 시험 3개([verifiedLifeBridge.test.ts](../../server/test/verifiedLifeBridge.test.ts)) |
| `7a1cd060` | 브라우저 재생 검사 [tests/bridge-scenes-play.mjs](../../tests/bridge-scenes-play.mjs) |
| `0dd6d301` | `codex/v2.1-playthrough-fixes`(`fffa1f94`)를 `--no-ff`로 받음. 충돌 없음 |
| `5f458d91` | 다7·다8 제목, 다6·다8 창을 그날 밤으로 |
| `613fa559` | 다 카드 때 기록과 점심 내기·생활 카드 잇기, 시험 [bridgeLink.test.ts](../../src/engine/bridgeLink.test.ts) |
| `f8f34e5b` | 나1 「집을 알아본 뒤」 놓침 글(새 판만) |
| `d0c8ea8f` | [tests/employment-play.mjs](../../tests/employment-play.mjs)를 면접 연락 하루 한 곳 규칙에 맞춤 |
| `35917518` | 생활 카드 서버 재생 시험([verifiedLifeCards.test.ts](../../server/test/verifiedLifeCards.test.ts))의 클라이언트 쪽도 다 카드 때를 같은 자리에서 적음 |
| `dd70ef9a` | 취업 재생 검사가 지난 저장 시계 대신 화면 날짜(HUD)로 연락일·수락일을 확인 |
| `ab045162` | 메인이 정한 날짜에 기대지 않는 글: 다2 소개팅 상대, 다8 뒤 지안, 다7 가을 첫 장의 창, 다7 봄, 나간 판의 05-01 카드 |
| `694d1089` | 나간 판의 소개팅 상대 카드 「출근 없는 아침」을 05-01~05-03 어느 날 열어도 맞는 글로. 브라우저 경로 `exit55blind` |
| `386e1cae` | `codex/v2.1`(`53bc992f`, 날씨·계절 그림과 생활 카드 그림, 하늘·휴대폰 그림 규칙)을 `--no-ff`로 받음. 아래 「v2.1 그림 규칙과 합치기」 |
| `6dfbe82b` | 이야기 카드 셋째 묶음 그림 일곱 장과 카드 자리 표시. 아래 「셋째 묶음 그림과 산책 시각」 |
| `308401d9` | `codex/v2.1-playthrough-fixes`(`27a82478`, #50 새 카드 고르게 뽑기·저녁 산책·결산 문장)를 `--no-ff`로 받음 |
| `da5f9a45` | 55세 「같이 동네 한 바퀴」를 다니는 판은 19시, 떠난 판은 9시로. 다4 두 경우와 밤 벤치 그림의 브라우저 경로, 캡처 |
| `2d41ca7b` | `codex/v2.1-playthrough-fixes`(`83ec4e07`, #50 45세 생활 카드 8장·잔잔한 날 결산 4문장·측정 도구·브라우저 검사 네 경우)를 `--no-ff`로 받음. 충돌 없음 |
| `609e90b8` | `codex/v2.1`(`1a12c02e`, 대본 13 문서)을 `--no-ff`로 받음. 충돌 없음 |
| (이 커밋) | 45세 생활 카드 그림 8장. 아래 「45세 생활 카드 그림」 |

## 대본·지시와 달라진 점

- 다4
  - 돈은 그날 결산 기록의 총자산(`total`)으로 본다. 결산 전에는 정하지 않는다. 그래서 카드는 20시 결산 뒤에 생긴다.
  - 그 나이의 첫 무직 구간만 본다. 투자자(`investor`)도 무직으로 본다.
  - 지원 결과를 기다리는 판은 `resultAt`으로 판정한다.
- 다5는 결산 기록으로 판정하고 나이마다 한 번이다. 유예만 풀린 판(`cleared`)은 열지 않는다.
- 다3은 18시대 다른 카드와 겹치면 닫는다. 투자자 전환도 퇴사로 본다.
- 다1은 그 나이에 파산한 뒤로는 뜨지 않는다.
- 다7 제목은 「두 번 쓴 이름」이다. 밀리면 「화요일」이 그날과 어긋나서 바꿨다.
  - 혼자인 판은 모든 판에 숨은 `:closed`를 남긴다.
- 다8은 퇴사로 정해진 판(`leaving`)과 공고를 놓친 판에서는 열지 않는다. 제목은 「공고를 본 뒤의 저녁」, 놓침은 「공고를 본 뒤의 저녁은 그냥 지나갔다.」다.
- 다6(`days: 3 → 0`), 다8(`days: 2 → 0`), 다7 가을 첫 장(`days: 3 → 0`)은 연 날 23:00에 닫는다. 다7 가을 첫 장은 「오늘 모임 공지」와 「저녁 뭐 먹었어?」가 그날 저녁의 말이다. 「비가 그쳤다」와 식탁에 앉은 저녁은 다음 날 열면 사실과 달라진다. 대본 8의 두 표에 「창」 행을 더했다. 8-bridge-scenes.md의 절 제목 「다8. 55세, 희망퇴직 공고를 본 다음 날」은 카드가 열리는 날을 말하는 설명이라 그대로 뒀다.
- 공통
  - 한 나이에 같은 사건이 두 번이면 첫 번째만 본다.
  - 하루 한 편을 셀 때 「바쁜 날」은 실제로 열릴 카드만 센다.
  - 돌아온 사람 기간은 날짜로 정해 둔다.
  - 장기 부재로 시계가 한 번에 건너뛰면 지난 창은 놓침으로 남는다.

## v2.1 그림 규칙과 합치기 (`codex/v2.1` `53bc992f`)

충돌 7개는 모두 양쪽을 살렸다.

| 파일 | 합친 방법 |
|---|---|
| `src/ui/App.tsx` | 이야기·생활 카드의 자리는 이 브랜치의 `lifeCardPlace`(집 시간에 연 바깥 카드는 「동네」), 거리 배경은 v2.1의 `pickStreetScene`(퇴근길과 같은 아침·낮·노을·밤 골목)과 20분 앞 장면 미리 받기(`soonScene`). `STREET_SCENES`와 쓰지 않는 `SCENES` import는 지웠다 |
| `src/ui/LifeCard.tsx` | v2.1의 `artAt`(그림 고르는 자리·시각·계절)에 새 판 여부(`newStory`)를 넣어 한 곳에서만 받는다. 이 브랜치의 `cash`(모자란 돈 글)도 받는다. `artAt.place`는 시계 옆 자리와 같은 `cond.place`다 |
| `src/ui/lunchBet.ts` | 그림은 v2.1의 `resultArt`·`laterArt`, 제목은 이 브랜치의 순위별 `result.title` |
| `src/data/lifeCardsV3.ts`, `src/ui/blindDate.ts`, `src/ui/lifeStoryCards.ts`, `tests/life-cards-v3-check.mjs` | 양쪽 필드·import·경우를 모두 남겼다. `lifeStoryCards.ts`에는 `storyCardAwayFromHome`·`lifeCardPlace`와 v2.1의 휴대폰 그림 매핑이 함께 있다 |

- 충돌 밖에서 고친 것: `src/ui/lifeCardShortfall.test.ts`가 `newStory` 대신 `artAt`을 넘긴다.
- 다 카드의 `messages`·`bills` 그림은 v2.1의 `phoneSceneAt`(src/ui/phoneArt.ts)을 탄다. 사무실은 17:30 전 `lifeMessagesOffice`, 사무실 밖은 노을 시작(봄·가을 17:50, 여름 18:40, 겨울 16:50) 전 `lifeMessagesMorning`, 뒤 `lifeMessagesHomeNight`다. 무직·67세·퇴근길 카드에 사무실 책상이 나오지 않는다.
- [tests/bridge-scenes-play.mjs](../../tests/bridge-scenes-play.mjs)는 카드마다 화면 위 시계(시각·자리·날짜)로 페이지 안 `phoneSceneAt`을 불러 기대 그림을 정하고 실제 그림과 대조한다(`report.json`의 `hud`·`art`). 장면이 자리 잡는 동안 시계가 움직이므로 최대 8초 다시 구한다.
- 합친 뒤 드러난 낡은 검사 두 개를 이 브랜치의 규칙에 맞췄다. 게임 코드는 바꾸지 않았다.
  - [tests/early-retirement-play.mjs](../../tests/early-retirement-play.mjs) `morning`: `21128dbb`(새 판의 잠자기는 그날 밤 이야기 카드 시각에서 멈춘다)부터 마감 전날 잠자기는 21:00 「마감 전날 밤」에서 멈춘다. 검사는 아침까지 간다고 봤다. 이제 21:00에서 멈추는 것을 단언하고, 카드를 고르지 않은 채 마감 날 07:36으로 건너뛰어 다시 열면 「마감 날」·아침 휴대폰 그림인지 본다. 카드를 닫고 위 알림으로 다시 열면 읽음으로 표시돼 새로고침 뒤 저절로 열리지 않으므로 그 길은 쓰지 않는다.
  - [tests/lunch-bet-play.mjs](../../tests/lunch-bet-play.mjs): `00cd0cd1`부터 20시 결과 카드 제목이 순위별(「오늘의 1등」「오늘의 2등」「오늘의 꼴찌」, src/data/stories/lunchBet.ts)이다. 검사는 「오늘의 꼴찌」로 고정했었다. 이제 세 제목 중 하나를 기다리고 저장된 순위의 제목인지 단언한다. 빠진 날은 세 제목이 모두 없어야 한다.
- [tests/lib/story-art.mjs](../../tests/lib/story-art.mjs)의 `settleScene`은 장면 캔버스가 칠해질 때까지도 기다린다. 새로고침 직후에는 장면 그림을 받는 동안 캔버스가 비어 있어 `morning`의 0320 캡처 배경이 비었다.
- 확인 시트: 다 카드가 뜬 화면 56장을 시각·자리·날짜·기대 그림과 함께 놓은 390 시트를 `out/bridge-scenes-ui/sheet/sheet-390-01.png`~`-05.png`(같은 이름의 html)로 만들었다. 만든 스크립트는 작업용이라 저장소에 넣지 않았다. `report.json`의 `hud`·`art`와 `<경로>-*.png`를 묶으면 같은 시트가 나온다.

## 셋째 묶음 그림과 산책 시각

그림 기록은 [story-cards-third.md](../../docs/art/v2-1/story-cards-third.md)에 있다. 캡처는 [third-390.jpg](../../docs/screens/game-2.0/story-art/third-390.jpg)·[320](../../docs/screens/game-2.0/story-art/third-320.jpg), [phone-way-390.jpg](../../docs/screens/game-2.0/story-art/phone-way-390.jpg)·[320](../../docs/screens/game-2.0/story-art/phone-way-320.jpg)다.

- 그림 일곱 장: 창턱 우산(다6), 탕비실·공고 모니터(55세 희망퇴직 소문·공고), 낮·저녁 산책, 출퇴근길 낮·밤 벤치. 출퇴근길에 연 휴대폰 카드는 벤치 그림이다. 낮·밤은 노을 끝(`DUSK[season][1]`)에서 바뀐다.
- 다6 글은 「비는 아직 온다.」다.
- 카드 자리 표시(시계 옆 글)는 시각과 같은 분에 바뀐다([App.tsx](../../src/ui/App.tsx)의 `useLayoutEffect`). 전에는 장면 그림 틀에서만 바뀌어 19:00 「장부와 계좌」가 한동안 「퇴근길」로 보였다.
- 55세 「같이 동네 한 바퀴」(메인 결정)
  - 새 판에서 그날 아침 9시에 아직 다니는 판은 19:00~20:00이다. 글은 `BLIND_DATE_RETIREMENT_WALK_EVENING_TEXT`, 그림은 저녁 판이다. 마지막 월급날 무렵이라 겨울이고 노을 끝 뒤다.
  - 희망퇴직으로 나간 판과 그 밖에 그만둔 판은 원래대로 09:00~12:00, 원래 글, 낮 그림이다.
  - 다니는지는 고용 이력(`employment.history`)으로 그날 9시 기준으로 본다(`employedBefore`, [blindDateWindows.ts](../../src/engine/blindDateWindows.ts)). 카드가 열린 뒤에 그만둬도 시각이 바뀌지 않는다.
  - `retirementWalkOpenings`는 날마다 9시와 19시를 함께 돌려준다. 하루 미룬 날도 같다.
  - 다니는 판의 기록은 「은퇴를 앞두고 저녁에 함께 동네를 걸었다.」(월급 기록이 없는 판은 「약속한 날 저녁에 함께 동네를 걸었다.」)다. 나이 전환 컷은 새 판에서만 「…평일 저녁에 동네를 걸었다.」다([copyFixes.ts](../../src/data/stories/copyFixes.ts) `COPY_FIX_CLIP_TEXTS`). 나간 판의 「평일 오전」 컷은 그대로다.
  - 거절 글 「혼자 보낼 오전」은 은퇴 뒤의 오전을 말하므로 다니는 판에도 맞아 그대로 뒀다.
  - 시험: [blindDateWindows.test.ts](../../src/engine/blindDateWindows.test.ts) 「55세 「같이 동네 한 바퀴」의 때(#50)」, [chapterInterludeStory.test.ts](../../src/ui/chapterInterludeStory.test.ts), [earlyRetirement.test.ts](../../src/ui/earlyRetirement.test.ts), [tests/life-v3-evening-check.mjs](../../tests/life-v3-evening-check.mjs)의 `walk`·`walk-left`.
- [tests/early-retirement-play.mjs](../../tests/early-retirement-play.mjs) `morning`의 마감 날 07:36 출근길 카드는 벤치 낮 그림(`lifeMessagesWayDay`)을 기대한다.
- [tests/life-cards-v3-check.mjs](../../tests/life-cards-v3-check.mjs)는 카드 그림이 다 그려진 뒤 대체 글을 읽는다. 여러 검사를 함께 돌릴 때 그림 주소가 비어 있는 채로 읽혀 `overtime-pay` 대체 글 단언이 한 번 틀렸다.
- 다4 두 경우를 [tests/bridge-scenes-play.mjs](../../tests/bridge-scenes-play.mjs)에 더했다. `jobs45broke`는 남은 돈이 0인 판의 「답 앞에 빼기 표시가 붙었다」 글, `jobs45rich`는 돈이 넉넉한 판에 21:14까지 카드가 없고 숨은 기록 `bridge-two-months-45:closed`만 남는 것을 본다. `housing45night`는 노을 끝 뒤 퇴근길 휴대폰 카드의 밤 벤치 그림을 본다.

## 45세 생활 카드 그림

- 원화는 `art-inbox/cards2/final45/`(커밋하지 않음)의 8장이다. 메인이 기존 그림과 나란히 놓고 비교해 채택했다. `npm run art:cards -- --from final45`로 넣었고 내용은 고치지 않았다. 기록은 [life-cards.md](../../docs/art/v2-1/life-cards.md), 요청 표는 [6-art-briefs.md](../../docs/game-2.0/revamp/6-art-briefs.md#45세-생활-카드-8장-2026-12-26), 출처는 [provenance.json](../../tests/fixtures/art/provenance.json)이다.
- [lifeCardArt.test.ts](../../src/ui/lifeCardArt.test.ts)와 [tests/life-cards-v3-check.mjs](../../tests/life-cards-v3-check.mjs)의 `artOf`는 그림 폴더를 읽어 기대값을 정하므로 고치지 않아도 새 카드를 자기 그림으로 기대한다. 그림 파일과 카드가 짝이 맞는지 보는 시험도 그대로다.
- 캡처: 8장의 실제 카드 화면 [390](../../docs/screens/game-2.0/life-cards/cards-age45-390.jpg). 320은 글이 가장 긴 `old-me-mail`과 `fire-alarm`, 고른 뒤 화면 [320](../../docs/screens/game-2.0/life-cards/cards-age45-320.jpg). `old-me-mail`을 고른 뒤 [390](../../docs/screens/game-2.0/life-cards/cards-age45-after-390.jpg).
- 새 판에서 생활 카드를 고르면 카드 창이 바로 닫힌다. 고른 뒤 글(`after`)은 메뉴 「내 정보」의 「오늘의 한 줄 평」에 나온다([characterDay.ts](../../src/ui/characterDay.ts)). 20시 결산은 「오늘 있었던 일」에 카드 제목(「생활 · 보낸 사람은 나」)을 적는다.

## 규칙 브랜치와 이은 조건 (`codex/v2.1-playthrough-fixes` `fffa1f94`까지)

- 다 카드 때 기록
  - `bridgeCardTimes`([lifeStoryBundle.ts](../../src/engine/lifeStoryBundle.ts))가 열린 다 카드의 시각과, 결산 기록이 없어 아직 정해지지 않은 다4·다5의 후보 시각(`bridgePlan`의 `pending`)을 돌려준다. `bridgeCardDays`는 그 날만 모은다.
  - 입력마다 클라이언트([chapterPlay.ts](../../src/ui/chapterPlay.ts) `persist`)와 서버([verifiedLife.ts](../../server/src/verifiedLife.ts) `applyLifeInput`)가 `notePartner` 바로 뒤의 같은 자리에서 `noteBridgeTimes`([lifeCardLog.ts](../../src/engine/account/lifeCardLog.ts))로 `lifeCardLog.bridge`에 적는다. 오늘까지의 기록은 남기고 오늘부터를 새로 쓴다. 새 판만 적는다.
- 가3 점심 내기: `isLunchScheduled`([lunchBet.ts](../../src/engine/lunchBet.ts))가 그날 bridge 기록이 있으면 쉰다. 그 묶음의 다음 내기 날은 그대로 열린다.
- 생활 카드 자리: `storyOpenings`([lifeCards.ts](../../src/engine/account/lifeCards.ts))가 bridge 시각 앞뒤 60분을 피한다. 생활 카드 시각(11:00~17:00, 12:20·18:20·19:20)과 다 카드 시각(18:30·19:10·19:30·21:10·21:30)이 겹치는 18:20·19:20 자리가 빠진다. 다4의 사건 뒤 자리도 같은 기록으로 피한다.
- 가2 큰 사건 뒤 쉬는 기간: 쉬는 기간 판정(`quietAfterBigEvent`)은 무작위 생활 카드, 점심 제안, 결산 한 줄에서만 쓰고 다 카드 창은 보지 않는다. 그래서 쉬는 기간에도 다 카드는 뜬다.
- 시험([bridgeLink.test.ts](../../src/engine/bridgeLink.test.ts) 8개, [verifiedLifeBridge.test.ts](../../server/test/verifiedLifeBridge.test.ts) 반대매매 판의 기록 단언): 반대매매 날(다1, 조용한 날, 점심·생활 카드 없음), 파산 뒤 첫 주(다2가 점심 날과 겹치는 날), 45세 다 갚은 날(결산 전 후보 시각으로 점심을 쉬고, 돈이 넉넉해 닫혀도 그날 기록은 남는다).
- 남는 한계
  - 잠자기처럼 한 입력이 여러 날을 건너뛰는 중에 생긴 사건은 다음 입력에서 적힌다. `notePartner`와 같은 한계다.
  - 다1의 날은 원래 반대매매 규칙이 점심도 막는다.
- 나1 놓침 글: 새 판만 「함께 살 집은 정하지 못했다. 계약은 각자 집으로 이어졌다.」(대본 9 나1)이다([blindDateWindows.ts](../../src/engine/blindDateWindows.ts) `MISSED_V3`). 나이 전환 컷은 `COPY_FIX_CLIP_TEXTS`로 같은 문장이다. 서버는 기록 id만 쓰므로 재생은 그대로다.
- [src/data/weekend.ts](../../src/data/weekend.ts) 96줄 `returned-wedding` 결과는 대본 3 R7(3-returned.md 450줄)의 「가, 나, 사, 파」 결과와 같다. 다른 결말은 [returned.ts](../../src/data/stories/returned.ts)의 변형이 고른다. 고칠 것이 없다.

## 날짜에 기대던 글 (메인 결정)

밀리거나 열린 채 며칠 지나도 맞게 메인이 정한 글이다. 대본 7·8도 같은 글로 맞췄다.

| 위치 | 전 | 후 |
|---|---|---|
| 다2 `bridge-tell` 소개팅 상대 결과, 다2 뒤 숨긴 판 본문(bridge.ts) | 「저녁은 드셨어요?」 | 「식사는 하셨어요?」 |
| 다8 뒤 `bridge-notice-stay` 지안 결과 | 「저녁은 먹었어?」 | 「밥은 먹었어?」 |
| 다7 `bridge-jian-autumn-1` | `days: 3` | `days: 0`(그날 밤). 글은 그대로 |
| 다7 봄 `bridge-jian-spring` | 「다음 달은 주말마다」 | 「오월은 주말마다」. 5월로 밀려도 답 「유월에 뛰자」와 맞는다 |
| 나간 판의 05-01 카드(`running-retirement`, `reunion-retirement`, 소개팅 상대 `retirement`, bridge.ts `reunion-retirement` 변형) | 「어제가 마지막 출근이었다.」, 지안·해원 결과의 「어제」 | 「4월 30일이 마지막 출근이었다.」, 결과에서 「어제」를 뺐다 |
| 나간 판의 소개팅 상대 `retirement`(05-01~05-03 09:00, earlyRetirement.ts `EARLY_RETIREMENT_BLIND_DATE`) | 제목 「출근 없는 첫 아침」, 산책 결과의 「다음 날」, 쉰다 「출근 없는 첫 아침은…」, 놓침 「출근 없는 첫 아침에 새로운 일정을 잡지 않았다.」 | 「출근 없는 아침」, 「금요일 오전에 함께 산책하기로 했다.」, 「출근 없는 아침은 혼자 보내기로 했다.」, 「출근이 없어진 뒤 새로운 일정을 잡지 않았다.」 |
| blindDateWindows.ts `housing` 놓침 | 4월에는 집에 관한 결정을 내리지 않았다. | 그대로 둔다 |

- 마지막 출근은 판마다 4월 30일이다. 55세 장은 늘 2052년이고 그날은 화요일 거래일이다(`holidays.ts`에 2052년 휴일 없음). 퇴직은 `retireOfferStep`이 `exitDay`(그해 04-30) 17:30에만 일으킨다. [earlyRetirement.test.ts](../../src/engine/earlyRetirement.test.ts) 「나간 판의 마지막 출근은 판마다 4월 30일」이 두 형편의 판에서 확인한다.
- 소개팅 상대의 산책 날은 늘 05-03(2052년 금요일) 09:00~12:00이다(`blindDateWindows.ts`의 `walkDate`). [src/ui/earlyRetirement.test.ts](../../src/ui/earlyRetirement.test.ts)가 05-01·05-02·05-03 중 어느 날 제안해도 산책이 05-03 금요일 09:00인지 본다. 미루기를 고르면 산책은 다음 거래일로 가지만 「금요일 오전에 …하기로 했다」는 약속한 때의 사실이라 그대로 맞다.
  - 바꾼 네 문장을 키로 쓰는 표는 없다. 전환 컷(`EARLY_RETIREMENT_CLIP_TEXTS`, `chapterInterludeClips.ts`)은 걸은 결과(`walk`)와 소식(`message`)만 키로 쓰고 둘 다 그대로다. 회상(`blindDatePresentation.ts`)은 기록 문장을 그대로 보이고, 엔딩(`blindDateEnding`)은 67세 기록 ID로만 고른다.
- `EARLY_RETIREMENT_CLIP_TEXTS`의 지안·해원 두 줄은 결과 문장과 컷이 같아졌어도 남긴다. 그 기록의 기본 컷이 「마지막 월급을 받았다고 전했다」(`chapterInterludeClips.ts`)라서, 지우면 나간 판의 컷이 거짓이 된다.

## 검수 상태

- 브라우저 검사: `npm run build:chapters` 뒤 `node tests/bridge-scenes-play.mjs`와 `STORY_WIDTH=320 node tests/bridge-scenes-play.mjs`를 돌린다. 24개 경로(21개와 `jobs45broke`·`jobs45rich`·`housing45night`)가 390과 320에서 통과한다. 일부 경로만 돌리면 `report-<경로>.json`에 따로 남는다. 캡처와 줄 수 기록은 `out/bridge-scenes-ui/<폭>/`(`report.json`)에 남는다.
  - 다1은 20시 뒤 잠자기가 21:30 카드에서 멈추는 것까지 본다(`dailyStop`의 밤 이야기 멈춤).
  - 다2는 숨은 기록, 이어하기 뒤 다2 뒤까지 본다.
  - 다9는 두 줄의 본문 줄 수를 잰다.
  - 나2는 회상, 45→55 전환 컷, 67세 엔딩과 일대기 줄 수를 잰다.
  - 날짜에 기대던 글: `jian29`는 다7 가을 첫 장의 본문과 그날 밤 닫힘, `spring35`는 「오월은」, `blind45`는 소개팅 상대의 다2 답, `stay55jian`·`exit55jian`은 지안의 다8 답과 05-01 「4월 30일이 마지막 출근이었다.」를 본다. `exit55`는 해원 판의 같은 글을, `exit55blind`는 소개팅 상대와 사귀는 판에서 05-02에 「출근 없는 아침」을 열어 산책을 제안하고 05-03 금요일 09시에 걷는 데까지 본다.
- 나6
  - 빈 계좌의 아침은 `tests/three-days-play.mjs call`이 두 폭에서 본다.
  - 최종 합격 글은 이 검사의 `offer35` 경로가 본다. 결과를 기다리는 지원 하나를 심고, 그날 아침에 뜨는 카드의 글을 단언한다.
- `tests/employment-play.mjs`의 기존 실패는 검사가 낡은 것이었다. `52749e99`(「새 판의 이직: 면접 연락은 하루 한 곳」, [v2-1-playthrough-fixes.md](v2-1-playthrough-fixes.md))부터 새 판은 직접 지원의 면접 연락이 하루 한 곳이고(`employment.ts` `interviewContact`), 둘째 지원처는 다음 거래일에 연락한다. 검사는 두 곳 모두 같은 아침에 「면접 요청」이 되기를 기대했다. 이제 연락일이 첫 지원부터 하루씩 이어지는지, 둘째 곳이 그날까지 「지원 완료 · 연락 … 예정」으로 남는지, 그날 09:00에 「면접 요청」이 되는지를 단언한다. 게임 코드는 바꾸지 않았다.
  - 검사의 날짜 확인도 낡았다. 저장된 `play.clock.game`은 마지막 기준점(면접처럼 시계를 옮기는 입력 때만 갱신)이라 지금 날짜가 아니다. 지금 날짜는 화면 위 시계(`.hud .clock > .sub`, 예 「3월 5일 화」)로 읽는다.
  - 45세처럼 연락이 하루씩 이어지면 앞선 합격의 발표 시각이 이미 지나 있다. 그때는 시계를 되돌리지 않고 지금 수락하며, 수락일이 발표일 이후 답변 기한(`offerDays`) 안인지와 입사가 수락 다음 거래일인지를 단언한다. 발표 시각 전이면 발표일 당일 수락을 그대로 단언한다.
- 전체 검사(이 문서의 커밋 기준): 아래 「전체 검사 결과」에 적는다.
### 전체 검사 결과

45세 카드 그림 커밋 기준이다. 모두 한 번에 통과했다.

| 검사 | 결과 |
|---|---|
| `npx tsc --noEmit` | 통과 |
| `npx vitest run` | 144파일 1819개 통과 |
| `npm run server:test` | 16파일 137개, 재생 124개 통과 |
| `npx tsx src/tools/market-fingerprint.ts check` | life-v1·v2·v3 지문이 모두 같다 |
| `npm run test:assets` | 12개 통과 |
| `npm run build:chapters` | 통과 |
| `tests/bridge-scenes-play.mjs` 390·320 | 24개 경로 모두 통과(카드마다 휴대폰 그림 대조 포함) |
| `tests/life-cards-v3-check.mjs` 390·320 | 통과(#50의 45세 네 경우 포함) |
| `tests/life-v3-evening-check.mjs` 390·320 | 통과(`walk`·`walk-left` 포함) |
| `tests/early-retirement-play.mjs` 390·320 | exit·stay·morning 모두 통과 |

`three-days-play`·`lunch-bet-play`·`chapter-home-scenes-check`·`returned-story-play`는 이 커밋에서 다시 돌리지 않았다. 앞선 병합 커밋에서 모두 통과했다.

## 다음에 할 일

1. (끝남) #50 나머지는 `308401d9`·`2d41ca7b`로 받았고, 받은 뒤 전체 검사를 다시 돌렸다(아래 「전체 검사 결과」).
2. 독립 tester가 21개 경로와 실제 연속 플레이로 다 카드의 빈도·겹침을 본다.
3. (끝남) 다4의 두 경우는 `jobs45broke`·`jobs45rich` 경로가 두 폭에서 본다.
4. 다 카드 화면 시트(`out/bridge-scenes-ui/sheet/`)에서 본 것 중 방향 결정이 필요한 것: 노을이 시작된 18:35 무렵 배경은 노을 하늘인데 카드는 밤 창 그림(`lifeMessagesHomeNight`), 퇴근길 19:00 「장부와 계좌」에 집 책상 그림(`lifeBills`), 출근길 전철 배경에 아침 식탁 그림(`lifeMessagesMorning`). 모두 v2.1 휴대폰 그림 규칙대로다.
5. 메인 판단: 새 판 생활 카드는 고른 직후 창이 닫혀 고른 뒤 글(`after`)이 메뉴 「내 정보」에만 나온다. 예: 「보낸 사람은 나」를 열면 「열었다. 두 줄이다. "지금쯤 부자지? 답장 바람." …」은 「오늘의 한 줄 평」에만 있고 결산에는 제목만 있다([cards-age45-after-390.jpg](../../docs/screens/game-2.0/life-cards/cards-age45-after-390.jpg)).
6. 55세 희망퇴직 공고 카드가 14:13 자리 표시 「화장실」과 함께 뜨는데 그림은 사무실 모니터다. 자리 표시와 그림 중 무엇을 맞출지 정한다.
7. 겨울 저녁 산책 그림이 따로 없다. 지금은 계절과 관계없이 `walk-evening-2`다. 필요하면 Codex에서 그린다.
