# 2.1 후속 작업 검수 전

기준 커밋 4b90da28, 시계 패치 원본 8db2da63. 아래는 모두 **검수 전**이다. 이번 변경은 커밋 훅의 원격 확인 실패로 아직 커밋 번호가 없다. 최종 변경이 모두 포함된 작업 폴더에서 검사한다. 이미 수정된 폴더에 패치를 다시 적용하지 않는다.

## #323 시계와 지켜보기

- `npm run build:chapters` 뒤 `node tests/employment-play.mjs`, `node tests/early-retirement-play.mjs`, `node tests/bridge-scenes-play.mjs`, `node tests/lunch-bet-play.mjs`. 알림을 먼저 닫은 뒤 마감 직전 같은 카드 재진입, 선택 뒤 진행, 야근·희망퇴직 다음 날 아침과 점심 내기 결과를 확인한다.
- `CLOCK_SHOTS=out/clock-followup node tests/chapter-clock-rules-check.mjs`. 390·320에서 금요일 밤, 자동 진행 꺼짐·켬, 카드가 열린 채 숨김·새로고침·여러 탭, 복귀 요약 금액과 20시 결산 순서, 지켜보기 급등락 종목·5거래일 상한, 기존 저장 불변을 확인한다. 순위 영향은 서버 허용 경계와 진행 속도를 함께 본다.

## #320 결과 장면

- 같은 빌드에서 `node tests/life-cards-v3-check.mjs`, `node tests/returned-story-play.mjs`, `node tests/three-days-play.mjs`, `node tests/proof-room-story-play.mjs`와 위 네 경로를 확인한다. 390×844와 320×568에서 시계 감기 → 장소와 시각 → 자막과 실제 지출 → 닫기 → 결산·속보 순서를 대조한다. 그림 디코딩 지연, 읽는 중 숨김과 새로고침, 이중 입력, 금액 중복, 키보드 초점과 줄바꿈도 본다.
- 새 그림과 기존 제품을 같은 조건에서 대조한다. 원화 비교표는 실제 게임 화면 검수를 대신하지 않는다.

## #322 결산과 #321 이야기

- `node tests/life-playthrough.mjs --run bankrupt-dating --from 29 --until 35 --out out/playthrough-3`. 29세 1월 28일, 35세 2월 3일 저녁 소개팅을 1·2배속에서 확인하고 교제 중 파산까지 본다.
- `node tests/life-playthrough.mjs --run alone --from 29 --until 67 --out out/playthrough-3`를 long-partner, hidden-contact, big-loss에도 반복한다. 결산 한 줄의 실제 연간 빈도와 [검수표](../../docs/game-2.0/revamp/7-final-playthrough.md) 가·나·다의 재생 기록, 화면과 소리를 독립 검수한다.

## 원격 확인과 증빙

- `npm --prefix server test`에서 125건 통과, 1건 실패, 22건 건너뜀. `accountSaveMigration.test.ts`와 `verifiedLifeClaim.test.ts`는 로컬 D1 준비 중 `listen EPERM`으로 실행이 막혔다. 서버 실행이 가능한 세션에서 저장 마이그레이션과 기록 등록을 다시 확인한다.

연결이 복구되면 `npm run policy:start`와 `npm run --silent roadmap:next`로 기준을 다시 확인한다. 실제 화면을 본 독립 검수자가 누락된 UI 근거를 채우고 커밋별 지문을 확인한다. `node scripts/policy/ui.mjs check $(git merge-base HEAD origin/main) HEAD push`는 검수 전이다. 푸시, 승인 자료 작성, 병합·배포는 이번 범위에서 제외한다.
