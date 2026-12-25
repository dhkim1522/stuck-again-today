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

## 다음에 할 일

- 이야기 6 「사흘」이 들어오면 02-26·03-04 카드를 하루 미루고, 05-01 소개팅 카드와 산책 날을 사흘 뒤로 미는 규칙을 넣는다(대본 4절·6절, 지금은 없음).
- 서버 재생은 `retire-offer-stay:end`를 모른다. 화면 컷 전용이라 지금은 문제없지만, 서버가 컷을 검사하게 되면 같은 계산(`retireOfferStayedToEnd`)을 장 끝에 넣는다.
- `valuation.ts` 66행, `moments.ts`, `DailyAttention`, `characterDay`는 `salary` 장부만 본다. 위로금·상여를 「오늘 들어온 돈」으로 보일지 정하면 맞춘다.
- #275의 상여 장부와 `bonus` 종류를 합칠지 정한다.
- 나간 판에는 55세 직장 제안·인계가 없다(대본대로). #270·career-freedom이 55세 제안을 더하면 나간 판을 빼는지 확인한다.

## 확인 방법

- `npx tsc --noEmit`, `npx vitest run src/engine/earlyRetirement.test.ts src/ui/earlyRetirement.test.ts`, 전체 `npx vitest run`, `npm run server:test`, `npx tsx src/tools/market-fingerprint.ts check`
- `npm run build:chapters` 뒤 `node tests/early-retirement-play.mjs [exit|stay]`, `STORY_WIDTH=320 node tests/early-retirement-play.mjs`. 캡처는 `out/early-retirement-ui/<폭>/`.

## 검수 상태

- 자동 검사와 브라우저 검사는 통과했다(아래). 독립 테스터 검수는 아직이다.

### 검수 기록 (2026-12-25, 커밋 전 작업 폴더)

- `npx tsc --noEmit` 통과. `npx vitest run` 105파일 1162개 통과. `npm run server:test` 타입 검사와 117개 시험, 재생 124개 통과(서버 의존성은 `server/`에서 `npm ci` 필요).
- `npx tsx src/tools/market-fingerprint.ts check`: life-v1·v2·v3 지문이 모두 같다. `npm run build:chapters` 통과.
- `tests/early-retirement-play.mjs` exit·stay × 390·320 통과. 캡처 `out/early-retirement-ui/390/`, `out/early-retirement-ui/320/`.
- 브라우저 검사 중 고친 것: 마지막 출근 카드는 4월 30일 17:30 퇴사가 발효된 뒤에만 창이 생기므로 그 시각으로 먼저 옮긴다. 저장된 시계(`play.clock.game`)는 늦게 갱신되므로 결산 시각은 4월 30일 날짜로 직접 옮긴다. 앞서 건너뛴 날의 결산이 먼저 뜨면 닫고 4월 30일 결산을 기다린다.
- 처음 실행 하나는 크롬이 뜨지 않은 채 멈춰 `timeout 590` 제한으로 끝났다(원인 미확인). 같은 명령을 다시 돌리자 정상으로 진행됐다.
