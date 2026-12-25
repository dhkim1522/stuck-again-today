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
| 이 문서와 함께 | 브라우저 재생 검사 [tests/bridge-scenes-play.mjs](../../tests/bridge-scenes-play.mjs) |

## 대본·지시와 달라진 점

- 다4
  - 돈은 그날 결산 기록의 총자산(`total`)으로 본다. 결산 전에는 정하지 않는다. 그래서 카드는 20시 결산 뒤에 생긴다.
  - 그 나이의 첫 무직 구간만 본다. 투자자(`investor`)도 무직으로 본다.
  - 지원 결과를 기다리는 판은 `resultAt`으로 판정한다.
- 다5는 결산 기록으로 판정하고 나이마다 한 번이다. 유예만 풀린 판(`cleared`)은 열지 않는다.
- 다3은 18시대 다른 카드와 겹치면 닫는다. 투자자 전환도 퇴사로 본다.
- 다1은 그 나이에 파산한 뒤로는 뜨지 않는다.
- 다7
  - 밀리면 「화요일」이라는 요일 표현이 그날과 어긋날 수 있다.
  - 혼자인 판은 모든 판에 숨은 `:closed`를 남긴다.
- 다8은 퇴사로 정해진 판(`leaving`)과 공고를 놓친 판에서는 열지 않는다.
- 공통
  - 한 나이에 같은 사건이 두 번이면 첫 번째만 본다.
  - 하루 한 편을 셀 때 「바쁜 날」은 실제로 열릴 카드만 센다.
  - 돌아온 사람 기간은 날짜로 정해 둔다.
  - 장기 부재로 시계가 한 번에 건너뛰면 지난 창은 놓침으로 남는다.

## 병합 때 이을 조건 (`codex/v2.1-fixes`와 겹침)

- 가3(점심 내기 빈도): 다 카드가 있는 날은 점심 내기를 쉰다. 판정은 `bridgeCardDays`([lifeStoryBundle.ts](../../src/engine/lifeStoryBundle.ts))에 있다. 그쪽의 `lunchBet`이 이 함수를 읽게 잇는다.
- 가2(큰 사건 뒤 쉬는 기간): 쉬는 기간에도 다 카드는 뜬다. 쉬는 기간 판정이 묶음 카드 전체를 막으면 bridge 카드는 예외로 둔다.
- 나1의 놓침 글은 [blindDateWindows.ts](../../src/engine/blindDateWindows.ts) 123줄에 있다(「함께 살 집에 대한 결정을 내리지 못했다.」). 그쪽 담당 파일이라 손대지 않았다. 새 판 글로 바꿔야 한다.
- 옛 글이 남은 곳: [src/data/weekend.ts](../../src/data/weekend.ts) 96줄

## 검수 상태

- 브라우저 검사: `npm run build:chapters` 뒤 `node tests/bridge-scenes-play.mjs`와 `STORY_WIDTH=320 node tests/bridge-scenes-play.mjs`를 돌린다. 17개 경로가 390과 320에서 통과한다. 일부 경로만 돌리면 `report-<경로>.json`에 따로 남는다. 캡처와 줄 수 기록은 `out/bridge-scenes-ui/<폭>/`(`report.json`)에 남는다.
  - 다1은 20시 뒤 잠자기가 21:30 카드에서 멈추는 것까지 본다(`dailyStop`의 밤 이야기 멈춤).
  - 다2는 숨은 기록, 이어하기 뒤 다2 뒤까지 본다.
  - 다9는 두 줄의 본문 줄 수를 잰다.
  - 나2는 회상, 45→55 전환 컷, 67세 엔딩과 일대기 줄 수를 잰다.
- 나6
  - 빈 계좌의 아침은 `tests/three-days-play.mjs call`이 두 폭에서 본다.
  - 최종 합격 글은 이 검사의 `offer35` 경로가 본다. 결과를 기다리는 지원 하나를 심고, 그날 아침에 뜨는 카드의 글을 단언한다.
  - `tests/employment-play.mjs`는 시작 커밋(`eb409440`) 빌드에서도 「면접 요청」 단계에서 실패한다. 두 번째 지원처의 연락일이 하루 늦게 잡혀 「지원 완료」로 남는다. 이번 변경과 무관한 기존 실패라 고치지 않았다.
- 전체 검사(이 문서의 커밋 기준): `npx tsc --noEmit` 통과, `npx vitest run` 129파일 1616개 통과, `market-fingerprint check` 통과(life-v1·v2·v3 지문 같음), `npm run server:test` 16파일 136개 통과, `npm run test:assets` 통과, `npm run build:chapters` 통과.

## 다음에 할 일

1. 메인이 `codex/v2.1-fixes`와 병합할 때 위 「병합 때 이을 조건」을 잇는다.
2. 독립 tester가 17개 경로와 실제 연속 플레이로 다 카드의 빈도·겹침을 본다.
3. 다4의 두 경우는 엔진 시험으로만 확인했고 화면은 보지 않았다. 하나는 돈이 넉넉해 닫히는 판이고, 하나는 남은 돈이 0 아래인 판의 글(「답 앞에 빼기 표시가 붙었다」)이다.
