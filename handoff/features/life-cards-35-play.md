# 35세 생활 카드 20장 반영 (#356)

기준 커밋 `130bc2cf`(origin/main). 작업 브랜치 `claude/life-cards-35-play`는 `codex/life-cards-35`(카드 글 `4fb67c04`, #355 관련 커밋 포함) 병합 커밋 `5d58b806` 위에서 시작했다.

## 목표

35세에 이미 29세에 본 생활 카드가 다시 뜨는 비율을 1/4 이하로 낮춘다. 확정된 글과 금액([초안](../../docs/game-2.0/life-cards-35.ts))의 20장을 제품에 넣되, 진행 중인 판의 추첨 순서는 한 장도 바꾸지 않는다.

## 확정된 결정

1. 20장은 `src/data/lifeCardsV3.ts`의 `FROM_35_NEW`에 둔다. 글·금액·그림(art·pic·draw)은 초안 그대로다. 단, `lifeMessages` 그림의 대체 글은 제품에서 쓰는 상수(「책상 위 휴대폰에 열린 대화 화면」)를 따랐다.
2. 새 판에만 계좌 표식 `lifeCards35: true`를 붙인다. 표식이 없는 판은 새 카드를 후보에 넣지 않으므로 옛 판의 추첨은 그대로다. `soldStockMates`(#355)는 표식으로 쓰지 않는다.
   - 표식을 세우는 곳: 클라이언트 새 판 `src/ui/chapterPlay.ts` `firstChapter`, 서버 `server/src/verifiedLife.ts` `freshLife`(앞 판이 없을 때), 재생 도구 `src/tools/lifeCardRun.ts`·`src/tools/balance-audit.ts`.
   - 나이 전환에서 넘기는 곳: `src/engine/account/lifeCardLog.ts` `carryLifeCardLog`(클라이언트 `enterNextAge`와 서버 `freshLife`가 함께 부른다). 표식이 없는 판에는 새로 만들지 않는다.
   - 저장 검사: `src/engine/chapterProgress.ts`는 `true`와 없음만 받는다.
3. 표식만으로는 35세 반복 비율이 33%에 머물렀다. 그래서 표식 판의 35세에서만, 앞 나이에 본 카드를 이야기 묶음 공급 계산에서 0.25장으로 센다(`src/engine/account/lifeCardsV3Draw.ts` `supplyWorth`, `SEEN_SUPPLY_WORTH`). 본 카드는 마지막 카드(closingCard)로 묶음을 열지 못한다. 가중치를 낮추는 방식은 효과가 없었고, 감쇠를 모든 나이에 걸면 45세가 나빠져서 35세로 한정했다.
4. `dataVersion`, 시장 지문, `CURRENT_LIFE_STORY_SET`, #359의 `home` 칸, `LIFE_RULESET`, 시장 생성기는 바꾸지 않았다.
5. 시간이 드는 선택 13개는 결과 장소를 새로 두지 않고 그 자리에 머문다(`src/data/resultPlaces.test.ts` `STAYS_HERE`). 휴대폰·통화·자료 작업이거나, 카드 글이 이미 그 장소(양복점, 스크린 골프장)에 있다.

## 근거

12씨앗 재생, 35세에 뜬 카드 가운데 29세에 이미 본 카드의 비율이다(`src/tools/lifeCardRun.ts` 기반 측정).

| 나이 | 전 | 후 |
|---|---|---|
| 29 | 0% | 0% |
| 35 | 263/435 = 60.5% (씨앗별 최대 65.7%) | 127/537 = 23.6% (최대 29.5%) |
| 45 | 47.0% | 47.0% |
| 55 | 46.7% | 46.6% |
| 67 | 26.0% | 26.0% |

- 35세 평균 카드 수 36.3 → 44.8장, 가장 긴 카드 공백 평균/최대 15.7/18일 → 13.7/16일.
- 35세 현금 중앙값(v3 16씨앗): 26,265,500 → 26,378,750원. 씨앗별 차이 중앙값 +0.4%, 범위 -626,500 ~ +779,000원. 29세는 같다. `balance-audit`(옛 시장)는 전후가 같다.

## 한 일

- 데이터: `src/data/lifeCardsV3.ts`(20장), `src/data/lifeCardTimes.ts`(9장의 시간대).
- 표식과 추첨: 위 결정 2·3의 파일.
- 테스트
  - `src/data/content.test.ts`: 20장이 35세부터 뜨고 새 판 목록에 있다.
  - `src/engine/account/lifeCards35Legacy.test.ts` + `lifeCards35Legacy.fixture.ts`: 연결 전(`5d58b806`) 옛 판 추첨 결과(plain·forks)와 한 장도 다르지 않다. 표식 판에서만 새 카드가 뜬다. 35세 반복 비율이 0.3 이하이고 표식 없을 때보다 낮다.
  - `src/ui/lifeCards35.test.ts`: 서버 재생과 클라이언트 카드가 같다, 저장·JSON 왕복 뒤 표식이 남는다, 옛 판은 35세에도 새 카드가 없다, 저장 검사, 나이 전환의 표식 전달.
  - `src/ui/lifeCardArt.test.ts`: 그림 카드 수 기대값을 새 카드 포함 식으로 바꿨다.
- 화면 검사 도구 `tests/life-cards-v3-check.mjs`: 새 판 시드에 표식을 세우고(v2 판 제외) 35세 새 카드 네 케이스(`age35-new-*`)를 더했다.
- 나이 전환 회귀 검사(독립 검수에서 만들지 못한 경로)
  - `src/ui/lifeCards35Ages.test.ts`: v3 시장 시드로 첫 판부터 날마다 23시까지 진행하고 카드를 고르며 29→35→45세(표식 판), 29→35세(표식 없는 판)를 넘긴다. 나이마다 화면 계좌와 서버 `freshLife` 재생 결과가 같고, 표식 판은 35세에만 새 카드가 뜨며 표식 없는 판은 35세에도 새 카드가 없다.
  - 화면 검사 도구에 `age29-to-35`, `age35-to-45` 케이스를 더했다. 실제 빌드에서 흘러간 시간 → 다음 › → 도착 창 → 놀이 화면으로 넘어가며 나이·표식·본 카드 이어짐과 콘솔 예외가 없는지 본다. 35세는 새 카드를 열고 새로고침 뒤 다시 연다.
  - 실행: `npx vite build --mode chapters --outDir out/<폴더> --emptyOutDir` 뒤 `LIFE_BUILD=out/<폴더> LIFE_CASES=age29-to-35,age35-to-45 CHROME_PORT=<포트> node tests/life-cards-v3-check.mjs`.
  - 나이 전환 직후 저장된 계좌에는 `lifeEventDays`가 없다. 제품은 판을 열 때 `src/ui/chapterPlay.ts`의 `prepareLifeAccount`로 나이와 일수를 붙인다. 저장을 직접 고쳐 카드를 찾는 검사는 같은 값을 붙여야 한다(없으면 카드 일정이 비어 한 장도 뜨지 않는다).

## 검수 상태

- 통과: 루트·server `tsc --noEmit`, vitest(src/engine 875, server·tests·scripts 60, src/ui·data·net·tools·edition 1165), `npm run build`, `npm run build:chapters`, `npm run test:assets`, `npm run test:ui`.
- 화면: `npm run build:chapters && LIFE_WIDTH=390|320 node tests/life-cards-v3-check.mjs`. 35세 새 카드 dads-shoes(warm, 가장 긴 글, 수채화), photo-cloud(funny), photo-restoration(money), name-card(awkward)를 390×844와 320×568에서 열었다. 줄바꿈이 어절 단위로 끊기고 두 버튼과 금액이 잘리지 않는다.
- 회귀: 같은 검사의 전체 36개 케이스(29·35·45·55·67세, v2 이어하기 포함)가 두 폭 모두 `PASS life-v3 cards`로 끝났다. 45·55·67세 케이스의 카드는 표식을 세운 뒤에도 그대로 떴다.
- 독립 검수: 메인이 맡긴 검수에서 결함은 없었다. 검수자가 나이 전환 경로를 만들지 못해 위 회귀 검사로 남겼다.
- 나이 전환: `lifeCards35Ages.test.ts` 2개 통과(표식 판 29세 고름 2·새 0, 35세 5·새 3, 45세 2·새 0 / 표식 없는 판 35세 12·새 0). 화면 검사 `age29-to-35`(본 카드 36장 이어짐, 35세 새 카드 「물렸다는 게 뭐니」 열림·새로고침 뒤 다시 열림), `age35-to-45`(본 카드 80장 이어짐) 모두 PASS, 콘솔 예외 없음.
- 검수자 재현의 `invalidProgress`는 제품 결함이 아니다. 검수 파일이 `createChapterProgress`에 계좌 복사본을 넘겨 복구 상태(`initializeRecovery`)가 화면 계좌에 반영되지 않았고, 첫 선택의 초안 적용이 실패해 멈췄다. 제품 첫 판처럼 원본 계좌를 넘기면 같은 경로에서 실패가 없다(복사본: 성공 0·실패 76, 원본: 성공 3·실패 0).

## 다음 할 일

1. 사용자에게 35세 카드 화면을 보여 주고 병합과 공개 여부를 확인받는다.
2. 공개할 때는 새 판 표식을 아는 서버를 게임보다 먼저 배포한다.
3. 배포 뒤 공개판의 새 판에서 35세 카드를 확인하고 #356을 닫는다.

## 독립 검수

- 검수자: tester-356 (제작에 참여하지 않음). 결과: pass
- 기준: origin/main 1dfd6f9d, 검수 HEAD 9c1db135(94dae663 포함, 이후 main 차이는 #375 기록뿐). 빌드 `out/chapters-merged`.
- 판정: 통과. 재현되는 결함 없음.
- 병합 대조: `git diff 94dae663`은 생활 카드 35세 관련 24개 파일뿐이다. 매도 반응(#371)·매도 종목 상승 알림(#374) 소스는 건드리지 않았다.
- 화면: 390·320 캡처에서 기존 `watercolor-choice`와 새 카드가 같은 창 틀(생활 머리·×·본문·버튼 두 개)이며 줄바꿈·버튼 잘림 없음. `out/shots-merged/{390,320}/`.
- 직접 조작(390, 임시 스크립트 `out/review-merged/review.mjs`, 로그 `run1.txt`, 캡처 `out/review-merged/shots/`): 「수학여행 필름」 두 장 인화 선택 시 현금 20,606,000에서 20,600,000(-6,000), 원장 1건, 기록 chosen 56과 일치. 새로고침 후 이중 결제·재노출 없음. ×와 Esc는 같은 상태로 닫히고 새로고침 후 다시 뜨지 않음. 열어 둔 채 새로고침하면 두 번 모두 창 1개로 다시 뜸.
- 겹침(#374 알림·#371 반응): 코드 판독만 했다. 카드가 열려 있으면 App.tsx 팝업 효과가 먼저 반환해 상승 알림·큰 변동 반응이 뜨지 않고, 예약 카드는 보이던 알림을 닫고 열린다. 실제 빌드 재현은 하지 않았다.
- 카드 20장 읽기: 개연성·금액(-100,000~+10,000) 문제 없음. 의견: 「아빠 발은 몇이지」가 운동화 이야기인데 책상 위 목걸이 줄·휴대폰 수채화를 빌려 쓴다. 「생일 초도 빨강과 파랑」은 두 선택의 값이 같아 맛만 다르다.
- 미검증: 320 폭 직접 선택·Esc, 두 번째 선택지(파일로 받는다) 직접 선택, 겹침의 실제 빌드 재현.
- 병합 뒤 검사(메인, 9c1db135): 루트 vitest 2,113개, 서버 vitest 148개, 루트·서버 타입, `test:ui`, `test:assets`, 화면 검사 7개 케이스(390·320) 통과. 이후 합친 1dfd6f9d는 배포 기록 문서뿐이다.
