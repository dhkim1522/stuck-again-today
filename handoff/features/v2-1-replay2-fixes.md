# v2.1 재주행 2 결함 수정 (codex/v2.1-replay2-fixes)

재주행 2(`out/playthrough-2/`)에서 나온 결함 네 가지를 고친다. 이 브랜치는 `codex/v2.1-place-fixes`에서 갈라 로컬 `codex/v2.1`을 합친 상태에서 시작했다. 아직 푸시하지 않았다. 기준 커밋은 origin/main `5c7b791a`다.

사용자가 작업을 중간에 마무리하기로 해서, 여기서 멈춘다. 코드는 결함 네 가지 모두 끝났고, 전체 검사와 재주행 확인이 남았다.

## 결함별 상태

### 1. 저녁 소개팅 카드가 뜨지 않고 '놓침'으로 남는다: 끝남 (재주행 확인은 남음)

- 증상: 29세 big-loss, 씨앗 `b16afd3cc8d34ac7e9721752e903ad3d`, 2026-01-28 18:00~20:00 tea 자리에 `blind-date-tea-missed`가 남았다. 35세 2032-02-03 「같이 동네 한 바퀴」에서도 같은 증상이 나왔다.
- 원인: 저녁 카드는 장면 그림을 다 그린 뒤 열린다(4d23cd07). 그런데 그림을 기다리는 시간에 상한이 없었다. 재생 도구는 20분씩 시간을 미는데, 밀 때마다 장면이 바뀌어 `sceneShown=false`가 창이 끝날 때까지 이어졌다. 실제 배속 1·2에서는 그림 한 장에 10초 넘게 걸리는 아주 느린 망에서만 생길 수 있다. 실제 배속에서는 아직 재현해 보지 않았다.
- 변경
  - `src/ui/App.tsx`: `SCENE_WAIT_MS = 2000`과 `sceneWait` ref를 더했다. 같은 장면을 2초 넘게 기다리면 그림이 떴다고 보고 카드를 연다. `showStory`와 `showLife`는 카드를 열 때 `sceneWait`를 비운다. 시계 `useEffect`는 건드리지 않았다.
  - `tests/life-playthrough.mjs`: `CARD_WAIT_MS = ceil(2000/UI_SPEED)+400`을 두고, 시간을 민 뒤에 카드를 기다린다.
  - `tests/bridge-scenes-play.mjs`: 그림을 늦게 주는 `slowArt29` 경로를 더했다. `readProgress`에 blind를 넣고, `open`에 `marketSeed` 선택지를 더했다.
- 재발 방지: `node tests/bridge-scenes-play.mjs slowArt29`. 수정 빌드에서 PASS, 수정 전 빌드에서 FAIL이다. 회귀 경로 running29, blind45, exit55blind, housing45는 PASS다.
- 남은 문제: 다른 시각 창이 19시를 넘겨 열려 있으면, 퇴근길 창에서 뽑은 카드가 결산 뒤 집에서 열릴 수 있다. 예를 들어 long-partner 2026-02-23 friend-moving은 "오늘 18:20"인데 20:00 결산 뒤 집에서 떴다. 원인은 같은 대기로 보며, 동작은 바꾸지 않았다.

### 2. 「오늘 손익」이 −100% 아래로 나온다 (2032-05-04): 끝남

- 원인: 신용으로 사면 전날 순자산(분모)이 작아져서 손익률이 −100% 아래로 내려간다.
- 변경
  - `state.ts`: `Account.grossBase?`를 더했다.
  - `valuation.ts`: `pnlBase`와 `pnlRateOf`를 더했다. v3이고 `grossBase`가 있을 때만 그것을 분모로 쓴다.
  - `settlement.ts closeDay`: v3이면 `grossBase = stocks + max(0, cash)`를 남긴다.
  - `player.ts`: 위 두 함수를 내보낸다.
  - `src/ui/market.ts todayPnl`: 손익률에 `pnlRateOf`를 쓴다.
  - `chapterProgress.ts`: 저장 검사에 `grossBase`를 더했다.
- 재발 방지: `src/engine/pnlRateBase.test.ts` (5개).

### 3. alone 판 35세 이후, 결산 한 줄이 한 해에 같은 문장으로 35~41번 나온다: 끝남

- 원인: 빚을 갚는 중에 빚이 줄지 않으면, chance 1인 `repay-still` 묶음(6줄)이 매일 뽑힌다.
- 변경
  - `src/data/dailyLinesV3.ts`: `DAILY_LINE_GAP_V3 = 20`을 더했다. 쓰지 않던 `REPAYING_LINE_RULES`를 지웠다.
  - `settlement.ts pickLineV3`: 가장 오래된 문장도 최근 20번의 결산 안에 나왔으면 다음 묶음을 본다. 끝까지 모자라면, 지나온 묶음에서 가장 오래전에 쓴 문장을 쓴다.
  - `src/ui/RecoverySettlement.tsx`: v3 판의 `lineRule`이 사건용 한 줄이 아니면 `rec.line`을 보여 준다. 화면에 나오는 문장이 바뀐다. 새 문장은 쓰지 않았다.
- 재발 방지
  - `src/engine/dailyLineV3.test.ts`: 「빚이 줄지 않는 해의 한 줄」. 245일 동안 같은 문장이 12번 이하이고, 종류가 20개를 넘는지 본다.
  - `src/ui/recoverySettlementLine.test.ts`: 기대값을 고쳤다.
- 지금 결과: 같은 문장이 최대 12번 나온다. 묶음별로 repay-still 48, retired-minus-cash 60, retired-no-holdings 117, retired-clear 20번이다.
- 필요한 문장 (디자이너 몫)
  - 간격 20을 묶음 하나로 채우려면 묶음마다 20줄 이상이 필요하다.
  - repay-still은 지금 6줄이고, 그중 2줄은 debtUp일 때만 나온다. 약 14줄 이상을 더 써야 한다.
  - repay-down, quiet-day, 무직·빚 있음·보유 없음 상황도 같은 기준으로 늘려야 한다.

### 4. 장소와 그림이 어긋난다: 끝남 (수정 빌드 확인은 남음)

- 자동 목록(재주행 2 table.md)을 캡처와 대조한 결과
  - 「교통비가 올랐다」(`bus-fare`, 그림 `lifeCommute` 정류장 벤치)가 11~16시에 회사와 집에서 떴다. 실제 어긋남이다. `src/data/lifeCardTimes.ts`에 `'bus-fare': { time: 'commute' }`를 더했다. 재발 방지는 `src/engine/account/lifeCardTime.test.ts` 「정류장 그림의 교통비 카드는 출퇴근길에 뜬다」다.
  - phone·friend-moving·seat-offer가 19~20시 집에서 뜬 것: 결함 1과 같은 원인(대기)이다. 수정 빌드에서 사라지는지 아직 보지 않았다.
  - 점심 내기 결과(20시 집)는 밤 창가 휴대폰 그림이라 감지기의 오탐이다. 「우산을 또 샀다」 18:40 편의점은 말이 된다. 감지기가 편의점을 회사로 잡는 한계다.
- 새 그림이 필요한 항목: 없음.

## 돌린 검사

- `npx tsc --noEmit`: 통과
- `npx tsx src/tools/market-fingerprint.ts check`: 통과. life-v1·v2·v3 지문이 같다.
- `node tests/life-cards-v3-check.mjs`: PASS
- vitest 일부 파일: 모두 통과
  - lifeCardTime, lifeCardsV3, storyPlaces (121개)
  - pnlRateBase, dailyLineV3, recoverySettlementLine (29개)
- `npm run server:test`: 136/137
  - 실패 1개는 `verifiedLifeBridge.test.ts` 「두 번 쓴 이름」이다. 전체 묶음 안에서만 5초 한도를 넘었다(약 5.5초).
  - 그 파일만 돌리면 수정 전후 모두 약 2.2초로 통과한다. 그래서 부하 때문의 시간 초과로 본다. 서버 재생 결과는 같다.
- 브라우저: `bridge-scenes-play.mjs`의 slowArt29, running29, blind45, exit55blind, housing45가 PASS다. bus-fare 변경 전 빌드에서 돌렸다.

## 안 돌린 검사

- `npx vitest run` 전체
- `npm run build:chapters`
- bus-fare 변경 뒤의 브라우저 경로 재실행
- 재생 도구로 결함 1 재확인: 29세 01-28 tea, 35세 02-03 walk, 배속 1·2를 나눠서
- 결함 4를 수정 빌드에서 재확인: commute 카드가 집에서 열리지 않는지
- bankrupt-dating 29~35세 재주행을 `out/playthrough-3/`에 기록 (사귀는 채 파산하는 구간과 그 뒤 사흘)

## 바로 이어 할 일

1. `npx vitest run` 전체와 `npm run build:chapters`를 돌린다.
2. server:test 시간 초과가 다시 나면 「두 번 쓴 이름」 시험에 한도를 주는 것을 검토한다.
3. `node tests/bridge-scenes-play.mjs slowArt29 running29 blind45 exit55blind housing45`를 다시 돌린다.
4. `node tests/life-playthrough.mjs --run bankrupt-dating --from 29 --until 35 --out out/playthrough-3`로 재주행한다. 01-28 tea와 02-03 walk 카드가 열리는지, commute 카드가 결산 뒤 집에서 열리지 않는지, bus-fare가 회사에서 뜨지 않는지, 한 줄 반복이 12번 이하인지 확인한다.
5. 배속 1·2에서 느린 그림 상황을 따로 확인해 보고한다.
6. 디자이너에게 repay-still 등 한 줄 문장 보강을 맡긴다(위 수량).
