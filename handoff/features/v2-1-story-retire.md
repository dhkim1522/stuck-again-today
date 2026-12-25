# 2.1 이야기 7 「55세 희망퇴직」

## 목표와 범위

대본 [7-early-retirement.md](../../docs/game-2.0/revamp/stories/7-early-retirement.md)를 life-v3 판의 55세·67세에 붙인다. 예전 판(life-v1·v2)은 그대로다.

- 브랜치 `codex/v2.1-story-retire`, 작업 폴더 `stuck-again-v21-story-retire`. 정책 기준 `origin/main 5c7b791`.
- 공통 바탕(조건·변형·숨은 값·컷·엔딩 자리)은 [v2-1-story-impl.md](v2-1-story-impl.md)의 것을 쓴다. 이야기 1·5는 `codex/v2.1-story-impl`이 따로 만든다.
- 새 화면·새 부품·새 그림은 없다. 카드는 `BlindDateCard`(생활 이야기 카드), 확인 창은 `ConfirmationDialog`, 결산 줄은 `Settle`을 그대로 쓴다.

## 확정된 결정

- 문구와 날짜는 [earlyRetirement.ts(데이터)](../../src/data/stories/earlyRetirement.ts) 한 곳, 규칙은 [earlyRetirement.ts(엔진)](../../src/engine/earlyRetirement.ts), 화면 문구 채우기는 [earlyRetirement.ts(화면)](../../src/ui/earlyRetirement.ts)에 둔다.
- 판의 처지는 계좌의 직장 기록으로 정한다. 신청하면 `employment.retireOffer = { at }`, 4월 30일 17:30에 나가면 직장 기록에 `retireOffer: true`인 무직 전환이 남는다. 카드 조건은 여기서 계산한 숨은 값 `@retire-offer:eligible·exit·stayed·rebound`를 쓴다(`retireOfferContext`). 클라이언트와 서버 재생이 같은 계산을 쓴다.
- 위로금은 월급 × 8, 4월 30일 17:30에 `severance` 장부로 들어온다(`retireOfferStep`, `account/sync.ts`). 5월 24일~12월 25일 여덟 번의 월급을 대신한다(`intervalSalary`). 결산에 「위로금 +」 줄로 보이고 투자 손익에서 빠진다. 결산의 장부 정리에서 지우지 않는다(`settlement.ts trimHistory`).
- 남음·회복 판은 10월 25일 월급날 아침에 월급 × 4를 `bonus` 장부로 받는다(`retireOfferBonus`). 그날 월급 알림은 「월급과 함께 특별 상여 …원이 들어왔어요.」로 바뀐다.
- 신청 뒤 4월 30일 전에 떠나면 위로금이 없다. 퇴사 확인 창과 최종 합격·스카우트 카드에 「지금 퇴사하면 위로금을 받지 못해요.」를 붙인다(`retireOfferForfeits`). 4월 30일에 예약한 퇴사는 17:30 희망퇴직이 대신한다(`leaveOnRetireOffer`), 이직 예약은 남는다.
- 마감 전날 밤에 퇴사·이직이 잡혀 있으면 「신청한다」를 숨긴다. 다른 일로 떠난 판의 남은 카드는 떠나는 때에 소리 없이 닫힌다(`retireOfferWindow`).
- 나간 판의 만나는 사람 카드는 05-01로 당긴다. 지안·해원은 카드 변형(`EARLY_RETIREMENT_VARIANTS`), 소개팅 상대는 `blindDateWindows.ts`의 `exited`(05-01 07:00, 산책 05-03). 나간 판은 무직이어도 개인판 문장 대신 나간 판 문장을 쓴다.
- 나이 전환 컷: 나간 판은 직장 기록 컷을 대신한다(`supersedes: ['employment-history']`). 남은 판 컷은 55세 장을 마칠 때 화면이 남기는 숨은 기록 `retire-offer-stay:end`(`chapterPlay.ts`, `retireOfferStayedToEnd`)로 고른다. 67세 카드 E6은 서버도 같아야 하므로 숨은 기록 대신 `@retire-offer:stayed`로 고른다.
- 일대기: 나간 판의 직장 기록 줄은 「{직장}에서 희망퇴직했다.」(`lifeStoryEnding.ts employmentHistoryFacts`).
- 이야기 카드는 하루 한 편이다. `STORY_DEFERRALS`는 비워 뒀다(#288 부업 이야기와 겹칠 때 다시 본다).

## 이전·다음 행동과 기록

| 때 | 카드 | 고르기 | 기록 |
|---|---|---|---|
| 02-26 15:40 | E0 옆 부서의 빈자리 | 확인 | `retire-offer-rumor:seen` |
| 03-04 14:00 | E1 희망퇴직 공고 | 확인 | `retire-offer-notice:seen` |
| 03-11 15:00 | E2 인사팀의 면담 | 받는다 / 두고 나온다 / 놓침 | `retire-offer-meeting:take·leave·missed` |
| 03-19 21:00~03-20 18:00 | E3 마감 전날 밤(받은 판) | 신청한다(확인 창) / 서랍에 넣는다 / 놓침 | `retire-offer-decide:apply·drawer·missed` |
| 04-30 17:30 | 퇴사 발효·위로금 | 없음 | `retire-offer-exit:paid`(카드가 열릴 때) |
| 04-30 17:30~23:00 | E4 상자 하나 | 확인 | `retire-offer-last-day:seen·missed` |
| 05-01 | 지안·해원·소개팅 상대(나간 판) | 기존 버튼 | 기존 기록 |
| 10-07 16:10 | E5 가을 소식(나간 판, 다니는 남은 판) | 확인 | `retire-offer-kind:rebound·slump`(열릴 때), `retire-offer-after:seen` |
| 10-25 | 남음·회복 상여 | 없음 | `bonus` 장부 |
| 55세 장 끝 | 남은 판 숨은 기록 | 없음 | `retire-offer-stay:end` |
| 67세 04-08 14:20 | E6 그 회사의 소식 | 확인 | `retire-offer-later:seen` → 엔딩 |

함께 영향을 받는 경로: 퇴사·이직 예약(취업 탭), 월급·결산·지난 소식의 돈 줄, 월급 알림, 55세 소개팅·연애 은퇴 카드, 55→67 전환 컷, 67세 엔딩, 일대기.

## 완료한 작업

- 데이터·규칙·연결(위 결정), 엔진 시험 [earlyRetirement.test.ts(엔진)](../../src/engine/earlyRetirement.test.ts), 화면·서버 재생 시험 [earlyRetirement.test.ts(화면)](../../src/ui/earlyRetirement.test.ts), 브라우저 검사 [early-retirement-play.mjs](../../tests/early-retirement-play.mjs).
- 대본 문서를 구현에 맞춰 고쳤다({위로금} 형식, 처지 기록, 숨은 기록, 4월 30일 당일 예약, 5월 24일 월급, 소개팅 놓침 문장, 상여 알림, 장부 보존).
- `docs/design-system/actions.json` 확인 창 경로에 「희망퇴직 신청: BlindDateCard.tsx」, `SCREEN_INDEX.md` 인생 선택 줄에 `ConfirmationDialog.tsx`.

### 이야기 1·3·5와 합치기 (2차)

- `codex/v2.1`(eb24851)을 충돌 없이 합쳤다(e70b0f9). 이야기 1·3·5 커밋 6841877을 합치며 충돌 4곳을 양쪽 동작을 살려 풀었다(83728b0).
  - `src/data/stories/index.ts`: `StoryId`에 둘 다 넣고 엔딩은 `[...PASSBOOK_ENDINGS, ...EARLY_RETIREMENT_ENDINGS, ...RETURNED_ENDINGS]` 순서(0편 9절: 서랍 → 그 회사의 소식 → 돌아온 사람).
  - `src/engine/account/sync.ts`: 하루 단계에 점심 내기(12:10)와 희망퇴직(17:30)을 모두 둔다.
  - `src/ui/back.ts`: import를 합치고 쓰지 않는 `isRomanceBundle`을 뺐다. `src/ui/lifeStoryBundle.ts`: `retireOfferText`와 장소 문구를 모두 살렸다.
- 날짜 겹침: [storyDays.test.ts](../../src/engine/storyDays.test.ts)가 시드 6개 × 모든 나이에서 새 이야기 카드(돌아온 사람·아버지의 통장·희망퇴직)가 하루 한 편인지, 희망퇴직 카드 날에 다른 카드와 월급날이 없는지, 점심 내기가 다른 카드 날과 월급날을 피하는지 본다. 결과는 겹침 없음.
  - 날짜를 옮긴 카드(05-01 은퇴 소식, `bundleCardOpenings`의 `moved`)는 나간 판에만 열리고 나간 판은 무직이라 점심 내기가 없다. 그래서 점심 검사에서는 빼고, 나간 판에 마지막 출근 뒤 점심 내기가 없는 것은 엔진 시험의 `lunchBets`로 본다(시드 1357에서는 05-01에 남은 판의 점심이 잡힌다).
- 나이 전환 컷은 이야기마다 하나를 남겨 우선순위로 고르되, 다른 영역 짝이 없으면 같은 영역 짝도 허용하는 기존 공통 로직(`chapterInterludeStory.ts`)을 그대로 쓴다. work 영역 컷만 있으면 희망퇴직과 점심 내기가 함께 나온다. 메인 결정으로 이 동작을 유지하고(한 컷만 나오는 것보다 낫다), 0편 187행에 「다른 영역의 컷이 없으면 같은 영역의 컷을 함께 쓴다」를 덧붙였다.

### 나온 날과 돈이 보이는 곳 (2차)

- 오늘의 한 줄: 위로금 날(`severance`)과 상여 날(`bonus`) 묶음을 우선순위 91로 더했다([dailyLines.ts](../../src/data/dailyLines.ts)). 반대매매 97·상하한가 94~95·반대매매 직전 93·손익 ±5% 92가 먼저이고 첫 매수 90·월급날 64보다 앞선다. 위로금 날은 퇴근 때 무직이 돼도 그날 출근했으므로 직장인 묶음(`DAILY_LINES`)에서 고른다([settlement.ts](../../src/engine/account/settlement.ts)).
- 내 상태 한 줄([characterDay.ts](../../src/ui/characterDay.ts))은 큰 손익 다음, 생활 문장 앞에서 같은 묶음을 쓴다. 결산이 고른 문장이 있으면 그대로, 결산 전이면 첫 문장.
- 자산의 이번 달 수입: `monthBudget`에 `severance`·`bonus`(금액, 날짜)를 모으고 기존 `Ledger` 행으로 「희망퇴직 위로금」「특별 상여」를 보인다. 0이면 행이 없다.
- 일정의 다가오는 일: `retireOfferForecast`(엔진)가 신청한 판의 4월 30일 위로금(17:30)과 남은 회복 판의 10월 월급날 상여를 낸다. 받은 뒤에는 장부 기록을 쓴다. 기존 `bills` 행 그대로다. 다른 일로 먼저 떠나기로 한 판(예약 포함)과 기운 해에는 내지 않는다.
- 앞으로 한 달 살림(`essentialBudget`, 자산 탭의 회복 예측): 신청한 판의 4월 30일 위로금을 잔액·부족액에만 넣는다. 예정 월급(`income`)과 `nextPayday`에는 넣지 않는다. 4월 30일 17:30 전이면 그날 위로금도 든다. 10월 상여는 넣지 않는다. 30일 앞을 보면 10-07 공지 전에 부족 경고가 사라져 상여를 미리 아는 셈이 되기 때문이다. 이 함수는 화면(`Notebook.tsx`의 `EssentialBudget`)에서만 쓰고 엔진·서버 재생은 쓰지 않는다.
- 카드와 확인 창의 {위로금}은 줄바꿈 없는 공백으로 채운다(`retireOfferText`). 기록으로 남는 결과 문장은 보통 공백이다(`screen: false`).

### 독립 검수의 조건부 통과 뒤 고친 것 (4차)

- 출근 없는 아침의 한 줄: 희망퇴직으로 나간 판은 「출근 알람 없이 아침을 맞았다.」를 나간 날(04-30 17:36)이 아니라 다음 날(05-01) 07:00부터 띄운다(`morningAfterRetireOffer`, [App.tsx](../../src/ui/App.tsx)). 보통 퇴사·이직·67세 은퇴는 전처럼 바뀐 날 08:00부터다. 본 기록(`life-follow-up:<날>`)이 저장에 남아 이어하기 뒤 다시 뜨지 않는다.
- 나가는 날 장면: 퇴사 기록(17:30)과 장부·서버 재생은 그대로 두고 화면만 고쳤다. 그날은 평소 시간표(회사 → 18:00 퇴근길 → 19:00 집)를 따르고(`leavingOnRetireOffer`), 「상자 하나」가 열려 있는 동안은 회사에 머문다. 18:00 뒤에 열면 장면은 17:59의 저물녘 회사다(`OFFICE_UNTIL`). `conditionsFor`가 무직이면 장소를 집으로 바꾸므로 그날만 `lastWorkdayConditions`로 시간표 장소를 되돌린다([earlyRetirement.ts(화면)](../../src/ui/earlyRetirement.ts)). HUD의 회사 이름은 마지막 직장(`retireOfferEmployer`)이다.
  - 화면에서 고친 이유: 퇴사 시각을 18시 뒤로 옮기면 그날 결산·장부·서버 재생과 저장된 판이 모두 바뀐다. 보이는 장소만 문제라 화면 조건만 바꿨다.
- 55→67 전환 두 번째 컷(「아침 볕이 창가에서 방 안으로 조금씩 옮겨 왔다.」): 55세 장의 도착 컷도 같은 「정돈한 집」(`retire`)이라 집 컷이 두 번째에 오면 창가(`windowSeat`, 기존 그림)를 쓴다(`EMPLOYMENT_INTERLUDE.homeBeforeArrival`, [chapterInterludeStory.ts](../../src/ui/chapterInterludeStory.ts)). 나간 판은 retire → windowSeat → 67세 아침 장면이다.
  - 예전 저장: 두 번째 컷이 집 컷인 55세 판(일하지 않거나 55세에 직장이 바뀐 판, life-v1·v2 포함)은 모두 창가로 보인다. 화면 컷만 바뀌고 기록·엔딩은 그대로다.
- 퇴사 알림 중복: 취업 패널의 결과 문장은 패널 상태라 메뉴를 연 채 날이 바뀌면 3월 25일의 「회사를 그만두었다」가 4월 30일에도 남았다. 엔진은 55세에 이미 직장이 바뀐 판에 희망퇴직을 내지 않으므로 다시 알린 것이 아니다. 검수 도구의 「메뉴 닫기」가 패널의 닫기 버튼(「내 정보로 돌아가기」)을 찾지 못해 메뉴가 열린 채 시계를 옮긴 것이 재현 조건이다. 결과 문장에 고른 날을 담고 그날에만 보인다([EmploymentPanel.tsx](../../src/ui/EmploymentPanel.tsx)).
- 나간 뒤 월급 예측: 신청한 판은 4월 30일 뒤 월급날(5월 24일)을 예정 월급·`essentialBudget` 잔액에서 뺀다(`retireOfferExitDay`(엔진), `upcomingSalary`(화면)). 가계부·오늘 챙길 일·알림 계획도 같은 함수를 쓴다. 엔진 지급과 서버 재생은 그대로다.
- 시험으로 메운 것: 소문을 놓친 판, 45세에 옮긴 직장에서 55세를 시작한 판(뜬다)과 55세 장에서 옮긴 판(안 뜬다), life-v1·v2 시드 판(엔진 시험). 무직 55세·면담·마감·마지막 출근 놓침, 3월 퇴사, 점심 내기 컷과의 순서는 기존 시험이 본다(엔진 시험 「무직으로 55세를…」 「면담에서 두고 나오거나…」 「마감을 놓치면…」 「상자 장면을 놓친 판…」 「신청하지 않은 판이 3월에…」, 화면 시험 「다른 이야기와 함께 있으면…」).

## 다음에 할 일

- 사흘과의 겹침은 정리됐다. 02-26·03-04 카드는 하루 민다(`STORY_DEFERRALS`의 `day` 규칙, 대본 6절). 05-01 카드와 05-03 산책은 옮기지 않고 사흘 중에도 제 날짜에 뜬다(대본 4절 「겹침과 예외」).
- 서버 재생은 `retire-offer-stay:end`를 모른다. 화면 컷 전용이라 지금은 문제없지만, 서버가 컷을 검사하게 되면 같은 계산(`retireOfferStayedToEnd`)을 장 끝에 넣는다.
- `valuation.ts`의 payday 조건과 `moments.ts`의 월급날 연출은 `salary` 장부만 본다(메인 결정으로 그대로 둔다).
- 무직으로 집에 있는 07:30 뒤 평일에는 밤의 집(`homeNight`) 그림만 있다(`src/data/scenes.ts`). 나간 판의 5월 1일 08시 이후도 그렇다. 보통 퇴사와 같은 기존 동작이라 이번에 바꾸지 않았다.
- 기한부 이사 이야기의 `lease-retirement:tidy` 컷도 그림이 `retire`라 55세 도착 컷 앞에 오면 같은 그림이 이어질 수 있다. 이번 범위(취업 집 컷)만 바꿨다.
- 자산 탭의 「이번 달 수입」 합계가 2,000만 원대가 되면 탭 금액이 390에서 「+22,956,000 / 원」, 320에서 「+22,956,00 / 0원」으로 줄이 바뀐다(공통 `TabButton`·`.nb-budget-amount`). 메인 결정: 공통 부품이라 지금은 두고 사용자 승인 목록에 올린다. 캡처 `out/early-retirement-ui/<폭>/exit-budget-0430.png`.
- #275의 상여 장부와 `bonus` 종류를 합칠지 정한다. 지금은 `bonus` 그대로다.
- 나간 판에는 55세 직장 제안·인계가 없다(대본대로). #270·career-freedom이 55세 제안을 더하면 나간 판을 빼는지 확인한다.
- 이야기 그림(G1~G3)은 다른 담당이 연결한다.

## 확인 방법

- `npx tsc --noEmit`, `npx vitest run src/engine/earlyRetirement.test.ts src/engine/storyDays.test.ts src/ui/earlyRetirement.test.ts src/ui/characterDay.test.ts`, 전체 `npx vitest run`, `npm run server:test`, `npx tsx src/tools/market-fingerprint.ts check`
- `npm run build:chapters` 뒤 `node tests/early-retirement-play.mjs [exit|stay]`, `STORY_WIDTH=320 node tests/early-retirement-play.mjs`. 캡처는 `out/early-retirement-ui/<폭>/`. exit는 마지막 출근 카드와 닫은 뒤의 회사(`exit-retire-offer-last-day`, `exit-last-day-closed`), 일정의 다가오는 위로금(`exit-schedule-severance`), 4월 30일 결산의 오늘의 한 줄(`exit-settle-0430`), 자산의 이번 달 수입(`exit-budget-0430`), 5월 1일 07시의 출근 없는 아침(`exit-morning-0501`, 이어하기 뒤 다시 뜨지 않음), 전환 두 번째 컷의 창가(`exit-55-67-cut2`)까지 본다.
- 합쳐진 이야기: `node tests/returned-story-play.mjs`, `node tests/passbook-story-play.mjs`, `node tests/lunch-bet-play.mjs`.

## 검수 상태

- 자동 검사와 브라우저 검사는 통과했다(아래). 독립 테스터 검수는 아직이다.

### 검수 기록 (2026-12-25, 4차: 독립 검수 조건부 통과 뒤 ef990a6 위)

- `npx tsc --noEmit` 통과. `npx vitest run` 112파일 1277개 중 1274개 통과, 시간 초과 3개(chapterMarket·chapterLifePlay·lifeCardsV3, 머신 부하 25~30)는 따로 돌려 62개 모두 통과. `npm run server:test` 재생 124개 통과. 지문 검사 life-v1·v2·v3 그대로. `npm run build:chapters` 통과.
- `tests/early-retirement-play.mjs` exit·stay × 390·320 통과. 390 캡처 `exit-retire-offer-last-day`(17:34 회사), `exit-last-day-closed`(17:35 회사), `exit-morning-0501`(07:09 집과 한 줄), `exit-55-67-cut2`(창가)를 열어 봤다.
- 처음 전체 실행은 지문 검사·서버 시험과 함께 돌려 무거운 시험 7개가 시간 초과로 실패했다. 그 4파일만 따로 돌리면 74개 모두 통과한다.

### 검수 기록 (2026-12-25, 3차: 최신 codex/v2.1 52a2367 합친 7f1b13d 위)

- `essentialBudget` 위로금 반영과 0편 문장 수정 뒤 `npx tsc --noEmit` 통과, `npx vitest run` 112파일 1273개 통과, 지문 검사 life-v1·v2·v3 그대로. 신청·서랍·먼저 떠남 세 경우는 엔진 시험 「앞으로 한 달 살림의 위로금」.

### 검수 기록 (2026-12-25, 2차 합치기 뒤 작업 폴더)

- `npx tsc --noEmit` 통과. `npx vitest run` 112파일 1272개 통과. `npm run server:test` 시험 117개, 재생 124개 통과.
- `npx tsx src/tools/market-fingerprint.ts check`: life-v1·v2·v3 지문이 모두 같다. `npm run build:chapters` 통과.
- `tests/early-retirement-play.mjs` exit·stay × 390·320 통과. `returned-story-play.mjs`(break·hold·cafe), `passbook-story-play.mjs`(sell·decline·drawer), `lunch-bet-play.mjs`(join·pass·cut) 390 통과.
- 브라우저 검사 중 고친 것: 시계를 옮긴 직후에는 화면이 아직 앞 날짜라 메뉴를 바로 열면 건너뛴 날의 창이 메뉴를 닫는다. 화면 시계가 그날에 닿고 더 뜨는 창이 없을 때까지 기다린 뒤 연다(`reach`). 320에서는 「이번 달 수입」 탭이 화면 밖이라 먼저 스크롤한다.

### 1차 검수 기록 (2026-12-25)

- `npx vitest run` 105파일 1162개, `server:test` 117개·124개, 지문, `build:chapters`, exit·stay × 390·320 통과.
- 마지막 출근 카드는 4월 30일 17:30 퇴사가 발효된 뒤에만 창이 생기므로 그 시각으로 먼저 옮긴다. 저장된 시계(`play.clock.game`)는 늦게 갱신되므로 결산 시각은 4월 30일 날짜로 직접 옮긴다.
- 처음 실행 하나는 크롬이 뜨지 않은 채 멈춰 `timeout 590` 제한으로 끝났다(원인 미확인). 같은 명령을 다시 돌리자 정상으로 진행됐다.
