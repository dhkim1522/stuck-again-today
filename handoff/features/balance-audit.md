# 공개 2.0 전 생애 밸런스 검수

[결과와 적용 범위](../../docs/game-2.0/balance-audit.md) · [전 생애 시뮬레이션](../../src/tools/balance-audit.ts) · [시장 진단](../../src/tools/balance-audit-market.ts) · [자산과 첫날 저녁 회귀](../../tests/chapter-budget-check.mjs)

## 결정 및 경로

- 기준은 공개판 배포 기록까지 반영된 `a1f1f00`이다. 작업 중 반영한 `e667efe`는 옷장 시안 문서만 추가했다. 시장·거래·생활비·계좌와 저장 포맷, 일일 마감 시각, 1.x 가계부는 유지했다. 새 API 배포는 없다.
- 29세 금요일 2월 13일에 명절 선택 보류 → 잠자기 → 19일로 넘기기 → 주말 요약 → 자산 탭. 수입 32만 원과 생활 카드 지출 20만 원을 각 탭에서 한 번씩 집계한다. 수입과 지출이 같아도 각각 남는다. 지난달 기록, 예정 월급, 0원 기록은 현재 월의 두 카드 금액에 섞이지 않는다. 로비와 이어하기 후에도 같은 장부로 계산한다.
- 장중 옷장 구매 → 20시 결산 → 자산 탭에서 해당 월 지출 확인. 옷값은 원래 한 번만 차감됐다. 첫 아침 자동 생활비를 제외하는 기존 기준을 유지하고 07시 직접 구매부터 마감 전 구매까지 생활 지출에 넣었다. 20시 정각 결산보다 늦게 실행한 구매는 마감에 소급하지 않는다.
- 첫날 동기 저녁을 열고 20시 이후에 참석 → 결산에는 20시 총자산과 실제 결제 시각·비용을 함께 표시 → 현시점 계좌와 다음 거래일 동료의 반응으로 이어진다. 참석·거절·미선택 기록은 기존 규칙을 사용한다. 장중 결제와 마감 이후 결제 모두 저장된 돈과 투자 손익에는 변화가 없다.

## 재현 및 검수

- 전후 각각 1,400판, 한 판 1,291거래일을 실행했다. 233판이 67세에 순자산 0원 이하를 경험했다. 판별 결과와 요약은 전후 바이트 단위로 일치했다. 90,936건의 카드 월별 자료에서 수정한 집계의 오차는 0원이다. 결과물은 작업 폴더 `out/balance-audit/{baseline,after}`, `comparison.csv`, `baseline-market.json`, `card-month-verification.json`이다.
- 재실행 명령과 성향별 비교는 결과 보고서에 있다. `npm run typecheck`, `npm test -- --maxWorkers=3`(65개 파일, 733개 검사), `npm run build:chapters`, `node tests/chapter-store-check.mjs`, `node tests/chapter-settlement-focus-check.mjs` 통과. 브라우저 검사는 임시 프로필로 실행한다. `BUDGET_BEFORE_BUILD=out/balance-before-build node tests/chapter-budget-check.mjs`로 320×568·390×844에서 두 빌드를 비교한다.
- 실기기, 소리, 장기간 이탈률은 미검증이다. 하락 순위만으로 수익이 커지는 현상과 각 장 후반의 큰 사건 공백은 후속 기획 검토 대상으로 남긴다. 시장 실험은 새 규격에서 하고 구판의 가격 재현을 보존한다.
- `index-D22MoKo5.js`에서 위 두 폭의 수정 전후 검사에 통과했다. `node tests/chapter-daily-play-check.mjs`에서 장중 매매, 나가기 저장 실패·재시도, 구형 배속·기사 복귀, 소리 설정과 복원 무음도 통과했다. 실제 기기 청감은 별도다. `out/balance-audit/budget-browser-with-wardrobe.log`와 `budget-shots/`에서 확인할 수 있다.
