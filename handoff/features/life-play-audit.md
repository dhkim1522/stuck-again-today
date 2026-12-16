# 2.0 전 생애 플레이와 시급제 체감 검수

2026-12-16 · 기준 `aa1f7f8` · 공개 웹 2.0의 플레이 진단과 다음 실험 제안. 제품과 경제 규칙을 변경하지 않는다.

## 범위

- 로비 새 게임에서 29세부터 은퇴 후 엔딩까지 확정한 기록, 나이 전환, 재접속을 확인한다. 첫 주의 매수·관망, 후반 시장 발표와 위기 경로는 독립적으로 재생한다.
- 동일한 시장·의사결정 번호에서 구 정액제와 시급제를 비교한다. 시뮬레이션과 화면에서 본 플레이를 구분하고 선택과 결과 사이의 거리, 근무 반복을 검토한다.
- 기획 후보는 미승인 상태다. UI나 제품 구현을 포함하지 않는다.

## 결과

[장면별 플레이 진단과 실험 제안](../../docs/game-2.0/life-play-audit/README.md) · [3,500회 판별 결과](../../docs/game-2.0/life-play-audit/runs.csv) · [실험용 패치](../../docs/game-2.0/life-play-audit/hourly-wages-replay.patch)

- 기준 `aa1f7f877c6cfdff610e97d44ae358b4f1abc5e4`에서 메인과 개발·독립 검수 2인이 정책 기준을 확인했다. `npm run build:chapters` 통과. 작업 폴더의 새 빌드는 `index-Dm_0DJyT.js`였고, 최종 화면 근거에는 기존 공개용 정적 빌드를 사용했다. 공개 주소에서 받은 `index-CxcTw3i-.js`와 `ChapterApp-R7Sjl92T.js` 둘 다 파일 내용이 일치했다.
- Chrome 320×568 새 게임 → 29세 월말 표 공유 → 35세 후배와 검산 → 45세 가족 병원 역할 분담 → 55세 인계 약속·시연 → 67세 20시 4분 가게 마감 → 마지막 아침·일대기에서 보수 6만 원과 최종 자산 35,165,000원을 확인했다. 앞선 390×844 새 빌드 자동화는 45세에서 응답이 멈춰 중단했다. 동일 현상이 공개용 320×568 완주에서는 재현되지 않았다. 390×844 공개용 별도 A 경로는 검수용 시작 저장과 1주 보유에서 소개팅·차 약속·주거·마지막 카페·엔딩까지 통과했다.
- 첫 주 매수와 관망, 대형 사건 5건, 2배속·주문·저장 실패와 재시도·복귀, 생활·결산·잠자기 통과. 파산 경로의 원본 검사는 공통 탭 배경색이 예전 기대와 달라 320px에서 실패했다. 진단 사본에서 `checkButtonColors`의 색과 대비 단언을 제외하고 320·390px 유예와 정리, 근무, 절약 및 390px 채무 15,000원 상환 후 851원 1주 재매수와 저장을 확인했다. 색상·대비는 미통과로 남긴다. 원본 검사를 수정하지 않았다.
- 시급·회복 단위 33건과 임시 재생본 타입 검사, 패치 적용 가능 여부를 확인했다. 1,050판씩 세 조건의 매도·보유 대조군 700판은 판별 결과가 일치했다. 현행 소득 우선 350판씩에서 67세에 실제로 일한 판의 근무 중앙값은 20시 26.5회, 20시 4분 123.5회, 22시 174회였다. 29세부터 두 부업 규칙을 같이 바꿔 은퇴 시작금이 달라진다. 실제 사용자 표본, 일반 속도로 장시간 연속 플레이, 모든 시장·선택 조합, 실기기와 운영 계정 등록은 검수 범위에 포함하지 않았다.

## 재현

기준 커밋에 의존성을 갖춘 별도 실험용 사본에서 실행한다. 브라우저 자동화는 화면 조작과 검수용 시계 이동을 섞는다. 아래 재기 검사의 원본은 색상 검사에서 중단될 수 있다.

```sh
npm run build:chapters
STORY_WIDTH=320 STORY_RECOVERY=1 node tests/blind-date-life-play.mjs
STORY_BUILD=out/chapters node tests/blind-date-life-play.mjs A
node tests/chapter-scheduled-company-news-check.mjs
NEWS_QUICK=late node tests/chapter-market-shock-series-check.mjs
node tests/chapter-daily-play-check.mjs
node tests/chapter-recovery-play.mjs
npm test -- --maxWorkers 1 src/engine/recovery.test.ts src/engine/sideJobWages.test.ts
```

다음 명령의 PATCH는 이 보고서와 같이 저장한 패치 파일의 절대 경로다. 패치는 실험 사본에서만 적용한다. 현행 기본 검사 도구에는 구 정액제 경로가 남아 있다.

```sh
git apply --check "$PATCH" && git apply "$PATCH"
AUDIT_WAGES=fixed node --import tsx src/tools/balance-audit-recovery.ts run 150 out/fixed 0 recovery
AUDIT_START=earliest AUDIT_WAGES=hourly node --import tsx src/tools/balance-audit-recovery.ts run 150 out/hourly-earliest 0 recovery
AUDIT_START=20:04 AUDIT_WAGES=hourly AUDIT_RESPONSE_FILTER=income node --import tsx src/tools/balance-audit-recovery.ts run 150 out/hourly-2004 0 recovery
AUDIT_WAGES=hourly node --import tsx src/tools/balance-audit-recovery.ts run 150 out/hourly-22 0 recovery
```

각 폴더의 `runs.json`에서 결정 번호 0~149, 성향 7종, 대응을 키로 비교한다. 번호를 3으로 나눈 나머지가 0이면 매도, 1이면 소득, 2이면 보유다. 표의 67세 근무 횟수는 마지막 장 `work.days > 0`인 판을 모아 집계했다. 파산·자격 회복·재매수는 각각 한 번 이상 경험한 판을 센다.

## 다음 검증

동일한 67세 직전 저장에서 미지급 분 이월과 근무 예약을 따로 비교한다. 절약·약속·자정·연간 결산·중간 종료 후 복귀를 포함한다. 투자 비교는 종목 수와 매매 간격을 맞춘다. 두 번째 생애를 시작할 이유가 생기는지 첫 매도 뒤 동기와의 경쟁을 소규모로 검토한다. 제품 변경은 미승인이고 배포 대상은 없다.
