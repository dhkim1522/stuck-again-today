# 2.1 새 이야기 구현

## 목표와 범위

2.1 대본(`docs/game-2.0/revamp/stories/`)의 일곱 편을 life-v3 시장으로 새로 시작한 판에 붙인다. 예전 판(life-v1·v2)은 카드·날씨·컷·엔딩·시장 지문이 그대로다.

- 브랜치 `codex/v2.1-story-impl`, 작업 폴더 `stuck-again-v21-story-impl`. 정책 기준 `origin/main 5c7b791`. 대본 최종본은 병합 커밋 `8b89b91`로 받았다.
- 이번 범위: 공통 바탕, 이야기 3 「돌아온 사람」(대본 [3-returned.md](../../docs/game-2.0/revamp/stories/3-returned.md)), 이야기 1 「점심 내기」(대본 [1-lunch-bet.md](../../docs/game-2.0/revamp/stories/1-lunch-bet.md)), 이야기 5 「아버지의 통장」(대본 [5-passbook.md](../../docs/game-2.0/revamp/stories/5-passbook.md)), 이야기 6 「한정판 추첨」(대본 [6-limited-draw.md](../../docs/game-2.0/revamp/stories/6-limited-draw.md)).
- 「지금 사귀는 중」 판정은 다른 작업(`codex/v2.1-life-cards`)이 만든다. 이 브랜치는 그 판정을 쓰지 않는다.

## 확정된 결정

- 대본 문구는 이야기마다 데이터 파일 한 곳에 그대로 둔다: [returned.ts](../../src/data/stories/returned.ts). 모으는 곳은 [index.ts](../../src/data/stories/index.ts)다.
- life-v3 판별은 `isNewStoryMarket(calendar)` 하나로 한다. 카드 창(열림·놓침·숨은 값)은 시각으로 계산해 클라이언트와 서버 재생(`server/src/verifiedLife.ts`)이 같은 창을 본다.
- 화면에 내지 않는 기록(숨은 값, 놓침 문장이 없는 카드의 놓침)은 문장 `STORY_HIDDEN_TEXT`('·')로 저장한다. 저장 형식이 빈 문장을 받지 않기 때문이다. 일대기·요약·엔딩에서는 `isShownFactText`로 뺀다.
- 카드가 열릴 때 남기는 숨은 값(`marks`)은 고른 선택보다 먼저 기록한다(클라이언트 commit과 서버 bundle 모두).
- 대본이 비를 전제로 쓴 날(`STORY_RAIN_DATES`)은 life-v3 판에서 비로 둔다. 날씨는 시세에 쓰이지 않는다.
- 「돌아온 사람」이 진행 중인 동안 다른 카드의 「교제하기」를 숨긴다(`STORY_HIDDEN_CHOICES`).
- 결말에 따라 기존 카드 두 장을 다시 열거나 닫는다(`STORY_CARD_RULES`, 대본 13절, life-v3만).
- 45·55세 결혼식은 주말 장소 「모임 결혼식에 가기」(축의금 5만 원, 2시간)로 연다.
- R5·S5 카드 제목 「월요일 아침」은 대본에 제목이 없어 정했다(메인 승인). 55세 결혼식이 희망퇴직 판에서도 뜨는 것, 비 대체 문장을 쓰지 않은 것도 승인됐다.
- 메인 결정(2026-12-25), 그림은 새로 그리지 않고 기존 에셋 연결만 바꿨다.
  - R4d 버튼 `stay`는 「지안에게 안 간다」다(소개팅 상대 판도 같다). 결과 문장은 그대로다.
  - 식탁 장면(「식탁 위의 알림」「해원과 마주 앉은 저녁」「내려놓은 젓가락」)은 `dinner-story`. 카페 찻자리로 바뀌는 소개팅 상대 판 변형 셋(「탁자 위의 알림」「그 카페의 월요일」「식은 찻잔」)은 `messages`로 둔다. 변형이 그림을 바꿀 수 있게 `StoryVariant.art`를 더했다.
  - 45세 청첩장은 지안이 들고 온 판(`RETURNED_AGAIN`)만 `wedding`(`lifeWedding.webp`), 단체 문자로 받은 판은 `messages`. 55세 초대장은 두 본문 모두 봉투라 `wedding`.
  - S4 「탁자 위의 열쇠」에서 「창밖에 비가 온다.」를 뺐다. `let` 결과가 「우산을 펴고 먼저 나갔다」라서 `2042-11-14`는 비 날짜에 남긴다.
  - 컷 그림: 정류장(`hold-*`, `across-*`)은 `rain`, 못 간다고 답한 컷(`stay-*`, `told-*`)은 `message`. 이 이야기 컷이 대표이고 옆 일상 컷이 같은 그림이면 일상 컷 그림만 `platform`으로 바꾼다(`besideStory`). 짝으로 나온 이야기 컷끼리, 예전 컷끼리는 그대로다.
  - 집 밖에서 벌어지는 저녁 카드(대본 지문 기준)는 `place`를 붙인다. 카드가 열린 동안 시계 옆 장소 글이 바뀐다. `street: true`(「비 오는 공원 입구」「길 건너 정류장」, 장소 「공원」)는 그날 날씨의 퇴근길 거리(`commuteHome` 규칙, 차 안 판 제외)를 배경으로 쓴다. 식당(「해원과 마주 앉은 저녁」「내려놓은 젓가락」)과 카페(소개팅 판 「탁자 위의 알림」「그 카페의 월요일」「식은 찻잔」, 45세 「탁자 위의 열쇠」)는 맞는 장면이 없어 글만 바꾼다. 화면 전용이라 저장·서버 재생과 무관하다. 장소 칸이 네 글자까지라 「공원 입구」 대신 「공원」이다.
  - 「열하루 만의 답」과 그 변형(「두 주 뒤의 금요일」 등)의 그림은 `messages`다(지안의 메시지로 받는 약속).
  - 상대 없는 판의 R5a `hold` 결과는 「지안에게 가지 말라고 했다. 우산은 지안에게 두고, 비가 오면 받으러 가기로 했다.」다. 해원 판은 변형 문장이 그대로다.
  - 35세 일상 컷 「일하는 날과 집으로 돌아오는 저녁이 이어졌다.」가 비 정류장 컷(`rain`) 옆에 오면 승강장 대신 밤 골목 귀갓길(`homeward`, `nightClear.png`)로 바꾼다. `rain` 그림을 쓰는 이야기 컷은 이 이야기뿐이다.
  - 은행잎 철(10-20~11-10)이 지난 가을의 비 오는 아침(07:00~07:30)에도 `wakeMorningRainAutumn`을 쓴다(전에는 맑은 `wakeMorning`). 가을 비 아침은 노란 빛 대신 흐린 푸른 빛을 덮는다(`shadeScene`). 모든 판의 화면만 바뀌고 저장·시세는 그대로다.
  - 경마 알림은 결혼식 약속이면 「베팅하거나 관전하면 이번 주말 결혼식에 가지 않아요.」, 다른 만남은 기존 문구다(`romanceRaceNotices`, 장소 목록 `STORY_WEDDING_PLACES`).

### 이야기 1 「점심 내기」

- 날마다 되풀이되는 이야기라 카드 묶음(`BundleCard`)이 아니라 계좌의 `lunchBets`에 하루 한 줄을 남긴다. 규칙·문구는 [lunchBet.ts(데이터)](../../src/data/stories/lunchBet.ts), 일정·고르기·결산은 [lunchBet.ts(엔진)](../../src/engine/lunchBet.ts), 카드 넷(제안·고르기·두 시·결과)은 [lunchBet.ts(화면)](../../src/ui/lunchBet.ts)이 `lifeStoryCards.ts`의 후보에 더한다.
- 12:10 sync 단계가 그날 줄(동료·상대·후보 두 종목)을 만들고, 20:00 단계 맨 앞에서 결산한다. 순위는 고른 순간 가격에서 `regularClose`(15:30)까지다. 꼴찌이고 현금이 있으면 커피값 9,000원을 `card: 'lunch-bet'` 흐름으로 낸다(결산 화면 생활비 합에 든다).
- 서버는 `LifeInput` `{ kind: 'lunch', at, choice }`로 같은 `applyLunchChoice`를 돌린다. `dailyStop`은 storySet ≥ 5에서 12:10과 14:00에 멈춘다.
- 일정: 첫 회 29세 01-22, 35세 01-20, 45세 01-21, 55세 01-16. 그 뒤로는 거래일마다 반반, 장마다 24번까지. 쉬는 날은 묶음 카드 시작일, 경력·소개팅 첫 창, 월급날, 장 마지막 날, 반대매매 날, 무직, 입사 5거래일 이내다(정적 계산).
- 대본과 다르게 정한 것: 목록과 확인 창 대신 두 버튼 카드(대본 117줄의 대안). 거래대금 자료가 없어 「센 종목」은 등락 폭 1위. 정지는 상장폐지뿐이라 그 경우만 직전 가격. 동적 채용 카드는 쉬는 날 계산에 넣지 않았다. `streak`는 장과 직장마다 새로 센다. 고르기 카드의 제목·본문(「어느 종목으로 낼까」, 「동료와 ○○는 내가 고른 뒤에 낸다.」)은 대본에 없어 지었다.
- 장이 끝나면 일대기 한 줄(`lunch-bet:<나이>:summary`)과, 세 번 이상 했으면 숨은 컷 기록(`lunch-bet:<나이>:clip:<treated|bought|even>`)을 남긴다(`lunchChapterFacts`, `chapterPlay.advance`).

### 이야기 5 「아버지의 통장」

- 카드·컷·엔딩은 [passbook.ts](../../src/data/stories/passbook.ts) 한 곳에 있다. 토요일 본가는 주말 장소 `passbook-home`(「본가에 다녀오기」, 3시간, 무료, [weekend.ts](../../src/data/weekend.ts))다.
- 날짜: 45세 10-10(금) 19:10 엄마의 전화 → 10-11(토) 본가 → 10-13(월) 19:10 통장(이틀 창), 「아버지께 전화한다」면 같은 시각에 「아버지의 대답」 → 판 판은 10-17(금) 15:10 문자. 가지 않은 판은 12-02(화) 19:30 상자, 묻지 않은 판·상자 판은 12-05(금) 20:10 아버지의 전화. 67세 03-10 14:30부터 다섯 날 서랍 카드.
- 31,000원은 「아버지의 문자」의 「답장을 보낸다」에 `cost: -31_000`(수입)으로 둔다. 문자를 놓치면 돈이 들어오지 않고, 컷과 엔딩은 대본 6절의 대체 문장을 쓴다. 놓침 기록 경로에 계좌 흐름을 넣으면 클라이언트와 서버 재생의 시각 일치가 새로 필요해 이렇게 정했고, 메인이 승인해 대본도 고쳤다.
- 연애가 아닌 이야기의 주말 약속도 연애 주말처럼 다룬다(`isStoryAppointment`, 엔진 [lifeStoryBundle.ts](../../src/engine/lifeStoryBundle.ts)). 다른 장소를 고르면 「가지 않음」(`:no`)이 남고, 일정표의 「오늘 밤에 선택 가능」과 비운 사이 요약에도 나온다. 경마 알림은 「베팅하거나 관전하면 이번 주말 본가에 가지 않아요.」(`STORY_RACE_NOTICES`).
- 고친 결함: 새 이야기의 주말 약속은 잠든 뒤 시각으로 보면 이미 놓침으로 닫혀 「가지 않음」이 남지 않았다(「돌아온 사람」 결혼식도 같았다). 클라이언트 `bundleWeekendDeclineFacts`와 서버 `verifiedLife.ts`가 주말 장소를 고른 그 시각의 창으로 본다. 연애 이야기 주말(이야기 카드가 아님)과 예전 판은 바뀌지 않는다.
- 그림은 기존 것: 통장·상자·서랍 카드와 주말 장소는 `bills`, 전화·문자는 `messages`, 전환 컷은 `ledger`. 대본 7절의 새 그림은 이미지 할 일이다.
- 67세 명절 카드 닫기는 생활 카드 쪽(`codex/v2.1`의 `LEGACY_CARD_RANGES`, festival 29·35·45·55세)에서 이미 된다. 병합 뒤 테스트로 고정한다.
- 대본 4절 「사흘 미루기」는 「사흘」이 아직 없어 넣지 않았다.

### 이야기 6 「한정판 추첨」

- 카드 열두 장(35세 운동화 `draw-35-*`, 45세 시계 `draw-45-*`)과 컷·엔딩은 [limitedDraw.ts](../../src/data/stories/limitedDraw.ts) 한 곳에 있다. 응모 → 15:00 발표 → 당첨(결제 카드)·낙첨(알림과 그날 밤 웃돈 매물) → 받는 날(신는다·되판다) → 뒷시세.
- 당첨과 뒷시세는 숨은 기록(`marks`)에 확률(`chance`)을 붙여 정한다. 굴림은 `storyRoll(calendar, 앞말)`(엔진 [lifeStoryBundle.ts](../../src/engine/lifeStoryBundle.ts))이 그 장의 `lifeMarketSeed`와 기록 앞말로 한 번 계산한다. 새로고침·이어하기·서버 재생이 같은 값을 쓴다. 같은 앞말의 표시는 같은 값을 보므로 「당첨(1/3 미만) 아니면 낙첨」처럼 차례로 둔다. 45세 당첨률은 35세 결과에 따라 2/3·1/4·1/3이다.
- 숨은 기록의 앞말은 카드 단계와 달라야 한다. 같으면 그 기록이 카드에 답한 것으로 읽혀 카드가 닫힌다. 그래서 뒷시세 값은 `draw-35-price:up|down`이고 카드는 `draw-35-after`다(대본도 고쳤다).
- `storyAutoFacts`: 한 창에서 이번 바퀴에 숨은 기록을 남겼으면 그 바퀴에는 그 창의 놓침을 넣지 않는다. 떨어진 판의 결제 카드가 놓침으로 먼저 닫히지 않게 하려는 것이다. 다음 바퀴에 그 카드는 이미 닫혀 있어 놓침이 남지 않는다. 시간을 한 번에 건너뛰면 기록은 `entry:apply, result:lose, lost:missed, resale:missed`가 된다(`buy:missed` 없음).
- 결제·웃돈 매물은 현금이 모자라면 공통 잔액 부족 표시로 막힌다. 카드의 `shortfall`(「결제할 돈이 부족해요.」「살 돈이 부족해요.」)이 그 문장을 바꾼다.
- 되판 돈(`cost` 음수)은 카드 흐름이라 투자 손익(`investProfit`)에 섞이지 않는다. 공통 부품 [BlindDateCard.tsx](../../src/ui/BlindDateCard.tsx)를 넓혀 들어오는 돈은 금액 줄에 「+52만 원」을 오른 값 색(`tone`)으로 보인다. 이 때문에 통장 「답장을 보낸다」에도 「+31,000원」이 보인다. 버튼 이름에서는 값을 뺐다(「산다」「되판다」, 금액 줄과 겹치지 않게).
- 발표 예정은 카드의 `scheduleTitle`로 메뉴 일정 탭에 뜬다(「구름밟기 0호 추첨 발표」 08-12 15:00). 약속이 아니라서 시계를 멈추지 않고 발표 시각이 되면 내려간다(`bundleAppointments`, 화면 [lifeStoryBundle.ts](../../src/ui/lifeStoryBundle.ts)).
- 그림은 기존 것: 응모 카드 `queue-shop`(`queueShop.jpg`), 나머지는 `messages`. 전환 컷은 골목(`alley`).
- 미구현: 대본 5절 「사흘 중에는 응모 안내를 하루씩 민다」는 이야기 2와 함께 넣는다. 놓침 알림은 따로 띄우지 않고 일대기 한 줄만 남긴다(대본 고침).

## 편을 하나 더하는 방법

[index.ts](../../src/data/stories/index.ts) 머리말의 1~4번을 따른다. 요약하면 다음과 같다.
1. `src/data/stories/<이야기>.ts`에 카드(`when`, `variants`, `marks`, `factStep`, `chained`)와 컷·엔딩·규칙을 쓴다.
2. `StoryId`와 `STORY_CARDS` 및 필요한 표(`STORY_CARD_VARIANTS`, `STORY_CLIP_TEXTS`, `STORY_RAIN_DATES`, `STORY_HIDDEN_CHOICES`, `STORY_CARD_RULES`, `STORY_CLIPS`, `STORY_ENDINGS`)에 펼친다.
3. 결말마다 첫 카드부터 컷·엔딩까지 테스트를 쓴다. 본보기는 [returnedStory.test.ts(엔진)](../../src/engine/returnedStory.test.ts), [returnedStory.test.ts(화면·서버 재생)](../../src/ui/returnedStory.test.ts), [returnedClips.test.ts](../../src/ui/returnedClips.test.ts).
4. 예전 판은 [lifeStoryV3.test.ts](../../src/engine/lifeStoryV3.test.ts), `npx tsx src/tools/market-fingerprint.ts check`, `npx vitest run src/engine/lifeMarketFingerprints.test.ts`로 확인한다.
5. 실제 빌드는 [returned-story-play.mjs](../../tests/returned-story-play.mjs)처럼 시드 저장을 넣고 카드마다 캡처한다.
6. 날마다 되풀이되는 이야기는 [점심 내기](#이야기-1-점심-내기)처럼 계좌 기록·sync 단계·서버 입력을 따로 둔다. 테스트 본보기는 [lunchBet.test.ts(엔진)](../../src/engine/lunchBet.test.ts), [lunchBet.test.ts(화면·서버 재생)](../../src/ui/lunchBet.test.ts), 브라우저는 [lunch-bet-play.mjs](../../tests/lunch-bet-play.mjs).

## 완료한 작업

- `dd3bd0b` 공통 바탕: 조건(전부·하나라도·없음), 문장 변형, 숨은 값과 놓침, 이어 뜨는 카드, 선택지 숨김, 비 날짜, 컷·엔딩 자리, 주말 결과 문장
- `a6d84d7` 「돌아온 사람」 카드와 갈래: 지안 판(35세), 소개팅 판(45세), 45·55세 결혼식, `canStartRelationship`, `blindDateRelationship`
- `083896d` 나이 전환 컷과 엔딩 문장
- 브라우저 검사 [tests/returned-story-play.mjs](../../tests/returned-story-play.mjs)
- 메인 결정 반영: 버튼 문구, 카드·컷 그림 연결, S4 본문, 경마 알림(위 「확정된 결정」)
- 「돌아온 사람」 수정: 집 밖 카드 장소, 가을 비 아침, 「열하루 만의 답」 그림, R5a 결과 문장, 귀갓길 컷(위 「확정된 결정」)
- 이야기 1 「점심 내기」: 일정·고르기·결산·커피값·서버 재생·장 끝 기록과 컷, 브라우저 검사 [tests/lunch-bet-play.mjs](../../tests/lunch-bet-play.mjs)
- 이야기 6 「한정판 추첨」: 카드 열두 장, 시드 당첨·뒷시세, 발표 예정 일정, 들어오는 돈 표시, 컷·엔딩, 브라우저 검사 [tests/limited-draw-play.mjs](../../tests/limited-draw-play.mjs)
- 이야기 5 「아버지의 통장」: 카드 여덟 장과 갈래(판 판·둔 판·모르는 판·상자 판), 31,000원, 주말 「가지 않음」 결함 수정, 컷·엔딩, 브라우저 검사 [tests/passbook-story-play.mjs](../../tests/passbook-story-play.mjs)

## 확인 방법

- `npx tsc --noEmit`, `npx vitest run`, `npm run server:test`
- `npm run build:chapters` 뒤 `node tests/returned-story-play.mjs [break|hold|cafe]`(인자가 없으면 셋 다)
  - `break`: 35세 해원 판 → 헤어짐 → 지안 → 45세 결혼식. `hold`: 해원을 붙잡음. `cafe`: 45세 4월에 헤어진 사람 판.
  - `STORY_WIDTH=320`으로 좁은 폭을 본다. 캡처는 `out/returned-story-ui/<폭>/`.
  - 「지안에게 안 간다」가 두 폭 모두 한 줄인지, 나이 전환 컷의 앞뒤 그림이 다른지, 집 밖 카드의 장소 글(공원·식당·카페), 정류장 옆 귀갓길 컷이 `nightClear`인지 기본으로 검사한다(어기면 실패). `hold`는 11-15 07:15 카드를 가린 캡처 `hold-rain-window.png`를 남긴다.
- `node tests/passbook-story-play.mjs [sell|decline|drawer]`
  - `sell`: 45세 본가 → 팔자고 한다 → 문자 31,000원(흐름 확인) → 이어하기 → 55세 전환 컷. `decline`: 간다고 하고 토요일에 집에서 쉼(`passbook-home:no`) → 상자 → 아버지의 전화(상자 변형 본문) → 전환 컷. `drawer`: 67세 둔 판의 서랍 카드.
  - 캡처는 `out/passbook-story-ui/<폭>/`. 테스트는 [passbookStory.test.ts](../../src/ui/passbookStory.test.ts)(화면·서버 재생), [passbookClips.test.ts](../../src/ui/passbookClips.test.ts)(컷·엔딩).
- `node tests/limited-draw-play.mjs [win|lose|short|watch]`
  - `win`: 35세 응모 → 메뉴 일정의 발표 예정 → 당첨 → 결제(−259,000원) → 이어하기 → 되판다(+52만 원, 색) → 뒷시세 → 45세 전환 컷. `lose`: 낙첨 알림 → 웃돈 매물을 산다 → 뒷시세. `short`: 현금 10만 원으로 시작해 결제 버튼이 막히고 「결제할 돈이 부족해요.」를 본 뒤 포기. `watch`: 35세 낙첨 기록을 심은 45세 판, 「그때 떨어지고도」 본문 → 당첨 → 손목에 찬다 → 55세 전환 컷.
  - 캡처는 `out/limited-draw-ui/<폭>/`. 테스트는 [limitedDrawStory.test.ts](../../src/ui/limitedDrawStory.test.ts)(화면·서버 재생·시드), [limitedDrawClips.test.ts](../../src/ui/limitedDrawClips.test.ts)(컷·엔딩).
- `node tests/lunch-bet-play.mjs [join|pass|cut]`
  - `join`: 29세 첫 회(01-22). 제안 → 고르기 → 14:00 순위 → 20:00 결과, 커피값 흐름. `pass`: 35세 첫 회에서 빠지면 결과 카드가 없다. `cut`: 29세 장 끝에 세 번 한 기록을 심고 나이 전환 컷과 일대기 한 줄을 본다.
  - 캡처는 `out/lunch-bet-ui/<폭>/`. 점심 전에 11:50으로 한 번 가서 사무실 그림을 다 그린 뒤 12:14로 간다(바로 뛰면 카드 뒤가 빈 화면으로 찍힌다).

## 다음에 할 일

- 이미지 할 일(Codex): 대본 11절의 새 그림. 비 오는 카드 그림(정류장 벤치)이 「비 오는 공원 입구」 카드에도 쓰인다. 카페 찻자리 변형 셋은 `messages` 대신 `blind-date-meet`(카페 탁자)가 맞을 수 있다(메인 판단 대기).
- 알려 둔 일: 「아」의 컷(20)은 6월의 정리 컷과 짝으로 나와 두 컷 모두 메시지 그림이다. 짝 컷은 바꾸지 않기로 했다.
- 식당·카페 카드의 뒤 배경은 방 그대로다(맞는 기존 장면이 없다). 기본 아침 그림은 맑은 아침 한 장이라 비 오는 아침은 창 유리의 빗줄기와 흐린 빛으로만 보인다. 겨울 비 아침 규칙은 없다.
- 점심 내기의 미구현: 「사흘」과 인증방(05-18~05-29)의 쉬는 날, 인증방 뒤 한 번 줄이는 규칙은 해당 편이 들어올 때 `restDays`(엔진 `lunchBet.ts`)에 더한다. 점심 내기 그림(대본 7절)은 이미지 할 일이다. 지금은 `gukbapTalk.jpg`와 컷 `coworker`.
- 미구현: 이야기 2 「바닥에서 사흘」과 겹치는 날은 자리만 있다. 20시 뒤에 뜨는 카드에는 자기 전 경고가 없다.
- 순서: 엔딩 `afterCareer`는 `careerOutcome` 뒤에 밀리고, 「카」 해원 판의 20 컷은 기존 컷에 밀린다.
- 나머지 세 편(2·4·7). 이야기 5의 67세 엔딩 문장은 단위 테스트로만 봤다(실제 빌드에서 마지막 화면까지 가는 브라우저 검사가 없다).

## 검수 상태

자동 검사와 390·320폭 브라우저 경로(돌아온 사람 셋, 점심 내기 셋)는 통과했다. 아버지의 통장 셋(sell·decline·drawer), 한정판 추첨 넷(win·lose·short·watch)도 390·320폭에서 통과했다. 독립 검수(tester)는 아직이다.
