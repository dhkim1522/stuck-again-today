# 2.1 새 이야기 구현

## 목표와 범위

2.1 대본(`docs/game-2.0/revamp/stories/`)의 일곱 편을 life-v3 시장으로 새로 시작한 판에 붙인다. 예전 판(life-v1·v2)은 카드·날씨·컷·엔딩·시장 지문이 그대로다.

- 브랜치 `codex/v2.1-story-impl`, 작업 폴더 `stuck-again-v21-story-impl`. 정책 기준 `origin/main 5c7b791`. 대본 최종본은 병합 커밋 `8b89b91`로 받았다.
- 이번 범위: 공통 바탕, 이야기 3 「돌아온 사람」(대본 [3-returned.md](../../docs/game-2.0/revamp/stories/3-returned.md)), 이야기 1 「점심 내기」(대본 [1-lunch-bet.md](../../docs/game-2.0/revamp/stories/1-lunch-bet.md)), 이야기 5 「아버지의 통장」(대본 [5-passbook.md](../../docs/game-2.0/revamp/stories/5-passbook.md)), 이야기 6 「한정판 추첨」(대본 [6-limited-draw.md](../../docs/game-2.0/revamp/stories/6-limited-draw.md)), 이야기 2 「다시 일어서는 사흘」과 35~55세 신용 매수(대본 [2-three-days.md](../../docs/game-2.0/revamp/stories/2-three-days.md)).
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
  - 집 밖에서 벌어지는 저녁 카드(대본 지문 기준)는 `place`를 붙인다. 카드가 열린 동안 시계 옆 장소 글이 바뀐다. `street: true`(「비 오는 공원 입구」「길 건너 정류장」, 장소 「공원」)는 그날 날씨의 퇴근길 거리(`commuteHome` 규칙, 차 안 판 제외)를 배경으로 쓴다. 식당(「해원과 마주 앉은 저녁」「내려놓은 젓가락」), 카페(소개팅 판 「탁자 위의 알림」「그 카페의 월요일」「식은 찻잔」, 45세 「탁자 위의 열쇠」, 「그 카페의 창가」), 골목(「다시 붙은 모임 글」), 사흘의 고깃집도 `street: true`다(그림 검수 지적, 실내 장면이 없어 그 앞 거리로 둔다). 낮 거리 장면은 없어 모두 밤거리이고, 이 카드들은 18:30 뒤에 열린다. 화면 전용이라 저장·서버 재생과 무관하다. 장소 칸이 네 글자까지라 「공원 입구」 대신 「공원」이다.
  - 「밤 열 시의 메시지」는 창(11-08 22:10~11-09 20:30, 45세 11-10~11-11 23:00)을 그대로 두고 제목을 35세 「지안의 메시지」, 45세 「그 사람의 메시지」로, 본문 첫머리를 「밤 열 시에 온 지안의 메시지다.」로 바꿨다(놓친 판 변형 포함). 「비 오는 공원 입구」 세 본문은 「비가 온다. 지안이 내 우산을 쓰고 몇 걸음 앞서 걷는다.」로 시작한다(그림이 걷는 뒷모습이다).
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
- 대본 4절 「사흘 미루기」는 이야기 2와 함께 넣었다(아래 이야기 2).

### 이야기 6 「한정판 추첨」

- 카드 열두 장(35세 운동화 `draw-35-*`, 45세 시계 `draw-45-*`)과 컷·엔딩은 [limitedDraw.ts](../../src/data/stories/limitedDraw.ts) 한 곳에 있다. 응모 → 15:00 발표 → 당첨(결제 카드)·낙첨(알림과 그날 밤 웃돈 매물) → 받는 날(신는다·되판다) → 뒷시세.
- 당첨과 뒷시세는 숨은 기록(`marks`)에 확률(`chance`)을 붙여 정한다. 굴림은 `storyRoll(calendar, 앞말)`(엔진 [lifeStoryBundle.ts](../../src/engine/lifeStoryBundle.ts))이 그 장의 `lifeMarketSeed`와 기록 앞말로 한 번 계산한다. 새로고침·이어하기·서버 재생이 같은 값을 쓴다. 같은 앞말의 표시는 같은 값을 보므로 「당첨(1/3 미만) 아니면 낙첨」처럼 차례로 둔다. 45세 당첨률은 35세 결과에 따라 2/3·1/4·1/3이다.
- 숨은 기록의 앞말은 카드 단계와 달라야 한다. 같으면 그 기록이 카드에 답한 것으로 읽혀 카드가 닫힌다. 그래서 뒷시세 값은 `draw-35-price:up|down`이고 카드는 `draw-35-after`다(대본도 고쳤다).
- `storyAutoFacts`: 한 창에서 이번 바퀴에 숨은 기록을 남겼으면 그 바퀴에는 그 창의 놓침을 넣지 않는다. 떨어진 판의 결제 카드가 놓침으로 먼저 닫히지 않게 하려는 것이다. 다음 바퀴에 그 카드는 이미 닫혀 있어 놓침이 남지 않는다. 시간을 한 번에 건너뛰면 기록은 `entry:apply, result:lose, lost:missed, resale:missed`가 된다(`buy:missed` 없음).
- 결제·웃돈 매물은 현금이 모자라면 공통 잔액 부족 표시로 막힌다. 카드의 `shortfall`(「결제할 돈이 부족해요.」「살 돈이 부족해요.」)이 그 문장을 바꾼다.
- 되판 돈(`cost` 음수)은 카드 흐름이라 투자 손익(`investProfit`)에 섞이지 않는다. 공통 부품 [BlindDateCard.tsx](../../src/ui/BlindDateCard.tsx)를 넓혀 들어오는 돈은 금액 줄에 「+52만 원」을 오른 값 색(`tone`)으로 보인다. 이 때문에 통장 「답장을 보낸다」에도 「+31,000원」이 보인다. 버튼 이름에서는 값을 뺐다(「산다」「되판다」, 금액 줄과 겹치지 않게).
- 발표 예정은 카드의 `scheduleTitle`로 메뉴 일정 탭에 뜬다(「구름밟기 0호 추첨 발표」 08-12 15:00). 약속이 아니라서 시계를 멈추지 않고 발표 시각이 되면 내려간다(`bundleAppointments`, 화면 [lifeStoryBundle.ts](../../src/ui/lifeStoryBundle.ts)).
- 그림은 기존 것: 응모 카드 `queue-shop`(`queueShop.jpg`), 나머지는 `messages`. 전환 컷은 골목(`alley`).
- 놓침 알림은 따로 띄우지 않고 일대기 한 줄만 남긴다(대본 고침). 사흘과 겹치는 응모는 아래 이야기 2를 본다.

### 이야기 2 「다시 일어서는 사흘」과 신용 매수

- 사흘의 판정은 [threeDays.ts(엔진)](../../src/engine/threeDays.ts) 한 곳이다. 그 나이에 난 **생애 첫** 재기 사건 `bankrupt`의 다음 거래일이 첫날(d)이고, d~d+3이 진행 중이다. 장 마지막 거래일까지 6거래일이 안 남으면 열지 않는다. 생활 기록을 읽지 않고 계좌(`recovery.events`)만 읽어, 첫 카드를 놓친 판도 같은 기간을 쓴다.
- **다른 이야기가 사흘을 볼 때는 `threeDaysActive(account, calendar, day)`를 쓴다.** 점심 내기(`isLunchScheduled`)와 희망퇴직(이야기 7)의 `day` 미루기가 쓴다.
- 희망퇴직 병합(`codex/v2.1` 3fabb23): `STORY_DEFERRALS`에 `mode: 'day'`와 `then`을 더했다. 소문(`retire-offer-rumor`)과 공고(`retire-offer-notice`)가 사흘 안이거나 앞 카드와 같은 날 이하이면 하루씩 민다(`dayDeferred`, 엔진 [lifeStoryBundle.ts](../../src/engine/lifeStoryBundle.ts)). 면담과 마감은 그대로다. 시험은 [threeDays.test.ts](../../src/engine/threeDays.test.ts) 「55세 희망퇴직의 소문과 공고는…」, [storyDays.test.ts](../../src/engine/storyDays.test.ts) 「사흘이 열린 판」, 55세 희망퇴직 뒤 무직 판의 `@three-days:jobless`는 [earlyRetirement.test.ts(엔진)](../../src/engine/earlyRetirement.test.ts) 「나간 뒤 무직인 판의 사흘」.
- 새벽 카드 W1~W3은 `place: { label: '물류센터', street: true }`로 HUD 장소가 「물류센터」(시계 장소는 4자까지라 붙여 쓴다), 뒤 배경이 기존 귀갓길 거리다(일터 장면이 없다). 닫으면 집과 「출근하기」로 돌아온다(브라우저 `dawn-place.png`, `dawn-closed.png`).
- 그림 연결(설명서 F·J): 새벽 카드 W1~W3은 `three-days-warehouse`(`threeDaysWarehouse.webp`), 한정판 X5 「문 앞의 상자」는 `limited-shoe-box`, Y5 「문 앞의 작은 상자」는 `limited-watch-box`다(키는 엔진 데이터 [lifeStoryBundle.ts](../../src/data/lifeStoryBundle.ts)의 `art`, 파일은 화면 [lifeStoryBundle.ts](../../src/ui/lifeStoryBundle.ts)). 원화 기록은 [docs/art/v2-1](../../docs/art/v2-1/), 캡처는 [story-art](../../docs/screens/game-2.0/story-art/). 옷 길 C2 「역 앞의 직거래」는 `three-days-handover`(F2, `threeDaysHandover.webp`, 기록 [f2-three-days-handover.md](../../docs/art/v2-1/f2-three-days-handover.md))이고 C1·C3·C4는 `messages`다.
- 따옴표 바로 뒤 줄임표로 시작하는 대사는 「네…」처럼 줄임표를 뒤로 보낸다(W1). src/data에는 더 없다.
- 카드·변형·컷·엔딩·35세 신용 알림은 [threeDays.ts(데이터)](../../src/data/stories/threeDays.ts). 시작일이 날짜가 아니라 계좌로 정해지는 카드는 `DynamicStart`(`{ threeDays: n }`은 첫날에서 n 거래일 뒤, `{ rebuy: n, after }`는 첫날+after부터 처음 매수한 날에서 n 거래일 뒤)다(`dynamicTiming`, 엔진 [lifeStoryBundle.ts](../../src/engine/lifeStoryBundle.ts)). 조건에 쓰는 계좌 기록은 `@three-days:open|credit|kept|first-job|jobless`(`threeDaysContext`).
- 미루기는 표 `STORY_DEFERRALS`([index.ts](../../src/data/stories/index.ts))와 `deferredTiming`이다. `week`는 첫 카드가 사흘에 걸리면 그 이야기 카드를 같은 요일로 한 주씩, 벗어날 때까지 민다(45세 통장은 10월 카드만, 「돌아온 사람」은 35세 12-06·45세 12-01을 넘기면 없음). `after`는 응모 안내를 사흘 다음 거래일에 열고 기한은 그대로 둔다(0-bible 82행 「이미 열린 카드는 원래 기한대로」).
- 새벽 일당 70,000원은 T0에서 「새벽 일을 구한다」를 고른 날을 `account.dawnShift`에 적고, 다음 거래일부터 사흘 아침(sync `morning`)에 흐름으로 넣는다(가계부 이름 「새벽 물류 센터 일당」). 카드를 놓쳐도 들어온다. 서버 재생도 같은 sync를 돈다.
- 「{내일}」은 달력상 다음 날이 아니면 요일 이름, 「{종목}」은 그날 처음 산 종목 이름이다(`storyWords`, 화면 [lifeStoryBundle.ts](../../src/ui/lifeStoryBundle.ts)).
- 신용 매수: `chapterTradeRules(calendar, age)`([orders.ts](../../src/engine/account/orders.ts))가 life-v3 판의 35~55세에만 신용을 연다. 29세에는 탭이 없고, 67세에는 탭이 막히고 「은퇴 뒤에는 신용으로 살 수 없어요.」가 뜬다. 주문 화면은 기존 [StockDetail.tsx](../../src/ui/StockDetail.tsx)의 신용 탭을 그대로 쓰고 위험 한 줄만 「연 8% 이자 · 지금보다 N% 내리면 내일 아침 강제 매도돼요.」로 바꿨다. 하락률은 담보 비율 식에 맞춰 남는 현금을 넣어 계산한다(대본 8절도 고쳤다). 장 마지막 날 결산에는 「장을 마치며 신용 N원을 갚았어요.」(`MorningSummary`, [ChapterInterlude.tsx](../../src/ui/ChapterInterlude.tsx)).
- 서버는 `LifeInput` buy의 `pay: 'credit'`만 받는다. 재생에서 실제로 빌렸는지(`trade.loan`)와 입력이 다르면 거절한다. life-v1·v2와 29·67세는 신용 입력을 거절한다(`server/src/verifiedLife.ts`, [verifiedLifeCredit.test.ts](../../server/test/verifiedLifeCredit.test.ts)).
- 옷 길(대본 5절, 메인 결정): 내놓을 옷이 있으면 T0의 버튼은 「동기에게 말한다/전화한다 · 혼자 해 본다」, 없으면 예전 두 버튼이다. 「혼자 해 본다」 → T0b(같은 날 19:00, 퇴근해 집에 온 저녁. 08:00은 회사라 「방을 둘러본다」와 맞지 않았다) 「옷을 내놓는다 · 새벽 일을 구한다」 → C1(첫날 21:00, 늦게 올리면 바로) → C2(다음 거래일 19:00, 장소 「역 앞」 거리 배경, F2 그림) → C3 → C4(다시 산 날 21:00, D4와 같은 시작).
  - 고르는 옷: 상점 윗옷(`slot: 'outfit'`) 가운데 첫날 계절에 입는 옷의 최고가, 같으면 나중에 산 것(`threeDaysOutfit`, [threeDays.ts(엔진)](../../src/engine/threeDays.ts)). 계절표는 상점 데이터 `seasons`([wardrobeShop.ts](../../src/data/wardrobeShop.ts)): 안에 입는 옷(맨투맨·니트·조끼)은 봄·가을·겨울, 얇은 겉옷(코치·트렌치·바람막이)은 봄·가을, 숏코트는 가을·겨울. 여름은 없다. 값은 반값을 천 원 아래 버림(`wardrobeResaleValue`). 문맥 `@three-days:clothes`·`@three-days:outfit-owned`는 버튼 `when`에만 쓴다(카드 `when`에 쓰면 dailyStop·주말·자동 기록이 옷장을 봐야 한다).
  - 저장: 올릴 때 `account.outfitSale {item, value, day}`(선택 필드, 저장 형식 버전 불변). 판 날(`sell`)에 옷장에서 빼고 입은 윗옷이면 기본 옷(`puffer`)으로, 되사면(`buyback`) 돌려놓는다(`outfitWardrobeAfter`, 엔진 [lifeStoryBundle.ts](../../src/engine/lifeStoryBundle.ts)). 장부에는 `kind: 'card'`, `card: 'three-days-outfit'`, `wardrobeItem`, note 「{옷} 판매」·「{옷} 되사기」 한 줄씩. 판 뒤 같은 옷을 상점에서 산 판은 `buyback`이 숨는다. 돈이 모자라면 「되살 돈이 부족해요.」.
  - 검증: `validOutfitSale`·`validWardrobeHistory`([chapterProgress.ts](../../src/engine/chapterProgress.ts))가 장부 순서대로 판매·되사기·상점 구매를 옷장과 맞춘다. 브라우저 쓰기는 `chapterStore.allowedWrite`의 bundle 옷장 변경 검사(`outfitTrade`). 서버 재생은 `verifiedLife.ts`가 같은 `outfitWardrobeAfter`를 쓰고, 다음 장으로 옷장을 넘기며 `outfitSale`은 넘기지 않는다(그래서 장이 끝난 뒤 C4는 없다). `trimHistory`는 `wardrobeItem` 줄을 남긴다([settlement.ts](../../src/engine/account/settlement.ts)).
  - 대본과 다르게 정한 것(대본을 고쳤다): C2 「소매」 → 「옷감」(소매 없는 조끼), C4 결과 「주머니」 → 「종이 가방」, C1의 「22:30 뒤 놓침」 없음. 동가 규칙은 상점에 값이 같은 윗옷이 없어 데이터로는 나오지 않는다.
- 대본과 다르게 정한 것(대본을 고쳤다): D1은 T0에 늦게 답하면 30분 뒤가 아니라 바로 뜨고, 「22:30 뒤 놓침」은 없다. D4는 「셋째 날부터 처음 산 날」, W4는 「넷째 날부터 처음 산 날의 다음 거래일」이다.
- 인증방 초대(이야기 4)는 초대 날에 사흘이 진행 중이면 열리지 않는다([아래](#일곱-편을-한-판에-사흘인증방생활-카드-간격)). 시장 쪽 `proofRoomEvents.ts`와 지문은 건드리지 않았다.
- 「빚은 그대로 남았고」(`@three-days:kept`)는 생애 첫 파산에만 사흘이 열려 거의 나오지 않는다.

### 일곱 편을 한 판에 (사흘·인증방·생활 카드 간격)

- `codex/v2.1` 9322616(이야기 4 인증방)을 병합했다(`4a9da7a`). 충돌은 `stories/index.ts`, 엔진 `lifeStoryBundle.ts`, 엔진 `lunchBet.ts` 셋이었다.
- 초대 날(05-18)에 사흘이 진행 중인 판에는 인증방 초대가 열리지 않는다(`THREE_DAYS_ACTIVE`, `inviteDuringThreeDays`, [proofRoomStory.ts](../../src/engine/proofRoomStory.ts)). 그 판은 05-18~05-29에 점심 내기를 쉬지 않는다.
- 점심 내기는 사흘 뒤 「다시 산 날」 카드가 열리는 날에도 쉰다(`threeDaysRebuyCardOn`, [threeDays.ts](../../src/engine/threeDays.ts)). 매수로 정해지는 날이라 계좌로 본다. 동기 길 D4(`rebuy: 0`, 같은 날 19:00)는 12:10 점심 내기가 열린 뒤에 처음 산 판이면 그날 둘 다 열린다. 이미 열린 점심 내기는 닫지 않는다.
- 일곱 편을 함께 보는 시험은 [storyDays.test.ts](../../src/engine/storyDays.test.ts)다. 이야기 첫 카드는 하루 한 편이고, 점심 내기는 다른 이야기 카드 날·월급날·반대매매 날과 인증방 초대가 뜬 판의 05-18~05-29에 쉰다.
  - 45세 12-05 겹침은 풀었다(메인 승인 권장안). 「돌아온 사람」이 한 주 밀려 마지막 카페(again-45)가 12-05가 된 판에서만 통장의 아버지 전화(`passbook-father-call`)가 다음 거래일 12-08(월) 20:10으로 간다(`STORY_YIELDS`, `lifeStoryBundle.ts` `yieldedTiming`). 본문·결과·놓침·67세 문장에 요일이 없고, 12-02 상자와 겹치는 밀린 카드는 없다. 사흘 때문에 날을 옮긴 카드가 열리는 날에는 점심 내기도 쉰다(`deferredStoryDays`, 예전에는 달력 일정만 봐서 밀린 응모·희망퇴직·돌아온 사람 카드와 점심 내기가 같은 날 열리던 판이 있었다). `KNOWN_CLASHES`는 없앴다. 비·맑음 날짜에는 영향이 없다(12-08은 어느 목록에도 없고 맑은 날 조건은 35세 R5c뿐).
- 밀린 날의 비: 시드 셋 × 35·45세 × 모든 파산일에서 「돌아온 사람」이 밀리는 폭은 늘 7일이었다. 그래서 `RETURNED_RAIN_DATES`([returned.ts](../../src/data/stories/returned.ts))에 한 주 뒤 같은 요일(2032-11-19, 2032-11-22, 2042-11-21)을 더했다. life-v3만 쓰는 값이라 v1·v2·v3 지문은 그대로다. 더한 날에 열릴 수 있는 카드는 「돌아온 사람」과 「사흘」 카드뿐이고, 맑은 날씨를 전제한 문장이 없다(밀리지 않은 판의 11-22 경비실 카드도 우산 이야기다). 모두 평일이라 주말 산책과 겹치지 않는다. 시험: storyDays.test.ts 「사흘을 여러 판에서 본다」가 대본의 비 날짜에 열리던 카드가 밀린 날에도 비 날짜에 열리는지 본다.
- 맑은 날: R5c 「열하루 만의 답」(35세 11-26 금 저녁, 공원 입구)은 맑은 밤 장면이라 life-v3에서 그날과 한 주 밀린 12-03을 맑음으로 둔다(`RETURNED_CLEAR_DATES` → `STORY_CLEAR_DATES`, `WeatherBook.on`). 비 날짜와 겹치지 않는다. 두 날에 열리는 고정 날짜 카드는 R5c뿐이고, 날씨 조건 카드는 모두 비·눈을 요구해 그날은 뜨지 않는다. 시험: lifeStoryV3.test.ts 「비로 정해 둔 날과 맑음으로 정해 둔 날은 겹치지 않는다」와 날씨 시험, storyDays.test.ts 사흘 판의 R5c 날짜.
- 생활 카드와 이야기 카드의 간격(life-v3만): 무작위 생활 카드는 이야기 카드(연애·직장·점심 내기 포함)가 열리는 시각의 앞뒤 60분에 뜨지 않는다. 규칙 값은 `CHAPTER_LIFE_CARD_MINUTES`([money.ts](../../src/data/money.ts)), 시각은 그날 정해 둔 시각과 「어떤 이야기 카드가 열린 지 60분 뒤」 가운데 비어 있는 첫 시각이다(`chapterLifeMinutes`, `lifeMinuteClear`, [chapterEvents.ts](../../src/engine/chapterEvents.ts)). 자리가 없으면 그날은 쉰다.
  - 후보 시각마다 sync 단계를 두고 그 시각의 계좌로 비어 있는지 본다(`scheduledCardSteps`, [lifeCards.ts](../../src/engine/account/lifeCards.ts)). 그래서 클라이언트(매 틱)와 서버(입력 시각)가 같은 시각에 띄운다.
  - 달력만으로 그날 자리가 없는 날은 묶음(블록)의 다른 날에 띄운다(`storyFillsDay`).
  - 생활 카드는 판의 기록을 받지 않아서, 기록에 따라 갈리는 카드(인증방 초대, 소개팅·직장 첫 창, 55세 인수인계 17:00)는 열리든 안 열리든 피한다(상위 집합). 직장 이야기의 결과·연락 창, 주주 기사, 취업 결과는 세지 않았다.
  - 그 시각에 뽑을 카드가 없으면 그날 뒤 후보 시각에 다시 뽑는다. life-v1·v2는 예전 단일 시각 그대로다(`lifeCardsLegacy.test.ts`). `scheduledCardStep`은 `balance-audit.ts`가 쓰므로 남겼다.
- 인증방 초대가 뜬 판의 05-18~05-29에는 「동료가 종목을 찍어 줬다」(`tip`)를 뽑지 않는다(`PROOF_ROOM_QUIET_CARDS`, [proofRoom.ts(데이터)](../../src/data/stories/proofRoom.ts), `lifeCardsV3Draw.ts`). 소재가 가까운 `meetup`(친구들 주식 모임), `wrong-chat`(팀 단체방에 잘못 보냄)은 남겼다(메인 판단 대기).
- 검사판에서 20:31에 생활 카드가 인증방 카드 뒤에 보인 일은, 13:15에 뜬 카드를 `jump`로 건너뛴 화면이 늦게 보여 준 것이다. 실제 플레이에서는 13:15이고, 이 규칙으로 12:20 초대와 떨어진다.
- 시험: [lifeCardStoryGap.test.ts](../../src/engine/account/lifeCardStoryGap.test.ts)(시드 여섯 × 다섯 나이 간격, 나눠 부른 sync, 인증방 기간의 `tip`), 서버 재생 [verifiedLifeCardGap.test.ts](../../server/test/verifiedLifeCardGap.test.ts)(29세, 5분마다 sync하고 카드가 뜨자마자 고름, 13:10으로 옮긴 카드 둘).

### 다음 날에 열리는 카드

- 여러 날 열리는 카드가 다음 거래일에 처음 열리면 화면에만 다른 제목·본문·그림·장소를 쓴다(`nextDay`, [lifeStoryBundle.ts(데이터)](../../src/data/lifeStoryBundle.ts), 변형도 가질 수 있다). 판단은 `at.day > from.day || at.minute >= 24 * 60`이다. 자정을 넘기면 거래일은 같아도 시계의 날짜가 바뀌므로, 첫날 밤에 열어 둔 채 자정을 넘긴 카드도 다음 날 판으로 바뀐다(「마감은 내일 여섯 시다」가 03-20 00:30에 남지 않게). 선택지·결과 문장·놓침·저장·서버 재생은 그대로다. 카드 키(`id:from.day`)가 같아 새로고침 뒤에도 그날의 판을 다시 계산한다.
- 시각으로 글을 고르는 기존 부품이 없어 이 필드를 더했다. 화면 부품은 그대로다.
- 전수 점검(일곱 편, 2026-12-25). 열릴 수 있는 가장 이른 시각과 가장 늦은 시각(다음 날 포함)에 제목·본문·그림·장소를 대 봤다. 하루짜리 카드는 열리는 시각 뒤로 같은 날만 열려 「오늘·지금·저녁·밤」이 맞는다. 아래는 여러 날 열리는 카드다.

| 카드 | 창 | 다음 날에 틀리던 것 | 처리 |
|---|---|---|---|
| `returned-contact` 지안의 메시지 | 11-08 22:10 ~ 다음 날 20:30 | 그림이 밤 창 | `nextDay.art: messages` |
| `returned-contact-45` 그 사람의 메시지 | 11-10 22:10 ~ 다음 날 23:00 | 같다 | 같다 |
| `returned-left`·`-45` 경비실의 우산 | 18:40 ~ 4일 뒤 20:00 | 아침에 경비실 그림과 「경비실에 맡겨져 있다」 | `nextDay`: 경비실 메시지 글, `messages` |
| `returned-settle` | 18:40 ~ 4일 뒤 20:00 | 같다 | 같다 |
| `passbook-open` 통장 | 10-13 19:10 ~ 다음 날 23:00 | 본가 상자를 연 그 밤의 글 | `nextDay`: 「상자 맨 위에 둔 그 통장이 자꾸 떠오른다」, `messages` |
| `draw-35-buy`·`draw-45-buy` 오후 세 시의 알림 | 15:00 ~ 다음 날 23:00 | 「오후 세 시」, 「내일 23시까지」 | `nextDay`: 「다시 온 알림」, 「오늘 23시까지」 |
| `retire-offer-decide` 마감 전날 밤 | 03-19 21:00 ~ 다음 날 18:00 | 「전날 밤」, 「마감은 내일 여섯 시다」, 밤 그림 | `nextDay`: 「마감 날」, 「마감은 오늘 여섯 시다.」, `messages` |
| `proof-room-stay` 이틀째 오른 종목 | 05-20 19:00 ~ 다음 날 23:00 | 「이틀째」 | `nextDay`: 「그제부터 오른 종목」, 「그제부터 계속 오른다」(평범한 방 변형 포함) |
| `returned-second`·`-45` 두 번째 메시지 | 19:40 ~ 다음 날 23:00 | 없음(메시지, 「금요일 저녁」은 약속 날) | 그대로 |
| `returned-wedding-invite`·`-55` | 18:00 ~ 4일 뒤 20:00 | 없음(문자·봉투). 다시 온 판 본문은 「지안의 메시지다」로 바꿔 아침에도 읽히게 했다 | 본문만 |
| `passbook-story` 아버지의 대답 | 통장 카드에 이어 | 없음(전화) | 그대로 |
| `passbook-drawer`(67세) | 14:30 ~ 4일 뒤 20:00 | 없음(집 서랍, 은퇴 뒤) | 그대로 |
| `draw-*-entry` 가게 앞의 긴 줄 | 13:10 ~ 2일 뒤 23:00 | 줄 선 가게 그림이 아침·밤에도 | 그대로(J3 새 그림 대상, 6-art-briefs.md) |
| `draw-*-resale` 벌써 올라온 매물 | 21:00 ~ 다음 날 23:00 | 없음(「벌써」는 발표 뒤라는 뜻) | 그대로 |
| `draw-*-use` 문 앞의 상자 | 19:00 ~ 4일 뒤 20:00 | 없음(배송 알림으로 읽힌다) | 그대로 |
| `retire-offer-later`(67세) | 14:20 ~ 4일 뒤 20:00 | 없음(우편) | 그대로 |
| `proof-room-victims` 쪽지 | 19:00 ~ 4일 뒤 23:00 | 없음(쪽지, 「점심은국밥」은 별명) | 그대로 |

- 시험: 이야기마다 다음 날 처음 여는 경로를 단위 시험으로 둔다. 자정 경계(23:59와 00:30·01:00)는 earlyRetirement·limitedDrawStory가 본다(earlyRetirement·limitedDrawStory·passbookStory·proofRoomStory·returnedStory·lifeStoryV3). 브라우저는 `early-retirement-play.mjs morning`(03-19 밤을 건너 03-20 07:36에 처음 연다).
- 고정 날씨: 다음 날 판을 쓰는 날 가운데 비 날짜(`STORY_RAIN_DATES`)에 걸리는 것은 「돌아온 사람」 11-15·11-22(경비실·정리)이고, 글에 날씨 말이 없다.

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
- `91ef20b` 검수 지적 수정: 검사 저장의 67세를 은퇴로 두고(`passbook-story-play.mjs`), 서랍 카드에서 HUD 장소가 「집」인지 단언한다.
- 이야기 2 「다시 일어서는 사흘」: 동기 길·새벽 일 길, 새벽 일당, 다른 이야기 미루기, 점심 내기 막기, 35~55세 신용 매수와 서버 검증, 35세 신용 알림, 브라우저 검사 [tests/three-days-play.mjs](../../tests/three-days-play.mjs)
- `codex/v2.1` 3fabb23(이야기 7 희망퇴직) 병합과 사흘 연결. 새벽 카드 장소, W1 「네…」, 67세 아침 바로 앞의 집 정리·쉬는 판 컷을 노을 지는 창가(`windowSeat`)와 「저녁이면 창가에 앉아 불이 켜지는 집들을 보았다.」로(`homeBeforeArrival`, [chapterInterludeStory.ts](../../src/ui/chapterInterludeStory.ts)).
- 일곱 편 통합(`4a9da7a` 인증방 병합과 그 위 커밋): 사흘 중 초대 막기, 다시 산 날 점심 내기 쉼, 일곱 편 날짜 시험, 생활 카드와 이야기 카드 60분 간격, 인증방 기간 `tip` 빼기(위 「일곱 편을 한 판에」).
- 이야기 2 옷 길(위 「옷 길」): 계절표·고르기·저장·검증·서버 재생·F2 그림, 브라우저 `outfit`·`outfit-smile`·`outfit-missed`.
- 45세 12-05 겹침 해소 `98eae3d`(위 「일곱 편을 한 판에」).
- 그림 검수 지적 수정: 「지안의 메시지」「그 사람의 메시지」 제목과 첫머리, 「비 오는 공원 입구」 세 본문, 골목·식당·카페·고깃집 거리 배경, 일곱 편 다음 날 판(`nextDay`, 위 「다음 날에 열리는 카드」), 사흘 옷 길 브라우저 `outfit-broke`와 되산 옷 다시 입기.
- 시험 보강: 새벽 길 W2 뒤·W4 뒤와 동기 길 D4 뒤 저장 다시 읽기([threeDaysStory.test.ts](../../src/ui/threeDaysStory.test.ts)), 놓친 판·평소대로 판의 뒤 카드 없음(같은 파일), 담보 부족 20:00 예고 → 다음 거래일 08:00 반대매매 알림([pushPlan.test.ts](../../src/ui/pushPlan.test.ts)), 오른 값 매도의 빌린 돈·이자 정산([credit.test.ts](../../src/engine/credit.test.ts)).
- 3회차 재주행 수정(`out/handover/story-fixes-3.md` 1~22, 이슈 #321). 새 판(life-v3)만 바꾸고 예전 판의 글·추첨·저장·서버 재생은 그대로다.
  - 1·3·9: 파산 뒤 「두 달」 다리 카드는 마지막 파산 뒤 완납부터 세어 한 달 치 현금이 있는 첫 저녁(바쁜 날·사흘 제외)에 연다. 그런 날이 없으면 닫는다([bridgeStory.ts](../../src/engine/bridgeStory.ts)).
  - 2·6: 완료 기록 `newStory`와 결말 문장 둘, 정리 화면의 「밀린 돈」「정리 뒤 남는 빚」([RecoveryBudget.tsx](../../src/ui/RecoveryBudget.tsx)).
  - 7·12·13·16: 소개팅 마무리·재회 글(`BLIND_DATE_CLOSING_V3`, `BLIND_DATE_REUNION_V3`, `blindDateReconnectKey`).
  - 8·10·22: 그날 회사에 다니는 판 표시 `@work-story`([lifeStoryBundle.ts](../../src/engine/lifeStoryBundle.ts)). 퇴근길 골목, 반차 병원, 55세 「창가의 자리」 새 글([copyFixes.ts](../../src/data/stories/copyFixes.ts)).
  - 11: 점심 내기 말은 `mood`가 없는 판만 세어 다섯 줄을 돌려 쓴다([lunchBet.ts](../../src/engine/lunchBet.ts)).
  - 14: 저녁 18:40 새 판 카드의 장소(경비실·우편함·골목, [returned.ts](../../src/data/stories/returned.ts)).
  - 17·21: 지안 첫 소개 글, 희망퇴직 「아직 말하지 못했다」.
  - 19: 같은 장 두 번째 회사의 면접 연락 글(`interviewTextV3Again`, `isRepeatInterviewContact`).
  - 4·5·18: 생활 카드 글과 선택지(저장된 기록 글에는 옛 문구가 남는다. 표시용이라 그대로 둔다).
  - 20: 연인이 지안·해원이고 소개팅 상대와는 사귀거나 헤어지지 않은 새 판은 45세 「4월」을 열지 않고 「앞으로 지낼 집」은 따로 지내는 답만 둔다. 55세 퇴직 연락·산책은 열지 않고, 67세 마무리는 혼자 답하는 길만 남긴다. 그 카드에 이미 답한 저장은 예전 규칙대로 이어진다. 화면과 서버 재생이 같은 `blindDateWindows`를 쓴다([blindDateWindows.test.ts](../../src/engine/blindDateWindows.test.ts)). 화면에 열려 있던 채 답하지 않은 카드는 기록이 없어 새 빌드에서 사라질 수 있다.
  - 15: 만나는 사람이 있는 판의 생활 카드 넷(`partner-blue-number` 35·45세, `partner-toothbrush` 45·55세, `partner-one-glasses` 55·67세, `partner-bench` 67세, [lifeCardsV3.ts](../../src/data/lifeCardsV3.ts)). 장마다 한 번, `partner: 'dating'`이라 교제하지 않는 판에는 뜨지 않는다. 장은 다음 해 1월 중순에 끝나고 장 안의 헤어짐은 가장 이른 것이 45세 4월이라, 35·45세가 걸린 두 장은 `months: [2, 3]`(그 장 첫해뿐)으로 헤어진 뒤에는 뜨지 않게 했다. 시각 창은 저녁·가게·저녁·낮([lifeCardTimes.ts](../../src/data/lifeCardTimes.ts)), 결과 장소는 식당·마트·식당·공원([resultPlaces.ts](../../src/data/resultPlaces.ts)). 그림은 기존 아이콘만 쓴다. 검사는 [lifeCardsV3.test.ts](../../src/engine/account/lifeCardsV3.test.ts)의 「만나는 사람이 있는 판의 카드」(교제·비교제, 2~3월과 첫해, 벤치 날씨·낮, 현금 0·음수와 무직에서도 선택 가능).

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
- `node tests/three-days-play.mjs [call|dawn|credit|retired|repaid|outfit|outfit-smile|outfit-missed|outfit-broke]`
  - `call`: 29세 파산 저장 → 빈 계좌의 아침 → 동기의 대답 → 고깃집(입사 첫날 안 먹은 판 본문) → 새로고침 → 셋째 날 점심 동기의 부탁. `dawn`: 새벽 일 → 새벽 카드 셋, 일당 70,000원 세 번. `credit`: 35세 신용 알림 → 신용 탭 최대 → 위험 한 줄 → 매수 → 장부의 빌린 돈. `retired`: 67세 신용 탭 막힘과 문구, HUD 「집」. `repaid`: 지난 장 마감에 신용을 갚은 45세 아침 결산의 상환 한 줄.
  - `outfit`: 35세 겨울 판, 세이지 맨투맨을 입은 채 파산 → 「혼자 해 본다」 → T0b 19:00 → 옷을 내놓는다 → C1 → C2 역 앞(F2 그림, 거리 배경) → 사실대로 → 옷장에서 빠지고 기본 옷 → 새로고침 → C3 → 재기 상환 뒤 1주 매수 → C4 되산다(−12,000원) → 옷장 복원 → 새로고침 → 내 정보의 옷장에서 세이지를 다시 입고 새로고침해도 입은 채다. `outfit-broke`: 같은 판에서 재기 뒤 가진 현금을 모두 주식에 넣어 12,000원보다 적게 남기면 C4에 「되살 돈이 부족해요.」가 보이고 「되산다」가 막힌다 → 「그 사람에게 둔다」, 옷장에 세이지가 없다. `outfit-smile`: C2에서 웃어넘김 → C4 「회사에서 근무복을 주네요」 → 둔다. `outfit-missed`: C2를 놓쳐 `:missed`, 옷이 남고 장부 줄과 뒤 카드가 없다.
  - 캡처는 `out/three-days-ui/<폭>/`. 테스트는 [threeDaysStory.test.ts](../../src/ui/threeDaysStory.test.ts)(화면·서버 재생·돌아오는 장면·변형), [threeDays.test.ts](../../src/engine/threeDays.test.ts)(미루기), [verifiedLifeCredit.test.ts](../../server/test/verifiedLifeCredit.test.ts)(서버 신용).
  - 검사판과 서버 재생은 일반 생활 카드 일정이 달라 금액이 다르다. 재기 사건은 종류와 날짜만, 새벽 판은 일당 흐름만 비교한다.
- `node tests/lunch-bet-play.mjs [join|pass|cut]`
  - `join`: 29세 첫 회(01-22). 제안 → 고르기 → 14:00 순위 → 20:00 결과, 커피값 흐름. `pass`: 35세 첫 회에서 빠지면 결과 카드가 없다. `cut`: 29세 장 끝에 세 번 한 기록을 심고 나이 전환 컷과 일대기 한 줄을 본다.
  - 캡처는 `out/lunch-bet-ui/<폭>/`. 점심 전에 11:50으로 한 번 가서 사무실 그림을 다 그린 뒤 12:14로 간다(바로 뛰면 카드 뒤가 빈 화면으로 찍힌다).

## 다음에 할 일

- 이미지 할 일(Codex): 대본 11절의 새 그림. 비 오는 카드 그림(정류장 벤치)이 「비 오는 공원 입구」 카드에도 쓰인다. 카페 찻자리 변형 셋은 `messages` 대신 `blind-date-meet`(카페 탁자)가 맞을 수 있다(메인 판단 대기).
- 알려 둔 일: 「아」의 컷(20)은 6월의 정리 컷과 짝으로 나와 두 컷 모두 메시지 그림이다. 짝 컷은 바꾸지 않기로 했다.
- 식당·카페·골목·고깃집 카드의 뒤 배경은 밤 퇴근길 거리다(낮 거리 장면이 없다). 새벽 일 카드(07:00, 「물류센터」, 앞 커밋에서 `street`)도 같은 밤거리라 아침 시각과 어긋난다(낮·새벽 거리 그림은 이미지 할 일, 메인 판단 대기). 기본 아침 그림은 맑은 아침 한 장이라 비 오는 아침은 창 유리의 빗줄기와 흐린 빛으로만 보인다. 겨울 비 아침 규칙은 없다.
- 점심 내기 그림(대본 7절)은 이미지 할 일이다. 지금은 `gukbapTalk.jpg`와 컷 `coworker`.
- 미구현: 20시 뒤에 뜨는 카드에는 자기 전 경고가 없다.
- 옷 길에서 남은 것: F2 그림의 나무 잎(한겨울과 조금 어긋남)과 바닥 반사(젖은 바닥으로 읽힘)는 다음 원화 수정 후보(이미지 할 일). 돈 부족 되사기(`outfit-broke`)와 되산 옷 다시 입기(`outfit` 끝)는 브라우저 검사로 남겼다. `outfit-missed` 뒤 23시 침대 장면의 창이 노을빛으로 보이는 것은 원래 장면 동작이라 범위 밖이다.
- 순서: 엔딩 `afterCareer`는 `careerOutcome` 뒤에 밀리고, 「카」 해원 판의 20 컷은 기존 컷에 밀린다.
- 일곱 편이 모두 들어왔다. 45세 12-05 겹침은 아버지 전화를 12-08로 미는 것으로 풀었다. 밀린 날의 비는 한 주 뒤 날짜를 더해 풀었다. `meetup`·`wrong-chat`과 19:00 동기 카드는 그대로 둔다(메인 결정). 희망퇴직 05-01 카드와 산책은 사흘 중에도 옮기지 않는 것으로 대본을 구현에 맞췄다(7-early-retirement.md 「겹침과 예외」). 인증방 P6의 줄임표는 「“그 방 얘기는 하지 마…”」로 W1 「네…」와 같게 맞췄다(코드·대본 둘). tidy 문장(55세 lease-retirement, 18:30쯤 끝남)의 「아침」은 은퇴 뒤의 아침을 떠올리는 말이라 시각과 어긋나지 않아 그대로 둔다. 이야기 2의 돌아오는 장면(D4·W4)과 컷·엔딩은 단위 테스트로만 봤다. 이야기 5의 67세 엔딩 문장은 단위 테스트로만 봤다(실제 빌드에서 마지막 화면까지 가는 브라우저 검사가 없다).

## 검수 상태

자동 검사와 390·320폭 브라우저 경로(돌아온 사람 셋, 점심 내기 셋)는 통과했다. 아버지의 통장 셋(sell·decline·drawer), 한정판 추첨 넷(win·lose·short·watch), 사흘 다섯(call·dawn·credit·retired·repaid)도 390·320폭에서, 옷 길 셋(outfit·outfit-smile·outfit-missed)은 390폭(320은 outfit)에서 통과했다. 이야기 1·3·5는 독립 검수에서 조건부 통과(67세 HUD는 `91ef20b`로 고침). 이야기 2·6과 일곱 편 통합(인증방·생활 카드 간격)의 독립 검수는 아직이다.

### 검수 기록

- 2026-12-25, 기준 `origin/main 5c7b791`, 작업 HEAD `d602125`(codex/v2.1 병합) 위의 그림 검수 지적 수정
  - `npx tsc --noEmit` 통과. 전체 `npx vitest run` 123개 파일 1,526개 중 1,525개 통과, 실패 하나는 시간 초과(`lifeCardsV3` 중고 모니터, 부하 평균 30 안팎)이고 그 파일만 다시 돌려 22개 통과.
  - `npm run server:test` 14개 파일 131개와 흐름 124개 통과, 지문 「life-v1·life-v2·life-v3 지문이 모두 같다」, `npm run test:assets` 11개, `npm run build:chapters` 통과.
  - 브라우저 390: returned(break·hold·cafe·left), early-retirement morning, three-days(call·dawn·credit·retired·repaid PASS, 첫 실행의 outfit은 08:38에 카드가 아직 열리지 않은 화면에서 기다리다 실패 → outfit·outfit-smile·outfit-missed·outfit-broke만 다시 돌려 PASS), limited-draw(win·lose·short·watch), passbook(sell·decline·drawer), proof-room(scam-stay·scam-report·plain-stay·scam-dip·decline) PASS. 320: returned 넷, early-retirement morning, three-days outfit-broke·call PASS.
  - 처음 캡처에서 골목·카페 카드에 옛 장소 글과 어두운 막이 찍혔다. 장면이 바뀔 때의 약 1초 막이라 `checkPlace`가 장소 글을 기다린 뒤 찍게 했다(제품 동작은 맞다).
  - 캡처: `out/returned-story-ui/<폭>/break-returned-board.png`·`cafe-returned-cafe.png`·`break-returned-rain-ex.png`·`break-returned-contact.png`·`cafe-returned-contact-45.png`·`break-returned-confess.png`, `out/early-retirement-ui/<폭>/morning-retire-offer-decide-0320.png`, `out/three-days-ui/<폭>/call-three-days-call2-29.png`·`outfit-broke-three-days-clothes4-35.png`·`outfit-wear-again.png`.
- 2026-12-25, 기준 `origin/main 5c7b791`, 작업 HEAD `98eae3d`(12-05 겹침) 위의 옷 길
  - `npx tsc --noEmit`, 서버 typecheck 통과. 전체 `npx vitest run` 119개 파일 1,487개 통과. `npm run server:test` 14개 파일 131개와 흐름 124개 통과. 지문 「life-v1·life-v2·life-v3 지문이 모두 같다」. `npm run build:chapters`, `npm run test:assets` 11개 통과.
  - 브라우저 390: three-days(outfit·outfit-smile·outfit-missed·call·dawn·credit·retired·repaid), passbook(sell·decline·drawer), returned(break·hold·cafe) PASS. 320: three-days outfit PASS. 첫 실행에서 T0b가 08:00(HUD 「회사」)에 「방을 둘러본다」로 뜨고 C2 배경이 방 안이던 것을 캡처로 보고 19:00·「역 앞」 거리 배경으로 고쳤다.
  - 캡처: `out/three-days-ui/<폭>/outfit-*.png`, 대표 [handover-390.jpg](../../docs/screens/game-2.0/story-art/handover-390.jpg)·[handover-320.jpg](../../docs/screens/game-2.0/story-art/handover-320.jpg).
- 2026-12-25, 기준 `origin/main 5c7b791`, 일곱 편 통합(`4a9da7a` 인증방 병합과 그 위 통합 커밋)
  - `npx tsc --noEmit` 통과. 전체 `npx vitest run` 119개 파일 1,480개 중 1,479개 통과, 실패 하나는 알려진 흔들림 `chapterLifePlay` 「구매 저장 실패(conflict)」이고 그 파일만 다시 돌려 19개 통과.
  - `npm run server:test` 14개 파일 130개와 흐름 124개 통과, 지문 「life-v1·life-v2·life-v3 지문이 모두 같다」, `npm run build:chapters` 통과.
  - 브라우저 390: returned(break·hold·cafe), lunch-bet(join·pass·cut), passbook(sell·decline·drawer), limited-draw(win·lose·short·watch), three-days(call·dawn·credit·retired·repaid), early-retirement(exit·stay), proof-room(scam-stay·scam-report·plain-stay·scam-dip·decline) PASS. 320: returned break, lunch-bet join, passbook sell, limited-draw win, three-days dawn, early-retirement exit, proof-room scam-stay·plain-stay PASS.
  - 생활 카드 장수(시드 여섯 × 다섯 나이, `runLifeCards`): 변경 전 1,254장, 변경 뒤 1,257장. 나이별 차이는 ±3장 안. 인증방 기간의 `tip`은 변경 전 두 판(05-21, 05-22)에서 나왔고 변경 뒤에는 없다.
- 2026-12-25, 기준 `origin/main 5c7b791`, 작업 HEAD `2df08d4`(희망퇴직 병합) 위의 변경(새벽 카드 장소, W1 「네…」, 67세 앞 노을 창가, 시험 보강)
  - `npx tsc --noEmit` 통과. 전체 `npx vitest run`은 116개 파일 중 113개, 1,330개 중 1,325개 통과였고 실패 다섯은 모두 시간 초과(`chapterMarket` 67세 휴장 둘, `chapterLifePlay` 둘, `lifeCardsV3` 중고 모니터 하나, 부하 평균 30 안팎). 세 파일을 하나씩 다시 돌려 21·19·22개 모두 통과.
  - `npm run server:test` 13개 파일 129개 통과, 지문 「life-v1·life-v2·life-v3 지문이 모두 같다」, `npm run build:chapters` 통과
  - 브라우저: `three-days-play` 390·320 다섯 경로 PASS(첫 실행은 장소 「물류 센터」가 시계에서 「물류 센」으로 잘려 실패 → 「물류센터」로 고친 뒤 통과). `early-retirement-play` 390 exit·stay PASS, 320은 첫 실행에서 exit 경로 「5월 1일 07시 출근 없는 아침」을 기다리다 08:05로 넘어가 실패, 같은 파일 재실행은 exit·stay PASS. `limited-draw-play` 390·320 win·lose·short·watch PASS.
  - 캡처: `out/three-days-ui/<폭>/dawn-place.png`, `dawn-closed.png`, `dawn-three-days-dawn1-29.png`, `out/early-retirement-ui/<폭>/exit-55-67-cut2.png`(노을 창가와 새 문장)
