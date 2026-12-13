# 은퇴 준비와 재기 공개 반영

[기능 인수인계](life-recovery.md) · [PR #219](https://github.com/dhkim1522/stuck-again-today/pull/219) · [플레이와 지표](../../docs/game-2.0/life-recovery-audit.md)

## 목표와 반영

2.0을 기존 루트에서 유지한다. 새 판에만 시장과 생애 규칙을 적용하고 기존 저장은 시작한 시장의 다음 장으로 이어 간다. 첫 안내 뒤 직접 확인한 결산만 유예에 포함한다. 20시 결산은 저녁의 입금·절약 전에 확정하며 실제로 상환한 뒤 정상 결산을 거쳐 첫 재매수를 기록한다.

- 제품 커밋 `1baa04e`와 병합 `0eb6bb3`의 Git 트리 `dd24242e52b91c0738bca2e05cf4137bfdfa0588`가 같다. `npm run build:chapters`로 다시 만든 폴더를 독립 검수한 정적 빌드와 전부 대조했다.
- 서버 DB 변경은 없다. API Worker `731aa461-f528-4f31-8762-2a51bc7e91c6`에 시세 파일 1,296개를 추가한 뒤 랭킹 읽기 응답을 확인했다. 2.0 웹 Worker `06edc8a4-ba26-427c-9979-f464d63bb215`에 정적 파일 5개를 교체하고 292개를 재사용했다. 별도 테스트판은 변경하지 않았다.
- 공개 주소는 https://stuck-again-today.dhplay.workers.dev/ 이며 실행 파일은 `index-BXvv8oqS.js`와 `index-52DRZnkb.css`다. 시장의 버전과 가격이 달라 현재 순위는 새 시장의 기록끼리 집계한다. 이전 판은 구판 등록과 재생을 유지하며 이전 점수도 DB에 보존한다.

## 공개 검수 완료

- 공개 루트와 서비스 워커·매니페스트를 포함한 297개 일반 파일이 모두 로컬과 SHA-256이 일치했다. 홈 화면 아이콘 7개와 설치 주소, 공개 랭킹 API 읽기 응답을 확인했다.
- Chrome 159에서 320×568, 390×844 크기로 기본 화면 58개, 다섯 나이의 후속 발표 및 가격, 은퇴 예산·지급 유예·파산 정리·확인 전 재접속·정리 전 자산 표시·가게 마감·절약·장부·잠자기와 효과음 설정을 확인했다. 390px에서 채무 15,000원 → 마감 보수 8만 원 → 09시 매수 제한 → 20시 정상 결산 → 다음 날 땅속자원 851원 1주 체결과 복귀를 확인했다. [결산](../../docs/screens/game-2.0/life-recovery/play-liquidation-390.png) · [저녁](../../docs/screens/game-2.0/life-recovery/play-evening-320.png) · [재매수](../../docs/screens/game-2.0/life-recovery/play-rebuy-390.png)
- 검수용 저장은 브라우저에 격리하고 공개 랭킹 등록을 차단했다. 검증 서버에서 새 생애를 만들어 완주와 기록 귀속을 확인하는 검사는 로컬 D1에서 진행했다. 실제 기기와 스피커 청감, 완전한 네트워크 단절, 실사용자 만족도는 평가하지 않았다.
- 원본 산출물은 기능 작업 트리의 `out/life-recovery/integrated/public/summary.json`, `logs/public-*.log`, `screens/news-public/`에 있다. 아래 명령은 저장소 루트에서 공개 동작을 재확인한다.

```sh
site=https://stuck-again-today.dhplay.workers.dev/
BASE="$site" npm run test:ui
NEWS_SITE="$site" NEWS_QUICK=late node tests/chapter-market-shock-series-check.mjs
RECOVERY_SITE="$site" RECOVERY_SHOTS=out/life-recovery/integrated/public node tests/chapter-recovery-play.mjs
```

## 다음 검토

배포와 필수 경로 검수는 마쳤다. 이후 밸런스 검토에서는 파산 후 남은 거래일, 다음 월세, 실제 매수까지의 근무·휴식 비중을 나눠 본다. [성향과 대응별 결과](../../docs/game-2.0/life-recovery-results.csv)를 기준으로 삼는다.
