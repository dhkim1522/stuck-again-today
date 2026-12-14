# 시급제 부업과 퇴근하기

## 플레이 흐름

- 평일 저녁 결산 → 생활하기 → 부업 → 상세에서 수락 → 근무 → 퇴근 또는 자정 자동 종료 → 공통 완료 창 → 집에서 장부 확인·잠자기. 기존 나이 조건에 따라 29~55세에는 대리운전, 은퇴한 67세에는 가게 마감이 열린다. 첫날 안내, 약속, 장 마지막 날, 절약과의 중복 제한, 20시부터 23시 전까지의 수락 조건을 유지한다.
- [화면 비교](../../docs/screens/game-2.0/job-receipts/clock-out-comparison.png) 뒤 처음 공개한 화면은 하단에 근무 경과와 퇴근하기를 표시했다. 사용자는 이후 중앙 표시를 선택했다. 상단 게임 시계는 유지한다. 시급과 근무 조건은 수락 전, 보수는 완료 후 읽는다. [앞선 완료 창 제안](evening-shifts.md)을 두 부업에 공통 적용하고 대리운전 영수증 그림은 [도트 승용차](../../docs/screens/game-2.0/job-receipts/driver-icon-record.md)로 바꾼다.
- 게임 1분은 현실 125ms로 흐른다. 20시 시작은 자정까지 최대 30초, 22시 시작은 최대 15초다. 기기의 움직임 줄이기를 쓰면 그림의 움직임을 줄이고 경과 표시와 퇴근 선택은 유지한다. 절약, 경마, 주식 손익 표시는 그대로다.

## 확정 규칙과 기록

- 모든 부업의 시급은 2만 원이다. 시작 분부터 온전히 채운 시간만 돈으로 계산한다. 실제 일한 분과 종료 시각은 유지한다. 59분 0원, 60~119분 2만 원, 120분 4만 원이다. 20시 1분에 시작하면 자정까지 239분이므로 6만 원이다. [수치](../../src/data/sideJobWages.ts) · [계산](../../src/engine/sideJobWages.ts) · [경계 검사](../../src/engine/sideJobWages.test.ts)
- 신규 근무는 시작할 때 전액을 확정하지 않는다. 퇴근을 누르거나 자정이 되면 한 번 정산한다. 앱을 닫아 둔 시간은 가산하지 않고 저장된 근무 경과에서 재개한다. 이미 정산된 구판 기록에는 새 시급을 소급 적용하지 않는다.
- 이전 버전은 대리운전 30분에 2만 원, 가게 마감 2시간에 8만 원이었다. 새 방식으로 20시부터 자정까지 일하면 하루 8만 원, 20일 가정 시 160만 원이다. 직장인 하루 최대치는 기존의 네 배, 은퇴 후 최대치는 이전과 같다. 월급·주가·생활비는 그대로다.

## 검수 기록

- 임시 빌드에서 가게 수락을 저장하는 동안 결과 창이 장면보다 먼저 열리는 문제를 발견해 저장 중 분기를 보완했다. 수정 후 320×568, 390×844에서 초기 노출 없이 해당 작업 종료 시 확인 창 하나가 열리는 것을 재검사했다.
- 20시부터 22시 59분까지의 시작 분 180개와 실제 0~30,001ms의 조합 총 5,400,360건을 별도로 대입해 자정 상한, 한 시간 단위 버림, 종료 분을 확인했다. 이는 정산식 검사이며 플레이 횟수는 아니다.
- 첫 대리운전 검사에서 근무 저장과 첫 렌더 순서에 따라 시동음이 빠졌다. 시작 의도를 미리 표시하고 새 근무 효과음을 배경 로딩에서 분리했다. 연출 중 수입음 없음, 실제 수입 발생 시 한 번 재생, 0원·재열기·구판 기지급에서 반복 없음, 맑음·빗길을 확인했다. 아주 긴 부재 뒤 연간 결산을 기다리는 검사는 복귀 요약 분기도 처리하게 고쳤다.
- [대리운전](../../tests/designated-driver-play.mjs) · [가게 마감](../../tests/chapter-recovery-play.mjs) · [일대기](../../tests/lib/recovery-lifetime.mjs) · [검증 서버](../../server/test/verifiedLifeFlow.ts). 2.0 index-4vk19rxt.js로 320×568과 390×844에서 검사했다. 실제 30.033초 주행 뒤 자정 8만 원, 시계 조절로 59·119·120분 퇴근, 20시 4분부터 자정까지 6만 원을 확인했다. 40분 경과 저장을 다시 열고 퇴근한 기록과 구판 유급 운전 30분 미확인 영수증을 확인했다. 이전 서비스 워커와 매수 저장으로도 재접속했다.
- [대리운전 중](../../docs/screens/game-2.0/job-receipts/drive-320.png) · [119분](../../docs/screens/game-2.0/job-receipts/drive-119min.png) · [120분](../../docs/screens/game-2.0/job-receipts/drive-120min.png) · [가게 마감 중](../../docs/screens/game-2.0/job-receipts/shop-390.png) · [59분](../../docs/screens/game-2.0/job-receipts/shop-59min.png) · [240분](../../docs/screens/game-2.0/job-receipts/shop-240min.png)
- 29~67세 플레이, 1만 5천 원 채무를 보수로 상환한 뒤 851원 1주 다시 매수, 절약과 주말 경마, 일과·배속·기본 화면 58개 통과. 로컬 Worker와 임시 D1로 5장 완주, 20시 1분부터 자정까지 6만 원, 너무 일찍 온 종료 요청 재시도·중복 차단과 최종 기록 등록을 확인했다.
- 앱 72개 파일 831건, 서버 9개 파일 106건과 타입 검사 통과. 검수본은 out/job-receipts/repro-build, out/chapters 및 dist/public이 동일하다. 로컬 재생 근거는 out/job-receipts 아래 stage-drive.log와 stage/drive, repro-recover.log와 repro/recovery, repro-life.log와 out/life-recovery/integrated/lifetime/390이다. verified 폴더는 시급제 도입 전 중간 시안이므로 사용하지 않는다.
- 독립 검수에서 최종 재생 근거와 실제 캡처로 두 부업의 경과 표시, 퇴근 버튼, 1시간 59분과 59분 정산을 확인했다. 음향은 Web Audio 이벤트로 확인했다. 실물 휴대폰, 실제 스피커 청감, 공개 계정 등록은 확인하지 않았다.

## 공개 확인

- [PR #231](https://github.com/dhkim1522/stuck-again-today/pull/231) 병합 4618be2. 검증 API e4fa91b3-269c-4a04-8c13-c3523e4993ce에서 시간 조회 200을 확인하고 [게임](https://stuck-again-today.dhplay.workers.dev/) 웹 489e2739-ad3a-48c2-9844-fcca57c5bb2c를 배포했다. 정적 파일 297개의 SHA-256과 양쪽 완료 창 캡처 9장이 검수본과 일치했다.
- 공개 주소에서 격리된 저장으로 320×568과 390×844의 두 부업을 검증했다. 30.033초 동안 0분, 12분, 2시간 16분, 3시간 36분과 자정 자동 종료를 확인했다. 59분·119분·120분, 근무 재개와 이전 운전, 가게 8만 원 수입 뒤 1만 5천 원 채무 상환 및 851원 1주 재매수도 통과했다. 실제 계정에는 쓰지 않았다.

## 중앙 표시 비교

- [대리운전](../../docs/screens/game-2.0/job-receipts/center-drive.png) · [가게 마감](../../docs/screens/game-2.0/job-receipts/center-shop.png). 공개판과 같은 390×844 프레임을 사용했다. 오른쪽은 상단 시계와 오른쪽 아래 퇴근하기를 남기고 중앙에 시간만 두는 비교 시안이다. 글씨는 22px, 크림색 #f1e7d4, 불투명도 62%이며 테두리나 배경판이 없다. 위 PR #231 배포 시점에는 왼쪽 하단 표시가 적용되어 있다.

## 실시간 경과 표시 변경

- 비교 뒤 중앙안을 선택하고, 글씨를 키워 중앙보다 살짝 위로 올리며 시간과 분을 콜론으로 구분해 달라고 요청했다. 새 위치는 장면 가로 중앙과 세로 44%다. 390px 화면에서 28px 크림색 글씨에 85% 불투명도와 그림자를 사용한다. 하단은 퇴근하기 버튼만 유지한다.
- 표시는 0:00 경과 → 0:01 경과 → 0:59 경과 → 1:00 경과 → 1:30 경과처럼 게임 속 1분씩 바뀐다. 위쪽의 하루 시각은 기존대로 둔다. 버튼을 누른 순간의 정산, 장부와 저장, 구판 기지급 영수증에는 영향을 주지 않는다.
- [운전 1:30](../../docs/screens/game-2.0/job-receipts/timer-designatedDrive-390x844-090.png) · [가게 0:01](../../docs/screens/game-2.0/job-receipts/timer-shopShift-320x568-001.png) · [가게 1:30](../../docs/screens/game-2.0/job-receipts/timer-shopShift-390x844-090.png) · [0:59](../../docs/screens/game-2.0/job-receipts/timer-designatedDrive-320x568-059.png) · [1:00](../../docs/screens/game-2.0/job-receipts/timer-designatedDrive-320x568-060.png)
- [재실행 검사](../../tests/side-job-timer-play.mjs)는 두 부업과 두 화면 크기에서 시계·경과 표시, 버튼 위치와 90분 정산을 확인한다. 2.0 index-Uk-6c2cm.js의 근거는 out/job-receipts/timer-local/의 timer-activity.json과 캡처 24장, digits-drive.log 및 digits-recover.log에 있다. 0:59에서 1:02까지 실제 시간으로 진행할 때 표시가 한 번에 하나만 보이고 위치와 폭이 1px 범위 안에서 유지된다.
- 앱 831건, 타입 검사와 두 부업의 기존 브라우저 경로, 새 시계 검사 네 가지, 독립 검수 통과. 실제 휴대폰과 스피커는 이번 검수에서 확인하지 않았다.
- [PR #232](https://github.com/dhkim1522/stuck-again-today/pull/232) 병합 9bdf316의 공개 웹 de547dad-59e2-482e-b91d-f09189d68aa2에서 정적 파일 297개 일치, 시간과 분을 나눠 표시하는 두 부업 네 가지 재생 검사 통과. 이후 사용자가 아래와 같이 표기를 바꾸기로 했다.

## 최종 표기는 채운 시간만 표시

- 대리운전과 가게 마감 중앙에는 0시간 경과부터 시작해 한 시간을 채울 때마다 1시간 경과, 2시간 경과로 바뀐다. 1시간 59분에 퇴근하면 중앙의 표시는 1시간 경과이고, 완료 창의 근무 시간은 1시간 59분, 보수는 2만 원이다.
- 경과 표시에 분이나 콜론을 쓰지 않는다. 상단 시계와 실제 근무한 분 단위 기록은 유지한다. 위치, 글자 크기, 퇴근 버튼, 정산과 저장 동작은 바꾸지 않는다.
- 2.0 빌드 index-CaHeAQWE.js에서 타입 검사와 앱 831건, [두 부업의 경과 시간 검사](../../tests/side-job-timer-play.mjs) 4가지, 대리운전 수동·자정 퇴근과 장부·재접속 회귀, 독립 검수를 통과했다. 320×568과 390×844에서 0·1·59·60·90·119·120분의 문구와 상단 시계, 59→60→61분 실시간 전환과 접근성 이름, 90분 퇴근 시 2만 원 단일 정산을 확인했다. 재생 기록은 out/job-receipts/whole-local/timer-activity.json에 있다. 실제 휴대폰은 확인하지 않았다.
- [운전 시작](../../docs/screens/game-2.0/job-receipts/hours-designatedDrive-390x844-000.png) · [가게 119분](../../docs/screens/game-2.0/job-receipts/hours-shopShift-320x568-119.png) · [가게 120분](../../docs/screens/game-2.0/job-receipts/hours-shopShift-320x568-120.png)
- [PR #233](https://github.com/dhkim1522/stuck-again-today/pull/233) 병합 dcac39a를 웹 b67d177e-e9b0-4eb2-9613-884752b2e295로 배포했다. 첫 진입에서 ChapterApp-CeNqCFIQ.js 요청이 한 차례 실패했다. 해당 파일의 HTTP 200 응답과 내용, 전체 정적 파일 297개 일치를 확인했다. 같은 배포에서 독립 브라우저로 두 번 연속 네 조합이 모두 통과했고 재현되지 않았다. 공개 재생 기록은 out/job-receipts/whole-public과 whole-public-confirm에 있다. API와 저장 형식은 그대로다.
