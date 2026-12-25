# 2.1 새 생활 카드

## 목표와 범위

생활 카드 19장이 한 인생(29~67세)에 약 380번 뜬다. 45세부터는 아는 글만 나온다. 나이가 들수록 처음 보는 소식과 그 나이의 생활을 만나게 새 카드를 쓴다.

- 1단계(브랜치 `codex/v2.1-life-cards`)는 **문구와 조건 설계**였다. 그림은 만들지 않았다.
- 2단계(브랜치 `codex/v2.1-life-cards-wire`, 시작 `bcf9567`)에서 **새로 시작한 `life-v3` 판에만** 게임에 연결했다. life-v1·life-v2와 진행 중인 저장은 그대로다. 정책 기준은 `origin/main 5c7b791`.
- 설계표: [life-cards-v3.md](../../docs/game-2.0/revamp/life-cards-v3.md) · 데이터: [lifeCardsV3.ts](../../src/data/lifeCardsV3.ts)

## 확정된 결정

- 새 카드는 `LIFE_CARDS_V3`에 따로 둔다. 기존 [lifeCards.ts](../../src/data/lifeCards.ts)의 글과 조건은 고치지 않는다. 기존 카드의 새 나이 범위와 간격은 `LEGACY_CARD_RANGES`에 제안으로만 적는다.
- 선택지는 두 개까지, 새 버튼·새 지표·새 화면은 없다.
- 결혼, 자녀, 형제, 전세·자가, 연금은 저장에 없어 글에서 전제하지 않는다. 아이는 친구의 아이로만 나온다.
- 부모는 이야기 대본의 나이별 사실을 따른다. 55세와 67세에는 부모가 나오는 새 카드가 없다.
- 이야기 일곱 편의 소재(점심 내기, 바닥에서 사흘, 다시 만난 사람, 수익 인증방, 통장, 한정판 응모, 희망퇴직)와 명절 소재는 쓰지 않는다.
- 도박과 배당을 권하는 카드, 음주 선택지, 노출과 성적 묘사, 상대가 있는 사람의 불륜은 없다.
- 한 해에 같은 카드는 많아야 두 번 뜬다. 93장 가운데 84장은 평생 한 번 또는 나이마다 한 번이다.
- 메인이 93장을 읽고 글을 그대로 받았다. 아래 넷도 메인이 정했다.
  - 카드 칸은 새로 시작하는 판에서 5거래일 묶음마다 한 장이다(한 나이에 약 49칸). 67세 카드는 더 쓰지 않는다.
  - 새 카드는 지금 도트 그림(`pic`)으로 나온다. 그림은 나중에 다른 곳에서 만든다. 설계표의 그림 표는 메인이 [이미지 할 일](../../docs/game-2.0/revamp/5-art-todo.md)로 옮긴다.
  - 기존 19장의 나이 범위와 간격 제안(`LEGACY_CARD_RANGES`)은 새로 시작하는 판에만 적용한다.
  - `molar-again`은 그대로 둔다. 때우는 쪽을 직접 고른 판에만 나오고 앞에서 "일단"이라고 예고한다.
- 같은 나이 안에서 이어지는 카드의 창은 글에 적힌 기간에 맞춘다. 거래일 21일을 한 달로 본다.

### 연결할 때 정한 것 (메인 결정)

- 새 판(`isNewStoryMarket`)만 5거래일 묶음마다 카드 한 장이고 `LEGACY_CARD_RANGES`를 쓴다. 기존 판의 추첨·날짜·순서는 바뀌지 않는다. `LIFE_CARDS`는 고치지 않았다.
- `once:'life'`는 본 카드를 나이를 넘어 남기고, 놓친 카드도 본 것으로 친다. `span:'later'`는 직접 고른 선택만 남긴다.
- 앞 카드는 그 나이에 남은 거래일이 `minDays + 20` 이상일 때만 뽑는다. 창이 열린 뒤 카드는 창 안의 카드 날을 먼저 잡고 꼭 띄운다. 겹치면 창이 먼저 끝나는 쪽부터.
- `car:'before'`는 앞선 나이에 산 차만. `partner:'dating'`은 [`datingNow`](../../src/engine/datingNow.ts) 하나로 판정한다. `tenure:'sinceChapterStart'`는 이 나이에 새로 들어간 직장이면 뜨지 않는다.
- 한 나이에 같은 카드는 세 번까지(`MAX_SHOWS_PER_AGE`).
- `art`가 있는 24장은 `art.scene` 수채화와 `alt`로, 나머지는 `pic` 도트로 나온다. 나중에 `src/assets/events/cards/<id>.webp`를 넣으면 그 그림이 먼저 쓰인다. 카드 화면의 마크업·CSS는 그대로다.
- `molar-again`은 그대로. `holidays.ts`는 고치지 않아 `festival`은 29세에만 뜬다. 카드 글은 고치지 않았다.
- 이야기 카드와 생활 카드가 같은 날이면 지금처럼 이야기 카드가 먼저다.
- 서버 재생도 같은 규칙을 쓰고 나이를 넘는 기록을 스스로 계산한다.

## 완료한 작업

### 2단계 · 게임에 연결 (`codex/v2.1-life-cards-wire`)

| 커밋 | 내용 |
|---|---|
| `b9d21e4` | 추첨 규칙. [`lifeCardsV3Draw.ts`](../../src/engine/account/lifeCardsV3Draw.ts)(후보·나이·한 번·차·연애·근속·뒤 카드 창), [`lifeCardLog.ts`](../../src/engine/account/lifeCardLog.ts)(`a.lifeCardLog`: 이 나이의 카드 `here`, 나이를 넘는 `seen`·`picked`·`carAge`·`partner`), [`chapterEvents.ts`](../../src/engine/chapterEvents.ts)의 `LifeDayPlan`(새 판은 묶음당 한 장, 뒤 카드 창 안의 날을 먼저 잡는다), [`lifeCardCatalog.ts`](../../src/data/lifeCardCatalog.ts)(`lifeCardById`), [`datingNow.ts`](../../src/engine/datingNow.ts), 저장 검증. 기존 판 고정값 시험 [`lifeCardsLegacy.test.ts`](../../src/engine/account/lifeCardsLegacy.test.ts)는 연결 전 커밋에서 뽑은 카드 순서와 비교한다 |
| `d3b5327` | 나이를 넘는 기록. [`chapterPlay.ts`](../../src/ui/chapterPlay.ts)가 입력마다 연애 상태를, 다음 나이로 넘어갈 때 기록을 잇는다. [`verifiedLife.ts`](../../server/src/verifiedLife.ts)도 같은 자리에서 같은 함수를 부른다. [`verifiedLifeCards.test.ts`](../../server/test/verifiedLifeCards.test.ts)는 다섯 나이를 이어 서버와 클라이언트의 카드가 같은지 본다 |
| `33fb9d9` | 화면과 기록 조회. 카드 이름표로 찾는 곳(`popups.ts`, `characterDay.ts`, `back.ts`, `game.ts`, `Settle.tsx`, `employment.ts`, 도구 둘)을 `lifeCardById`로 바꿨다. [`lifeCardArt.ts`](../../src/ui/lifeCardArt.ts)가 카드 그림을 고른다. [`content.test.ts`](../../src/data/content.test.ts)에 새 카드 검사(그림 또는 그릴 그림, 수채화 파일과 대체 글, 이름표 겹침, 글 폭·카드 꼴을 두 목록에)를 더했다. 브라우저 검사 [`tests/life-cards-v3-check.mjs`](../../tests/life-cards-v3-check.mjs) |
| 이 커밋 | 측정 스크립트 [`measure/life-cards.ts`](../../docs/game-2.0/revamp/measure/life-cards.ts)(실행기 [`lifeCardRun.ts`](../../src/tools/lifeCardRun.ts)), 문서 정리 |

### 1단계 · 문구와 조건 설계

- 새 카드 93장. 그 나이에 처음 나오는 카드는 29세 18장, 35세 17장, 45세 19장, 55세 16장, 67세 17장, 모든 나이 6장이다.
- 색은 따뜻한 것 29장, 웃긴 것 27장, 돈 19장, 설레거나 민망한 것 18장.
- 이어지는 카드 스무 줄(앞 카드 21장, 뒤 카드 34장). 10장은 선택마다 다른 뒤가 온다. 흰머리(35→45→55세)와 친구의 아이(35→45→55→67세)는 나이를 넘어 이어진다.
- 새 조건 타입 `LifeCardV3`(`ages`, `once`, `car`, `partner`, `tenure`, `follows`, `art`, `draw`, `tone`)을 데이터 파일에 정의했다.
- 설계표에 카드별 나이·조건·횟수·돈·앞 카드, 조건의 근거 파일과 줄 번호, 기존 19장의 나이 범위 제안, 나중에 그릴 그림 70장, 뺀 소재를 적었다.
- 글의 기간과 뜨는 날이 어긋나던 뒤 카드 여덟 장의 창을 고쳤다(거래일). 글은 고치지 않았다.

  | 카드 | 전 | 후 | 맞춘 글 |
  |---|---|---|---|
  | `gym-text` | 40~90 | 42~55 | 석 달 이용권, "마지막 방문이 두 달 전" |
  | `guitar-f-chord` | 45~110 | 45~62 | 석 달짜리 수강, "석 달째다" |
  | `implant-done` | 80~140 | 80~95 | "넉 달 만에" |
  | `new-washer-song` | 20~80 | 20~35 | "한 달째" |
  | `robot-fridge` | 12~25 | 20~25 | 한 달 체험이 끝난 뒤의 "첫 달 요금", "한 달째" |
  | `basil-after` | 20~70 | 20~45 | 월요일마다 주기로 한 물을 "세 번 줬다" |
  | `new-hire-cat` | 3~30 | 3~15 | "이달의 인기 글", "신입만 아직 모른다" |
  | `father-pingpong` | 15~60 | 10~60 | 앞 카드가 4월 말에 뜨면 5월 안의 창이 8거래일뿐이었다. 13거래일로 늘었다 |

## 측정

`npx tsx docs/game-2.0/revamp/measure/life-cards.ts [시드 수=5] [v1|v2|v3] [--order]`. 시드 5개에 약 30초. 거래는 하지 않고 선택 카드는 25%를 놓치고 나머지를 반반 고른다. 값은 시드 평균이다. 「처음 보는 카드」는 그 나이에 뜬 카드 가운데 앞선 나이에 본 적 없는 비율, 「새 카드 비율」은 `LIFE_CARDS_V3`의 비율, 「뒤 카드가 창 안에 뜸」은 창이 열린 뒤 카드 가운데 실제로 뜬 수다.

연결 전 v3 (`bcf9567`, 기존 19장 규칙)

| 나이 | 카드 칸 | 서로 다른 카드 | 처음 보는 카드 | 같은 카드 최다 | 새 카드 비율 | 빈 묶음 |
|---|---|---|---|---|---|---|
| 29 | 61.8 | 18.6 | 100% | 11 (tip) | 0% | 5.0/49 |
| 35 | 68.2 | 15.6 | 1% | 12 (tip) | 0% | 3.8/53 |
| 45 | 68.4 | 15.8 | 0% | 13 (meetup) | 0% | 4.2/53 |
| 55 | 69.4 | 15.8 | 0% | 12 (tip) | 0% | 2.4/53 |
| 67 | 55.4 | 11.0 | 0% | 14 (meetup) | 0% | 10.4/53 |

연결 후 v3

| 나이 | 카드 칸 | 서로 다른 카드 | 처음 보는 카드 | 같은 카드 최다 | 새 카드 비율 | 뒤 카드가 창 안에 뜸 | 빈 묶음 |
|---|---|---|---|---|---|---|---|
| 29 | 46.4 | 35.6 | 100% | 3 (tip) | 39% | 8/8 | 3.6/49 |
| 35 | 48.6 | 38.0 | 30% | 3 (bus-fare) | 54% | 12/12 | 4.4/53 |
| 45 | 44.8 | 34.2 | 32% | 3 (tip) | 50% | 10/10 | 8.2/53 |
| 55 | 43.0 | 32.2 | 28% | 3 (lotto) | 53% | 5/5 | 10.0/53 |
| 67 | 36.0 | 26.0 | 44% | 3 (weekday-lunch) | 59% | 5/5 | 17.0/53 |

- 한 인생의 카드는 약 323번에서 약 219번으로 줄고, 서로 다른 카드는 나이마다 11~19장에서 26~38장으로 늘었다. 45세부터도 그 나이에 뜨는 카드의 28~44%는 처음 보는 카드다.
- life-v1은 연결 전후 측정 결과가 글자 하나까지 같다(29세 61.0칸·18.6장 … 67세 57.6칸·11.0장). life-v2는 따로 재지 않았다. 새 판 판별(`isNewStoryMarket`)이 `life-v3:` 시드만 고르므로 기존 추첨을 그대로 탄다.

### 나이별 이어 읽기 (첫 시드, `--order`)

- 이어지는 카드는 앞 선택과 맞게 나왔다. 29세 `mom-sidedish` → `empty-kimchi-box`, 35세 `new-hire-mistake`(한마디 한다) → 8일 뒤 `new-hire-thanks`, `gym-pass`(등록한다) → `gym-text`, 45세 `washer-broke`(새로 산다) → `new-washer-song`. 나이를 넘어 35세 `travel-fund`(낸다) → 45세 `travel-fund-back`, 35세 `gray-hair` → 45세 `hair-dye` → 55세 `silver-hair`, 45세 `reading-glasses`(돋보기를 산다) → 55세 `three-glasses`, 29세 `first-checkup` → 35세 `checkup-clean`. 55세 `molar-crack`을 놓친 판에는 `molar-again`이 오지 않았다.
- 67세에 재직 카드(`tip`, `bonus`, `boss-birthday`, 회식)는 나오지 않았다.
- **어색한 곳(글과 조건, 고치지 않음)**
  - 29세 1월 `secondhand-monitor`(중고 모니터를 산다) 뒤 7월에 기존 카드 `secondhand`(안 쓰는 모니터를 팔았다). 산 모니터를 판 것처럼 읽힌다. 45세에는 `secondhand`가 3월과 8월에 두 번 떠 모니터를 두 번 판다.
  - 67세 `senior-gate`(경로 우대 개찰구) 뒤 `bus-fare`(교통비가 올랐다). 기존 카드가 67세에도 범위에 있다.
  - 기존 카드가 한 해에 세 번까지 뜬다. 29세 `phone` 5월·11월, `kickboard` 5월·10월, `lotto` 세 번. 상한 안이지만 "또"가 잦다. 줄이려면 `LEGACY_CARD_RANGES`의 간격을 늘린다.

## 다음에 할 일

1. **메인** · 위 어색한 곳을 designer에 넘길지 정한다(`secondhand`·`bus-fare`의 나이 범위나 간격 조정이 가장 작은 수정이다).
2. **그림이 들어오면** · `src/assets/events/cards/<id>.webp`만 넣으면 된다. [`lifeCardArt.test.ts`](../../src/ui/lifeCardArt.test.ts)의 「없으면 도트 그림」 기대값에서 그 카드를 뺀다.
3. **그림** · 새로 그릴 70장은 [그림별 설명서](../../docs/game-2.0/revamp/6-art-briefs.md#생활-카드-70장)에 옮겼다. Codex에서 만든다.
4. **tester** · 실제 빌드에서 새 판 한 인생을 끝까지 돌려 나이별 카드 횟수, 같은 카드의 되풀이, 이어지는 카드가 앞 선택과 맞게 나오는지, 조건 밖의 판(퇴직 뒤의 직장 카드, 차 없는 판의 주차 딱지, 헤어진 판의 기념일)에 카드가 새지 않는지 확인한다. 카드 화면은 `node tests/life-cards-v3-check.mjs`가 도트·수채화·뒤 카드·확인 카드를 다시 띄운다.
5. 이야기 대본이 확정되면 날짜가 걸린 카드를 다시 맞춘다. 45세 아버지 카드(2~5월), 45·55세 기념일 알림(6~10월), 67세 옛 전화기와 부고(6~12월)는 대본 초안의 시간표에 맞춘 것이다.

## 검수 상태

### 2단계 (연결)

- 마지막 검사(측정·문서 커밋 직전): `npx tsc --noEmit` 통과. 전체 `npx vitest run` 97파일 1032개 가운데 1030개 통과, 2개는 `market-fingerprint`와 동시에 돌린 부하로 시간 초과(`chapterMarket.test.ts`의 67세 임시 휴장 복구 30초, `chapterLifePlay.test.ts`의 20% 수익 정산 60초). 두 파일만 다시 돌려 40개 모두 통과했고, 그 전의 단독 전체 실행(`33fb9d9` 직전)은 1032개 모두 통과했다. `npm run server:test` 12파일 117개와 흐름 124개 통과. `npm run build:chapters` 뒤 `node tests/seeded-life-play.mjs` 통과. `npx tsx src/tools/market-fingerprint.ts check` 「저장된 life-v1·life-v2·life-v3 지문이 모두 같다」.
- 새 단위 시험: [`lifeCardsV3.test.ts`](../../src/engine/account/lifeCardsV3.test.ts)(나이 범위, 한 번 카드, 차·연애·근속, 뒤 카드 열림·창·우선, 좁은 창, 임플란트의 돈, 한 나이 세 번, 같은 시드·다시 열기), [`lifeCardsLegacy.test.ts`](../../src/engine/account/lifeCardsLegacy.test.ts)(기존 판 순서 고정), [`lifeCardArt.test.ts`](../../src/ui/lifeCardArt.test.ts), [`verifiedLifeCards.test.ts`](../../server/test/verifiedLifeCards.test.ts).
- 화면: `npm run build:chapters && LIFE_WIDTH=320 node tests/life-cards-v3-check.mjs`(390도 같게). 29세 판의 저장을 만들어 이어하기로 열고 수채화 고르는 카드(`wrong-chat`), 도트 고르는 카드(`two-servings`), 뒤 카드(`empty-kimchi-box`), 수채화 확인 카드(`overtime-pay`)를 띄워 그림·대체 글·선택 저장을 확인한다. 두 폭 모두 통과, 캡처를 열어 글 잘림과 돈 줄을 확인했다. 기존 `tests/chapter-reopen-life-events-check.mjs`(320)도 통과.
- **하지 않은 것**: 독립 검수, 실제 손으로 한 인생을 끝까지 플레이하기, 오디오.

### 남은 위험

- `father-pingpong`(3~5월)의 창은 `father-center`(2~4월)를 4월 말에 고르면 5월 안에 13거래일뿐이다. 달 조건으로 창이 잘리면 그 판에서는 뒤 카드가 안 뜰 수 있다.
- `always` 조건 카드(이야기 예약일과 특별한 날)는 묶음의 카드 날을 먼저 쓴다. 좁은 창(`robot-fridge` 6거래일)이 그런 날과 겹치면 뒤 카드가 밀릴 수 있다. 측정 5시드에서는 모두 창 안에 떴다.
- 연애 상태(`partner`)는 입력을 반영할 때마다 갱신한다. 같은 날 이야기 선택과 카드 추첨의 순서가 바뀌면 그날 하루는 어긋날 수 있다. 서버와 클라이언트는 같은 자리에서 갱신해 서로는 같다.
- 67세는 빈 묶음이 약 17/53이다. 카드가 뜨지 않는 주가 셋에 하나꼴이다(메인 결정대로 67세 카드는 더 쓰지 않았다).
- `datingNow`는 이야기 3의 `returned-*` 기록을 읽고 `canStartRelationship`은 읽지 않는다. 이야기 3 구현이 들어오면 두 판정이 어긋나는지 다시 본다.
- 임플란트 시험은 현금이 모자랄 때 기존 확인 카드와 같은 경로(바로 빼고 넘어감)를 타는 것만 본다. 마이너스 현금의 복구 화면은 기존 검사에 맡겼다.

### 1단계 (설계)

- 임시 스크립트로 93장의 id 겹침, 그림 이름, 글자 폭(제목 22, 설명 50, 선택지 이름 7, 결과 글 50), 카드 꼴, 이어지는 카드의 앞 카드와 선택 번호, 같은 문장의 되풀이를 확인했다. 문제 없음.
- `npx tsc --noEmit` 통과. `npx vitest run src/data/content.test.ts` 25개 통과.
- 전 카드를 이어 읽으며 조건과 글이 어긋나는 곳을 고쳤다.
- 같은 나이 안에서 이어지는 카드 18장의 창을 양 끝 날짜로 다시 읽었다. 앞 카드가 달 조건 안의 어느 평일에 떠도 뒤 카드의 창이 11거래일 이상 남는다(평일만 센 계산). 나이를 넘는 카드의 햇수(6년, 10년, 38년, 열한 살, 스물한 살)는 나이 차와 맞다.
- 설계 단계에서는 화면과 실제 추첨을 보지 않았다. 2단계에서 확인했다.
