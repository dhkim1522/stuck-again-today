# 판 종목을 산 동기

## 목표와 범위

이슈 [#355](https://github.com/dhkim1522/stuck-again-today/issues/355)의 첫 단계다. 29세 판에서 처음 판 종목을 동기가 사서, 점심에 그 이유를 묻고 장 마감 뒤 성적을 알려 준다. 문구와 규칙은 [기획서](../../docs/game-2.0/sold-stock-story.md)를 따른다. 기획서는 아직 사용자 검토 전이다.

이번 범위는 첫 매도 한 번이다. 「그 뒤의 매도」와 새 그림은 다음 단계에서 한다.

## 플레이 흐름

| 이전 | 변경 | 다음 행동 |
|---|---|---|
| 29세 판에서 처음으로 한 종목을 전량 매도한다 | 매도 때 동기 기록을 만든다. 12:20과 15:40 일정을 정한다. 장면은 아직 띄우지 않는다 | 장 시간을 계속 보낸다 |
| 12:20 | 「네가 판 거, 내가 샀다」 선택지 두 개가 나온다. 어느 쪽을 골라도 돈과 시간은 그대로다. 고른 답은 저장한다 | 15:40까지 장을 본다 |
| 15:40 | 「동기의 성적」이 나온다. 체결가와 15:40 시세로 계산해 +3% 이상, -3% 이하, 그 사이의 세 문구로 나뉜다. 버튼은 `닫기`와 `관련 종목 보기`(주 버튼)다 | `관련 종목 보기`는 그 종목의 주식 상세를 연다. `닫기`는 장을 이어 간다 |
| 18:30과 20:00 | 기존 저녁 카드와 귀가가 그대로 이어진다 | 잠자기 |

- 12:00 이후에 판 경우 점심 장면 없이 15:40 한 장으로 합친다. 합친 문구는 점심 대사를 앞에 잇는다(`SOLD_MATE_COPY.merged`).
- 15:20 이후에 판 경우 다음 거래일 12:20부터 나온다.
- 점심을 고르지 않은 채 시간이 지나가도 15:40은 나온다.

## 확정 기록과 구현 판단

- 데이터: `src/data/stories/soldStockMate.ts` (문구, 시각 `SOLD_STOCK_MATE_RULES`, 등락 계산 `soldMateMove`).
- 엔진: `src/engine/soldStockMate.ts`. 기록은 계좌의 `soldStockMates` 배열이다. 주문(`orders.ts`)에서 `noteSoldStock`·`noteBoughtStock`을 부르고, 동기화(`sync.ts`)의 740분·940분 단계에서 `soldMateLunchStep`·`soldMateReportStep`이 장면을 연다. 클라이언트와 서버 재생(`server/src/verifiedLife.ts`의 `soldMate`)은 같은 `applySoldMateChoice`를 쓴다.
- 새 판에만 나온다. 첫날 저녁·첫 주 이야기처럼 `chapterPlay.ts`의 첫 판 생성에서 `soldStockMates = []`를 넣는다. 기록은 이 배열이 있고 비어 있으며, 29세이고 새 이야기 시장일 때만 만든다. 기존 저장에는 필드가 없어 나오지 않는다. `dataVersion`, 카드 순서와 시장 지문은 바꾸지 않았다(`market-fingerprint check` 통과).
- `CURRENT_LIFE_STORY_SET`은 올리지 않았다. `dailyStop.ts`의 기존 `storySet >= 5` 블록에 멈춤을 더했다.
- 일부 매도, 판 끝을 넘기는 일정, 가격 0은 장면 없이 `skipped`로 닫는다. 첫 매도는 한 번뿐이므로 이후 매도로 다시 시도하지 않는다.
- 쉬는 날에는 띄우지 않고 나중에 몰아서 내지도 않는다. 판정은 `restsAt`에 있다. 조건은 같은 종목을 다시 산 경우, 점심 내기 날, 큰 사건 다음의 조용한 날, 그날의 강제 매도, 고용 변동, 사흘짜리 이야기 진행 중, 앞뒤 60분 안의 다른 이야기나 이미 나온 카드, 같은 종목 속보다. 점심이 나온 뒤 15:40이 쉬면 `reportSkipped`를, 합친 한 장이 쉬면 `skipped`를 남긴다. 상장폐지된 종목도 쉰다.
- 생활 카드는 `soldMateMinutesOn`으로 동기 장면 시각을 피한다. 이 함수는 매도 때 정한 일정만 본다. 쉬는 날 여부를 보지 않아야 동기화를 어디서 나눠도 결과가 같다.
- 화면은 기존 인생 선택 카드(`BlindDateCard.tsx`)를 그대로 쓴다. 버튼 강조를 위해 `action.variant`를 그대로 넘기도록 했다. `관련 종목 보기`는 `App.tsx`의 기존 종목 열기 경로를 탄다. 새 부품은 없다. `docs/design-system/actions.json`과 `docs/pixel/SCREEN_INDEX.md`에 경로를 적었다.
- 임시 그림: 점심은 `lunchBetPhones`, 성적은 `lunchBetCoffee`다. 전용 그림으로 바꿀 곳은 `src/ui/soldStockMate.ts`의 두 키다.

## 영향받는 플레이 경로

- 매수·매도 주문: 판 전환 중의 강제 정리는 기록하지 않는다.
- 생활 카드 시각: 동기 장면이 잡힌 날에는 생활 카드가 그 시각을 피한다.
- 점심 내기: 같은 날이면 동기 장면이 쉰다.
- 서버 재생: 입력 종류 `soldMate`가 추가됐다(`lifeVerification.ts`, `server/src/verifiedLife.ts`). 저장 검사(`chapterProgress.ts`)는 `validSoldStockMate`로 기록을 확인한다.
- 도구: `balance-audit.ts`, `lifeCardRun.ts`도 첫 판에 빈 배열을 넣는다.

## 알려진 위험

- 옛 캐시의 클라이언트는 `soldStockMates`를 만들지 않는다. 서버의 새 판 생성은 빈 배열을 넣으므로, 배포 직후 옛 클라이언트로 시작한 판은 재생에서 어긋날 수 있다. 이야기 묶음 번호를 올려 나누는 방법이 있지만 이번에는 바꾸지 않았다. 메인이 판단할 몫이다.

## 검수 상태

- 규칙 테스트: `src/engine/soldStockMate.test.ts`(12개), `src/ui/soldStockMate.test.ts`(1개).
- 화면 테스트: `npm run build:chapters` 뒤 `node tests/sold-stock-mate-play.mjs`. 320폭은 `STORY_WIDTH=320`을 붙인다. 6일차 오전에 한 종목을 전량 팔고 12:20, 답, 15:40, 관련 종목, 18:30, 20:00까지 확인한다. 캡처는 `out/sold-stock-mate-ui/<폭>/`에 남는다.
- 390×844와 320×568에서 통과했고 캡처를 직접 열어 봤다. 넘침은 없었다.
- 미검증: 실제 서버 재생 API의 종단 확인(단위 테스트만 함), 쉬는 날 갈래와 합친 한 장·다음 날 갈래의 화면 캡처, 독립 테스터 검수.

## 다음에 할 일

1. 기획서 사용자 검토 결과를 반영한다.
2. 독립 테스터 검수를 받는다.
3. Codex 디자인 세션에 점심 장면과 성적 장면 그림을 요청하고 `src/ui/soldStockMate.ts`의 임시 키를 바꾼다.
4. 「그 뒤의 매도」: `SOLD_STOCK_MATE_RULES.ages`를 넓히고 `noteSoldStock`의 빈 목록 조건을 판마다 한 번으로 바꾼다. 기록 배열과 단계 함수는 그대로 쓸 수 있다.
