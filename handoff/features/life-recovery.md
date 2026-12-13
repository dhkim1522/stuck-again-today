# 2.0 생활비와 재기

[작업계획서](../../docs/game-2.0/recovery-plan.md) · [기준판 검수](../../docs/game-2.0/balance-audit.md) · [이야기 기준](../../docs/game-2.0/play-flow-guidelines.md)

## 범위와 원칙

- 출발점은 `37520f6`이다. 새 판의 시장·후속 기사와 생활·은퇴·파산·재기·도트·소리·회고를 한 생애에서 연결한다. 이전 시장은 시세·정산·약속·계좌와 서버 입력 검증을 보존한다. 이전 판의 음수 잔고에 파산 판정을 소급하지 않는다.
- 오전에 주식과 현금을 확인 → 월급과 필수 지출 반영 → 20시 결산에서 생활비 확인 → 매도할지, 저녁을 쓸지, 쉴지 선택 → 다음 날 장부와 다음 나이 → 회고. 20시 뒤 소득을 이미 지난 결산에서 빼거나 더하지 않는다. 장 전환 사이의 해에는 임의의 생활비·소득·납부 이력을 만들지 않는다.
- UI 변경은 같은 조건의 전후 비교와 사용자 승인이 선행된다. 파산·탈출은 실제 결산과 행동으로 판정하고, 현금 부족과 지급 불능을 구별한다. 돈 때문에 인물 관계나 활동 결과를 짐작하지 않는다. 대리운전과 노후 일거리, 저녁 생활 카드와 결산, 주말 약속과 잠자기, 시간 넘기기·오프라인 복귀, 거래·매도 정리, 서버 재생과 랭킹을 함께 확인한다.

## 기획 단계 경로 검토

| 앞선 사실 | 다음 선택과 확정 기록 | 확인할 결과 |
|---|---|---|
| 29세 결산에 현금 부족, 주식 처분 여력 있음 | 매도, 대리운전 완료 또는 잠자기 | 매도 체결과 실제 보수만 반영. 일을 시작하지 않은 판의 35세에는 일한 기억을 만들지 않는다. |
| 35세의 생활비 부담, 45세 돌봄 이력 유무 | 지출 조정, 일, 기존 약속 중 실제 선택 | 지출 적용일과 보수 시각, 계약·동행 이력 분리. 거절하거나 약속만 한 경우 참석·비용·회고가 따라오지 않는다. |
| 55세 말 자산 점검 | 마지막 체결 → 20시 일괄 매도 → 67세 아침 | 예상 평가액과 실제 이월액 구분. 현금화만으로 자산 부족이 해결됐다고 말하지 않는다. |
| 67세 일자리와 상환 | 근무·생활비 절약 또는 쉬기 → 재투자 가능 혹은 상환 중 | 파산 경험, 상환 완료, 실제 재매수를 분리한다. 끝날 때 유예 중인 사람의 파산이나 회생을 확정하지 않는다. |

## 진행 상황

[공개판 재현과 전후 21,000판](../../docs/game-2.0/life-recovery-audit.md) · [화면 비교](../../docs/game-2.0/life-recovery-preview.md) · [일대기·도트·사운드 설계](../../docs/game-2.0/stories/recovery-memories.md)

2026년 12월 13일 사용자가 55세 자산 탭, 재정 위기 결산, 67세 저녁의 세 가지 비교 시안을 승인했다. 2시간 8만 원 일거리, 30분간 7일 절약 계획, 결산 안내 뒤 5회 직접 확인을 적용한다. 비축액이나 근무 횟수는 강제하지 않는다. 주간 실험의 3시간 근무는 제품에 적용하지 않는다. 직전 판은 `previousRetirementLifeMarkets`와 그 별칭 `lifeMarkets`다. 새 판은 `recoveryLifeMarkets`를 사용한다.

### 구현 담당자 공통 경계

- 새 판에는 `isRecoveryLifeMarket(market)`와 `account.recovery`를 사용한다. 검증 서버와 브라우저, 재생 도구가 같은 엔진 함수를 부른다. 신규 시세는 `recoveryLifeMarkets`, 직전 시세는 별도 매니페스트로 고정한다.
- `src/engine/recovery.ts`의 `recoveryStatus(account, world, at)`는 phase, unpaid, remaining, adjusted, saved, shifts, firstRebuy를 준다. `canConfirmRecoveryClose(account, at)`와 `confirmRecoveryClose(account, world, at)`는 실제 해당 저녁의 결산 확인에만 쓴다. 지급 불능 첫 확인 뒤 다섯 번의 별도 거래일 결산에서 지속될 경우 주식을 한 번 정리하고 잔여 적자의 절반을 생애 한 번 조정한다. 이후 입금은 음수 잔액에 바로 반영한다. 잔액이 회복되고 정상 결산을 마치면 새 매수를 허용한다.
- `canTakeRecoveryEvening`과 `completeRecoveryEvening`의 인자는 account, world, at, deadline, action이고 완료 시 to, cash를 쓴다. 입력 kind는 recoveryClose, shopShift, budgetWeek이며 at을 전달한다. 저녁 행동은 20~23시 직전, 마지막 거래일 제외. 기존 직장인 대리운전, 67세 가게 마감(120분·8만 원), 일주일 지출 줄이기(30분·다음 7일 하루 1만 원 절약, 유료 경마 제한)는 같은 저녁에 중복하지 않는다. 상환 중에도 생활과 무료 관전 가능. 선택한 시각만큼 시간을 반영한다.
- 장부의 shopShift, recoveryAdjustment는 수입과 채무 조정을 구별한다. budgetWeek 선택 자체는 0원이며 실제 생활비 인하만 living.saved에 남긴다. monthly 집계는 월경계를 잘라 실제 날짜에 귀속시킨다. `account.recovery.events`의 age, date, minute, kind, amount와 파산 상세로 일대기를 구성한다. 매일 일한 기록의 반복은 한 나이에 묶는다.

## 통합 전 실험 기록

1. `73debcb`까지의 옷장과 상점 변경을 포함했다. 시뮬레이션 기준은 `37520f6`으로 두 커밋 사이에 시장이나 경제 계산 변경은 없다. [비교 시안](../../docs/game-2.0/life-recovery-preview.md)에 관한 사용자 승인을 받아 구현 담당자에게 전달했다.
2. 경제 실험은 `out/life-recovery/lab`에 격리했다. 별도 사본이 없는 환경에서는 [실험 재현](../../docs/game-2.0/life-recovery-audit.md#실험-재현)을 따른다. 원본 계좌·서버·도구와 실험의 차이는 [패치](https://github.com/dhkim1522/stuck-again-today/blob/a2ac47e6812c84d9de724e2c1af466a442a90184/docs/game-2.0/experiments/life-recovery.patch)에 보존했다. 별도 사본에 적용해 16개 변경 파일 일치를 확인했다. 이전 실험 변경분과 절차는 통합 직전 커밋 `a2ac47e`로 복원한다. 제품 코드가 적용된 브랜치에 실험 패치를 덧붙이지 않는다. `budgetCoversRace`는 금요일 저녁에 시작해 토요일부터 적용되는 절약도 처리한다.
3. 실험판은 `src/ui/chapterPlay.ts`의 commitCommand에 20시 직접 확인과 저녁 행동을 연결하지 않았다. 기존 장 마지막 날 20시는 settle만 허용한다. 서버와 UI가 같은 시각의 입력을 남겨야 한다. 생활비 할인을 월경계에 배분하고 같은 날 저녁 보수와 채무 조정액을 별도로 읽는다. 검증 서버의 매니페스트 등록과 신규판 활성화는 함께 검증한다. 서버에는 직전 시장도 그대로 남긴다.
4. 기존 1,400판의 판별 SHA-256이 이전 검수와 동일했다. `out/life-recovery/sim` 아래 legacy-10500, candidate-10500, comparison에서 한글 CSV·원자료를 확인한다. 초기 후보에서 파산 620판 중 자격 회복 71판, 재파산 63판이다. 소득이 생겨도 필수 생활비를 남기지 않으면 다시 파산하기 쉽다. 실제로 같은 행동을 여러 번 누르게 하는 문제도 남는다.
5. `npm run build:chapters`, `npm test -- --maxWorkers=2 --testTimeout=45000` 742건, 서버 99건, 실험 계좌·장 전환·서버 106건 통과. 서버와 장 전환 일부는 동시 부하로 제한 시간 초과가 있어 작업 수를 줄여 다시 확인했다. 서버 기록 시세 6,186개가 이전판과 바이트 단위로 같고 신규 1,296개를 만들었다. 실험판에서 전일 시세를 빠뜨린 검사는 실제 API 복구 순서로 수정해 통과했다. 기존 저장·월 장부·20시 결산과 초점 복귀 검사가 통과했다.
6. 시장 자동 검사 `NEWS_QUICK=late NEWS_MARKET=recovery node tests/chapter-market-shock-series-check.mjs` 및 `NEWS_MARKET=public`에서 5개 발표 직전·직후 및 분봉, 320·390px 캡처를 확인했다. 67세 시범안 뒤 실제 거래·관망과 10월 명단을 별도 확인했다. 시장 변경 빌드 이후 옷장 UI가 합쳐졌으므로 최종 제품 빌드에서 뉴스·관련 주문, 연계 생활·음향·시안·엔딩, 오프라인 복귀와 랭킹·저장 호환을 다시 확인한다. 같은 판의 29세부터 67세 회고까지 독립 검수도 남았다.

### 독립 검수와 추가 실험

- 별도 검수자가 계좌 및 서버 재생 5건을 직접 실행했다. 현금과 순자산이 모두 0원이면 유예 대상이 아니고 현금 −1원에 순자산도 음수이면 유예 대상이다. 10거래일 오프라인 경과와 JSON 왕복 뒤에도 남은 기회는 5회였다. 이 확인은 실험 엔진의 상태와 판정을 다룬다.
- 유예 중이더라도 이전에 재투자 자격을 회복했다면 첫 매수도 기억하도록 실험 엔진을 고쳤다. 기존 실험과 별도로 파산한 620판을 다시 재생해 32판의 기록을 정정했다. 재매수는 총 61판이다. `out/life-recovery/sim/candidate-corrected`, `comparison-corrected`의 자료가 최신이다. 10,500쌍의 CSV 대조에서 바뀐 열은 이 32건의 재매수 여부뿐이다. 기존 실험용 패치에는 이미 수정이 들어 있다.
- 620판의 첫 파산 시점에서 행동을 바꿔 비교했다. 생활비 140만 원을 채우려고 계속 근무하면 재투자 자격은 446판이 회복하나 실제 재매수는 6판에 그친다. 일하거나 절약하지 않은 저녁 중앙값은 0회였다. 이 대응을 강제하지 않는다. [실험 문서](../../docs/game-2.0/life-recovery-audit.md)와 [재생 도구](https://github.com/dhkim1522/stuck-again-today/blob/a2ac47e6812c84d9de724e2c1af466a442a90184/docs/game-2.0/experiments/life-reserve.patch)에 경로와 조건을 남겼다.
- [유예 5회와 10회 비교](https://github.com/dhkim1522/stuck-again-today/blob/a2ac47e6812c84d9de724e2c1af466a442a90184/docs/game-2.0/experiments/life-grace.patch)에서 10회면 파산이 102판 줄지만 그중 80판은 유예 중에 엔딩을 맞는다. 5회 유지가 다음 검수 기준이다. 엔딩 날 자동 결산을 제외하는 경계는 10회 후보에서 첫 파산 3판·재파산 1판을 막았다.
- [구판 저장 브라우저 검사](../../tests/chapter-recovery-compat-check.mjs)는 `37520f6`의 2.0 빌드와 이 브랜치의 2.0 빌드가 필요하다. `RECOVERY_COMPAT_OLD_BUILD`에 구판 빌드 디렉터리를, `RECOVERY_COMPAT_NEW_BUILD`에 후보 빌드 디렉터리를 지정하고 `node tests/chapter-recovery-compat-check.mjs`로 검사한다. 구판에서 같은 origin으로 후보에 이어 하기 전 서비스 워커와 캐시를 비운다. 실제 업데이트 설치와 오프라인 캐시 검수는 출시 대상 빌드에서 따로 해야 한다.
- 67세 파산 후 35만 원 목표, 연속 5거래일 안에 3회까지 3시간 12만 원 근무로 비교했다. 첫 재매수 389판, 휴식 중앙값 11회지만 재파산 351판이며 한 달 비축보다 실제 근무 시간도 늘었다. 이 조합은 실험용이고 [시안](../../docs/game-2.0/life-recovery-preview.md)은 2시간 8만 원을 가정했다. 35만 원 참고액만 보이거나, 근무 방식을 조정하는 선택은 이후 검수에서 분리해 평가한다. [실험 변경분](https://github.com/dhkim1522/stuck-again-today/blob/a2ac47e6812c84d9de724e2c1af466a442a90184/docs/game-2.0/experiments/life-weekly.patch)과 `out/life-recovery/weekly/results/three-way.json` 참고.
- 마지막 검수자는 실험 패치를 새로 적용한 사본에서 재매수 회귀를 포함한 계좌 검사 4건을 통과했다. 10,500쌍 정정 전후와 유예·비축·주간 실험의 원자료와 집계가 일치했다. 4개 실험 패치를 문서 순서로 적용한 뒤 해당 변경 파일이 검수 사본과 동일함을 메인이 대조했다.
- 29세 [구판 저장](../../docs/screens/game-2.0/life-recovery/saved-before-390.png) → 후보에서 이어하기 → 추가 체결 → [재진입](../../docs/screens/game-2.0/life-recovery/resumed-balance-390.png)이 통과했다. `index-D22MoKo5.js` → `index-D1myluiY.js`, 08시 43,850원, 2주, 현금 4,887,300원, 매수 내역 두 건과 시장 식별값이 유지됐다. 이후의 통합 작업은 [PR #219](https://github.com/dhkim1522/stuck-again-today/pull/219)에서 추적한다.
