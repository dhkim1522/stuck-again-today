# 오늘도 물렸다 인수인계

- 화면 구조, 주요 플레이 흐름, 여러 화면의 공통 디자인을 바꿀 때는 실제 적용 전에 현재 화면과 권장 시안을 같은 조건에서 비교해 보여 준다. 사용자가 승인한 방향을 구현한다. [프로젝트 지침](AGENTS.md)

## 2027-01-03 2.0 매도한 뒤의 이야기와 반응

- [PR #370](https://github.com/dhkim1522/stuck-again-today/pull/370) 병합 `6d8be28`. 29세 새 판에서 처음으로 한 종목을 모두 매도하면 동기가 점심에 그 종목을 샀다고 말하고 15:40에 성적을 알려 준다. [기록](handoff/features/sold-stock-mate.md)
- [PR #371](https://github.com/dhkim1522/stuck-again-today/pull/371) 병합 `8bd62fd`. 크게 벌거나 잃고 매도하면 완료 화면과 소리가 달라진다. 들고 있는 종목이 급등락하면 위쪽 알림이 뜬다. [기록](handoff/features/big-reactions.md)
- [PR #374](https://github.com/dhkim1522/stuck-again-today/pull/374) 병합 `94dae66`. 매도한 종목이 매도한 가격보다 30% 이상 오르면 위쪽 알림 한 줄로 알려 준다. [기록](handoff/features/sold-stock-rise.md)
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) `4a31c1de-9f45-4737-a4e5-852431232935`. 되돌릴 버전은 `9478241a-bb30-4a8c-a758-990af66d3842`. 서버 변경은 없다.

## 2027-01-01 앱 아이콘의 주인공 맞추기

- [PR #352](https://github.com/dhkim1522/stuck-again-today/pull/352) 병합 `8296cb8`. 앱·웹 아이콘을 로비 원화에서 그대로 자른 그림으로 바꿔 게임 로비, 스토어 대표 이미지와 주인공이 같다.
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) `9478241a-bb30-4a8c-a758-990af66d3842`. 되돌릴 버전은 `22fcb1f0-463d-4b8e-8ff8-f3b250388bf6`. 서버 변경은 없다. [검수·배포 기록](handoff/features/icon-hero-match.md)

## 2026-12-31 2.0 닫은 엔딩 다시 열기

- [PR #341](https://github.com/dhkim1522/stuck-again-today/pull/341) 병합 `7b24e9a`. 엔딩에서 「완료」를 누르기 전에 닫으면 로비의 「이어하기」로 같은 엔딩과 카드를 다시 연다.
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) `22fcb1f0-463d-4b8e-8ff8-f3b250388bf6`. 되돌릴 버전은 `1ef0b70b-c0ab-4d6c-a0ac-223741e9c8e1`. 서버 변경은 없다. [검수·배포 기록](handoff/features/ending-reopen.md)

## 2026-12-31 2.0 엔딩 카드 공유

- [PR #340](https://github.com/dhkim1522/stuck-again-today/pull/340) 병합 `3dad187`. 67세 엔딩에서 내 주식 인생 카드를 크게 보고 공유하거나 저장한다. 공유가 막히면 카드 파일을 저장한다.
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) `1ef0b70b-c0ab-4d6c-a0ac-223741e9c8e1`. 되돌릴 버전은 `04f861d1-5598-4f08-9bf9-e288dd278f3e`. 서버 변경은 없다. [검수·배포 기록](handoff/features/ending-share-card.md)

## 2026-12-30 2.0 로비 단순화와 멀티 기능 끄기

- [PR #337](https://github.com/dhkim1522/stuck-again-today/pull/337) 병합 `ed2d814`. 로비에는 `이어하기`·`새로 시작` 또는 `게임 시작`만 있다. 랭킹과 로그인을 끄고 서버로 요청을 보내지 않는다. 완주 기록은 기기에 계속 저장한다.
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) `04f861d1-5598-4f08-9bf9-e288dd278f3e`. 되돌릴 버전은 `819ad3b1-f5ee-4f55-8ba5-c1ade34a0c4a`. 서버 변경은 없다. [검수·배포 기록](handoff/features/single-player-direction.md)

## 2026-12-30 2.0 결과 장면 초점 테두리

- [PR #333](https://github.com/dhkim1522/stuck-again-today/pull/333) 병합 `ece43c0`. 생활 선택의 결과를 키보드로 읽을 때 초점 테두리가 결과 문구 상자에 보인다. 터치에서는 나오지 않는다.
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) `819ad3b1-f5ee-4f55-8ba5-c1ade34a0c4a`. 서버 변경은 없다. [검수·배포 기록](handoff/features/place-result-focus.md)

## 2026-12-29 2.0 개편

- [PR #329](https://github.com/dhkim1522/stuck-again-today/pull/329) 병합 `6441182`. 새 이야기와 생활 카드, 뒤집히는 소문과 오전·오후 속보를 더했다. 생활 선택의 결과와 쓴 돈은 시간이 흐른 뒤 그 장소에서 나온다. 새 판부터는 앱을 닫으면 시간이 멈춘다. 자산 탭과 오늘의 결산은 합계를 먼저 보여 준다.
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) `58cd684f-6fe8-43d8-ac4a-01db2f6624fb`, API `3dc2eee6-669a-402f-8e64-ed09a931dc35`. 배포 전 저장 이어 하기, 새 판 등록과 첫 매수를 두 화면 폭에서 확인했다. [배포·검수 기록](handoff/features/v2-1-release.md)

## 2026-12-17 2.0 주식 알림 위치와 한국어 줄바꿈

- [PR #315](https://github.com/dhkim1522/stuck-again-today/pull/315) 병합 `fa17b7d`. 주식 창에서 알림이 뜰 때 검색과 목록 위치가 고정된다. 설정과 소개팅을 마친 뒤 대기 속보가 열리고, 주말 요약의 어절과 기사·생활 카드의 짧은 마지막 줄을 다듬었다.
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) Worker `a173ba5f-39b8-4670-babb-9cfce6763668`. 공개 코드와 서비스 워커를 배포 빌드와 대조했다. [배포·검수 기록](handoff/features/ui-alert-reading-release.md)

## 2026-12-17 2.0 나이 전환 이미지와 자동 검수

- [PR #307](https://github.com/dhkim1522/stuck-again-today/pull/307) 병합 `3b8adb0`. 붐비는 아침 승강장 등 17장과 루프 15개를 바꾸고 사진 모임·집 방문·창가 정리에는 각각 전용 그림을 연결했다. [전후 비교](handoff/features/art-provenance.md) · [이미지 검사 절차](docs/art/README.md)
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) `226ede74-9800-49da-a020-326b90ab797f`. 전환 이미지 37개와 공개 빌드의 일치, 두 화면 폭에서 승강장과 아침 결산을 확인했다. [배포 검수](handoff/features/art-provenance-release.md)

## 2026-12-17 2.0 종목 목록과 뉴스·일정

- [PR #269](https://github.com/dhkim1522/stuck-again-today/pull/269) 병합 `78736f6`. 주식 첫 화면과 맨 왼쪽 탭은 건물 아이콘의 종목 목록이다. 각 장 첫날 전 기사와 일정의 지난 발표를 숨기고, 비어 있는 일정은 한 번만 표시한다.
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) `b950c207-f9d0-4bfb-90a9-2f1086627830`. [화면과 검수 결과](handoff/features/stocks-and-agenda.md) · [공개판 확인](handoff/features/stocks-and-agenda-release.md)

## 2026-12-16 2.0 화면 재사용

- [PR #266](https://github.com/dhkim1522/stuck-again-today/pull/266) 병합 `5acbc08`. 확인 창, 생활 선택 창, 주말 장소·활동 선택, 새 비밀번호 입력을 공통화했다. 새 게임과 내 정보의 옷장, 지원 단계별 목록은 기존 공통 부품을 유지한다. [24개 영역 조사](docs/design-system/reuse-audit.md) · [21개 행동과 67개 경로](docs/design-system/actions.json)
- [공개 웹](https://stuck-again-today.dhplay.workers.dev/) `0ce03781-b448-4e24-95dc-e1205f24853a`. 320·390px에서 옷장 선택과 저장, 나가기 및 새로 시작 취소, 이어하기 후 착장 유지를 확인했다. [검수 결과와 남은 항목](handoff/features/ui-reuse-release.md)

## 2026-12-16 2.0 직업의 자유

- [PR #264](https://github.com/dhkim1522/stuck-again-today/pull/264) 병합 `5cf1df1`. 29세 첫날 이후 내 정보에서 이직, 퇴사, 전업 투자와 재취업을 관리한다. 회사별 지원 현황의 오른쪽 위에 상태 라벨을 표시하고 면접과 제안 답변은 생활 이벤트와 일정에서 받는다. 직장 성과의 내부 수치는 표시하지 않는다.
- [공개 웹](https://stuck-again-today.dhplay.workers.dev/) `6b69c42e-719d-4292-8b4c-b9f6ea93d53c`, API `244c6a1c-5141-414b-a440-93bc1df8a4d0`. 기존 게스트 판과 보유 수량, 모바일 두 폭의 새 게임·지원과 면접을 확인했다. D1 권한 오류 7403과 DB 변경 없는 배포 경로는 [배포·검수 기록](handoff/features/career-freedom-release.md)에 남겼다.

## 2026-12-16 2.0 상장폐지와 보유분 정산

- [PR #256](https://github.com/dhkim1522/stuck-again-today/pull/256) 병합 `e6ff64c`. 새 판에서는 감사 지연이 해소되거나 상장폐지로 이어질 수 있다. 청산이 확정되면 종목 상세에서 마감 시한을 확인하고 마지막 거래일 20시에 남은 주식은 0원으로 정리한다. 기존 판과 그동안의 최고 기록을 유지했다.
- [공개 웹](https://stuck-again-today.dhplay.workers.dev/) `18b47d04-e55d-4494-a75b-ef682ef6c8bc`와 서버 `a6f91bcd-6a97-455f-9f54-568e075a7fc1`을 배포했다. 공개 v1·v2 주문, 이전 저장과 서비스 워커 갱신, 종료 전 매도 및 보유 시 손실을 확인했다. [배포·권한·검수 기록](handoff/features/market-delisting-release.md) · [설계와 화면](handoff/features/market-delisting.md)

## 2026-12-16 2.0 판마다 달라지는 시장과 약속

- [PR #254](https://github.com/dhkim1522/stuck-again-today/pull/254) 병합 `b59c832`. 새 게임마다 종목별 시세·첫 소문·여섯 경제 국면과 소개팅 일정을 새로 정한다. 이어하기는 처음 시작한 시장과 확정된 약속을 유지한다. 새 판과 기존 회복판의 최고 순자산은 한 순위표에서 비교한다.
- [공개 웹 2.0](https://stuck-again-today.dhplay.workers.dev/) `063c8c7f-ecec-4206-935c-1c0b6ea9630c`와 API `0793fae9-07b7-4f57-be35-a06128bd1dc0`을 배포했다. 원격 검사와 공개 첫 거래, 이어하기 및 미등록 주문 재시도를 확인했다. [배포 기록](handoff/features/life-market-release.md) · [개발과 검수](handoff/features/life-market-runs.md)

## 2026-12-15 2.0 자산 랭킹 로그인 재진입 수정

- [PR #250](https://github.com/dhkim1522/stuck-again-today/pull/250) 병합 0ea8ed3. 랭킹에서 로그인 창을 닫고 바로 다시 누르면 첫 터치에 창이 열린다. 닫은 뒤 인증이 끝나도 취소한 기록은 게시되지 않는다. [수정 전후 화면](handoff/features/ui-approved-release.md#로그인-재진입-수정)
- [공개 웹 2.0](https://stuck-again-today.dhplay.workers.dev/) `4d221806-ed34-46f7-8e99-323c78d3c1bc`에 공통 화면과 로그인 수정이 함께 반영됐다. [최종 배포 검수](handoff/features/ui-reopen-record.md)

## 2026-12-15 2.0 공통 화면 통일

- [PR #249](https://github.com/dhkim1522/stuck-again-today/pull/249) 병합 9331034. 저녁 약속 시간은 위쪽에 두고 일반 선택 탭은 내 정보와 같은 밑줄·글씨색으로 통일했다. 생활 선택, 아이디, 기사·종목 목록, 뒤로, 필터·빈 상태와 시계는 경로별로 같은 부품을 쓴다. [적용 결정과 전후 비교](handoff/features/ui-approved.md)
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) `4983531a-ee23-4b6e-b54c-5315eafb69d9`. 검수본과 공개 파일 297개가 일치한다. 기존 저장으로 매수·이어하기와 재접속을 확인했다. [배포 기록과 웹 검수](handoff/features/ui-approved-release.md)

## 2026-12-15 2.0 내 모습 통합

- [PR #243](https://github.com/dhkim1522/stuck-again-today/pull/243) 병합 f7ee4e5. 새 게임과 내 정보에서 같은 내 모습 화면을 연다. 부위별 의상은 두 열 두 줄로 보고, 보유품이 많으면 목록만 세로로 넘긴다. 상점에서 산 옷은 직접 골라야 입는다.
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) `7f8d0e43-ab59-4567-b569-bd5ff3446e08`. 파일 297개 일치. 공개판 기본 70건, 가독성 33건, 의상과 상점 14건 및 소리 설정 검사 통과. [빌드와 공개 검수 기록](handoff/features/initial-look-release.md) · [구현과 변경 전후](handoff/features/initial-look.md)

## 2026-12-15 2.0 작은 화면의 글자와 간격

- [PR #241](https://github.com/dhkim1522/stuck-again-today/pull/241) 병합 bce22cf. 종목·메뉴와 일정·내 정보와 옷장·결산과 예산을 보정해 전수 검토 19개 과제를 마쳤다. 390px 기준 글자 크기와 저장 형식은 그대로다.
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) e6e5e734-1f34-4743-9b3f-8124bc253b8d. 파일 297개 일치, 기본 58화면·확인창 4쌍·가독성 33건·결산 복귀 4건 통과. [변경 전후와 검수 기록](handoff/features/reading-scale.md)

## 2026-12-14 2.0 상점과 일정, 생활비 안내와 복구 코드

- [PR #239](https://github.com/dhkim1522/stuck-again-today/pull/239) 병합 578b4cd. 상점·옷장·일정의 중복 안내를 줄이고 절약 조건과 미납 시 가능한 행동을 구분했다. 복구 코드는 복사에 성공한 뒤에만 성공으로 표시한다.
- [공개판](https://stuck-again-today.dhplay.workers.dev/) 63dc947f-59f0-4d38-a245-b0303f284909. 파일 297개 일치, 공개 기본 화면 58건·확인창 4쌍과 상점·일정·복구 코드 검사를 통과했다. 좁은 화면의 글자 크기 4개는 시안 선택 전이다. [검수 기록과 캡처](handoff/features/ui-polish.md)

## 2026-12-14 2.0 화면과 문구의 공통 기준

- [PR #235](https://github.com/dhkim1522/stuck-again-today/pull/235) 병합 39f8c44. 일곱 유형의 [화면 자료](docs/pixel/SCREEN_PATTERNS.md), 공통 확인 창, 설명과 UI 변경 검사를 적용했다. 기존 문구·저장·조작 순서는 유지했다.
- 공개 웹 a96b0568-eb74-4c5e-a1e1-03b1eb5f8af6에서 정적 파일 297개 일치, Chrome 320·390px 화면 검사 58건 통과. 새로 시작·게임 나가기의 기준과 공개판 캡처 4쌍이 일치했다. [검수 기록](handoff/features/ui-standards.md)

## 2026-12-14 2.0 부업 근무 시간 표시

- [PR #233](https://github.com/dhkim1522/stuck-again-today/pull/233) 병합 dcac39a로 두 부업의 중앙 경과 표시를 0시간 경과부터 한 시간 단위로 바꿨다. 공개 웹 b67d177e-e9b0-4eb2-9613-884752b2e295에서 정적 파일 297개 일치, 두 화면 크기와 두 부업의 경과 표시·퇴근·정산을 2회씩 확인했다. [검수 기록과 캡처](handoff/features/job-receipts.md)

## 2026-12-14 2.0 경과 시간 위치

- [PR #232](https://github.com/dhkim1522/stuck-again-today/pull/232) 병합 9bdf316으로 두 부업의 근무 경과 표시를 화면 중앙보다 조금 위로 옮겼다. 하단에는 퇴근하기만 남겼다. 공개 웹 de547dad-59e2-482e-b91d-f09189d68aa2에서 297개 파일이 일치했고 320·390px 두 부업 모두 1시간 30분에 2만 원 정산을 확인했다. [표기 수정 이력](handoff/features/job-receipts.md)

## 2026-12-14 2.0 부업 퇴근과 시급 정산

- 저녁 대리운전과 가게 마감에서 실시간 근무 경과를 보고 퇴근하거나 자정까지 일한다. 두 부업 모두 채운 시간당 2만 원이다. 보수와 일한 시간은 자동차·가게 그림이 있는 공통 완료 창에서 확인한다. 구판에서 이미 받은 보수는 유지한다.
- [PR #231](https://github.com/dhkim1522/stuck-again-today/pull/231) 병합 4618be2. 검증 서버 e4fa91b3-269c-4a04-8c13-c3523e4993ce에 이어 [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) 웹 489e2739-ad3a-48c2-9844-fcca57c5bb2c를 배포했다. 공개 297개 파일과 완료 캡처 9장이 검수본과 일치했다.
- 앱 831건, 서버 106건, 기본 58화면, 임시 검증 서버 5장 완주, 구판 이어하기와 독립 검수 통과. 공개판에서도 320·390px 수동 퇴근·자정 종료·재개·재매수가 통과했다. [정산 기준과 캡처](handoff/features/job-receipts.md)

## 2026-12-14 2.0 부업 30초 연출

- 대리운전과 가게 마감은 실제 30초 동안 반복 동작과 게임 시계를 보여 준다. 일한 시간과 보수는 유지한다. 중간에 다시 열면 남은 구간부터 이어진다. 시작 시 기기의 움직임 줄이기를 사용하면 즉시 완료 화면을 연다. 부업 완료 창 통일은 시안 선택 대기 중이다.
- [PR #229](https://github.com/dhkim1522/stuck-again-today/pull/229) 병합 cf26ae4의 검증 API dffff1e7-61b7-437a-85be-ae10ad056033과 [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) 웹 26908ebf-1967-407e-9c7f-b7eca3e28f6d를 순서대로 배포했다. 공개 297개 파일이 검수본과 일치했다.
- 앱 790건, 서버 104건, 기본 화면 58개와 직전 저장 호환, 독립 검수, 공개판 두 크기의 부업·장부·재접속·채무 상환 후 재매수 통과. [검수 기록과 완료 창 제안](handoff/features/evening-shifts.md)

## 2026-12-14 2.0 경마장·옷장 상점과 저녁 생활의 소리

- 경마장과 옷장 상점에는 전용 음악이 흐른다. 저녁 부업과 절약은 집 음악을 이어가며 시동·빗길·가게 마감과 절약 등을 효과음으로 구분한다. 수입·소요 시간·저장과 화면은 유지했다.
- [PR #226](https://github.com/dhkim1522/stuck-again-today/pull/226) 병합 `c47fe07`과 같은 2.0 빌드를 [공개 주소](https://stuck-again-today.dhplay.workers.dev/)에 반영했다. 웹 Worker `6cbdcc77-99d9-476d-a7d2-73389317c98f`의 297개 파일이 검수본과 일치했다.
- 전체 785건과 기본 화면 58개, 신·구 음향과 혼합, 직전 저장·캐시와 이어하기, 두 화면 크기의 독립 검수와 공개 재생 통과. 브라우저 출력 녹음을 확인했다. 휴대폰 스피커와 이어폰은 미검증이다. [경로와 상점 검사 보완 기록](handoff/features/place-audio.md)

## 2026-12-14 2.0 저녁 생활하기

- 결산 뒤 집에서 생활하기와 잠자기를 바로 고른다. 오늘·부업·절약에서 가능한 행동을 보고, 상세에서 일하는 시간과 보수 또는 다음 날부터 절약할 기간과 경마 제한을 확인한다. 기존 주식·생활비·보수와 저장 규칙, 전반적인 금액 표시는 유지한다.
- [PR #224](https://github.com/dhkim1522/stuck-again-today/pull/224) 병합 `ad43df0`을 [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) 웹 Worker `7893ba4e-a60a-497e-946a-935c9c70923f`에 반영했다. 공개 파일 297개와 집·목록·상세 캡처 8장이 검수본과 일치했다. API와 테스트판은 바꾸지 않았다.
- 앱 760건과 기본 화면 58개, 두 크기의 생애 재생과 직전 공개판 서비스 워커를 유지한 이어하기, 독립 검수를 통과했다. 실제 기기와 청감은 확인하지 않았다. [수정 범위·화면·공개 검수](handoff/features/evening-life.md)

## 2026-12-13 2.0 은퇴 준비와 파산 후의 삶

- 다섯 나이의 후속 기사를 늦은 시기까지 배치하고 단기 반등 쏠림을 줄였다. 55세에 은퇴 예상액을 살피고, 67세에 실제 이월액과 생활비를 확인한다. 미납 상태로 순자산이 고갈되면 안내 뒤 직접 확인하는 결산 다섯 번의 유예가 주어진다. 파산 뒤에도 근무·절약·휴식과 상환, 재매수와 일대기가 이어진다. [PR #219](https://github.com/dhkim1522/stuck-again-today/pull/219) · [분석과 화면](docs/game-2.0/life-recovery-audit.md) · [배포 검수](handoff/features/life-recovery-deployment.md)
- 병합 `0eb6bb3`과 동일한 2.0 검수본을 [공개 게임](https://stuck-again-today.dhplay.workers.dev/)에 반영했다. API Worker `731aa461-f528-4f31-8762-2a51bc7e91c6`, 웹 Worker `06edc8a4-ba26-427c-9979-f464d63bb215`. 구판 시세 6,186개와 이전 저장의 시장·계좌를 유지하고 신규 시세 1,296개를 추가했다. 현재 랭킹은 같은 시장의 기록만 비교하며 과거 기록은 보존한다.
- 앱 758건, 서버 102건, Chrome 159 두 화면 크기의 네 차례 나이 전환과 일대기, 활성 서비스 워커를 유지한 구판 이어하기, 독립 검수의 상환·재매수까지 통과했다. 21,000판 비교에서 순자산 고갈은 17.0%에서 6.6%로 줄었다. 새 판 파산 620판 중 재투자 자격 회복은 71판이며 늦은 파산과 근무 반복에 주의한다.
- 배포 뒤 공개 파일 297개가 모두 검수본과 일치했다. 320×568과 390×844에서 58개 화면, 다섯 나이의 후속 기사, 은퇴 준비·파산 결산·저녁과 저장 복귀를 확인했다. 390px에서 정상 결산 후 땅속자원 1주를 851원에 재매수했다. 실제 이용자 만족도, 실기기와 청감은 미검증이다.

## 2026-12-13 2.0 내 정보의 이미지 옷장과 상점

- 29세에는 옷장만 보인다. 35세부터 내 정보에서 옷장과 상점을 나란히 연다. 보유품은 그림을 선택하면 즉시 착용하고 저장한다. 구매 직후 옷장을 열면 방금 산 상품이 보인다. [기능 인수인계와 화면](handoff/features/wardrobe-image-shop.md) · [PR #217](https://github.com/dhkim1522/stuck-again-today/pull/217)
- 병합 `ff003c7`과 같은 2.0 검수 빌드를 [공개 게임](https://stuck-again-today.dhplay.workers.dev/) 웹 Worker `88e6cb21-92b3-4925-b7de-246163aa9cb6`에 배포했다. API, 저장 형식, 나이별 품목과 가격은 유지했다.
- 단위 테스트 733개와 화면 검사 58개를 통과했다. Chrome 320×568·390×844에서 게임 시간을 가속해 29세부터 각 나이의 구매와 보유품 재착용, 67세 엔딩, 새 판 초기화를 확인했다. 독립 검수에서도 같은 빌드의 캡처와 재생 기록을 확인했다.
- 공개판에서 상품 이미지 23종을 포함한 30개 파일이 검수본과 일치했다. 두 폭에서 화면 58개와 구매·취소·직접 착용, 잔액 부족·저장 실패 복구, 장부·결산과 이어하기를 다시 확인했다. 모바일 실기기는 미검증이다.

## 2026-12-13 2.0 가계부와 결산, 전 생애 밸런스 점검

- 생활 카드의 월 수입·지출이 서로 상계되던 표시와 결산에서 마감 전 옷값이 누락되던 표시를 고쳤다. 첫날 늦게 고른 저녁은 실제 지출 시각과 금액을 20시 마감 잔액과 구분한다. [PR #213](https://github.com/dhkim1522/stuck-again-today/pull/213) · [실제 화면과 검수](handoff/features/balance-audit.md)
- 일곱 성향을 전후 각각 1,400판씩 재생해 판별 결과 일치와 엔딩을 확인했다. 순자산이 0원이 된 적이 있거나 음수가 된 판은 233판으로 전부 67세에 처음 발생했다. 같은 시장에서 하락 매수와 상승 추격의 격차가 커서 [성향별 성장과 위험, 후속 제안](docs/game-2.0/balance-audit.md)에 정리했다. 가격과 경제 규칙은 유지했다.
- 병합 `3351d81`을 [공개 웹](https://stuck-again-today.dhplay.workers.dev/) Worker `77c4f774-691a-419a-91de-c9bc4d7f1d6e`로 배포했다. 단위 733개 및 이전 저장 복구 검수에 통과했다. 공개 HTML과 서비스 워커 등 8개 파일이 검수 빌드와 일치했다.
- 공개 Chrome 320×568과 390×844에서 2월 장부와 이어하기, 마감 뒤 저녁 28,000원, 35세 옷값을 포함한 생활 지출 205,000원을 다시 확인했다. 실기기와 실제 이용자 만족도는 미검증이다.

## 2026-12-13 2.0 나이별 옷장 상점

- 35·45·55·67세에 옷장 상점의 판매 품목이 3·6·9·12개로 늘어난다. 구매한 옷은 같은 판의 다음 나이와 이어하기에도 보유하고, 품목별 가격은 한 번만 현금과 월별 지출에 반영한다. 새 판은 29세의 기존 기본 품목으로 시작한다. [기능 인수인계와 캡처](handoff/features/age-wardrobe-shop.md) · [PR #210](https://github.com/dhkim1522/stuck-again-today/pull/210)
- 병합 `95e721d`를 공개 API Worker `fb9c95d7-cf8c-4d59-ac03-49433eaa660e`에 먼저, 공개 웹 Worker `68a570af-2f08-473b-a673-4d8140c89edb`에 이어 배포했다. 기존 시장 파일 6,186개가 기준판과 일치했고 API 시각과 랭킹이 정상 응답했다. 공개 앱과 의상 파일 36개가 검수 빌드와 일치했다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/)
- 앱 단위 723개, 서버 단위 99개, 격리 API 전 생애 재생, Chrome 두 폭의 67세 완주와 새 판까지 통과했다. 공개판 320×568·390×844에서 35세 구매 복구와 67세 12품목 스크롤·구매·보유 표시를 다시 확인했다. 모바일 실기기는 미검증이며 아이템 이미지를 통한 선택은 후속 옷장 화면 개편 범위다.

## 2026-12-13 2.0 옷장 즉시 착용

- 플레이 중 옷장에서 머리·상의·하의·액세서리를 고르면 곧바로 적용하고 저장한다. 하단 `닫기`, X, Escape와 뒤로 가기는 내 정보로 돌아간다. 저장이 실패하면 마지막으로 저장된 차림을 표시한다. [기능 인수인계와 320px 화면](handoff/features/wardrobe-instant-equip.md) · [PR #207](https://github.com/dhkim1522/stuck-again-today/pull/207)
- 공개판 320px 첫 착용에서 상의를 받는 동안 몸통이 잠시 비던 문제를 고쳤다. 새 그림이 모두 준비될 때 직전 초상을 교체한다. 320×568·390×844에서 네트워크 지연, 빠른 연속 선택, 실패 뒤 재시도, 옷장 닫기 후 내 정보와 이어하기를 확인했다. 타입 검사, 단위 719개, UI 58개, 조합 3,840개, 생애 A 완주 및 독립 검수가 통과했다. [로딩 검수와 캡처](handoff/features/wardrobe-portrait-loading.md) · [PR #208](https://github.com/dhkim1522/stuck-again-today/pull/208)
- 최종 병합 `9056ae6`을 Cloudflare Worker `91a4a75f-935c-46d1-bec7-5c61ed8003e5`에 배포했다. 공개 HTML·설치 정보·서비스 워커·앱 7개가 검수 파일과 일치했고, 공개판 Chrome 320×568·390×844에서 UI 58개와 옷장 저장·닫기·이어하기를 다시 통과했다. 모바일 실기기는 미검증이다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/)

## 2026-12-13 2.0 캐릭터 노화와 전신 자세

- 29·35·45·55·67세의 얼굴과 머리를 로비와 내 정보, 옷장에 표시한다. 매우 슬픔의 몸통을 세우고 이마를 짚는 손과 눈물을 살렸다. 저장과 완주 로비에서 이름 띠나 버튼이 캐릭터 발을 가리던 문제를 고쳤다. [기능 인수인계와 실제 화면](handoff/features/character-aging.md) · [PR #205](https://github.com/dhkim1522/stuck-again-today/pull/205)
- 병합 커밋 `03d62e7`을 Cloudflare Worker `808cb464-9b46-47d8-b0f9-0987e8df75ce`에 배포했다. 공개 HTML·설치 정보·서비스 워커·앱과 캐릭터 자산 42개가 검수 빌드와 바이트 단위로 일치했다. 공개 Chrome 320×568에서 다섯 나이의 저장 로비·내 정보와 옷장의 머리색 변경을 다시 확인했다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/)
- 타입 검사, 단위 719개, UI 58개, 초상 3,200·로비 640 조합 렌더, 320×568·390×844에서 80개 착장과 67세 엔딩·새 판·이어하기 검사를 통과했다. 독립 검수와 390×740의 로비 네 상태도 확인했다. 작은 전신 그림에서 잔주름과 눈물은 확대보다 옅게 보인다. 모바일 실기기는 미검증이다.

## 2026-12-13 2.0 캐릭터 헤드셋 위치

- 빨간 이어컵을 귀 위치로 옮겼다. 초상화의 다섯 자세와 로비 옆모습에 각각 대응하는 레이어를 썼다. 기본 빗길 로비도 선택한 머리 위에 현재 헤드셋을 겹친다. [기능 인수인계](handoff/features/character-headset-aging.md) · [PR #203](https://github.com/dhkim1522/stuck-again-today/pull/203)
- 병합 커밋 `9f79318`을 공개 게임 Worker `a694459c-c190-4f04-8cc9-9db6e8fc6ad8`로 배포했다. 공개 HTML·매니페스트·서비스 워커와 앱 자산 등 8개가 빌드와 일치했다. JavaScript에 포함된 로비 WebP와 별도 초상화 WebP가 각각 수정 원화와 일치한다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/)
- 타입·단위 719개·공개 빌드와 Chrome 320×568·390×844 레이아웃 58개가 통과했다. 독립 검수와 공개판에서 외형 선택, 옷장 착용, 내 정보, 로비와 새로고침·이어하기를 확인했다. 실제 휴대폰은 이번 검수 범위 밖이다. [320px 내 정보](docs/screens/game-2.0/character-headset-aging/info-320.png) · [320px 로비](docs/screens/game-2.0/character-headset-aging/lobby-320.png)

## 2026-12-12 2.0 생활 알림과 일정 재열기

- 일반 생활 배너는 6초에서 12초로 늘었고, 배너를 눌러 카드를 열면 내려간다. 일반 선택 카드와 장기 이야기를 닫아도 `메뉴 → 일정 → 선택 가능한 생활 이벤트`에서 마감까지 다시 열 수 있다. 선택하거나 마감되면 목록에서 빠진다. [기능 인수인계](handoff/features/reopen-life-events.md) · [320px 일정](docs/screens/game-2.0/reopen-life-events/multiple-stories-320.png) · [PR #201](https://github.com/dhkim1522/stuck-again-today/pull/201)
- 병합 커밋 `bddbf62`를 공개 게임 Worker `6e49addb-b462-4f48-b105-884aaaa18da6`로 배포했다. 공개 HTML·매니페스트·서비스 워커·JS 및 CSS 자산 7개가 검수 빌드와 일치했다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/)
- 단위 719개와 Chrome 320×568·390×844 재열기, 선택·마감·이어하기, 두 창의 주문 경합 검사를 통과했다. 독립 검수에서 A·D 생애 경로를 67세 엔딩까지 재생했고, 최종 빌드의 D 경로에서 8월 휴장 복귀와 카페·이웃 약속을 다시 확인했다. 공개판에서 생활 배너 약 12초, 일정 재열기, 뒤로 가기, 만료, 기사 310개 뒤에 이어하기와 첫날 결산을 재생했다. 실제 휴대폰은 이번 검수 범위 밖이다.

## 2026-12-12 2.0 배경음과 장면 효과음

- 로비·밤의 집·나이 회고·엔딩이 같은 선율로 이어진다. 회사는 오전·점심·오후·정규장 마감 뒤와 곡을 반복할 때 편곡이 달라진다. 주말 집·공원에 공용 편곡을 더했다.
- 소문·공시·큰 속보·반대매매를 다른 효과음으로 들려준다. 체결·지출·입금·20시 결산은 확정된 결과에 맞춘다. 경주 시작과 대리운전 장면에 단발음을 붙였고 나이 전환 07:00은 기존 알람이 한 번 울린다.
- 공개 2.0 병합 커밋은 `1feeecf`, Cloudflare Worker 버전은 `4a17dd6c-074b-4078-9f6e-dea0df267764`다. 공개 HTML·매니페스트·서비스 워커·앱 자산 7개가 검수 빌드와 일치했다. 공개 Chrome의 첫 조작, 속보·체결·생활 선택·결산, 설정 네 조합, 탭 숨김·복귀, 저장 이어하기와 아이콘 검사를 통과했다.
- 단위 검사 717개, Chrome 합성음 검사 39개, 320×568·390×844의 거래일·경마·대리운전 경로, 67세 엔딩까지의 연령 전환과 기상 알람을 확인했다. 독립 검수에서는 1월 12일 첫날의 소문과 12주 매수, 배경음과 효과음 설정을 실제 조작했다. 모바일 실기기의 스피커와 이어폰 청취는 미검증이다. [사운드 인수인계](handoff/features/audio-direction.md) · [기능 PR #199](https://github.com/dhkim1522/stuck-again-today/pull/199)

## 2026-12-12 2.0 로비와 아침 출근 버튼

- 320×568에서 로비의 제목과 부제를 약 14px 내렸다. 아침의 출근 버튼과 접힌 주식 시트 사이 간격을 58px에서 약 20px로 줄였다. 390×844에서 버튼과 시트 사이 간격은 24px이다. [변경과 검수 경로](handoff/features/lobby-commute-spacing.md) · [PR #197](https://github.com/dhkim1522/stuck-again-today/pull/197)
- 병합 커밋 `23f1d77`을 공개 게임 Worker `a4ec7e85-e0e1-4c0d-85d0-d5b53c4f3222`로 배포했다. 공개 HTML·서비스 워커·매니페스트·주요 JS와 CSS 파일 7개가 빌드와 일치했다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/)
- 빌드, 타입 검사, 단위 테스트 706개와 독립 Chrome 검수를 통과했다. 배포 뒤 두 폭의 레이아웃 58개와 출근·주식 팝업·주문·생활·결산·잠자기·저장 재시도·이어하기를 다시 확인했다. 실제 휴대폰은 이번 검수 범위 밖이다. [320px 로비](docs/screens/game-2.0/lobby-commute-spacing/lobby-320.png) · [320px 아침](docs/screens/game-2.0/lobby-commute-spacing/morning-320.png)

## 2026-12-12 2.0 플레이어 문구 정리

- 검토표의 문구 68건을 반영했다. 복귀 요약의 `지난 소식 다시 보기`에서 기사 제목·날짜·그림을 보고 `다음 소식`으로 넘긴다. 주문과 공시의 용어를 정리하고 생활 이야기에서는 스스로 가지 않은 경우와 약속을 놓친 경우를 구분한다. [기능 인수인계](handoff/features/player-copy-review.md) · [320px 지난 소식](docs/screens/game-2.0/player-copy-review/recap-320.png)
- 병합 커밋 `96f7014`를 공개 웹 Worker `fca2158a-9dc0-45c7-9adb-cb6544040a68`에 배포했다. 공개 HTML·서비스 워커·설치 정보·JS·CSS·아이콘 11개가 병합 빌드와 일치했다. 시장 식별자와 검증용 시장 바이너리를 유지해 공개 API는 기존 배포로 동작한다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/) · [PR #195](https://github.com/dhkim1522/stuck-again-today/pull/195)
- 프런트 단위 706건, 서버 97건, Chrome 320×568·390×844 레이아웃 56개 및 독립 조작을 통과했다. 공개판에서 휴장 뒤 소식 넘기기와 요약 복귀, 다음 거래일의 주식 주문·이어하기, 일반 하루의 장중 주문·생활·결산·잠자기를 다시 확인했다. 이전 시장의 67세 휴장과 소개팅 미이행부터 엔딩까지의 경로는 정적 후보에서 재생했다.

## 2026-12-12 2.0 배속 설정과 게임 나가기

- `메뉴 → 설정 → 진행 속도`에서 기존 이중 화살표 버튼 하나로 `x1 ↔ x2`를 전환한다. 적갈색 `게임 나가기`를 누르면 확인창이 열리고, `로비로 나가기`를 고르면 진행을 저장한 뒤 이동한다. 예전 3~5배속 저장은 이전 속도로 흐른 시간까지 반영해 2배속으로 이어간다. [결정과 검수 경로](handoff/features/timespeed-settings.md)
- [PR #192](https://github.com/dhkim1522/stuck-again-today/pull/192)의 병합 커밋 `5e4f234`를 [공개 API](https://stuck-again-today-api.dhplay.workers.dev/) Worker `c9945a5d-d5c0-4623-a4e1-d3d863d26eb0`와 [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker `3ac944aa-ffde-4715-b65a-421bda37cd07`로 순서대로 배포했다. 서버 시세 바이너리 6,186개가 직전 검증본과 일치했다.
- 순차 재실행을 포함한 프런트 698건과 서버 97건, Chrome 320×568·390×844 화면 56개, 격리 Worker/D1의 예전 5배속 저장 전환과 다섯 장 완주를 통과했다. 독립 Chrome에서 새 게스트를 시작하고 2배속에서 현실 약 8초에 게임 시계가 16분 진행하는 것과 나가기 취소·확인·이어하기를 확인했다.
- 공개판 HTML·서비스 워커·매니페스트·JS와 CSS·앱 아이콘 10개가 검수 빌드와 일치했다. 공개 주소에서 화면 56개, 첫날 매수 후 저장 실패와 재시도·이어하기, 구형 4배속 저장의 전환, 장중 매수·매도와 관망을 통과했다. API 시각과 기본 랭킹은 HTTP 200을 반환했다.

## 2026-12-12 2.0 속보의 기업 상세와 업종 목록

- 속보의 `관련 종목 보기`에서 특정 기업 기사는 해당 종목 상세, 한 업종 기사는 해당 업종이 선택된 전체 업종 목록을 연다. 생각회로 계약과 번개배터리 양산 승인은 기사 주인공에 직접 연결한다. 여러 업종에 걸친 영향 목록과 뉴스 목록 복귀도 확인했다. [기능 인수인계와 재현](handoff/features/breaking-destination.md) · [PR #191](https://github.com/dhkim1522/stuck-again-today/pull/191)
- 병합 `080b54d`의 2.0 빌드를 기존 공개 게임 Worker `51cb2fe6-9d80-442f-81c9-dc5d55e25dde`에 배포했다. 공개 HTML, 서비스 워커, 매니페스트와 JS·CSS 다섯 파일이 검수본과 일치했다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/)
- 단위 검사 694건과 시장 기사 25건 브라우저 재생을 통과했다. 독립 Chrome 320×568·390×844에서 자동 금융 속보를 눌러 금융 10종목을 열고 반도체·AI로 전환했다. 공개판에서 생각회로 계약의 종목 상세와 뉴스 복귀, AI 후속 기사의 반도체·AI 전체 목록 및 깨비AI 분봉을 다시 확인했다. 실기기와 소리 청감은 미검증이다.

## 2026-12-12 2.0 임시 휴장과 장기 약속·완주 검수

- 보존된 8개 시장 계열의 다섯 장을 대조했다. 67세 현행 8월 28일 휴장과 초기 연재판 7월 8일 휴장 뒤에도 11월 17일 카페, 11월 25일 이웃 약속과 2065년 1월 13일 20시 최종 정산이 해당 시장 달력과 일치한다. 세 대표 달력의 재예약·만료·저장·결산 경계를 회귀 검사에 추가했다. [경로와 확인 방법](handoff/features/market-calendar-life-audit.md)
- 공개 빌드와 같은 Chrome 320×568에서 두 임시 휴장판을 각각 29세부터 완주했다. 이웃을 직접 만난 판과 놓친 판에서 일대기 날짜와 결과를 각각 확인했다. 기존 A·B·C도 엔딩까지 재생했으며, 프런트 검사 694건·서버 94건 및 격리 Worker/D1 다섯 장 완주를 통과했다.

## 2026-12-12 2.0 67세 카페 산책 엔딩 재검수

- 67세 시장의 8월 28일 임시 휴장을 검수 달력에 포함했다. 기준 재생은 11월 17일 18시 약속을 11월 18일에 기다리고 있었다. 장기 검수와 방문 조건 검사는 실제 저장 시장의 달력을 사용한다. [재현과 검수 범위](handoff/features/blind-date-closing-visit.md) · [PR #187](https://github.com/dhkim1522/stuck-again-today/pull/187)
- 공개 파일과 일치하는 2.0 빌드의 Chrome 320×568에서 같은 판의 29→35→45→55→67세 선택을 재생했다. 11월 17일의 무료 산책에 한 시간이 지나며, 그 날짜의 방문이 엔딩·일대기·완주 기록에 이어진다. 유료 단독 방문과 이전 시장 저장의 안부 갈래, 관련 단위 검사 30건도 통과했다.

## 2026-12-12 2.0 iOS 개발용 포팅과 모바일 검수

- 2.0 웹 번들을 포함한 iOS 앱 프로젝트·아이콘과 로컬 빌드 명령을 추가했다. Android 에뮬레이터와 iPhone 시뮬레이터에서 첫 아침 생성, 외형·현금 표시와 강제 종료 후 이어하기를 검수하는 절차를 남겼다. [PR #182](https://github.com/dhkim1522/stuck-again-today/pull/182) · [iOS 프로젝트](handoff/features/ios-app-bootstrap.md)
- Android 설치용 디버그 APK와 무서명 AAB, iOS 시뮬레이터와 무서명 기기용 후보를 확인했다. 공개 웹의 주요 HTML·JS·CSS·서비스 워커와 설치 자산이 후보 웹 빌드와 바이트 단위로 일치했다.
- 실제 기기에서 개발 서명 앱을 설치하고 TestFlight·Play 내부 테스트 트랙으로 내려받는 경로는 후속 단계다. iPhone 개발 계정과 호환 Xcode, Android 실기기 연결 및 스토어 계정·서명을 확인한다. [실기기 검수와 배포 재개 조건](handoff/features/mobile-device-internal-qa.md)

## 2026-12-12 2.0 자정의 날짜와 놓친 발표

- 상단 시계와 일정이 같은 게임 달력을 사용한다. 금요일 23:59 다음 분에 둘 다 토요일로 바뀐다. 못 읽은 배달이요 금요일 14:22 발표는 토요일 00:05와 주말을 건너뛴 월요일 07:00 일정의 `놓친 발표`에서 원래 날짜로 열린다. 기사를 닫으면 해당 행에 `확인함`이 뜨고, 일정을 새로 열면 읽은 행이 정리된다. [기능 인수인계](handoff/features/overnight-schedule.md) · [PR #185](https://github.com/dhkim1522/stuck-again-today/pull/185)
- 병합 `8bc84f3`을 기존 공개 게임 Worker `43d033bd-d9e7-496c-a993-b32d966a3bdc`에 배포했다. 공개 HTML, 서비스 워커, 매니페스트와 주요 JS·CSS 일곱 파일이 검수본과 일치했다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/)
- 출시 후보와 공개판 Chrome 320×568·390×844에서 자정 전환, 강제 취침과 실제 `월요일로 넘기기`, 일정 기사·관련 종목·초점, 이어하기와 읽음·만료를 재생했다. 공개판에서 직접 00:05와 월요일 일정 및 기사 33,100원(−6.6%)을 확인했다. 타입·단위 검사 691건, 화면 54건, 첫날과 예약·장중 발표 회귀를 통과했다. 단위 전체 실행에서 실패한 휴장용 준비 자료는 기존 시장의 실제 휴장으로 바꾸고 해당 모음 24건을 다시 통과했다. [자정 직후](docs/screens/game-2.0/overnight-schedule/midnight-320.png) · [월요일 일정](docs/screens/game-2.0/overnight-schedule/monday-schedule-320.png)

## 2026-12-12 2.0 모바일 알림·빈 화면과 분봉 선택

- 상단 알림에서 긴 제목을 두 줄까지 읽을 수 있고, 즉시 열 수 있는 상태에 화살표가 표시된다. 뉴스·속보·종목 상세·결산·돌아옴 요약은 공통 상태 배지를 사용한다. 빈 보유·관심·검색·뉴스 화면은 가능한 다음 행동을 보여 주며 일정은 빈 구역과 공개 기사를 구분한다. [기능 인수인계](handoff/features/ui-ux-polish.md) · [PR #181](https://github.com/dhkim1522/stuck-again-today/pull/181)
- 분봉·일·주·월 버튼을 같은 폭으로 배치했다. 기본 320px에서 현재가와 1·5·15·30·60분 옵션이 함께 보이고 각 조작 영역은 44px 이상이다. 확대하면 옵션은 여러 줄을 사용하고 매수·매도는 하단에 남는다. 일정 메뉴에서 돌아올 때 보던 종목, 차트 간격과 스크롤이 이어진다.
- #178 종목 메뉴와 #179 시장 일정을 포함한 병합 `61d1b54`를 [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker `b22f3224-d667-4fa8-a1a6-53d776d4316c`에 배포했다. 공개 HTML·서비스 워커·매니페스트·주요 JS 및 CSS 일곱 파일이 검수본과 일치했다.
- 최종 합본에서 타입 검사·2.0 빌드, 관련 단위 54건, Chrome 화면 54건, 예약 및 장중 공시, 독립 320×568·390×844 확인을 통과했다. 공개판에서 두 폭의 알림·분봉·수량과 버튼 위치·빈 화면, 320px 속보·생활·주문·결산의 확대 스크롤, 첫날과 이어하기, 장중 공시의 일정·기사·종목 복귀를 재생했다. 기준판에서도 중단한 67세 비용 부족 장기 재생의 엔딩과 실기기는 미검증이다.

## 2026-12-12 2.0 후반 나이의 중간 시장 사건

- 새 게임의 45세 6월에는 광고 추적 제한과 광고비 이동, 55세 6월에는 항암 후보 효능과 안전성 심사, 67세 6월에는 장보기 쿠폰 시범안과 사용처를 만난다. 기존 큰 사건 사이 공백이 각각 119→58·58, 118→58·56, 121→62·56거래일로 나뉜다. [설계·수치·재생](handoff/features/midchapter-market-series.md) · [PR #179](https://github.com/dhkim1522/stuck-again-today/pull/179)
- 병합 `7eb4537`을 [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker `62c4969c-b1b5-4bc4-b880-c8cc6b3628d5`와 [공개 API](https://stuck-again-today-api.dhplay.workers.dev/) Worker `c5c8fe4d-6bd8-4aa5-9489-3667feff4c97`에 배포했다. 서버 시세 파일 6,186개를 검증했고 29·35세 시세와 기존 저장의 시장을 보존했다. 후속 #181 UI 병합 `61d1b54`의 공개 HTML·JS·CSS에도 같은 사건이 포함된다.
- 독립 Chrome의 기사·거래·결산, 새 판 29세부터 67세까지 이어지는 로컬 브라우저와 격리 D1 완주를 확인했다. 첫 기사에서 100만 원 한도 내 매수했을 때 후속 기사 기준 짤방SNS +86,310원, 온누리포털 +44,000원, 새싹바이오 −52,800원, 큰마트 −128,700원, 편의점24 +11,000원이었다. 각 관망 판의 거래 손익은 0원이다.

## 2026-12-12 2.0 종목 상세에서 메뉴 열기

- 종목 상세에서 우측 햄버거를 한 번 누르면 내 정보가 열린다. 일정 기사를 닫으면 해당 기사 링크로, 메뉴를 닫으면 같은 종목과 차트 간격·스크롤 위치로 돌아온다. [기능 인수인계](handoff/features/stock-detail-menu.md) · [PR #178](https://github.com/dhkim1522/stuck-again-today/pull/178)
- 병합 커밋 `a70daf2`를 공개 Worker `57645948-6fc2-478c-9fcb-743288bdecb4`로 배포했다. HTML, 서비스 워커, 매니페스트, 엔트리와 장 화면 JS·CSS가 검수 빌드와 바이트 단위로 일치했다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/)
- 독립 Chrome 320×568·390×844에서 첫 터치, 일정 기사에서 초점 복귀, 닫기·Escape·브라우저 뒤로 가기와 동일 종목 복원을 확인했다. 단위 검사 681건, 공개 빌드 타입·링크·설치 아이콘 검사, 화면 배치 54건, 첫날 흐름을 통과했다. 전체 실행에서 시간 제한에 닿은 세 단위 모음은 별도 실행에서 모두 통과했다.
- 배포 후 공개판에서 두 폭의 배달이요 메뉴·일정 기사·차트 복귀, 390px 발표 직전 매수·직후 매도와 320px 관망을 다시 통과했다. 첫날 미래칩스 자료로 메뉴 왕복 뒤 매수·결산·잠자기·이어하기와 00:26 조기 공개도 확인했다.
- 29세 2026-01-16 배달이요 결과는 20시 결산 후 23:55까지 일정에 남았다. 00:05에는 일정의 오늘 날짜가 토요일로 바뀐다. 같은 월일의 35세 시장에는 해당 발표가 없다. [23:55 일정](docs/screens/game-2.0/stock-detail-menu/schedule-2355-320.png) · [00:05 일정](docs/screens/game-2.0/stock-detail-menu/schedule-0005-320.png)

## 2026-12-12 2.0 35세 폭염 특수와 냉동식품 비용

- 새 게임의 35세에서 6월 2일 10:31 폭염과 냉동식품 주문 증가, 6월 4일 13:11 비용 집계 기사를 만난다. 3월 신용 경색과 8월 배터리 시범 평가 사이의 113거래일이 55거래일과 55거래일로 나뉜다. [설계와 검수](handoff/features/heatwave-cold-delivery.md) · [PR #176](https://github.com/dhkim1522/stuck-again-today/pull/176)
- 병합 커밋 `499f05a`를 [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker `f91f601c-e6f6-48e9-9948-46c3a792bf1b`와 [공개 API](https://stuck-again-today-api.dhplay.workers.dev/) Worker `ecbfceff-0358-48f1-85e9-7b064565889c`에 배포했다. 기존 29세 저장은 기존 35세로 이어진다. 새 29세의 시장 파일 246개는 직전 29세와 바이트 단위로 일치했다.
- 게임 681개, 서버 92개, 격리 Worker/D1의 다섯 장 완주와 결과 연결, 기존 배터리 발주·첫날 발표 표식 검사와 독립 Chrome 320×568·390×844 검수를 통과했다. 공개 정적 파일 8개가 검수 빌드와 같았고 공개 API 시각과 기본 랭킹이 응답했다.
- 공개판에서 같은 100만 원 한도로 첫 기사 직후 매수한 뒤 후속 기사까지 보유했다. 새벽배송 49주 평가손익 −107,310원, 은빈제과 7주 +62,300원, 현금 관망 0원이었다. 세 판 모두 이어하기와 20시 결산을 확인했다.

## 2026-12-12 2.0 승인된 공통 UI 아이콘 SVG

- 공통 아이콘과 관심 선택 상태에 승인된 SVG 37개를 적용했다. 속보의 흰 전파, 결산의 체크 명세서, 생활의 지갑은 320px에서도 윤곽을 구분할 수 있다. 매수·매도는 기존의 글자 버튼으로 조작한다. [기능 인수인계](handoff/features/ui-icon-assets.md) · [PR #171](https://github.com/dhkim1522/stuck-again-today/pull/171)
- 발표 예정 HUD를 포함한 제품 합본 `3041a8a`에 재검수 스크립트를 병합한 `ec86184`를 [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker `f8594d91-63d4-4f47-b859-2325110e26ac`로 배포했다. [합본 검수 PR #174](https://github.com/dhkim1522/stuck-again-today/pull/174)
- 합본 Vitest 677개, 320·390px Chrome 화면 검사 54개, 첫날 플레이, 예약 뉴스, 장중 공시를 통과했다. 독립 Chrome에서 320px의 새 배속·메뉴·일정을 조작하고 전파·지갑·명세서 캡처를 열어 확인했다. 공개 HTML·서비스 워커·매니페스트·주요 JS와 CSS가 검수 빌드와 일치했고 공개판에서도 두 폭의 화면 검사 54개와 320px 머리줄 아이콘·44px 조작 검사를 통과했다. 실기기 화면과 패스키 실인증은 미검증이다.

## 2026-12-12 2.0 발표 예정 표식과 상단 조작

- 왼쪽 시계 아래에 당일 공개 예정 한 건을 표시한다. 누르면 종목 상세가 열리고 실제 발표 시각에 표식이 사라진다. 기존 속보와 시세·손익 표시는 그대로 이어진다. 메뉴 오른쪽 위의 배속 버튼은 기존 이중 화살표를 사용하고 1~5배를 순환한다. 기존 달력 내용은 햄버거 메뉴의 일정 탭으로 모았다.
- [PR #172](https://github.com/dhkim1522/stuck-again-today/pull/172)의 병합 커밋 `37e19da`를 [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) Worker `c98452b8-d6a4-463c-862b-b5267a083b40`로 배포했다. 공개 HTML·서비스 워커·매니페스트·스크립트 두 개·CSS 두 개와 실적 수채화 두 장이 검수한 빌드와 바이트 단위로 일치했다.
- 단위 검사 676건, 타입·출시 빌드, Chrome 레이아웃 54개와 320×568·390×844 독립 검수를 통과했다. 예약한 생활 약속을 오늘과 다가오는 일정에 중복 없이 표시했다. 1.x 배속·감기 검사는 통과했고, 첫날 안내 검사 6건의 실패는 기준 커밋에서도 동일하게 재현했다. [기능 인수인계와 검수 화면](handoff/features/announcement-hud.md)
- 공개 Chrome에서는 배달이요 390px 매수·매도와 320px 관망, 미래칩스 새 게임·자정 조기 공개·09:00 개장, 일정과 종목 복귀 및 이어하기를 다시 통과했다. 실기기 터치, 실제 음향, 스크린리더 낭독은 미검증이다.

## 2026-12-12 2.0 속보·생활 선택·결산·주문 가독성

- 좁은 화면에서도 속보 제목과 본문, 생활 선택 비용, 결산 항목과 자산, 주문 수량과 예상 금액이 역할에 맞는 크기로 표시된다. 긴 본문은 스크롤되고 하단 조작은 같은 위치에 남는다. 속보 머리줄에는 흰 전파, 결산 머리줄에는 체크 명세서를 표시한다. [기능 인수인계와 검수](handoff/features/ui-readability-review.md) · [PR #169](https://github.com/dhkim1522/stuck-again-today/pull/169)
- 병합 커밋 `0e8d1c9`를 [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker `9439bf8f-ac42-49ef-9b26-1afb638766a8`로 배포했다. 공개 HTML·서비스 워커·매니페스트·JS 두 개·CSS가 검수 빌드와 일치했다.
- 게임 검사 673개, Chrome 레이아웃 54개, 독립 Chrome 320×568·390×844를 통과했다. 320×390·글자 150%에서 네 화면의 본문을 끝까지 스크롤하고 고정 버튼의 44px 터치 영역을 확인했다. 공개 주소에서 390px 매수와 320px 관망부터 결산·다음 날·뉴스 복귀까지 다시 통과했다. 실기기 확대는 미검증이다.

## 2026-12-12 2.0 외화 조달 비용과 차환 결과

- 29세 새 게임에서 4월 15일 10:36 외화 조달 비용 상승 기사를 읽고 17일 11:06에 든든금융과 금고저축은행의 차환 결과를 확인한다. 앞뒤 대형 사건 사이 112거래일이 53거래일과 56거래일로 나뉜다. [설계와 검수](handoff/features/funding-cost-event.md) · [PR #167](https://github.com/dhkim1522/stuck-again-today/pull/167)
- 병합 커밋 `0f01834`를 [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker `de9591bd-9784-4550-9ce7-ee3e11605189`와 [공개 API](https://stuck-again-today-api.dhplay.workers.dev/) Worker `d8a8e10a-cec6-4138-a70b-2f03a9e0c59f`에 배포했다. 기존 저장은 시작 당시 시장과 거래를 이어 간다. 35~67세 시장과 기존 API 바이너리 4,135개가 직전 배포 자료와 일치했다.
- 출시 후보 게임 673개와 서버 90개, 격리 Worker/D1의 다섯 장 완주·결과 연결, 7월 통화스와프 회귀 및 320×568·390×844 독립 검수를 통과했다. 공개 HTML·서비스 워커·매니페스트·JS 두 개·CSS·기사 수채화가 검수 빌드와 일치했고 API 시각과 기본 랭킹에 응답했다.
- 공개 Chrome에서 새 게스트 첫 출근, 4월 기사 두 건, 같은 시세 기준 매도·보유·관망과 이어하기·20시 결산을 다시 확인했다. 든든금융과 금고저축은행의 1주씩 매도 손익은 −1,900원과 −430원, 보유 평가 손익은 −300원과 −1,050원, 현금 관망은 각각 0원이었다.

## 2026-12-11 2.0 시장 사건 후반 배치와 통화스와프 후속 반응

- 새 게임에서 29세 통화스와프, 35세 배터리 발주, 45세 수출 허가, 55세 지수 편입, 67세 임시 휴장을 각 장 후반에 만난다. 큰 시장 사건의 최장 기사 공백은 187거래일에서 121거래일로 줄었다. 통화스와프는 7월 13일 첫 급등, 14일 금융권 조달, 16일 원화 강세 보도로 이어진다. [설계와 검수](handoff/features/market-event-pacing.md) · [PR #165](https://github.com/dhkim1522/stuck-again-today/pull/165)
- 병합 커밋 `32c68ca`를 [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker `9569a51b-47a0-431f-bd78-35248b9cd93d`와 [공개 API](https://stuck-again-today-api.dhplay.workers.dev/) Worker `e502b666-18c2-4aea-b625-96ecaf3ddafe`로 배포했다. 기존 저장은 시작 당시 일정과 휴장을 이어 간다. 직전 시장 바이너리 1,296개가 기존 배포 자료와 일치했다.
- 게임 검사 669개와 서버 90개, 격리 Worker/D1의 다섯 장 완주·결과 연결, 독립 Chrome의 320×568·390×844 기사와 주문을 확인했다. 공개 HTML·서비스 워커·매니페스트·주요 JS 두 개·CSS·수채화 두 장이 검수 빌드와 일치했다. 공개 API 시각과 기본 랭킹도 확인했다.
- 공개 Chrome에서 새 게스트 첫 출근, 다섯 장 시장 기사, 통화스와프 매수·관망 후 이어하기와 손익을 재생했다. 새 판은 8월 29일 5,200원, 이전 판은 7월 9일 5,080원에 재개장 1주를 체결하고 저장·결산했다. AI 뉴스와 정규장 마감 기사 회귀도 통과했다.

## 2026-12-11 2.0 여러 종목의 장중 발표와 평가 손익

- 배달이요와 강철정밀을 포함해 정기 실적 발표를 예고하는 여러 종목에서 공개 날짜·시각과 발표 당일 남은 분을 본다. 장중 개별 기업 공시에서는 실제 공개 분 시세, 직전 분 대비 등락과 발표 직전 보유 기준 평가 손익을 기사 제목 아래에서 읽는다. 종목 상세와 달력에서 당일 공시를 다시 열 수 있다. [기능 인수인계와 화면](handoff/features/intraday-announcements.md) · [PR #163](https://github.com/dhkim1522/stuck-again-today/pull/163)
- 시장 사건 열 편과 합친 병합 커밋 `c79448f`의 정적 출시 빌드를 [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker `10ea4adb-a10b-48d6-8614-8a0b4b8f2b03`으로 배포했다. 공개 HTML·서비스 워커·매니페스트·주요 JS·CSS·실적 수채화 두 장이 검수 빌드와 일치했다.
- 최신 통합 후보에서 단위 검사 661건, 독립 Chrome 390×844 매수와 320×568 관망, 강철정밀의 양의 손익, 미래칩스·AI 속보·휴장과 첫 거래일 회귀를 통과했다. 공개 주소에서 배달이요 매수·매도와 관망, 강철정밀 5주 매수의 +4,500원, 이어하기와 뉴스 복귀를 다시 확인했다. 실제 소리와 실기기 브라우저는 미검증이다.

## 2026-12-11 2.0 시장 급등·급락 사건 열 편

- 새 게임에서 먼저 배포한 AI 사건에 더해 통화스와프, 신용 경색, 배터리 발주, 이동 제한과 회복, 수출 허가, 원유 공급, 지수 편입, 긴급 자산 매각, 광역 침수와 거래 재개를 다섯 장에 걸쳐 만난다. 67세의 7월 8일은 실제 휴장일이다. 7월 9일 아침에 휴장 요약과 복구 기사를 읽고 08:01 첫 공개 가격으로 주문한다. [일정과 시세 결과](handoff/features/market-shock-series.md) · [PR #161](https://github.com/dhkim1522/stuck-again-today/pull/161)
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) 병합 커밋 `e077a47`, 게임 Worker `9686884c-a332-4a04-a3d1-4d6e8ec6e87e`, API Worker `35c3f9fb-3557-4603-af7d-a57c176f2529`. 이미 시작한 판은 기존 시장으로 이어지고 기본 랭킹은 새 시장을 표시한다.
- 출시 후보에서 게임 테스트 647개, 서버 89개, 로컬 Worker/D1의 5장 완주와 등록을 확인했다. 독립 Chrome에서 실제 휴장 요약, 재개장 1주 주문, 이어하기와 20시 결산, 320×568·390×844의 기사 읽기와 관련 종목 화면을 확인했다.
- 공개 Chrome에서 새 사건 아홉 편과 기존 AI 사건의 기사, 관련 종목, 분봉을 다시 확인했다. 휴장 요약과 제비항공 5,080원 체결, 보유·장부 이어하기와 결산도 공개 주소에서 통과했다. 공개 HTML·서비스 워커·주요 스크립트 두 개·신규 수채화는 검수 빌드와 일치했다. 실기기와 소리 청감은 별도 검수 항목이다.

## 2026-12-11 2.0 AI 투자 열풍과 발주 취소

- 새 판의 29세 장에서 1월 20일 수주, 22일 실적, 23일 발주 취소를 만난다. 실적은 11:11, 취소는 13:21에 자동 속보로 공개된다. 취소일 정규장에 깨비AI는 −21.49%, 생각회로는 −5.45%로 마감한다. 기사에서 실제 영향 종목과 시세를 열 수 있다. [시장 사건 10개 기획](docs/game-2.0/game-design.md#시장-급등급락-사건-계획) · [구현과 검수](handoff/features/market-shock-plan.md) · [PR #157](https://github.com/dhkim1522/stuck-again-today/pull/157)
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) 병합 커밋 `6b00621`, 공개 Worker `1c093064-ca6a-4f4d-9a9b-fbcfa8fdce26`, [공개 API](https://stuck-again-today-api.dhplay.workers.dev/) Worker `e304bec3-f966-4e3d-8b5a-3cc18b0d41b4`. 공개 HTML, 서비스 워커, 주요 JS 두 개와 취소 수채화는 검수 빌드와 일치했다. API의 시각 및 최신 시장 랭킹 조회도 확인했다.
- 병합 후보에서 게임 627개와 서버 88개, 로컬 Worker/D1 5장 완주와 기록 연결, 새 시장의 실제 주문·20시 결산·이어하기, 두 모바일 화면 크기를 확인했다. 기존 판은 시작할 때의 시장을 사용하며, 기본 랭킹에는 새 시장의 완주를 표시한다.
- 공개 Chrome 320×568과 390×844에서 새 AI 기사 세 건, 11:11·13:21 자동 속보, 관련 종목과 분봉을 재생했다. 기존 미래칩스 5주 매수·관망, 발표·개장 경계, 결산과 이어하기도 통과했다. 실기기 브라우저와 소리의 청감은 이번 검수 범위 밖이다.

## 2026-12-11 2.0 미래칩스 발표 일정과 개장 결과

- 첫 주 미래칩스 소문과 종목 상세·결산·달력에서 `1월 15일(목) 00:30` 발표 예정 시각을 확인한다. `00:26` 공시부터 달력과 뉴스에서 실제 공개 시각을 읽고, `09:00`부터 개장가와 개장 직전 보유에 따른 손익을 본다. 일반 기업 공식 발표에도 실제 공개 시각을 표시한다. [기능 인수인계와 화면](handoff/features/scheduled-company-news.md) · [PR #158](https://github.com/dhkim1522/stuck-again-today/pull/158)
- 병합 커밋 `a216944`의 정적 2.0 빌드를 [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker `41baeb7e-66c0-4cce-b699-429f275be550`으로 배포했다. 공개 HTML·서비스 워커·매니페스트·주요 JS·CSS와 수채화 두 장이 검수 빌드와 일치했다.
- Vitest 613건과 독립 Chrome 390×844 매수·320×568 관망, 기존 뉴스·하루 진행 회귀를 확인했다. 공개 주소에서도 같은 두 경로의 공시·개장 경계, 잠자기와 이어하기, 종목 상세와 뉴스 복귀를 재생했다. 실기기와 실제 소리는 미검증이다.

## 2026-12-11 2.0 Android 첫 앱 빌드

- Android용 `npm run build:android`로 기존 2.0 전체를 디버그 APK에 포함했다. 앱 목록에 A안 ‘비 오는 퇴근길’이 표시된다. [새 PC 빌드와 확인](handoff/features/mobile-app-bootstrap.md) · [실행기](docs/screens/game-2.0/mobile-app/android-launcher.jpg)
- Pixel 7 API 36에서 비행기 모드로 첫 아침까지 진행했고, 강제 종료 후 `이어하기`로 동일 이름·게임 날짜·현금·외형을 확인했다. 기존 웹 공유·아이콘, Chrome 화면 54개, IndexedDB 검사, Node 22에서 Vitest 609개를 통과했다. [첫 아침](docs/screens/game-2.0/mobile-app/android-first-morning.jpg) · [강제 종료 뒤 로비](docs/screens/game-2.0/mobile-app/android-continue.jpg)
- 다음은 Xcode 26에서 iPhone 시뮬레이터 첫 앱 빌드다. 스토어 계정 설정·서명, 웹 저장 이전 및 Android 실기기 검수는 [앱 출시 계획](handoff/features/mobile-launch-plan.md)에 남겼다.

## 2026-12-10 2.0 비 오는 퇴근길 아이콘

- 사용자 선택 A안을 브라우저 탭, iPhone 홈 화면, PWA 일반·마스크형 아이콘에 적용했다. 작은 탭에는 16·32px 전용 그림을 사용한다. 설치 설명을 “주식과 일상 선택으로 이어지는 직장인 인생 시뮬레이션”으로 갱신했다. iOS 1024px, Google Play 512px, Android adaptive 전경·배경도 준비했다. [기능 인수인계](handoff/features/launch-app-icon.md) · [PR #148](https://github.com/dhkim1522/stuck-again-today/pull/148)
- 공개 2.0 병합 커밋 `01631e7`, Cloudflare Worker `569475c8-d5e1-4642-a028-7fa1037f279d`. 최신 로비 왕관 공개 빌드와 비교해 아이콘·HTML·매니페스트 9개만 바뀌었다. 공개 루트와 초대 쿼리, 아이콘 7개, 매니페스트, 기존 공유 이미지, 진입 JS·CSS·서비스 워커가 검수본과 일치했다.
- 최종 병합 빌드에서 Vitest 609개, 독립 Chrome 320×568·390×844의 새 게임·매매·이어하기·왕관 경로를 확인했다. iOS 아이콘 카탈로그는 Xcode 16.4에서 컴파일을 통과했다. iOS·Android 실기기 홈 화면은 미검증이며 앱 포팅에서 확인한다.

## 2026-12-10 2.0 로비 랭킹 왕관

- 로비 오른쪽 위의 자산 랭킹 버튼에 새 금빛 도트 왕관을 적용했다. 기존 트로피 원본은 후속 업적 기능을 위해 `src/assets/achievements/trophy.png`에 보관했다. 공개 2.0 병합 커밋 `e8832b5`, Cloudflare Worker `720d9494-d5a0-4d1d-bdcc-0764f9fb5f64`. [기능 인수인계](handoff/features/lobby-ranking-crown.md) · [PR #151](https://github.com/dhkim1522/stuck-again-today/pull/151)
- Vitest 609개와 독립 Chrome 320×568·390×844 검수를 통과했다. 공개 주소에서 검수한 왕관 PNG와 HTML·진입 JS·CSS·서비스 워커가 일치했고, 실제 랭킹 응답과 로비 포커스 복귀를 확인했다.

## 2026-12-10 2.0 로비 트로피

- 로비 하단의 랭킹 버튼을 오른쪽 위 컬러 도트 트로피로 옮겼다. 화면에는 트로피만 표시하고 접근 이름은 `자산 랭킹`이다. 공개 2.0 병합 커밋 `8c78e5d`, Cloudflare Worker `dd69f0b3-7c89-42f2-9d48-a2dbba89657f`. [기능 인수인계](handoff/features/lobby-ranking-trophy.md) · [PR #149](https://github.com/dhkim1522/stuck-again-today/pull/149)
- Vitest 609개와 독립 Chrome 320×568·390×844 검수가 통과했다. 공개 루트에서 검수 빌드의 HTML·진입 JS·CSS·서비스 워커와 일치함을 확인했다. 두 크기에서 실제 순위표 열기, 초점 복귀, 이름 입력에서 트로피 숨김을 확인했다.

## 2026-12-10 2.0 공개 링크 미리보기

- 공개 게임 링크를 공유하면 미리보기가 기존 빗속 표지를 읽도록 `og:url`, `og:image`, `twitter:image`를 2.0 공개 빌드에서 자동 생성한다. 빌드 검사에서 세 절대 주소와 표지 파일을 확인한다. [기능 인수인계](handoff/features/web-share-preview.md) · [PR #146](https://github.com/dhkim1522/stuck-again-today/pull/146)
- 공개 2.0 병합 커밋 `21a59b2`, Cloudflare Worker `727c573c-1706-4820-8565-7d3c8d88f3e6`. 직전 빌드의 226개 파일 중 `index.html`의 공유 태그 세 줄이 달라졌다. 공개 루트와 초대 쿼리에서 검수 빌드와 동일한 HTML을 받았다. 공유 PNG, JS, CSS, 매니페스트, 서비스 워커도 같은 파일임을 확인했다.
- Vitest 609개와 독립 Chrome 320×568·390×844에서 새 게임, 외형 선택, 결산, 이어하기 검수가 통과했다. 실제 카카오톡·문자 수신 앱의 미리보기는 미검증이다. 출시 준비의 다음 작업은 공통 앱 아이콘 시안이다.

## 2026-12-09 2.0 일정 달력 상단 정렬

- 아침·장중의 `오늘 신경 쓸 일` 달력을 오른쪽 위 메뉴 바로 왼쪽으로 옮겼다. 두 버튼은 공통 크기와 기준선을 쓴다. 공개 2.0 병합 커밋 `b910766`, Cloudflare Worker `7b5cf84b-e339-4e41-a2c8-1f67a9cc4d79`. [기능 인수인계](handoff/features/agenda-hud-alignment.md) · [PR #144](https://github.com/dhkim1522/stuck-again-today/pull/144)
- 공개 HTML·JS·CSS·서비스 워커 5개가 검수 빌드와 일치했다. 독립 Chrome 320×568·390×844 검수에서 시계·배속 여유, 달력과 메뉴 터치, 일정 팝업과 초점 복귀, 자연 진행과 이어하기를 확인했다. 공개판 390×844의 새 게스트에서도 메뉴 왼쪽 달력, 클릭과 Enter로 열기, Escape와 닫기 뒤 초점 복귀를 확인했다.

## 2026-12-09 2.0 하루 진행과 일정 아이콘

- `오늘 넘기기`와 `다음 할 일까지`를 게임 화면에서 제거했다. 아침에 출근하고 설정한 배속으로 자연스럽게 속보와 생활 선택을 만나며, 결산 후 잠들어 다음 날을 시작한다. 오른쪽의 새 달력 아이콘으로 `오늘 신경 쓸 일`을 열고 닫을 수 있다. 종목 상세에 등락률 부호를 붙이고 첫날 저녁의 실제 선택과 지출을 결산에 표시한다. [기능 인수인계](handoff/features/play-audit-polish.md) · [PR #142](https://github.com/dhkim1522/stuck-again-today/pull/142)
- 공개 2.0 병합 커밋 `560a12c`, Cloudflare Worker `485c7bd6-3e43-411e-96bb-b9d82c6fe2c1`. 공개 HTML·JS·CSS·시장 자료·매니페스트·서비스 워커 7개를 검수 빌드와 바이트 단위로 대조했다. 배포 후보의 Chrome 320×568·390×844에서 일정과 키보드 초점, 자연 속보·결산·이어하기·다음 아침, 이전 저장의 기사 복구를 확인했다. 공개판의 390×844 새 게스트에서도 달력 팝업을 열고 닫은 뒤 출근해 08:21 미래칩스 속보와 상세의 `-9.6%`를 확인했다.

## 2026-12-04 종목 차트 선택가와 실시간 복귀

- 과거 1분봉에는 선택가가 표시되고, 오른쪽 끝을 짚으면 다음 분에도 최신 봉을 따라간다. 월봉은 12칸을 사용하며, 작은 화면에서 분봉 메뉴를 열어도 현재가와 등락이 보인다. [실제 화면과 검수](handoff/features/chart-reading-fixes.md) · [PR #140](https://github.com/dhkim1522/stuck-again-today/pull/140)
- 공개 2.0 병합 커밋 `a3892a7`, Worker `c468c3ba-aee7-49e2-9c78-15ac17fb2b78`. 공개 파일 226개가 검수본과 일치했다. 공개 Chrome에서 390px의 선택가와 최신 봉 복귀, 320px의 분봉 메뉴·월봉 가격 눈금과 매수·매도 후 이어하기를 확인했다.

## 2026-12-03 후드 집업 원화 보정

- 배낭끈이 로비의 어깨를 따라 보이고, 내 정보의 후드 목둘레와 지퍼는 몸을 숙이는 정도에 맞게 접힌다. [착용 전후와 검수](handoff/features/hoodie-fit.md) · [PR #137](https://github.com/dhkim1522/stuck-again-today/pull/137)
- 공개 2.0 병합 커밋 2be914c, Worker ec4fda95-52e8-4f57-94e9-c804ee5aeadd. 공개 Chrome에서 옷장 착용과 로비, 새로고침·이어하기, 손실일의 뺨 눈물을 확인하고 공개 파일 39개를 검수본과 대조했다.

## 2026-12-03 모든 간격의 캔들과 게임 시각별 조회 범위

- 종목 상세에서 1·5·15·30·60분봉과 일·주·월봉으로 바로 전환한다. 1분봉은 직전 공개가에서 이번 가격까지, 긴 봉은 그동안의 고가·저가를 함께 보여 준다. [화면과 검수](handoff/features/chart-interval-scale.md) · [기능 PR #136](https://github.com/dhkim1522/stuck-again-today/pull/136)
- 공개 2.0 병합 커밋 `83a47bb`, Cloudflare 버전 `145a88b7-e3ab-40a5-af9f-67b44ff13509`. 공개 파일 226개가 검수 빌드와 바이트 단위로 일치했다. 공개 Chrome 320×568·390×844에서 여덟 간격을 모두 전환했고, 1주 매수·매도와 새로고침·이어하기 후 같은 현금·보유·장부, 차트 복귀를 확인했다.

## 2026-12-03 주말 차림 세 가지

- 회색 후드 집업, 연청바지, 주황 비니를 새 게임과 내 정보의 옷장에서 고른다. 로비와 다섯 기분에 기존 옷과 섞어 입을 수 있다. [착용 비교와 검수](handoff/features/weekend-wardrobe.md) · [PR #134](https://github.com/dhkim1522/stuck-again-today/pull/134)
- 공개 2.0 병합 커밋 74acaf2, Worker 4fdcc1dc-c9d8-4b03-80e0-7d5c4ca37ecb. 공개 Chrome의 격리된 저장에서 세 부위 착용, 로비 복귀, 새로고침·이어하기와 매우 슬픈 기분의 정지 눈물을 확인했다. 검수한 빌드와 공개 파일 39개가 일치했다.

## 2026-12-03 로비와 내 정보의 부위별 옷장

- 머리색 두 가지, 상의 세 가지, 하의 세 가지, 액세서리 세 가지를 독립적으로 골라 54가지 차림을 만든다. 내 정보의 다섯 정지 감정과 로비 옆모습이 선택한 부위를 같은 착용 기록에서 읽는다. [게임 화면과 부위별 제작 규격](handoff/features/layered-wardrobe.md) · [PR #132](https://github.com/dhkim1522/stuck-again-today/pull/132)
- 공개 2.0 병합 커밋 ca66531, Worker 111c5d2c-dd38-4bf4-b503-7ec8bf599497. 공개 Chrome에서 정장 재킷과 청바지, 밤갈색 머리의 조합을 입고 로비 복귀 및 새로고침, 이어하기와 손실 5만 원인 날의 눈물을 확인했다. 공개 파일을 검수 빌드와 대조했다.

## 2026-12-03 뺨을 따라 번진 눈물

- 매우 슬픔에서 안경 밑의 물기가 뺨을 따라 비스듬히 내려오며 피부색이 비친다. 정지 그림을 아홉 차림에 맞춰 표시한다. [전후 비교](docs/screens/game-2.0/cheek-tear/before-after.png) · [게임 화면과 검수](handoff/features/cheek-tear.md) · [PR #130](https://github.com/dhkim1522/stuck-again-today/pull/130)
- 공개 병합 커밋 9aadd1c, Worker 84254ed8-1606-48be-b808-33c9ab8f4074. 공개 Chrome에서 매우 슬픔을 재현하여 15×17 그림이 검수한 PNG와 바이트 단위로 같고 눈물이 정지 상태로 보이는 것을 확인했다.

## 2026-12-03 안경 아래의 가는 눈물 자국

- 매우 슬픈 정지 얼굴에 눈가부터 뺨까지 가는 눈물 한 줄이 처음부터 보인다. 내 정보와 옷장의 아홉 차림이 같은 투명 그림을 공유한다. [전후 비교](docs/screens/game-2.0/tear-flow/before-after.png) · [게임 화면과 검수](handoff/features/tear-flow.md) · [PR #128](https://github.com/dhkim1522/stuck-again-today/pull/128)
- 공개 2.0 병합 커밋 c31743e, Worker 버전 31e60094-48b5-4d64-86e6-c7e3c4292ade. 공개 Chrome에서 격리된 손실 5만 원 저장을 이어 열어 눈물의 전체 표시와 정지 상태를 확인했다. 공개 HTML·서비스 워커·앱 번들·감정 그림이 검수 빌드와 일치했다.

## 2026-12-03 매우 슬픔의 눈물

- 오늘 투자 손실이 5만 원 이상이면 내 정보와 옷장에서 주인공의 안경 아래 뺨에 눈물이 보인다. 세 의상과 세 액세서리 조합에 반영했다. [전후 비교](docs/screens/game-2.0/portrait-tears/before-after.png) · [모바일 검수](handoff/features/portrait-tears.md) · [PR #126](https://github.com/dhkim1522/stuck-again-today/pull/126)
- 공개 2.0 병합 커밋 6c8189b을 Worker 758cea8d-4490-47c2-8e9a-12cb3e9f16dd에 배포했다. 공개 Chrome의 격리된 저장에서 새 게임, 손실 경계 5만 원, 이어하기와 내 정보의 매우 슬픔 그림을 확인했다. 공개 HTML·서비스 워커·앱 번들·다섯 감정 그림을 검수 빌드와 대조했다.

## 2026-12-03 내 정보의 투자 기분과 로비 옷장

- 내 정보의 주인공이 오늘 투자 손익에 따라 매우 좋음·약간 좋음·보통·약간 슬픔·매우 슬픔의 다섯 자세를 취한다. 강한 반응은 수익과 손실 각각 5만 원부터다. 세 가지 옷과 세 가지 액세서리 조합을 모두 지원한다. 로비에는 확정한 차림과 퇴근길 자세를 보여 준다. [다섯 기분 비교](docs/screens/game-2.0/lobby-wardrobe/verified/mood-strip.png) · [기능과 검수](handoff/features/lobby-wardrobe-sync.md) · [PR #124](https://github.com/dhkim1522/stuck-again-today/pull/124)
- 공개 2.0 병합 커밋은 d6dc5a0, Cloudflare Worker 버전은 ba517045-a2fd-4688-96c4-98dff72e7fd0이다. 공개 HTML·서비스 워커·앱과 챕터 번들·옷장 그림 등 23개 파일이 검수 빌드와 일치했다.
- 공개 Chrome 390×844에서 새 게임·옷장 착용·로비·새로고침·이어하기를 확인했다. 수소미래 3주를 31,530원에 매수한 뒤 평가액이 31,410원으로 내려간 시점에 내 정보가 약간 슬픔으로 바뀌었다. 로컬 최종 빌드는 320×568·390×844에서 검수했고 자동 테스트 589개를 통과했다. 실물 휴대폰은 미검증이다.

## 2026-12-03 전체 에셋 품질과 주가 속보 수채화

- 방·전철·자가용에서 날씨가 창 안에 보이고, 맑은 퇴근길은 마른 도로로 바뀐다. 수출 기사의 부두 화물과 그림 설명, 홈 화면 아이콘도 고쳤다. 기존 정적 이미지 205장과 배포 글꼴 8개를 검사했고 도트 장면 164종과 수채화 갤러리 87개 카드를 렌더했다. [에셋 검수와 캡처](handoff/features/full-asset-quality.md) · [PR #120](https://github.com/dhkim1522/stuck-again-today/pull/120)
- 메모리 공급과 물류 로봇 수주 결과에 결말 수채화 네 장을 추가했다. 거래일 정규장 마감 전에 발표된 결과는 15:31에 당일 종가와 전 거래일 대비 등락으로 다시 읽을 수 있다. [마감 기사 검수와 캡처](handoff/features/market-news-watercolors.md) · [PR #122](https://github.com/dhkim1522/stuck-again-today/pull/122)
- 두 PR이 들어간 병합 커밋 `8d76849`를 [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) Worker `9ca7f19c-8ad7-4195-91b2-329cea6eb066`으로 배포했다. HTML, 서비스 워커, 주요 JS·CSS와 변경 그림 등 15개 파일이 검수 빌드와 일치했다. 공개 시간 API는 HTTP 200을 반환했다.
- 통합 앱 테스트 586개가 통과했다. 공개 Chrome 390×844에서 이어하기, 방과 차량의 비, 맑은 차량, 수출 기사를 확인했다. 공개 Chrome 320×568·390×844에서 네 결말의 후속 기사를 읽고 관련 종목으로 이동했다. 두 종목의 15:30 차트 종가가 기사 가격과 일치했다.

## 2026-12-03 개미증권 장중 분봉과 일·주·월봉

- 종목 상세에서 최근 30분 시세를 실시간으로 읽고, 5·15·30·60분봉과 일·주·월봉을 선택한다. 캔들을 짚으면 시가·고가·저가·종가를 읽을 수 있다. [기능 PR #119](https://github.com/dhkim1522/stuck-again-today/pull/119) · [검수와 모바일 캡처](handoff/features/intraday-chart-preview.md)
- 병합 커밋 `d1d17b4`를 [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker `3dbac9fc-6d37-43e4-99c3-c9ca244756e5`로 배포했다. 공개 HTML, 서비스 워커, 앱·챕터 자바스크립트와 스타일, 도착 시장 파일이 검수 빌드와 바이트 단위로 일치했다.
- 최신 통합 빌드의 게임 테스트 578개와 서버 테스트 87개, 양쪽 타입 검사가 통과했다. 독립 Chrome에서 분봉 갱신·장 마감·개장 전 시세를 확인했다. 공개 Chrome 390×844와 320×568에서 각각 매수·매도하고 주문 장부가 한 번씩 기록되는 것까지 확인했다. 실물 휴대폰은 미검수다.

## 2026-12-03 2.0 러브라인의 두 번째 대화

- 해원과 9월 20일에 다른 도시 이야기를 한 뒤 10월 1일에 관계를 고른다. 보류한 판에는 지안 8월 24일, 해원 10월 25일에 다시 대화할 기회가 한 번 열린다. 확정한 관계는 이후 나이와 회고에 이어지고 기존 결정과 입력은 해당 버전 시각으로 재생한다. [기능 PR #117](https://github.com/dhkim1522/stuck-again-today/pull/117) · [검수와 캡처](handoff/features/romance-continuity.md)
- 병합 커밋 `6df326e`를 검증 API Worker `b540e9a8-84bf-4417-b20a-924e5e407857`, [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker `49635caf-8f03-4cb3-ae47-db29425da653` 순으로 배포했다. 공개 HTML·서비스 워커·주요 JS와 CSS가 검수 빌드와 일치하고 시간 API가 200을 반환했다.
- 앱 573개, 서버 87개, 양쪽 타입과 빌드를 통과했다. 독립 Chrome 390×844에서 두 번의 보류 뒤 지안과 친구, 해원과 교제를 선택한 한 판을 67세까지 이어갔다. Chrome 320×568에서 지안의 마무리와 저장 복귀를 확인했고, 공개 Chrome 390×844에서도 같은 경로를 다시 확인했다.

## 2026-12-02 2.0 평일 퇴근 후 대리운전

- 직장인 시기의 평일 20시 결산을 닫고, 잠들기 전 역 앞 대리운전 콜을 한 건 받을 수 있다. 맑거나 비 오는 밤의 1인칭 도트 주행 뒤 같은 저녁에서 30분 경과와 게임 원화 20,000원을 확인한다. 수입과 정산을 저장하며, 금요일의 기존 약속·경마장과 이어진다. [기능 PR #115](https://github.com/dhkim1522/stuck-again-today/pull/115) · [기능 인수인계와 캡처](handoff/features/weekday-designated-driver.md)
- 병합 커밋 `6bb3f3c`를 검증 API Worker `63051ef7-b7bc-4ab2-84b4-ef449fe494db`, [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) Worker `dab4e0a3-404b-4c88-81e3-68d2181974d1` 순으로 배포했다. 공개 HTML·서비스 워커·화면 코드·도트 에셋 두 장은 검수 빌드와 일치했고 공개 시간 API는 200을 반환했다.
- 앱 569개·서버 77개, 양쪽 타입, 빌드와 배포 예행이 통과했다. Chrome 390×844·320×568에서 주행과 정산, 움직임 줄이기, 이어하기와 늦은 복귀, 가계부, 금요일을 확인했다. 로컬 D1에서 중복 없이 처리한 보수를 67세까지 이월해 완주와 검증된 랭킹 기록을 확인했다. 공개 Chrome 390×844·320×568에서도 20시 결산 뒤 같은 콜을 받고 두 날씨의 주행, 30분과 보수 정산, 가계부, 다시 열기, 금요일 선택을 재현했다. 물리 모바일 기기는 별도로 검수하지 않았다.

## 2026-12-02 2.0 러닝 모임과 옛 친구의 재회

- 29세 7월의 주말 러닝에서 지안, 35세 9월의 동기 결혼식에서 해원을 만난다. 예약과 실제 활동, 친구·교제, 이후 나이의 만남을 구분해 저장한다. 새 약속과 경마장은 같은 주말 목록에서 선택할 수 있다. [기능 PR #112](https://github.com/dhkim1522/stuck-again-today/pull/112) · [기능 인수인계와 캡처](handoff/features/romance-routes.md)
- 병합 커밋 `d002c89`의 공개 검증 API Worker `ad649351-bde6-43aa-9b95-f6e358a89299`를 먼저 배포하고, [공개 2.0](https://stuck-again-today.dhplay.workers.dev/)을 Worker `788b7c72-4bfe-4a42-83c9-8d92190e459a`로 갱신했다. 공개 HTML·서비스 워커·주요 JS와 CSS·신규 수채화 두 장이 검수 빌드와 일치했고 시간 API는 200을 반환했다.
- 앱 565개, 서버 74개, 양쪽 타입·빌드·예행연습을 통과했다. Chrome 390×844에서 두 이야기를 한 판으로 67세까지 완주하고, 독립 Chrome 320×568에서 주말 경마장과 러닝 예약의 선택·취소를 검수했다. 공개 Chrome 390×844에서는 러닝 제안 표시, 예약 복구, 실제 주말 선택과 만남 기록을 다시 확인했다.

## 2026-12-02 2.0 주말 경마장

- 금요일 밤 `잠자기`의 주말 목록에서 경마장을 열 수 있다. 도트 경마장이 화면을 채운다. 한 경주에 베팅하거나 무료 관전한 뒤 다음 거래일 07:00 본편으로 돌아가 경마 손익과 생활 지출, 현금을 확인한다. 정산의 `확인`은 하단 전체 폭이다. [기능 PR #108](https://github.com/dhkim1522/stuck-again-today/pull/108) · [기획과 검수](handoff/features/weekend-racecourse.md)
- 병합 커밋 `78dca30`을 검증 API Worker `40720170-6001-4382-8a8d-1c5f28f31939`, [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker `6f45f71a-5c63-451e-aa94-9c4b88041329` 순으로 배포했다. 공개 API 시간은 200이고 공개 HTML·서비스 워커·주요 JS·CSS와 경마장 그림 두 장의 해시가 검수 빌드와 일치했다.
- 앱 557개, 서버 67개, 두 타입 검사, 2.0 빌드와 배포 예행연습을 통과했다. 독립 Chrome 390×844·320×568과 공개 재생에서 적중·낙첨·저현금 관전과 07:00 도착, 새로고침과 늦게 열었을 때 1회 정산, 정산 뒤 나이 전환을 확인했다. 로컬 D1에서는 경마 손익을 다섯 장 끝까지 이월하고 계정 연결, 재시도, 중복 정산을 검증했다. 실제 휴대폰과 청감은 이번 Chrome 검수 범위 밖이다.

## 2026-12-02 2.0 영화공장 주총과 이어지는 투자 이야기

- 35세에 영화공장 주총을 예약해 실제로 질문하거나 공개 자료를 읽는다. 실적 발표와 45세 한소리뮤직 공시 비교에서 그 기록을 다시 보고, 67세 일대기에서 실제 행동을 확인할 수 있다. 수채화 두 장을 추가하고, 예약 카드의 주총 일시와 참석 조건을 분리했다. [기능 PR #110](https://github.com/dhkim1522/stuck-again-today/pull/110) · [검수와 캡처](handoff/features/shareholder-meeting.md)
- 병합 커밋 `92f717e`의 공개 API Worker `5b181332-28f5-4ed7-a9fe-b46307ed08c1`을 먼저 배포했다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker `ff2a0f66-569c-4d9b-b752-0e5c45d002b8`에서 HTML·서비스 워커·주요 JS·CSS와 신규 수채화 두 장이 검수 빌드와 일치했다.
- 앱 550개, 서버 63개, 양쪽 타입, 2.0 빌드·예행연습이 통과했다. 독립 Chrome에서 29세부터 같은 저장으로 실제 매수·예약·질문·비교·67세 일대기까지 진행했다. 공개 Chrome 320×568에서는 이어하기, 일시·참석 조건, 무보유 판의 자료 읽기와 저장을 확인했다. 공개 시간 API는 200을 반환했다.

## 2026-12-02 2.0 둥근 얼굴 웃음

- 둥근 얼굴의 웃는 입꼬리와 눈매가 작은 내 정보 초상에서도 읽힌다. 사용자 결정으로 67세 아침 카디건을 제외해 기존 정지·모션을 사용한다. [기능 PR #107](https://github.com/dhkim1522/stuck-again-today/pull/107) · [기능 인수인계](handoff/features/rounded-smile.md)
- 병합 커밋 `6af043d`를 [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker `143b4782-a205-4bc8-8055-b08a7b73d0bd`로 배포했다. 공개 HTML·서비스 워커·주요 JS와 CSS·새 웃음 PNG·기존 67세 정지·모션이 검수 빌드와 일치했고, 시간 API가 200을 반환했다.
- 독립 헤드리스 Chrome 320×568·390×844에서 자연 머리·둥근 얼굴의 평온·웃음·울먹임을 확인했다. 검수용 일일 손익에서 정상 이어하기로 내 정보를 열었다. 320×568 생활 미리 보기에서 청첩장·금 간 휴대폰·중고 모니터 그림과 버튼의 잘림 및 겹침이 없었다. 앱 테스트 544개, 타입 검사와 정적 빌드가 통과했다.

## 2026-12-02 2.0 모바일 주문·검색·계정 키보드

- 키보드를 열어도 게임과 배경의 크기와 위치를 유지한다. 매수·매도 수량과 예상 금액, 종목 검색과 결과, 랭킹의 로그인·가입·비밀번호 재설정을 키보드 위에서 조작할 수 있다. [기능 PR #105](https://github.com/dhkim1522/stuck-again-today/pull/105) · [재현과 검수 캡처](handoff/features/mobile-input-panels.md)
- 병합 커밋 `db3240c`를 [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker `6213b56c-3bec-4c14-b776-d6d4b9952368`로 배포했다. 공개 HTML·서비스 워커·주요 JS 두 개와 CSS가 검수 빌드와 일치했다.
- 독립 검수와 공개 Chrome 320×568·390×844에서 레이아웃 축소, 보이는 영역 축소·오프셋, 검색 결과, 키보드 위 1주 매매, 계정 필드 이동과 제출 버튼 접근, 기존 이름 입력을 확인했다. 앱 테스트 544개가 통과했다. 계정 서버 제출과 실제 iPhone·Android 키보드는 미검수다. 별도 자동 속보 검사의 08:22 대기 실패는 변경 전 공개판에서도 같은 지점에서 재현됐다.

## 2026-12-02 2.0 사진·집 계약·동기의 저녁

- 사진을 찍는 주말, 집을 보고 확정하는 계약, 29세 동기와 다시 먹는 저녁이 나이 전환과 67세 일대기에 이어진다. 사진과 집 보기는 무료다. 집 계약 확정은 투룸 장면·이후 월세로 이어지며, 동기 저녁의 무료 안부 선택도 있다. [기능 PR #101](https://github.com/dhkim1522/stuck-again-today/pull/101) · [기획·검수·캡처](handoff/features/three-life-stories.md)
- 병합 커밋 `7b89dc0`의 공개 API Worker `dea3ae18-a2da-47ff-a8d1-28b911eaad27`를 먼저 배포하고, [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker `320c24d9-b909-4612-a2c1-c8fc7c2d5d1c`로 갱신했다. 시간 API는 200이고 공개 HTML·서비스 워커·주요 JS·신규 수채화 세 장은 검수 빌드와 일치했다. 공개 Chrome 320×568의 격리 저장에서 집 계약 표시, 실제 선택과 150만 원 한 번 차감, 계약 기록을 확인했다.
- 앱 544개와 서버 59개, 양쪽 타입, 정적 빌드 및 예행연습을 통과했다. 사진 주말 선택과 기존 소개팅 전체 완주, 집 계약 후 새로고침, 67세 혼합 판의 실제 선택·엔딩·보관함을 검수했다. 새 세 갈래는 각 장의 준비 저장과 실제 조작을 조합해 확인했다.

## 2026-12-02 2.0 엔딩과 일대기의 연결

- 67세 엔딩에 처음 만난 카페의 마지막 방문이나 놓친 약속을 남긴다. 카페와 이웃을 모두 만난 판에서도 카페를 엔딩에서 기억하고, 일대기에는 두 사건이 날짜순으로 나온다. 29세에 차 대신 산책하면 그 선택이 전환 문장에 남는다. [기능 PR #99](https://github.com/dhkim1522/stuck-again-today/pull/99) · [검수와 화면](handoff/features/ending-continuity.md)
- 병합 커밋 `92429cf`를 [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker `0db603ab-8292-4bc3-9ae0-af6607af7818`로 배포했다. 공개 HTML, 서비스 워커와 주요 JS가 정적 검수 빌드와 일치했다. 공개 Chrome 390×844의 격리 저장에서 실제 67세 마감, 카페 대표 기억과 날짜순 일대기를 확인했다.
- 타입 검사, 앱 테스트 538개, 2.0 정적 빌드가 통과했다. 독립 Chrome 320×568·390×844에서 카페와 이웃 혼합, 방문 미이행, 조용한 판의 완주와 재열람을 확인했다. 이전 67세 오류는 소수 밀리초를 반환한 검수 시계에서만 재현됐고 실제 시계로는 정상 완주했다.

## 2026-12-02 2.0 모바일 이름 키보드와 로비 크기

- 이름 입력 중 키보드가 화면을 가릴 때 배경과 제목의 크기와 위치를 유지한다. 이름 입력칸과 버튼이 있는 패널은 키보드 위로 움직이며, 높이가 아주 짧아도 패널을 스크롤할 수 있다. 키보드를 닫으면 원래 위치에 돌아온다. [기능 PR #97](https://github.com/dhkim1522/stuck-again-today/pull/97) · [재현과 검수](handoff/features/mobile-keyboard-layout.md)
- 병합 커밋 `60a905a`를 [공개 게임](https://stuck-again-today.dhplay.workers.dev/)의 Worker `d6a79d8e-5eb2-4109-a325-45b5f0ad8549`로 배포했다. 공개 HTML·서비스 워커·주요 JS와 CSS가 검수 빌드와 일치했다. 공개 Chrome에서 화면을 390×844에서 390×352로 줄인 동안 로비 폭 390과 제목 위치를 유지했고 입력 패널 하단은 344px였다. 복구 뒤 패널 좌표는 이전과 같았다.
- 타입 검사, 앱 테스트 531개와 Chrome 320px·390px 회귀를 통과했다. 독립 검수에서 보이는 영역 축소·이동, 되돌아가기, 좁은 화면 스크롤, 이름 제출과 오프닝을 확인했다. iPhone과 Android 실기기의 키보드 동작은 미검수다.

## 2026-12-02 2.0 다음 할 일과 이어지는 생활 기록

- `오늘 신경 쓸 일`에서 확정 약속, 공개된 관심·보유 종목 소식, 가까운 월급·월세를 본다. `다음 할 일까지`는 관련 소식·생활 선택·확정 약속·20시 결산에서 멈춘다. 29세 차 약속의 결과는 결산과 자산 장부, 기존 조건으로 열린 35세 연락에 이어진다. [기능 PR #95](https://github.com/dhkim1522/stuck-again-today/pull/95) · [구현과 검수](handoff/features/play-pacing.md)
- 병합 커밋 `56deb662`로 공개 API Worker `69ff204e-df6a-4552-8161-091e056f5697`를 먼저 올리고, [공개 게임](https://stuck-again-today.dhplay.workers.dev/)을 Worker `848692b7-0c29-4269-a682-03316042dd95`로 갱신했다. HTML·서비스 워커·주요 JS와 CSS가 검수 빌드와 일치했고 시간·랭킹 API는 200이었다.
- 공개 Chrome 390×844에서 정상 시작, 오늘 신경 쓸 일, 출근, 다음 할 일까지, 18:30 저녁 선택을 확인했다. 등록은 201, 시작·출근·시간 이동은 200이었다. 격리 검수에서 18시 차 약속 참석·미이행과 20시 결산, 이어하기, 35세 연락, 67세 완주를 확인했다.

## 2026-12-01 2.0 기본 1배속과 새 시계 속도

- 새 게임은 1배속으로 시작하고 현실 1초마다 게임 1분이 흐른다. 다른 배속은 초당 2~5게임분을 적용한다. 이어하기는 마지막 선택을 유지하며, 이전 저장의 경과 시간은 처음 한 번만 이전 기준으로 계산한다. [기능 PR #92](https://github.com/dhkim1522/stuck-again-today/pull/92) · [변경과 검수](handoff/features/clock-minute-per-second.md)
- 병합 커밋 `9cd9e8b`의 공개 API Worker `bf07e4ce-94a9-4d6d-905d-984d88686d14`를 먼저 배포하고, [공개 2.0](https://stuck-again-today.dhplay.workers.dev/)을 Worker `1984e182-1db3-4787-8314-4b75aaf30667`로 갱신했다. 공개 HTML·서비스 워커·주요 JS와 CSS가 검수 빌드와 일치했고 시간·랭킹 API가 200을 반환했다.
- 공개 Chrome 390×844에서 새 게임 기본 1배속, 1~5배속에 따른 시계 진행, 5배속 새로고침과 이어하기, 출근 뒤 1배속 진행을 확인했다. 격리 API에서 1주 주문 체결과 구판 전환을, Chrome 390×844·320×568에서 20시 결산과 다음 아침을 검수했다. 타입 검사와 앱 525개·서버 55개가 통과했다.

## 2026-12-01 2.0 모바일 이름 입력

- 브라우저가 이름 입력칸의 기본 너비를 크게 잡아도 `시작하기` 버튼이 패널 안에 들어온다. 320×568 브라우저 회귀 검사에서 수정 전 CSS는 실패했고 수정 후 통과했다. [기능 PR #89](https://github.com/dhkim1522/stuck-again-today/pull/89) · [검수 및 재현](handoff/features/ios-name-form.md)
- 병합 커밋 `58e9b9f`를 [공개 2.0](https://stuck-again-today.dhplay.workers.dev/)에 배포했다. Worker 버전은 `6d5250ed-b782-414d-9929-ada7898c81f1`이다. HTML·서비스 워커·시작 화면 JS와 CSS가 검수 빌드와 일치했다. 공개판 WebKit 320×568와 390×844에서 기본·확대 글꼴의 이름 폼과 제출 후 오프닝을 확인했다. iOS Chrome 실기기 검수는 남았다.

## 2026-11-28 2.0 나이 전환 기상 알람

- 나이 전환의 세 번째 컷에 07:00이 나타나면 평소 기상 알람을 한 번 재생한다. 효과음 설정과 결산부터 이어하기를 반영하고 앞의 두 컷과 결산에서 알람을 반복하지 않는다. [기능 PR #86](https://github.com/dhkim1522/stuck-again-today/pull/86) · [기능 인수인계](handoff/features/age-transition-alarm.md)
- 병합 커밋 `3240654`를 [공개 2.0](https://stuck-again-today.dhplay.workers.dev/)에 배포했다. Worker 버전은 `20bae2af-04d6-46b5-814d-effbebc2ff93`이다. 타입과 앱 검사 525개, 배포 예행연습, 독립 Chrome의 효과음 켬·끔 및 결산 복원 검사를 통과했다. 공개 HTML·서비스 워커·번들과 별도 장면 그림 33개가 빌드와 일치했다. 공개 Chrome에서 29→35세 자동 전환의 07:00 알람 한 번, 효과음 끔, 결산 복원 및 새 아침 저장을 확인했다.

## 2026-11-28 2.0 종목 상세에서 보던 발견 목록으로 복귀

- 발견에서 종목을 열고 화면 화살표나 브라우저 뒤로가기로 돌아오면 검색어와 업종·정렬, 목록의 가로·세로 스크롤이 남는다. 키보드 초점은 방금 연 종목으로 돌아간다. [기능 PR #84](https://github.com/dhkim1522/stuck-again-today/pull/84) · [검수와 캡처](handoff/features/discover-return.md)
- 병합 커밋 `40c6996`을 [공개 2.0](https://stuck-again-today.dhplay.workers.dev/)에 배포했다. Worker `c4ccef74-7f8b-421d-ad7b-4e1fc5c1241d`의 공개 HTML·서비스 워커·JS와 CSS가 검수 빌드와 일치했다. 공개 Chrome 390×844·320×568에서 검색 복귀와 휠·스와이프 위치 복귀, 320×568에서 바깥 탭 닫기와 재열기를 확인했다. 앱 테스트 525개와 정적 빌드 독립 검수를 통과했다.

## 2026-11-28 2.0 오늘의 결산 키보드 이동과 복귀

- 20시 결산은 제목에 초점을 두고 Tab을 안에서 순환한다. Escape와 브라우저 뒤로 가기로 닫으면 잠자기 또는 직전 종목 조작으로 초점이 돌아간다. 돌아옴 요약이 결산 위에 뜬 경우 요약이 키 입력을 먼저 받는다. 첫날에도 기록 없는 전일 비교처럼 보이던 `어제보다`를 덜어내고 투자 손익률을 표시한다. [기능 PR #82](https://github.com/dhkim1522/stuck-again-today/pull/82) · [검수와 캡처](handoff/features/settlement-focus.md)
- 병합 커밋 `bcdd210`을 [공개 2.0](https://stuck-again-today.dhplay.workers.dev/)에 배포했다. Worker `407d13a4-c868-482c-a3a6-5bd9e81e370a`의 공개 HTML·JS 두 개·CSS 두 개·서비스 워커가 검수 빌드와 일치했다. 공개 Chrome 390×844·320×568에서 Tab, Escape·뒤로, 잠자기와 다음 아침 저장, 주식 초점 복구 및 겹친 요약을 확인했다. 단위 검사 525개와 독립 정적 빌드 검수도 통과했다.

## 2026-11-28 2.0 1인칭 나이 전환 일대기

- 29→35·35→45·45→55·55→67세 전환은 실제 플레이 기록에서 선택한 1인칭 회고 두 컷과 새 나이의 아침을 보여 준다. 직장, 관계, 주거, 가족, 동네 사건을 기록 순서에 맞춰 이어 붙인다. 선택에 영향을 준 돈 이야기는 회고에 담고 정산 수치는 07:00 결산에서 확인한다. [기능 PR #69](https://github.com/dhkim1522/stuck-again-today/pull/69) · [설계·검수·캡처](handoff/features/story-scene-effects.md#본편-검수)
- 타입 검사와 테스트 525개, 배포 예행연습을 통과했다. 최종 2.0 정적 빌드의 Chrome에서 두 갈래로 네 전환과 엔딩을 완주했다. 독립 검수에서 320×568·390×844 화면, 시간순 회사·병원 회고, 앞 장의 선행 조건 누락, 일시정지·움직임 줄이기, 결산 재개를 확인했다. 음소거 환경이라 BGM·효과음 청감 확인은 남아 있다.
- 병합 커밋 `7ad89fe`를 [공개 2.0](https://stuck-again-today.dhplay.workers.dev/)에 배포했다. Worker 버전은 `b9930b60-2b3c-4b37-b969-0a8fb32bdfcf`다. 공개 HTML·서비스 워커·JS와 CSS·별도 이미지 33개가 검수 빌드와 일치했다. 승강장 정지 그림은 비교한 JS에 내장됐다. 공개 Chrome 390×844에서 29→35세 회고, 첫 컷으로 복귀, 07:00 도착, 결산으로 복귀, 닫기 뒤 새 장 시작 저장 1회를 확인했다.

## 2026-11-28 2.0 오늘 넘기기의 약속 이름과 시각

- 2.0의 `오늘 넘기기` 확인창에 차·이웃 만남의 실제 시각과 일정 이름, 주말 약속의 이름을 표시한다. 인계 결과 안내와 취소·확정, 시간·저장 규칙은 기존 흐름을 따른다. [기능 PR #79](https://github.com/dhkim1522/stuck-again-today/pull/79) · [검수 및 캡처](handoff/features/skip-appointment-label.md)
- 병합 커밋 `db1247b`를 [공개 2.0](https://stuck-again-today.dhplay.workers.dev/)에 배포했다. Worker 버전 `38bf9837-88bc-49e6-8b95-18134241bce2`의 공개 HTML·JS 두 개·CSS 두 개·서비스 워커가 검수 빌드와 일치했다. 공개 Chrome 390×844 차 약속, 320×568 이웃 약속에서 취소·확정, 약속 없는 날의 즉시 이동을 확인했다. 앱 테스트 503개와 두 크기의 독립 검수를 통과했다.

## 2026-11-28 2.0 기업 뉴스에서 읽던 목록으로 복귀

- 2.0 뉴스 탭에서 기업 기사와 관련 종목을 열었다가 뒤로 가면 뉴스 목록의 필터·스크롤과 기사 읽음·초점을 유지한다. 화면의 화살표와 브라우저 뒤로가기에 적용한다. [기능 PR #76](https://github.com/dhkim1522/stuck-again-today/pull/76) · [검수와 캡처](handoff/features/news-return.md)
- 병합 커밋 `07bbc22`를 [공개 2.0](https://stuck-again-today.dhplay.workers.dev/)에 배포했다. Worker 버전은 `d48ffac8-1116-4acf-b7d9-4bd368b09f1b`다. 공개 HTML·JS 두 개·CSS 두 개·서비스 워커가 검수 빌드와 일치했다. 공개 Chrome 390×844에서 스크롤 125px, `내 종목만`과 읽음 상태가 두 뒤로 경로에서 같은 문서에 남는 것을 확인했다. 정적 빌드의 320×568 독립 터치와 앱 테스트 502개도 통과했다.

## 2026-11-28 2.0 생애 스토리 묶음

- 29세 검산표, 35세 후배, 45세 작업 순서와 집 이야기, 55세 인계, 67세 연락을 연결했다. 마지막 출근일 인계 제안은 15거래일 전에 열린다. 45세 각자의 집·견적 확인·보류·관계 종료가 55세 이야기에 반영된다.
- 첫 월급부터 67세 결산까지 실제 장부를 읽는다. 가족의 병원 동행·분담, 나중의 안부와 내 진료 일정, 동기 연락과 이웃 만남을 추가했다. 각 나이의 핵심 기억 하나 뒤에 나머지 일대기를 날짜순으로 표시한다. 가족 상태·가계는 기존 2.0 기준을 쓴다. [기능 PR #74](https://github.com/dhkim1522/stuck-again-today/pull/74) · [기능 인수인계](handoff/features/story-expansion-bundle.md)
- 앱 502개·서버 48개, 타입 검사, 2.0 정적 빌드, Cloudflare 예행연습을 통과했다. Chrome 390×844로 29세 시작에서 67세 회고까지 실제 조작했다. 독립 검수는 320×568의 정산·약속·미이행·인사·가족 돌봄·작은 회고 스크롤을 확인했다.
- 병합 커밋 `450d6fe`를 [공개 2.0](https://stuck-again-today.dhplay.workers.dev/)에 배포했다. 게임 Worker 버전은 `5bfcb556-bb93-4b89-ba73-71b17f826696`, 공개 API Worker 버전은 `9123d77d-1ec0-453c-be8a-b2b0ba7e7f19`이다. 공개 HTML·JS·CSS·서비스 워커가 검수 빌드와 일치했고 시간과 랭킹 API는 200을 반환했다. 공개 Chrome에서 35세 검산표와 67세 이웃 예약·방문·최종 회고를 확인했다.

## 2026-11-28 2.0 소개팅과 마지막 인수인계

- 45세 제안을 놓쳐도 확정된 교제가 이어진다. 함께 살 집을 알아본 판에서 보증금·월세 견적을 확인하거나 결정을 보류한다. 55세 산책은 마지막 출근을 앞둔 약속으로 읽힌다.
- 55세에 마지막 출근일 17시 인계를 잡고 직접 시연하거나 파일을 공유한다. 약속을 놓치면 팀이 기존 자료로 마무리한다. 세 결과에 따라 67세 후배의 연락과 창가 회고·일대기가 달라진다. [기능 PR #70](https://github.com/dhkim1522/stuck-again-today/pull/70) · [검수와 설계](handoff/features/story-continuity.md)
- 앱 481개·서버 45개와 타입·정적 빌드를 통과했다. 정적 빌드 Chrome 390×844에서 인계 세 경로를 완주했다. 독립 검수는 양쪽 화면 크기에서 최종 견적을 열고 저장했으며, 55세 예약·시연을 직접 조작하고 연락·회고 캡처를 확인했다. 작게는 320×568에서 문서 공유부터 67세 회고까지 재생했다.
- 병합 커밋 `a765558`을 [공개 2.0](https://stuck-again-today.dhplay.workers.dev/)에 배포했다. 게임 Worker 버전은 `e22b88c7-811f-4fbf-842c-ccbc28e396a6`, 공개 API Worker 버전은 `25496598-4a24-45fb-8d67-ad53f7efcc51`이다. 공개 HTML·JS·CSS·서비스 워커가 검수 빌드와 같았고, API 시간·랭킹 조회는 200을 반환했다. 공개 주소의 격리 Chrome에서 견적 확인과 55세 약속을 놓친 뒤 67세 연락·회고까지 확인했다.

## 2026-11-28 2.0 결산과 나이 전환 문구

- 상·하한가 거래 제한을 전제한 일일 결산 일곱 줄과, 45세에 계속 만나기로 한 판의 55세 전환 세 컷을 실제 거래 규칙과 선택에 맞췄다. [기능 PR #67](https://github.com/dhkim1522/stuck-again-today/pull/67) · [검수 및 화면 비교](handoff/features/ux-copy-audit.md)
- 타입 검사, 단위 검사 467개, 독립 Chrome 390×844 소개팅 A 경로와 동일 정적 빌드의 45세 전환을 확인했다. A 경로는 55세 07:00 아침을 거쳐 완주했다.
- 병합 커밋 `ece78e7`을 [공개 2.0](https://stuck-again-today.dhplay.workers.dev/)에 배포했다. Worker 버전은 `db3fa394-f726-48f7-915d-eed86c49afb0`이다. 공개 HTML·JS 두 개·CSS 두 개·서비스 워커가 검수 빌드와 일치했고, 공개 주소의 격리 Chrome에서 검수 저장을 불러와 45세 세 컷과 55세 아침을 확인했다.

## 2026-11-28 2.0 주문 버튼과 주식창 닫기

- 2.0 주문창 하단에는 매수·매도 버튼 하나를 전체 폭으로 표시한다. 상단 뒤로는 종목 상세로 돌아간다. 장면과 상단 버튼 위치에서 바깥을 누르면 주식창만 아래로 내려가 닫힌다. 주문 저장 중에는 창을 유지한다. [기능 PR #71](https://github.com/dhkim1522/stuck-again-today/pull/71) · [검수와 캡처](handoff/features/order-trim.md)
- `702b2a7` 통합 빌드를 [공개 2.0](https://stuck-again-today.dhplay.workers.dev/)에 배포했다. Worker 버전은 `da752486-e6f6-48c5-9140-2adc4f13f42e`다. 공개 HTML·JS 두 개·CSS 두 개·서비스 워커가 검수 빌드와 일치했다. 공개 주소의 격리 Chrome 390×844와 320×568에서 주문, 매수·매도 기록, 바깥 닫기와 키보드 높이 모사를 확인했다. 통합 테스트 481개가 통과했다.

## 2026-11-28 2.0 나이 전환과 새 아침

- 29→35, 35→45, 45→55, 55→67세 전환에서 실제 소개팅 선택과 약속이 남긴 기록에 따라 도트 이야기 세 컷이 재생된다. 07:00에 새 방이 열리고 날짜, 나이와 지난 장 결산이 나타난다. 닫으면 아침 플레이가 시작된다. 도착 저장 전 복귀는 첫 컷부터, 도착 저장 후 복귀는 아침 결산부터 이어진다. [기능 PR #65](https://github.com/dhkim1522/stuck-again-today/pull/65) · [기능 인수인계와 캡처](handoff/features/interlude-play.md)
- Chrome 320×568·390×844에서 소개팅 A·C 판의 네 전환과 완주, 29세 전환 중·결산 후 새로고침을 확인했다. 독립 검수에서 320×568 키보드 조작과 움직임 줄이기의 애니메이션 제거, 기존 저장 보존과 충돌·쓰기 실패 복구, 첫 아침 생활비 1회 반영을 확인했다. 타입 검사, 단위 검사 467개, 일반 2.0 빌드와 Cloudflare 배포 예행연습을 통과했다.
- 병합 커밋 `f9fff96`을 [공개 2.0](https://stuck-again-today.dhplay.workers.dev/)에 배포했다. 게임 Worker 버전은 `13088d76-a178-4cba-800a-7a6bef0af991`이다. 공개 HTML·두 JS·두 CSS·서비스 워커가 검수 빌드와 일치했다. 공개 주소의 격리 Chrome에서 29→35세 이야기, 07:00 기상, 결산 화면 새로고침과 닫기 뒤 1회 아침 저장을 확인했다.

## 2026-11-28 2.0 자산 랭킹

- 로비와 엔딩에서 자산 랭킹을 열 수 있다. 로그인한 플레이어는 67세 서버 검증 완주 시 자동 등록된다. 게스트는 순위표의 `기록하기`에서 로그인하면 해당 판이 등록된다. 시장·규칙별로 계정마다 최고 순자산 한 건을 집계한다. [기능 PR #62](https://github.com/dhkim1522/stuck-again-today/pull/62) · [인수인계](handoff/features/asset-ranking.md)
- 독립 테스터가 Chrome 390×844와 320×568에서 두 판을 67세까지 각각 진행했다. 로그인 완주 자동 등록, 게스트 로그인 취소 후 미등록 및 로그인 성공 후 등록, 엔딩 복귀를 확인했다. 양쪽의 화면·서버·순위표 금액 35,103,000원이 일치했고 공동 1위였다. 앱 관련 검사 51개, 서버 검사 38개와 브라우저 저장 회귀를 통과했다.
- 병합 커밋 `3807c44`를 배포했고 운영 D1에 `0007_verified_life_rankings.sql`을 적용했다. API Worker 버전은 `6c1acdf3-848a-4315-8e53-27e721e277dc`, 공개 게임 Worker는 `1c7e5ee1-db8c-4667-9d52-cd878034cf61`이다. 공개 HTML·두 JS·두 CSS·서비스 워커가 빌드와 일치했다. 공개 API에서 비인증 등록은 거절됐고 320px 브라우저에서 새 순위표와 로비 복귀를 확인했다. 실제 완주 등록 검증은 격리 환경에서 진행했다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/)

## 2026-11-28 2.0 검증 완주 기록 계정 연결

- 67세 엔딩의 투자 기록에서 대상 계정을 확인하고 `계정에 보관하기`를 누르면 서버가 검증한 판을 해당 계정에 비공개로 연결한다. 같은 계정의 재시도는 같은 결과를 돌려준다. 두 계정의 동시 연결과 미완주 거부를 격리 D1에서 검증했다. [기능 PR #57](https://github.com/dhkim1522/stuck-again-today/pull/57) · [기능 인수인계](handoff/features/claim-verified-life.md)
- 독립 테스터가 Chrome 390×844에서 검수 시계를 사용해 게스트로 67세까지 완주한 뒤 실제 가입, 대상 계정 확인, 명시적 보관, 완주 기록 다시 열기를 확인했다. 엔딩 화면·서버 응답·D1의 최종 순자산이 35,103,000원으로 일치했다. 패스키 세션 변경은 모의 인증기로 확인했다.
- 병합 커밋 `e31c468`의 코드로 운영 D1 마이그레이션 `0006_verified_life_claim.sql`을 적용했다. 공개 API Worker는 `d557ec53-9f09-4315-8806-b7957898cfa8`, 공개 게임 Worker는 `2e0d6a64-8fc1-4656-8f92-cd8c7dd64d26`이다. 공개 HTML·두 JS·두 CSS·서비스 워커가 배포 빌드와 일치했다. 공개 가입과 실제 판 귀속은 수행하지 않았으며, 공개 API의 비로그인 요청이 401로 거절되고 320×568의 격리 브라우저 저장에서 정상 로그인 창과 판 증명 없는 회고가 열리는 것을 확인했다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/)

## 2026-11-28 2.0 소개팅과 마지막 카페

- 29세 첫 만남이 35세 관계 결정, 45세 각자의 집, 55세 산책을 거쳐 67세 카페 폐점까지 이어진다. 나이 전환에는 다음 날짜와 생략 기간, 지난 장에서 실제로 일어난 일이 보인다. [기능 PR #53](https://github.com/dhkim1522/stuck-again-today/pull/53) · [기능 인수인계와 검수](handoff/features/blind-date-life.md)
- 브라우저에서 관계 유지·직접 종료·약속 놓침·돈 부족 네 판을 시작 계좌부터 같은 저장으로 완주했다. 차가 있는 두 폐점 방문은 실제 방문에서만 각각 12,000원이 나갔고, 안부와 카페 앞 산책은 무료다. Chrome 390×844에서 네 엔딩을 읽었고, 320×568에서 55→67 전환과 다음 아침 진입을 확인했다. 생애 중 날짜 이동에는 검수 시계를 사용하고 돈 부족 판의 시작 현금을 조정했다.
- `310b072`를 2.0 [공개 API](https://stuck-again-today-api.dhplay.workers.dev/api) Worker `0c703a1e-9c04-4975-aab3-bb6977351f86`과 [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker `1c548d44-e9d4-429d-8984-3d8e9cd5f0ca`에 배포했다. 공개 API 200 응답과 HTML·서비스 워커·두 JS·두 CSS의 배포본 일치를 확인했다. 공개 주소의 격리 Chrome 검수 저장에서 29세 이어하기, 18,000원 제안 확인과 수락 저장을 확인했다.

## 2026-11-27 2.0 서버 검증 완주 기록

- 공개 2.0 새 판의 진행을 서버가 검증해 67세 정산의 최종 순자산을 비공개로 저장한다. Chrome 390×844와 격리 Wrangler·D1을 사용한 가속 완주에서 엔딩·API·D1의 35,103,000원 및 완료 행 한 건을 확인했다. 독립 테스터는 서버가 승인한 주문과 새로고침 후 이어하기를 확인했다. [기능 PR #48](https://github.com/dhkim1522/stuck-again-today/pull/48) · [기능 인수인계](handoff/features/verified-life-completion.md)
- `7f4429d`의 공개 API Worker 버전은 `966ec882-ef89-4e11-8476-bb68b7cb64e1`, 공개 게임 Worker 버전은 `40aff28f-e697-4b40-9190-687741560e1c`다. D1 마이그레이션 `0005_verified_lives.sql`을 적용했다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/)에서 새 게임 등록 201, 첫 장 시작·출근 입력 200과 배포 HTML·JS·서비스 워커 일치를 확인했다. API 내부 시세 파일은 외부 요청에서 404였고 공개 검수용 미완주 두 건은 제거했다. 공개 서버의 67세 전 구간은 실시간 재생하지 않았다.

## 2026-11-27 2.0 소개팅 첫 만남과 재연락

- 29세 첫 만남에서 메뉴판을 세 번 읽었다는 말에 둘이 웃고, 35세에는 그 카페 앞을 지나 그날을 떠올린 상대가 연락한다. 독립 테스터가 실제 화면에서 연락의 계기가 자연스럽고 390×844에서 문장과 선택지가 잘리지 않는다고 확인했다. 타입 검사, 관련 자동 검사 48개, 일반·로컬 2.0 빌드 통과. [변경 PR #46](https://github.com/dhkim1522/stuck-again-today/pull/46) · [기능 인수인계](handoff/features/blind-date-shared-memory.md)
- 공개 Worker 버전 `b44ee905-6606-4071-8973-94137a8040a2`, 빌드 소스 `337f293`. 공개 HTML·두 JS 번들·시장 자료·서비스 워커 SHA256이 배포 빌드와 일치했다. 공개판 Chrome 390×844에서 검수용 저장으로 주말 요약과 35세 재연락 문구를 확인했다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/)

## 2026-11-22 2.0 생활 일정·주가 변동성

- 더보기의 일정 탭은 수락한 소개팅과 후속 약속을 날짜순으로 표시한다. 아침 넘기기 경고를 취소하면 약속이 남고, 확정해 약속 시각이 지나면 목록에서 빠진다. [PR #30](https://github.com/dhkim1522/stuck-again-today/pull/30) · [기능 인수인계](handoff/features/life-schedule.md)
- 공개·로컬의 새 2.0 게임에 종목별 변동성과 주요 뉴스 반응 조정을 적용한다. 기존 2.0 저장과 1.x의 첫 60거래일 시세·뉴스·시장 규격은 대조 결과 일치했다. 2029년 검수 저장에서 구 시세와 4배속을 유지하며 45세로 전환하는 경로도 확인했다. [PR #37](https://github.com/dhkim1522/stuck-again-today/pull/37) · [기능 인수인계](handoff/features/stock-volatility-balance.md)
- 최종 순자산 랭킹과 엔딩 자산 내역을 기획·시안에 반영했다. Chrome 320×568에서 공개 동의·순위 표시·취소를 예시 데이터로 독립 검수했다. [PR #4](https://github.com/dhkim1522/stuck-again-today/pull/4) · [시안 인수인계](handoff/features/ranking-icons.md)
- 합본의 타입 검사와 자동 테스트 451개, 일반 2.0·로컬 테스트·기존판 빌드가 통과했다. Chrome 320×568·390×844에서 약속 수락·이어하기·아침 넘기기와 2.0 연간 전환을 확인했다. 공개판에서 별똥위성 1주를 7,480원에 매수해 이어하기 뒤 수량과 평균 단가를 확인했다.
- [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker 버전은 `3dde1416-0c99-4cc4-9db0-e6bf921b34b6`이다. 제품 변경 병합 커밋 `9ecc799`과 검수한 합본의 빌드 소스가 일치한다. 배포한 HTML·JS·CSS·서비스 워커·시장 자료가 검수 결과와 일치했고 공개판에서는 로컬 테스트 도구가 노출되지 않는다.

## 2026-11-22 2.0 연간 전환과 아침 넘기기

- 다섯 장은 각 입장 1주년 직전 거래일 20시에 결산한다. 새 판은 2배속에서 시작하고 1~5배속을 선택한다. 아침의 오늘 넘기기는 중요한 약속이나 선택을 먼저 알리고, 입출금과 종목 변동을 반영해 다음 거래일로 간다. [기능 인수인계](handoff/features/annual-chapter-pacing.md)
- 타입 검사와 자동 테스트 447개를 통과했다. 첫 장 245거래일과 월급·월세 각 12회, 다섯 장 결산과 67세 완주를 확인했다. Chrome 320×568·390×844에서 로컬·공개판의 배속 선택과 복원, 경고 취소, 급여·주말 생활비, 마지막 거래일에서 35세로 전환할 때 결산 금액 이월을 확인했다.
- [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker 버전은 `cbc63db7-5519-4394-9303-ce6f5edea5d3`이다. `088a49c`의 일반 빌드를 배포했고 HTML·JS·CSS·서비스 워커·시장 자료가 공개판과 일치했다. [PR #39](https://github.com/dhkim1522/stuck-again-today/pull/39)에서 코드와 검수 기록을 확인할 수 있다.

## 2026-11-22 게임 구조 리팩토링

- 공통 UI, 팝업 표시 순서, 주문과 생활 선택의 저장, 브라우저·서버 알림 조건, 서버 라우트와 계좌 엔진을 단계별로 정리했다. [작업 브랜치와 검수 기록](handoff/features/game-architecture-refactor.md) · [PR #36](https://github.com/dhkim1522/stuck-again-today/pull/36)
- 앱 테스트 433개, 서버 단위 24개, 서버 통합 124개 통과. 시드 3개에서 각각 25거래일의 계좌 저장과 자산 평가가 이전과 일치했다. Chrome에서 결산 뒤 생활 카드, 1주 매수와 저장, 두 탭 충돌과 최신 기록 복구를 확인했다.
- `a181653`을 배포했다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/) Worker 버전 `c4ae8cf9-a510-4a12-b295-b5b92c43642b`, [공개 API](https://stuck-again-today-api.dhplay.workers.dev/api) Worker 버전 `e36f5caa-fc53-4e36-967c-8a25f1e07da6`이다. 공개 게임의 HTML·JS·CSS·서비스 워커·시장 자료가 검수 빌드와 일치했고, 실제 1주 주문과 재접속 로비의 이어하기를 확인했다. 공개 API의 상태, 한국 시각, 미로그인 401 응답을 확인했다. 실기기 푸시는 미검수다.

## 2026-11-22 2.0 내 투자와 자산 화면

- 하단 띠와 내 주식에는 보유 주식의 평가액을 내 투자로 표시한다. 내 주식의 주문 가능 금액은 펼치기 없이 표시한다. 더보기 자산에는 총 자산, 투자 원금·현재 금액·평가 손익, 보유 현금과 월별 수입·지출을 표시한다. 지출을 기본 탭으로 열고 실제 지급한 월세만 표시한다. [기능 인수인계](handoff/features/investment-asset-layout.md) · [PR #33](https://github.com/dhkim1522/stuck-again-today/pull/33)
- Chrome 320×568·390×844에서 로컬·공개 2.0의 세 화면, 두 월 탭, 재선택과 키보드를 확인했다. 로컬에서 무보유와 납부 월세·음수 현금을 추가 확인했다. 기존판의 하단 총 자산, 계좌 상세와 가계부 접기·펼치기도 확인했다. 타입 검사, 자동 테스트 421개, 일반·로컬 2.0과 기존판 빌드 통과.
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) Worker 버전은 `07b33a7b-29ab-465a-be41-652dadb62b8e`다. 병합 커밋 `f712782`의 일반 빌드를 배포했다. 공개 HTML, 화면 자산, 서비스 워커와 시장 자료가 검수본과 일치했다.

## 2026-11-22 소형 선택 버튼 통일

- 같은 화면 안에서 범위와 기간을 고르는 버튼을 공용 컴포넌트로 통일했다. 보이는 높이는 32px이고 터치 영역은 최소 44px이다. 2.0의 보유·관심, 뉴스, 업종, 차트 기간과 기존판의 도감·친구 상세에 적용했다. [기능 인수인계](handoff/features/shared-compact-filters.md) · [PR #31](https://github.com/dhkim1522/stuck-again-today/pull/31)
- Chrome 320×568·390×844의 로컬·공개 2.0에서 네 그룹의 높이와 선택 동작을 확인했다. 기존판에서 도감 분류와 친구 보유·메시지 전환, 미열람 표시를 확인했다. 타입 검사와 자동 테스트 421개, 세 빌드 통과.
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) Worker 버전은 `79e128f9-458c-402e-a9d2-5274d2e34d88`이다. 병합 커밋 `5e8bdd5`의 일반 빌드를 배포했다. 공개 HTML, 화면 자산, 서비스 워커와 시장 자료가 검수본과 일치했다.

## 2026-11-22 하단 주식 띠 가로 손잡이와 스와이프

- 접힌 주식 띠 가운데 초기 40×4px 가로 막대를 복원했다. 총 자산과 오늘 손익, 가장자리를 포함한 띠 전체를 탭하거나 위로 밀면 주식이 열린다. [기능 인수인계](handoff/features/stock-sheet-swipe.md) · [PR #28](https://github.com/dhkim1522/stuck-again-today/pull/28)
- 로컬 테스트와 공개판의 Chrome 320×568·390×844에서 가장자리 탭·위 스와이프, 가로·아래·취소·멀티터치·장면 제스처, 키보드와 아래로 끌어 닫기를 확인했다. 타입 검사와 자동 테스트 421개, 일반·로컬 빌드 통과.
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) Worker 버전 `c0c72fad-e3f8-4301-afff-4f4f5a02bdad`. 병합 커밋 `9838b3e`의 빌드를 배포했고 공개 HTML, 화면 자산, 서비스 워커, 시장 자료가 검수본과 일치했다.

## 2026-11-21 하단 주식 펼치기 아이콘

- 접힌 주식 띠 가운데 아이콘을 윗부분이 짧고 평평한 넓은 꺾쇠로 바꿨다. 띠 어디를 눌러도 주식이 열린다. [기능 인수인계](handoff/features/wide-stock-expand.md) · [PR #26](https://github.com/dhkim1522/stuck-again-today/pull/26)
- 로컬 테스트와 공개판의 Chrome 320×568·390×844에서 새 모양과 중심, 총 자산·오늘 손익, 총 자산을 눌러 주식 열기를 확인했다. 타입 검사와 자동 테스트 421개, 일반·로컬 빌드 통과.
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) Worker 버전 `e7d506c4-5bee-4888-8349-79b3f921e69b`. 병합 커밋 `679fafd`의 일반 빌드를 배포했고 공개 HTML, 화면 자산, 서비스 워커, 시장 자료가 검수본과 일치했다.

## 2026-11-21 뉴스 날짜 구분과 하단 펼치기 아이콘

- 뉴스 날짜 줄은 기사보다 왼쪽으로 8px 나오며 오늘·어제 오른쪽에 실제 날짜를 표시한다. 필터의 시각 배경은 32px이고 터치 영역은 44px을 유지한다. 접힌 주식 띠는 중앙 꺾쇠 하나로 표시하고, 첫날 안내는 하단의 총 자산 영역을 가리킨다. [사용자 결정](handoff/features/news-date-headers.md) · [PR #24](https://github.com/dhkim1522/stuck-again-today/pull/24)
- Chrome 320×568과 390×844에서 날짜 줄과 정렬, 필터 배경, 뉴스 머리줄 고정, 기사 열기, 총 자산 영역을 눌러 주식 띠 열기를 확인했다. 공개 주소에서도 같은 흐름과 배포 자산 일치를 확인했다. 타입 검사와 자동 테스트 421개, 일반·로컬 빌드 통과.
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) Worker 버전 `af6ae05c-2cbb-4113-9266-d58b558edc0e`. 병합 커밋 `9c45099`의 일반 빌드를 배포했다.

## 2026-11-21 장중 뉴스 공개와 시계 장소 간격

- 2.0 장중 뉴스는 해당 사건의 영향을 처음 포함하는 주문가와 같은 분에 공개한다. 기존 시장 버전과 첫 10거래일 전체 종목 분봉이 동일하다. 옛 과거 기사 자료는 공개 시각을 변환한다. [기능 인수인계](handoff/features/news-price-alignment.md) · [PR #22](https://github.com/dhkim1522/stuck-again-today/pull/22)
- Chrome에서 첫날 08:21에는 미래칩스 기사 숨김과 40,950원, 08:22에는 속보와 41,000원 주문가를 확인했다. 로컬에서는 삑결제 공식 발표의 14:04 43,900원과 14:05 공개 및 45,300원 주문가도 확인했다. 시계 장소명 앞 4px 여백을 320×568·390×844 실제 화면에서 확인했다. 타입 검사와 자동 테스트 421개 통과.
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) Worker 버전은 `09922445-7608-4505-8277-4a3c5bb35da2`다. 병합 커밋 `21f2178`의 일반 빌드를 배포했다. 공개 화면에서도 같은 기사·주문가 시점과 장소 간격을 검수했다. HTML, 서비스 워커, 화면 자산과 과거 시장 자료도 검수본과 일치했다.

## 2026-11-21 로컬 테스트와 발견·저장 안내

- [로컬 테스트판](http://127.0.0.1:5180/test)은 2.0 메뉴의 설정 오른쪽에 테스트 탭을 표시한다. 일반 로컬 저장과 분리한다. Chrome 320×568·390×844에서 시간 이동, 고속 배속과 새로고침 후 이어하기, 다음 소식 감기, 속보와 생활 카드 미리 보기를 확인했다. [실행과 저장 규칙](handoff/features/local-chapter-test.md) · [PR #20](https://github.com/dhkim1522/stuck-again-today/pull/20)
- [디자인 PR #18](https://github.com/dhkim1522/stuck-again-today/pull/18)의 발견 검색 간격과 저장 충돌 안내를 공개 2.0에 반영했다. 합본의 발견 검색이 Chrome 320×568·390×844에서 스크롤 중 고정되며, 실제 공개 주소에서 두 탭의 저장 충돌 후 최신 기록이 열렸다.
- [공개판](https://stuck-again-today.dhplay.workers.dev/) Worker 버전은 `5a9b7877-b5ea-40e9-9631-4a9a9f65b642`다. `f67cb57`의 일반 2.0 산출물만 배포했다. 공개 화면의 메뉴는 세 탭이고, 빌드에는 테스트 도구와 테스트 저장소 식별자가 없다. 공개 HTML, 주 화면·챕터 JS와 CSS, 서비스 워커가 검수한 자산과 일치했다.

## 2026-11-21 주식 손익과 플레이 메뉴

- 하단 주식 띠는 오늘 손익률을, 열린 내 주식 상단은 보유 종목의 합산 평가 손익과 매수원가 기준 수익률을 보여 준다. 종목별 평가 손익과 오늘 등락 전환을 유지한다. 하단 버튼과 첫날 안내, 투자 화면 제목을 주식으로 표시한다.
- 오른쪽 위 세 줄 메뉴는 내 정보·자산·설정과 닫기 버튼을 한 줄에 놓는다. 내 정보의 날짜와 나이·지금의 삶·남은 거래일은 같은 크기다. 자산은 현재 순자산부터 표시한다. 설정의 테두리형 게임 나가기는 진행을 저장하고 로비로 돌아간다.
- Chrome 320×568과 390×844에서 메뉴, 날짜와 자산, 주식 진입, 게임 나가기와 새로고침 후 이어하기를 확인했다. 두 종목의 평가손익은 검수용 저장으로, 순차 전량 매도는 자동 검사로 검증했다. 타입 검사, 자동 테스트 409개, 서버 푸시 테스트 10개, 2.0 빌드 통과.
- [공개 2.0](https://stuck-again-today.dhplay.workers.dev/) Worker 버전은 `cd0a12b2-1465-4b70-b778-f56694b48dd2`다. [PR #17](https://github.com/dhkim1522/stuck-again-today/pull/17)의 병합 커밋 `c73ebb0`에서 배포했다. 공개 HTML, 주 화면과 챕터 JS·CSS, 서비스 워커가 검수한 자산과 일치했다. 공개 주소에서 주식 손익, 메뉴, 저장 후 로비 복귀와 이어하기를 확인했다.

## 2026-11-21 2.0 공개 배포

- 사용자 승인으로 기존 [공개 게임 주소](https://stuck-again-today.dhplay.workers.dev/) 루트에 2.0을 배포했다. [더보기 PR #15](https://github.com/dhkim1522/stuck-again-today/pull/15)가 병합된 `d7910e8`을 사용했다. 공개 Worker 버전은 `21353ce5-9eb6-4bc8-8d65-ab5c4a315681`이고 직전 버전은 `19086994-ccc8-40f7-a736-4b8f035ccc88`이다.
- 공개 주소의 HTML, 진입 번들 `index-Dr3Ph_0s.js`, 챕터 번들, CSS와 서비스 워커를 업로드 파일과 비교했다. Chrome 390×844에서 새 게임, 외형 선택, 더보기 세 탭, 로비 복귀, 새로고침 후 이어하기를 확인했다.
- 사전 검수에서 같은 주소의 1.x에 활성 서비스 워커와 실제 저장을 만들고 2.0으로 빌드를 교체했다. 일반 새로고침에서 2.0을 불러왔고, 기존 저장의 이름과 잔액 유지, 2.0의 별도 IndexedDB 저장과 이어하기, 기존 워커에 캐시된 2.0 로비의 오프라인 열기를 확인했다. 기존 1.x 저장은 2.0의 이어하기 목록으로 가져오지 않는다.
- 공개 주소를 위한 공유 태그 세 줄을 2.0 빌드 HTML에 적용했다. 기존 서비스 워커 파일의 바이트는 유지했다. 2.0 자산 배포 절차는 [기능 인수인계](handoff/features/public-2-release.md)에 남겼다.

## 2026-11-21 2.0 생애 진행과 첫 소개팅

- 2.0 전용판에서 29세부터 67세까지 진행한다. 장 시작 순자산 대비 투자 수익 20%에 직접 정리하거나, 10번째 거래일 저녁 8시 장후 최종가에 자동 정리한다. 이월 잔액이 적자이면 다음 장의 장부에도 한 번만 반영한다. 55세 이후 은퇴 상태에서는 출근과 급여가 빠진다. [진행과 복귀](src/ui/chapterPlay.ts)
- 29세 첫 소개팅은 제안, 주말의 실제 첫 만남, 연락, 평일의 실제 두 번째 만남을 구분한다. 첫 만남은 18,000원과 2시간, 두 번째는 12,000원과 1시간이다. 조건에 따라 35세에 새 연락을 받을 수 있다. [이야기와 비용](docs/game-2.0/stories/blind-date.md)
- 67세 마지막 결산 뒤 창가의 마지막 장면, 나이별 일대기, 투자 성적 순으로 이어진다. 승인 시안의 창가 그림과 기존 집 선율을 편곡한 곡을 썼다. 완주 기록은 로비에서 다시 읽을 수 있다. [엔딩 화면](src/ui/ChapterEnding.tsx) · [2.0 전용 빌드와 복귀 기준](handoff/features/life-stories-and-ending.md)
- 타입 검사와 자동 테스트 395개, 2.0 전용 빌드와 기존 공개판 빌드가 통과했다. Chrome 320×568에서 실제 로비부터 67세까지 진행하며 거래일 시계만 앞당겼다. 기한을 넘겨 다시 열 때 정산이 한 번 반영되고, 소개팅 미확인 기록과 은퇴 후 일상이 일대기에 이어졌다. 완주 뒤 새로 시작해도 이전 기록을 다시 읽을 수 있었다.
- Chrome 390×844에서 1월 12일 09:30에 양자도약 794주를 주당 6,260원에 샀다. 1월 16일 19:30 조기 전환으로 8,140원에, 별도 판의 1월 23일 기한 복귀에서는 장후 최종가 5,500원에 정리됐다. 기한 직후 다시 열어도 매도 한 건과 잔액이 유지됐다.
- Chrome 390×844에서 새 판으로 제안을 받고 주말과 평일의 두 만남을 직접 골랐다. 토요일 만남 이력과 18,000원 한 건, 수요일 만남 이력과 12,000원 한 건·1시간 경과를 확인했다. 같은 판에서 35세의 새 연락에 답하고 67세까지 완주해 그 기록을 일대기와 보관함에서 다시 읽었다. 67세 적자 검수는 테스트 저장으로 시작 조건을 만든 뒤 실제 이어하기에서 0주 매수 제한, 기한 정산, 음수 최종 순자산과 재열람을 확인했다.
- 기존 공개판 빌드를 Chrome에서 열어 첫 출근과 이어하기를 확인했다. 실제 IndexedDB 검사에서는 저장 충돌, 재시도, 구판 저장과 두 판의 저장 분리가 통과했다.
- 주말 활동이 세 개일 때 하단의 `월요일로 넘기기` 버튼이 잘리는 문제를 수정했다. 320×568과 390×844에서 목록만 스크롤되는 화면과 월요일 진입을 확인했다. 로컬 검수 캡처는 `tests/out/ending-review/`와 `tests/out/weekend-final-review/`에 보관했다.

## 2026-11-21 2.0 거래 간소화

- 2.0에서 가격 변동 한도와 상·하한가 표시를 유지하면서 해당 가격에 매수·매도한다. 장 전환 견적과 확정은 같은 전량 매도 규칙을 쓰며, 20시부터 그날 장후 최종가로 정리한다. 기존 검증판 저장에 남은 신용은 상환한다.
- 개미증권 첫 화면과 종목 상세는 기존 구성을 사용한다. 2.0 주문창은 현금 매수만 제공하고 사용 가능한 현금, 수량, 예상 금액과 주문 후 잔액을 보여 준다. 생활비로 잔액이 음수가 되면 사용 가능한 현금은 0원이며, 보유 주식의 매도 대금은 실제 잔액에 들어간다. [거래 기획](docs/game-2.0/game-design.md#20-거래-규칙) · [기존과 변경 주문창 비교](docs/screens/game-2.0/trade-simplification/order-only.png)
- 주문창 상단은 제목 왼쪽에 뒤로 화살표 하나를 표시한다. 화살표를 누르면 종목 상세로 돌아간다. 비교 이미지의 변경 화면은 실제 앱의 주문 화면 구조로 다시 캡처했다.
- Chrome 320×568과 390×844의 고정 검수 계좌에서 상한가 1,656원에 1주 매수했고, 현금 10,000원에서 8,344원이 남았다. 잔액 −25,000원인 계좌는 매수 가능 0주를 표시했고, 보유 주식을 하한가 1,032원에 1주 매도해 −23,968원을 장부에 반영했다. 기존판의 상·하한가 주문 제한 및 일반 가격 신용 선택을 브라우저로 확인했고, 20시와 다음 거래일 07:59 하한가 정리는 자동 테스트로 확인했다.
- 타입 검사와 자동 테스트 385개를 통과했다. 2.0 전용 빌드는 `npm run build:chapters`로 확인했다. 2.0 검증판은 로컬 전용이며 기존 공개·테스트판의 배포 버전은 유지한다. 일반 2.0 로비의 장 전환 버튼은 별도 UI 연결 범위다. [첫 장 검수 진입](docs/game-2.0/delivery-plan.md)

## 2026-11-20 주말 장소 카드

- 사용자 승인 A안으로 금요일 밤 `잠자기`에 그림 있는 `집에서 쉬기`·`공원 가기` 두 카드를 추가했다. 하단 버튼으로 다음 거래일을 바로 열 수 있다. 월요일이 휴장이면 `화요일로 넘기기`처럼 실제 다음 거래일을 표시한다. 집과 공원 선택 자체에 비용은 없으며 주말 요약에 고른 장소와 한 줄 활동 결과를 보여 준다.
- 장소와 다음 거래일 도착 시각을 같은 저장에 남겨 취침 연출 중 재접속해도 선택 결과를 이어 본다. 요약을 닫으면 저장에서 해당 선택을 정리한다. 기존 거래일 번호, 가격·신용, 주말 생활비 정산을 유지한다. 배포판 브라우저 검수에는 검수용 저장과 API 호출 차단을 사용했다.
- 타입 검사와 자동 테스트 337개가 통과했다. Chrome 320×568·390×844에서 하단 버튼과 터치 크기, Tab·Escape·브라우저 뒤로 가기, 집·공원·넘기기, 선택 직후 새로고침과 요약 닫기, 생활비 일치를 확인했다. 1월 16일 검수 시드에서 주말 요약은 이틀 생활비 50,000원을 표시했고 월요일 아침까지 75,000원이 한 번 반영됐다. 월요일 휴장으로 화요일로 넘어가는 경우와 평일·공휴일·강제 취침·오프라인 복귀도 확인했다.
- 공개판 `19086994-ccc8-40f7-a736-4b8f035ccc88` (`index-BXgAgX5j.js`), 테스트판 `629ae458-b9ca-40b4-b313-6f2783689c63` (`index-i7g8tJK0.js`), 공통 CSS `index-BvXLwfmY.css`, 공원 그림 `park-CyeaQWnD.png`. 두 판의 JS·CSS·공원 그림 SHA256이 각 빌드와 일치하고 공개판 320px와 테스트판 390px에서도 게임 동작을 확인했다. [공개판](https://stuck-again-today.dhplay.workers.dev/?v=20261120-weekend-places)

## 2026-11-20 초대 링크 주소 정리

- 초대 링크를 열면 이름 입력 전에 주소에서 `invite`만 제거한다. 다른 쿼리의 값·순서·인코딩과 해시, 방문 기록 상태를 보존한다. 신규 플레이어가 이름 입력 중 뒤로 가거나 같은 탭에서 새로고침해도 첫 시작 때 초대를 한 번 처리한다. 기존 플레이어는 진행을 이어 가며 친구만 연결한다.
- 타입 검사와 자동 테스트 335개가 통과했다. 격리 Wrangler·D1 통합 검사에서 초대한 사람과 신규 플레이어가 같은 종목 1주를 받고, 기존 플레이어는 선물 없이 친구로 연결되는 것을 확인했다. 같은 통합 검사에서 기존 대화 선택자 `.fw-dname` 검증 한 건이 실패했고, 메시지 읽음과 답장은 통과했다.
- 공개판 `0a3055b5-9757-47e1-ace4-67cf0f0a3f4e` (`index-DC-9QPXx.js`), 테스트판 `63630011-c7cf-40ce-b3e6-ecb3ce653bbc` (`index-Bn7QYmnV.js`), 공통 CSS `index-ALexd8Ol.css`. 두 판의 JS·CSS SHA256이 빌드와 일치한다. Chrome에서 공개판 320×568, 테스트판 390×844로 뒤로 가기·새로고침·시작 후 주소와 초대 요청 1회를 모의 API로 확인했다. [공개판](https://stuck-again-today.dhplay.workers.dev/?v=20261120-invite-url)

## 2026-11-20 생활 이벤트 종료 뒤 지출 표시

- 소요 시간이 있는 선택은 왼쪽 위 시계가 감긴 뒤 도착 장면에서 지출액과 결제음이 함께 나온다. 차 구매처럼 시간이 드는 과정이 없는 지출은 선택 직후 표시한다. 금액 글자에는 짙은 외곽선을 두른다. 도트 배경과 중앙 금액이 함께 보이며, 약 1초 뒤 금액이 살짝 위로 올라가며 사라진다.
- 타입 검사, 자동 테스트 335개, 공개·테스트 빌드가 통과했다. 공개판 Chrome 320×568과 로컬 390×844에서 첫날 저녁 시계 전환 뒤 20:00 집에서 −28,000원과 결제음이 나오고, 이후 결산에 한 번 반영되는 것을 확인했다. 차 구매는 08:05에 즉시 −20,000,000원이 나왔다. 움직임 줄이기에서도 집 그림을 그린 뒤 금액이 보인다. 도착 그림을 미리 불러오고, 시계 전환이 끝난 뒤 준비가 늦으면 최대 650ms 뒤 지출 표시와 이후 진행을 이어 간다. 그림 응답을 보류한 Chrome 검사에서 지출·결산이 한 번 이어졌다.
- 공개판 `1e4b1486-b234-4ac5-8002-6fa8c87fe903` (`index-DiJw2sB-.js`), 테스트판 `73d0e58b-e2dd-4077-b1f3-53f1abb21dba` (`index-CpEcnRRa.js`), 공통 CSS `index-ALexd8Ol.css`. 양쪽 JS·CSS SHA256이 빌드와 일치한다. [공개판](https://stuck-again-today.dhplay.workers.dev/?v=20261120-payment-arrival-final)

## 2026-11-20 이벤트 카드 하단 버튼

- 속보·생활·갈림길·친구 이벤트는 종류 머리줄, 제목 위 정보 줄, 본문과 하단 버튼으로 구성한다. 우측 상단 `×`를 제거했다. 속보는 하단 오른쪽 `닫기`, 요약에서 읽은 기사는 하단 `요약으로`, 생활·갈림길·친구 이벤트는 하단에서 선택하거나 확인한다.
- 타입 검사, 자동 테스트 335개, 속보 브라우저 검사를 통과했다. 320×568 Chrome에서 네 종류의 카드와 버튼을 확인했다. 속보 본문·관련 종목·닫기 키보드 순환과 복귀 초점, 생활 삽화 로드 실패 시 하단 확인 동작이 정상이다.
- 사용자 확인을 요청할 때 추천안과 이유를 표시하는 작업 규칙을 [AGENTS.md](AGENTS.md)에 기록했다.
- 공개판 `cdfade45-ba82-419f-9ab4-d882fbe18b6f` (`index-DtkcMXMK.js`), 테스트판 `574689c7-17c3-4490-b2ce-748e237f431a` (`index-BTlATyPA.js`), 공통 CSS `index-B0yyT6Hu.css`. 양쪽 JS·CSS SHA256이 빌드와 일치한다. [공개판](https://stuck-again-today.dhplay.workers.dev/?v=20261120-event-card-footer)

## 2026-11-20 생활 선택의 지출과 소요 시간, 속보 버튼

- 생활 카드와 갈림길은 한 번 선택하면 닫힌다. 실제 지출은 짧은 결제음과 중앙 금액으로 표시한다. 동기 저녁과 금요일 친구 모임 참석은 각각 1시간 30분, 투룸 이사는 2시간이다. 소요 시간은 카드 제목 위 정보 줄에 표시한다. 차 구매는 차량 가격 표시와 장면 변경으로 이어진다.
- 지출 표시는 기존 장면 위에 약 1초 읽을 시간을 주고 옅어진다. 소요 시간이 있으면 화면이 어두워지고 왼쪽 위 시계가 감긴 뒤 도착 장면이 밝아진다. 선택 결과와 도착 시각을 함께 저장한다. 이어서 장부·결산과 그 사이의 시장 소식을 처리한다. 움직임 줄이기 설정에 맞춰 시간 전환을 줄인다.
- 속보 하단은 왼쪽에 넓은 `관련 종목 보기`, 오른쪽에 `닫기`를 둔다. 키보드 초점도 같은 순서로 움직이며, 요약에서 읽은 기사의 `요약으로`는 전체 폭을 쓴다.
- 타입 검사, 자동 테스트 335개, 두 판 빌드가 통과했다. 320px·390px Chrome에서 생활 시간 라벨, 한 번 선택, 중앙 지출액, 18:30→20:00과 결산, 이사 08:05→10:05, 차량 구매의 금액과 시각, 속보 버튼과 키보드 이동을 확인했다. 공개판에서 결제음의 브라우저 재생 예약을 확인했다. 자동 검사에서 전환 중 다시 열어도 지출이 한 번만 남고, 금요일 늦은 이동이 강제 취침과 주말을 건너 월요일로 이어지는 것을 확인했다.
- 공개판 `4ed0b7f2-52c8-422e-a7ba-3c88021105ff` (`index-DMyMY0Ly.js`), 테스트판 `6a3fa6e9-d7b2-4861-a86e-094d329af063` (`index-DM6jyrYc.js`), 공통 CSS `index-B0yyT6Hu.css`. 양쪽 JS·CSS SHA256이 빌드와 일치한다. [공개판](https://stuck-again-today.dhplay.workers.dev/?v=20261120-life-time)

## 2026-11-20 로비에서 새로하기

- 저장이 있으면 로비의 `이어하기` 아래에 `새로하기`를 표시한다. 확인창에서 취소하거나 이름 입력에서 뒤로 가면 기존 진행이 남는다. 이름을 넣고 `시작하기`를 눌러 저장이 성공하면 브라우저의 기록을 교체하고 1월 12일 07:00 첫날로 들어간다. 저장 없는 첫 플레이에는 `게임 시작`을 표시한다.
- 계정과 친구 기록 및 별도 계정 백업은 보존한다. 이전 게임의 백업 요청이 늦게 끝나도 그 판 번호를 새 게임에 연결하지 않는다. 새 게임을 시작할 때 기존 증권창의 열림 상태는 닫는다.
- 타입 검사, 자동 테스트 331개, 공개·테스트 빌드가 통과했다. 공개판 320×568 Chrome에서 첫 매수의 1주 보유, 확인창 취소·브라우저 뒤로 가기, 이름 입력 중 새로고침, 다시 이어하기와 새 게임을 확인했다. 로컬 Chrome에서 키보드 초점과 저장 실패 후 기존 기록 보존 및 재시도를 확인했다.
- 공개판 `9cc1fc59-5e81-4579-b1ad-e8d92215f6aa` (`index-CTBBo51v.js`), 테스트판 `5c64ec1f-0e57-4410-b21a-02b8e0663325` (`index-McPkEuhF.js`), 공통 CSS `index-W5_mVCWy.css`. 양쪽 JS·CSS SHA256이 빌드와 일치한다. [공개판](https://stuck-again-today.dhplay.workers.dev/?v=20261120-lobby-restart)

## 2026-11-19 기기 키보드 주문과 브라우저 이어하기

- 매수·매도에서 기기의 숫자 키보드와 10%·25%·50%·최대 단추를 쓴다. Enter는 수량 입력을 끝내고, 하단 오른쪽 버튼을 눌러 체결한다. 왼쪽의 `주문 취소`는 종목 상세로 돌아간다. 좁은 화면에서 키보드가 올라오면 수량·예상 금액·하단 버튼이 먼저 보인다. 자동차와 이사 갈림길은 기존 선택 방식을 사용한다.
- 로비의 `이어하기`는 브라우저의 저장으로 연다. 계정 기록의 진행이 다르면 양쪽을 보존하고 설정의 계정 탭에서 날짜·총자산을 볼 수 있다. 이미 로그인되어 있고 플레이 가능한 브라우저 기록이 없으면 계정 기록을 로비로 복구한다. 친구 계정 진입 문구는 `로그인`으로 표시한다.
- 타입 검사, 자동 테스트 330개, 공개·테스트 빌드, 신용 매수·매도·상환·반대매매 브라우저 검사를 통과했다. 공개판 320×568 Chrome에서 새 게임의 미래칩스 주문, 잘못된 수량, Enter, 취소, 명시적 체결과 이어하기를 확인했다. 자동차와 이사 선택지 두 개씩을 확인했다. Chrome 320×568·390×844에서 줄어든 키보드 영역을 모사했다.
- 테스트판에서 설정의 두 기록 조회·닫기와 기록 차이가 없을 때 조회 항목이 없는 것을 확인했다. 장중에 다른 종목의 속보가 도착해도 입력한 1주가 유지되고 주문창을 닫으면 해당 기사를 연다. 격리된 로컬 D1로 실제 로그인한 뒤 현재 플레이와 별도 계정 백업 보존, 다시 열기, 조회를 확인했다.
- 별도 친구·초대 통합 검사에서 새 게임을 시작한 초대 링크의 `?invite=`가 주소에 남는 현상을 확인했다. 같은 브라우저에서 로그아웃하고 재로그인한 뒤 기록·친구 목록을 유지하는 검사는 통과했다.
- 공개판 `5de21a7e-f2a6-48de-b553-6dc9b550d2f2` (`index-ClGtNrMH.js`), 테스트판 `6f2fd23a-9a67-47ba-8303-d855323cdcb4` (`index-oICFI097.js`), 공통 CSS `index-B-_31p5f.css`. 양쪽 JS·CSS SHA256이 빌드와 일치한다. [공개판](https://stuck-again-today.dhplay.workers.dev/?v=20261119-order-save) · [저장 기록 확인](https://stuck-again-today-test.dhplay.workers.dev/?v=20261119-order-save#2035-d3-set-record-conflict-still)

## 2026-11-19 친구 상세 버튼 간격

- 친구 상세 머리줄에서 `더 보기`와 `닫기` 사이를 10px로 벌렸다. 320×568에서는 실제 간격 약 8.2px, 390×844에서는 10px이고 두 버튼의 터치 영역은 각각 44×44px이다. 긴 닉네임의 말줄임, 메뉴 열기와 다시 눌러 닫기, 친구 창 닫기를 확인했다.
- 타입 검사, 친구·소셜 검사 37개, 공개·테스트 빌드 통과. 공개판 `906b195f-762b-48b2-a655-e938eca739d3` (`index-CY6eYO73.js`), 테스트판 `bcff0106-3a67-409c-9e11-127fb8845d2a` (`index-B6D15C5z.js`), 공통 CSS `index-BjEnAatG.css`. [친구 상세 확인](https://stuck-again-today-test.dhplay.workers.dev/?v=20261119-friend-header-gap#1100-d8-hold-fr-eb-still)

## 2026-11-19 모든 속보 바로 열기

- 사용자 선택 A안으로 일반·보유 종목·시장 큰 사건 모두 기사 창을 바로 연다. 띠와 흐르는 헤드라인, 화면 전환과 지지직 방송 연출을 제거했다. 제목·본문·하단 버튼은 처음부터 보이고 조작할 수 있다. 수채화가 로드되는 동안에는 자리를 먼저 잡는다.
- 새 소식 묶음의 첫 기사에 기존 신호음을 쓴다. 지난 기사를 다시 읽을 때는 무음이다. 테스트 도구의 속보 미리 보기에서 사건과 단계 선택을 사용한다.
- 타입 검사, 자동 테스트 326개, 두 판 빌드 통과. 일반·보유·거시의 기사 첫 표시, Chrome 320×568과 390×844의 제목·본문·버튼, 관련 종목 진입, Tab 순환·Escape·초점 복귀, 뉴스 탭에서 기사 다시 읽기를 확인했다. 신호음은 Chrome의 예약 호출로 검사했다.
- 공개판 `5762cf59-219a-4aa8-a614-14e7ee50b259` (`index-DXUAgm7e.js`), 테스트판 `55040c91-b5a7-49f9-9b45-9438ee21f63c` (`index-5ISTkzJQ.js`). 두 주소의 JS·CSS가 빌드와 일치한다. [공개판](https://stuck-again-today.dhplay.workers.dev/?v=20261119-instant-news) · [큰 속보 확인](https://stuck-again-today-test.dhplay.workers.dev/?v=20261119-instant-news#1525-d6-art.tariff.announce-nobody)

## 2026-11-19 새 게임 시작일을 1월 12일로 변경

- 승인 시안대로 2026년 1월 12일 월요일 07:00에 시작한다. 생활비를 낸 첫 아침 잔액은 4,975,000원이다. 출근 뒤 실제 시장의 08:21 미래칩스 소문에서 종목을 보고 주문하거나 지나친다. 18:30 동기 저녁 약속과 20:00 결산으로 이어진다. 1월 13일 08:00 동료 추천 뒤 기존 시장의 09:00 막걸리명가·10:32 광고천재 속보가 이어진다. 중고 모니터는 1월 15일에 나온다.
- 시장 기점과 저장 식별자는 2026년 1월 2일을 사용한다. 기존 계좌는 저장한 시각·보유 종목·초반 진행을 이어 간다. 1월 2일 첫날 소문에서 종목 화면을 열고 나갔으면 검은황금에너지 상세로 돌아온다.
- 타입 검사, 자동 테스트 330개, 공개·테스트 빌드 통과. 320×568 Chrome에서 미래칩스 1주 체결과 관망, 저녁 지출과 결산, 잠자기와 다음 날 동료 추천을 확인했다. 시계를 빨리 흘려 1월 13일의 두 장중 속보를 확인했다. 변경 전 공개판에서 실제로 만든 1월 2일 저장으로 검은황금에너지 1주 보유와 원래 종목의 결산을 재현했다.
- 공개판 `afd68162-da3c-4332-9fb5-c08267dafc88` (`index-BinicxA1.js`), 테스트판 `7fa8a299-bd09-4dbe-a303-3f3e13d4b930` (`index-DMKz8rfO.js`). [공개판](https://stuck-again-today.dhplay.workers.dev/?v=20261119-january-start) · [테스트판 첫날 체험](https://stuck-again-today-test.dhplay.workers.dev/?first-day=1&v=20261119-january-start)

## 2026-11-19 속보 대상 이름의 대비 강화

- 제목의 종목·업종명과 정보 줄의 대상 표시에 불투명한 금빛 바탕과 짙은 남색 글자를 쓴다. 보도 단계, 호재·악재 색, 제목 문구와 배치를 유지한다.
- 타입 검사와 두 판 빌드가 통과했다. 320×568 및 390×844 Chrome에서 종목·업종 이름, 정보 줄, 기사와 하단 버튼을 확인했다. 공개판 `4bc8b0a2-1385-49e2-86e0-6ecda813bb1d` (`index-Crxk9w8p.js`), 테스트판 `a48ad10d-d4ac-4769-8a16-611a19a2c6b9` (`index-K-5voP2W.js`). [공개판 종목 속보](https://stuck-again-today.dhplay.workers.dev/?v=20261119-news-contrast#1410-art.earnings.rumor-quiet-still-nobody)

## 2026-11-19 속보의 종목·업종 강조

- 개별 종목이나 대표 업종의 이름이 제목에 있으면 처음 한 번을 밝은 크림색과 은은한 배경으로 강조한다. 제목에 이름이 없으면 보도 단계 옆에 `종목 · 이름` 또는 `업종 · 이름`을 표시한다. 복합 업종명은 제목에 쓰인 `반도체`, `AI` 같은 부분 이름을 강조할 수 있다.
- 결산·속보·복귀 개선을 포함한 최신 코드에서 타입 검사, 자동 테스트 329개, 두 판 빌드가 통과했다. 공개판 Chrome에서 검은황금에너지 강조, 속보 키보드 초점, 종목 상세 이동을 확인했다. 테스트판 모바일 크기 Chrome에서 반도체 강조와 `업종 · 엔터`, 하단 버튼, 관련 업종 필터를 확인했다. 시장 전체 기사는 기존 전체 목록으로 이동한다.
- 공개판 `ee83aa84-ed1a-4ea7-bbda-ccc7ef728cb3` (`index-Dzuj4XQ4.js`), 테스트판 `4e642698-00e3-4109-8982-3de81464cf38` (`index-BHPQSkc5.js`). 두 주소의 JS·CSS가 빌드와 일치한다. [공개판 종목 속보](https://stuck-again-today.dhplay.workers.dev/?v=20261119-news-subject-final#1410-art.earnings.rumor-quiet-still-nobody) · [테스트판 속보 도구](https://stuck-again-today-test.dhplay.workers.dev/?tools=1&v=20261119-news-subject-final#1410-still-nobody)

## 2026-11-19 결산·속보·복귀 검수 후속

- 결산에서 투자 손익과 생활 지출을 표시한다. 첫 아침에 이미 차감된 비용은 첫 결산 지출에서 제외한다. 휴장일 생활비가 함께 나간 날에는 그 사실을 표시한다. 반대매매는 실제로 강제 체결된 종목·수량·실현 손익을 상단에 올리고 직접 판 종목과 따로 집계한다.
- 속보는 키보드 초점을 기사 안에 두고, 닫으면 직전 조작으로 돌린다. 한 시간 넘게 비웠거나 거래일이 지난 탭으로 돌아올 때도 복귀 요약을 띄운다. 요약에서 기사 제목 전체와 원문을 읽고 이전 위치로 돌아올 수 있다.
- 둘째 거래일에 가상 인물이 종목을 추천하는 생활 이야기는 직장 동료로 설정했다. 추천 카드와 다음 거래일 후속 문구에 반영했다.
- 타입 검사, 게임 자동 검사 329개, 공개·테스트 빌드 통과. 공개판 Chrome에서 첫날 1주 체결·저녁 지출·결산·주말·동료 추천·이어하기를 확인했다. 로컬 Chrome에서는 속보 키보드 조작, 75게임분 탭 복귀 뒤 주문 수량 유지, 요약 원문을 닫은 뒤 기사 줄로 초점 복원을 확인했다. 배포된 테스트판 320×568에서 양자도약 반대매매 486주·실현 손익·닫기가 스크롤 전에 함께 보였다.
- 공개판 `9cb281e4-04d7-47d2-a1f6-60dd38e67016` (`index-DalG2Feu.js`), 테스트판 `04cd5bd5-e4e3-4e72-886d-9220538b74d6` (`index-BdchHwd2.js`). [공개판](https://stuck-again-today.dhplay.workers.dev/?v=20261119-play-audit-fixed) · [테스트판 반대매매 결산](https://stuck-again-today-test.dhplay.workers.dev/?v=20261119-play-audit-fixed#2030-margin-nobody-still)

## 2026-11-19 PC 창에 맞춘 연속 확대

- 승인 시안대로 PC에서는 390×844 비율을 유지하며 창에 맞춰 최대 1.5배까지 확대한다. 확대할 때 창 가장자리와 최소 16px의 여백을 두고, 작은 창에서는 들어가는 공간을 최대한 쓴다. 1011×1210 창에서 544×1178로 표시된다.
- 타입 검사, 자동 테스트 328개, 공개·테스트 빌드를 통과했다. 공개판 Chrome에서 위 크기와 로비의 이름 입력 진입을 확인했다. 배포된 테스트판에서 PC 1011×1210 마우스와 모바일 320×568·390×844 터치 에뮬레이션으로 주문 숫자판을 눌러 수량이 `0주`에서 `1주`로 바뀌는 것을 확인했다. 휴대폰 실기기는 검수 범위에 포함되지 않았다.
- 공개판 `e93130c1-67fd-404e-a6d9-31ad849b9add` (`index-zkLvDNKZ.js`), 테스트판 `0c444bfe-1f6d-4066-b2e0-ce3429c0e2d8` (`index-BTmaseIy.js`). 두 주소의 JS가 해당 빌드 파일과 일치한다. [공개판](https://stuck-again-today.dhplay.workers.dev/?v=20261119-desktop-fit) · [주문 화면 확인](https://stuck-again-today-test.dhplay.workers.dev/?v=20261119-desktop-fit#1410-open-hold-s0-buy-still)

## 2026-11-19 일반 도움말 정리와 개미증권 정렬

- 수첩·친구·설정·배속·월급날 등 일반 기능을 자동 팝업으로 설명하던 흐름을 정리했다. 첫날 따라 하기, 속보와 생활 카드, 다음 거래일 생활 이야기, 이전 저장의 새 세상 공지는 유지한다. 현금 부족이나 주문 제한 사유는 주문 화면에 표시하고, 신용을 고르면 이율과 강제 매도 위험을 한 줄로 표시한다.
- 개미증권 하단의 `오늘`과 수익률, 계좌 상세 및 종목 보유 요약은 각 칸의 제목과 값을 왼쪽 시작선에 맞췄다. 종목 목록의 수치는 비교를 위해 오른쪽에 맞춘다.
- 타입 검사, 두 판 빌드, 자동 테스트 328개 통과. 320×568·390×844 Chrome에서 정렬, 신용 경고, 현금 부족 안내, 주문 버튼 노출을 확인했다.
- 공개판 `781e9c6e-40c8-47b6-8ef2-64708dc1ecad` (`index-CsZNzV2I.js`), 테스트판 `98cbb840-8955-479f-a2bb-f7b255132057` (`index-BaezUlKg.js`). [공개판](https://stuck-again-today.dhplay.workers.dev/?v=20261119-guide-alignment) · [하단 자산 띠 확인](https://stuck-again-today-test.dhplay.workers.dev/?v=20261119-guide-alignment#1410-d3-hold-still-nobody)

## 2026-11-19 주문·도감·생활·설정 글자 위계

- 주문 후 잔액과 주문 가능 수량의 숫자를 18px 굵게 표시한다. 도감 목록은 사건명 19px 굵게, 종목명과 날짜 16px로 구분한다. 생활 카드의 선택 비용은 16px, 설정의 `로비로` 버튼은 18px로 표시한다.
- 320×568 Chrome에서 생활 카드 21종의 그림 표시 크기와 원본 비율, 하단 버튼을 확인했다. 비용 줄이 커진 카드 세 개는 창이 2px 높아졌고 그림 전체와 두 버튼이 함께 보였다. 타입 검사와 자동 테스트 333개가 통과했다.
- 공개판 `0cf10af1-d5cf-4b6b-ae5c-aabc32635931` (`index-D263Sf9c.js`), 테스트판 `8b776918-8d36-4927-ab9a-5fee4f0b224a` (`index-CiQI2VgM.js`). [공개판](https://stuck-again-today.dhplay.workers.dev/?v=20261119-type-details) · [테스트판](https://stuck-again-today-test.dhplay.workers.dev/?v=20261119-type-details&tools=1)

## 2026-11-19 속보·결산·일기 글자 위계

- 비교 시안에서 권장한 세 화면을 먼저 적용했다. 속보 제목은 22px, 본문은 17px, 둘 사이 간격은 6px이다. 결산 날짜는 15px, `오늘의 판단`의 결과 수치는 21px로 표시한다. 수첩 일기의 기록은 18px, 날짜는 15px, 기간과 손익은 16px로 표시한다.
- 속보의 그림은 기존 표시 폭과 원본 비율을 유지하고 내용에 맞춰 창이 높아진다. 320×568 공장 특근 속보의 창 높이는 366px에서 372px로 늘었고, 그림은 전후 모두 277×124px로 보였다. 더 짧은 화면이나 큰 글자 설정에서 필요한 경우 기사 영역만 스크롤하며 하단 버튼을 유지한다.
- 타입 검사와 자동 테스트 333개 통과. 모바일 크기 Chrome에서 공장 특근 속보의 그림 전체와 버튼 두 개를 확인했다. 실제 기사 제목·본문 1,035개를 대입한 배치 검사에서도 그림 잘림이 없었다.
- 공개판 `09c471b8-5360-441f-ade7-a6fa11ab4e44` (`index-4bHEEQeL.js`), 테스트판 `c960b0c7-e245-4c3c-93b3-db6d69855448` (`index-BiW6thzG.js`). [공개판](https://stuck-again-today.dhplay.workers.dev/?v=20261119-type-hierarchy) · [속보 바로 보기](https://stuck-again-today-test.dhplay.workers.dev/?v=20261119-type-hierarchy#1410-art.earnings.rumor-quiet-still-nobody)

## 2026-11-19 이전 속보 배치와 긴 기사 높이 조정

- 속보 제목에 종목명을 포함한 기존 기사 제목을 표시하고, 수채화는 본문과 같은 좌우 여백에 원본 비율로 표시한다. 짧은 속보는 내용에 맞춰 열리고, 긴 속보는 위아래 여백을 각각 12px에서 4px까지 써서 최대 높이가 16px 늘어난다. `닫기`와 `관련 종목 보기`는 아래에 고정한다. 생활·갈림길 그림도 원본 비율로 표시한다.
- 타입 검사와 자동 테스트 333개 통과. Chrome 320×480·320×568·390×844에서 대표 속보 제목 두 줄, 그림 전체, 두 버튼을 함께 확인했다. 긴 본문은 창이 위아래로 늘어나고, 글자를 크게 확대하면 기사만 세로로 스크롤한다.
- 공개판 `6f410cc7-a2f9-463c-8d92-80e263daceb8` (`index-Lnb4ItoC.js`), 테스트판 `2f9bfc6f-c448-492d-b951-1e3fc65e9544` (`index-Cm0i0UeE.js`). [공개판](https://stuck-again-today.dhplay.workers.dev/?v=20261119-taller-news) · [속보 바로 보기](https://stuck-again-today-test.dhplay.workers.dev/?v=20261119-taller-news#1410-art.earnings.rumor-quiet-still-nobody)

## 2026-11-19 속보 한 줄 제목과 수채화 원본 비율

- 속보 수채화가 원본 비율로 카드 내부 좌우 끝까지 보인다. 기존 본문 여백과 하단 `닫기`, `관련 종목 보기` 버튼을 유지한다. 생활·갈림길의 그림도 각 파일의 원본 비율로 표시한다.
- 시장 사건 111종의 모든 단계와 문구 변형에 한 줄 제목을 넣었다. 첫날 공장 소문은 `주말 공장 주차장 만차`, 대상인 `검은황금에너지`는 머리줄에 표시한다. 뉴스 목록의 원문 제목과 기존 본문은 그대로 읽을 수 있다. 글자를 크게 확대하면 제목에 자연스러운 줄바꿈을 허용한다. [한 줄 제목 자료](src/data/eventHeadlines.ts)
- 타입 검사와 자동 테스트 334개 통과. 320×480·320×568·390×844의 속보 레이아웃에 385개 제목·본문 조합을 넣고 줄바꿈과 잘림을 검사했다. 320×568에서 생활 카드 21장의 원본 비율과 하단 버튼을 확인했다. iPhone 16 Pro Safari 시뮬레이터에서 테스트 주소의 대표 속보 그림과 두 버튼을 확인했다.
- 공개판 `81e74865-9c05-46c1-bd21-698bf56002c8` (`index-DKFDXdwW.js`), 테스트판 `eb0d5cbf-eaca-464b-a269-9bb5af2bc1cc` (`index-iGjzyoJC.js`). 실제 주소의 HTML·JS·CSS를 빌드 파일과 대조했다. [공개판](https://stuck-again-today.dhplay.workers.dev/?v=20261119-event-art) · [속보 바로 보기](https://stuck-again-today-test.dhplay.workers.dev/?v=20261119-event-art#1410-art.earnings.rumor-quiet-still-nobody)

## 2026-11-19 첫 결산과 첫 주 플레이 흐름 개선

- 첫날 검은황금에너지 공장 특근 소문의 결과는 `오늘의 판단`에 한 줄로 보인다. `매수 후`는 첫 실제 체결가, `소문 후`는 보도 시각의 시세에서 20시까지 계산한다. 보조 비율과 같은 종목의 당일 등락을 정리해 핵심 결과를 한 번 보여 준다. 결산을 닫으면 바로 잠잘 수 있고 알림은 필요할 때 설정에서 켠다.
- 주문 종목과 무관한 속보는 주문과 체결 확인 중 위쪽 알림 한 줄로 보인다. 주문 화면을 닫으면 기사를 읽을 수 있다. 해당 종목·업종 및 시장 전체 속보는 기존 기사 흐름을 따른다.
- 첫 월요일 친구의 종목 추천과 수요일 중고 모니터는 08:00부터 만날 수 있다. 미룬 이야기는 한 거래일에 한 편씩 직접 선택한다. 선택한 실제 거래일의 다음 거래일에 후속 문구가 나오고 수첩 일기에 남는다.
- 도감은 발견한 사건과 진행 숫자만 표시하고, 빈 목록은 한 줄로 알린다. 친구 가입 화면은 보유 종목을 보고 메시지를 보낼 수 있음을 먼저 설명한다.
- 타입 검사와 자동 테스트 333개 통과. 모바일 크기 Chrome 320×568·390×844에서 첫 결산 두 경로, 주문 수량을 유지한 체결·취소, 돌아온 날의 생활 카드와 다음 거래일 일기, 도감 필터·결말·빈 상태, 친구 가입·이어 하기 화면을 확인했다. iPhone 실기기와 카카오톡 브라우저 검수는 남아 있다.
- 공개판 `38cf71d3-0bc8-494d-b106-e3ba59c728fd` (`index-Cdpp2XlQ.js`), 테스트판 `c887b5c8-e059-4a0c-8b84-295ae2ded272` (`index-F0qQfyIn.js`). 배포 주소의 HTML·JS·CSS가 빌드와 일치한다. [공개판](https://stuck-again-today.dhplay.workers.dev/?v=20261119-player-flow) · [테스트판 첫날 체험](https://stuck-again-today-test.dhplay.workers.dev/?first-day=1&v=20261119-player-flow)

## 2026-11-19 결산 카드 공유 보류

- 결산 하단은 `닫기` 하나로 정리했다. 닫으면 장면의 `잠자기`로 이어진다. 수첩 일기에서도 `카드 보기` 버튼을 숨겼다. 날짜·손익·오늘의 한 줄·생활 이야기는 계속 볼 수 있다.
- 결산 이미지의 공유와 저장은 보류한다. 기존 이미지 생성과 화면 확인 주소는 추후 검토를 위해 유지한다.
- 타입 검사와 관련 자동 테스트 27개 통과. 모바일 크기 Chrome 320×568·390×844에서 결산 닫기, 잠자기, 일기 표시를 확인했다. 화면 확인 주소에서 기존 PNG 저장도 확인했다.
- 공개판 `f4c54cf1-3ffc-42e6-90b9-036188c403c5` (`index-Cm1QLlVd.js`), 테스트판 `2e1c3b44-043b-45d1-8712-6dbc8b7e8126` (`index-BBFn0P31.js`). 두 주소의 HTML·JS·CSS가 빌드 파일과 일치한다. [공개판](https://stuck-again-today.dhplay.workers.dev/?v=20261119-settlement) · [테스트판 첫날 체험](https://stuck-again-today-test.dhplay.workers.dev/?first-day=1&v=20261119-settlement)

## 2026-11-19 큰 속보와 로비 사운드 조정

- 큰 속보는 화면이 접힐 때 BGM을 0.12초에 걸쳐 낮추고, 화면 지지직과 기존 잡음이 함께 시작한다. 방송 띠의 신호음과 기사로 이어지는 2.4초 흐름을 따른다. 동시에 들어온 뉴스는 첫 기사만 울린다. 탭을 숨기면 게임 효과음을 시작하지 않고 이미 예약된 효과음과 알람도 정지한다. 기기의 기존 알림 설정은 별도로 적용된다.
- 기본 로비는 비 오는 퇴근길과 같은 소리를 낮은 음량으로 쓴다. 배경음 설정을 따르며 계절 장면 시안에는 기본 로비 빗소리를 얹지 않는다. 오프닝에 들어갈 때 이미 예약된 빗소리는 짧게 잦아들 수 있다.
- 타입 검사, 자동 테스트 328개, 두 판 빌드와 Chrome 음량·클릭음 검사를 통과했다. Chrome에서 큰 속보의 화면과 잡음 시작 차이는 약 12ms였고, 방송 시작 즉시 BGM 감쇠 및 모의 탭 숨김 상태의 새 효과음 차단을 확인했다. 공개판 로비에서 빗소리 재생 예약도 확인했다. 실제 스피커 청취는 남아 있다.
- 공개판 `34058c30-3205-47d6-8c9b-69c75e71f1ec` (`index-C4PVHJiS.js`), 테스트판 `8011ebf4-e6f6-449a-9c4c-f4189aa290cc` (`index-BVmX9lZ4.js`). 양쪽에서 받은 HTML·JS·CSS가 빌드 파일과 일치한다. [공개판](https://stuck-again-today.dhplay.workers.dev/?v=20261119-sound) · [테스트판](https://stuck-again-today-test.dhplay.workers.dev/?tools=1&v=20261119-sound)

## 2026-11-19 첫 출근부터 결산과 첫 주 생활 이야기

- 새 게임에서 출근하면 09:43에 검은황금에너지 공장 특근 소문이 열린다. `관련 종목 보기`에서 관심 종목을 살펴보고 기존 주문으로 매수하거나, 소식을 닫고 지나갈 수 있다. 소식과 개미증권을 닫으면 18:30 저녁 약속이, 선택 결과를 확인하면 20:00 결산이 열린다. 관련 종목에서 한 주문은 결산의 `오늘의 판단`과 계좌에 남는다.
- 첫 주 1월 5일 18:20에 친구의 종목 추천, 1월 7일 18:20에 중고 모니터 선택이 뜬다. 직접 고른 내용은 각각 다음 거래일 출근 장면과 수첩 일기에서 이어진다. 일반 새 게임 기록은 저장되고, 테스트판의 `?first-day=1` 체험은 별도로 시작한다. 기존 계좌의 진행과 저장은 그대로 이어진다.
- 투룸과 자동차 갈림길을 펜 수채화 카드로 바꿨다. 이사비 150만 원과 매월 추가 20만 원, 차량 가격 2,000만 원과 하루 추가 5천 원을 각각 선택 전에 읽을 수 있다. 선택에 따른 집과 출근길 변화 및 비용은 기존과 같다. [투룸 갈림길](https://stuck-again-today-test.dhplay.workers.dev/?v=20261119-first-week#0805-d1-rich-still) · [자동차 갈림길](https://stuck-again-today-test.dhplay.workers.dev/?v=20261119-first-week#0805-d1-car-still)
- [공개판](https://stuck-again-today.dhplay.workers.dev/?v=20261119-first-week) · [기존 저장을 유지하며 첫날 체험](https://stuck-again-today-test.dhplay.workers.dev/?first-day=1&v=20261119-first-week) · [첫 주를 볼 수 있는 일반 테스트판](https://stuck-again-today-test.dhplay.workers.dev/?tools=1&v=20261119-first-week)
- 타입 검사와 자동 테스트 325개 통과. 모바일 크기 Chrome(320×568, 390×844)에서 첫 매수와 미매수 결산, 새로고침 뒤 소문·관련 종목·저녁 선택 결과 복원, 지출 중복 방지, 테스트 체험의 저장 분리와 갈림길 조작을 확인했다. 배포된 갈림길의 삽화·비용·버튼이 iPhone 16 Pro Safari 시뮬레이터 화면에 함께 들어오는 것을 확인했다. iPhone 실기기와 카카오톡 브라우저는 미검수다.
- 첫 주 브라우저 검수는 1월 5일 추천 종목 관심 등록과 1월 7일 중고 모니터 25,000원 지출, 1월 6·8일의 출근 대사와 일기까지 확인했다.
- 공개판 `a691b767-1558-41f6-926a-8235575ebd70` (`index-BZOHNWAA.js`), 테스트판 `867be52a-9052-457d-9c5f-3a723f3efa3c` (`index-BJb3E_NJ.js`). 두 주소의 HTML·JS·CSS와 갈림길·저녁 약속·중고 모니터 삽화가 배포 파일과 일치한다.

## 2026-11-19 생활 수채화 확대와 다음 거래일 이야기

- 생활 카드 20종에 펜 수채화 한 컷씩 연결했다. 전용 청첩장·휴대폰 고장과 생활 그림 9장, 기존 저녁 약속 그림을 사용한다. 같은 장면을 표현할 수 있는 공과금·교통·선물 등의 카드는 그림을 공유한다. [생활 그림 연결표](src/data/lifeIllustrations.ts)
- 청첩장은 `5만 원`·`10만 원`을 고르고, 깨진 휴대폰은 수리비 `−180,000원`과 `확인`을 보여 준다. 비용이 적힌 버튼은 금액을 한 번만 보여 준다. 모바일 320×568에서 20종의 제목·본문·그림·금액·기존 버튼을 스크롤 없이 확인했다.
- 일반 새 게임의 첫날 18:30에 동기 저녁 약속이 나온다. 직접 고른 결과에 따라 다음 거래일 출근 장면과 수첩 일기에 김밥 이야기 또는 고기 사진 이야기가 이어진다. 장이 닫힌 주말은 다음 거래일로 건너뛰며, 그날 결산 뒤에도 일기에 후속 이야기가 남는다. [첫날부터 체험](https://stuck-again-today-test.dhplay.workers.dev/?first-day=1&v=20261119-life) · [생활 카드 미리보기](https://stuck-again-today-test.dhplay.workers.dev/?tools=1&v=20261119-life)
- 타입 검사와 자동 테스트 318개를 통과했다. 모바일 크기 Chrome에서 생활 카드 전수, 두 저녁 선택의 지출·결산, 월요일 출근과 일기, 새 일반 게임의 첫날 약속을 검수했다. iPhone 실기기 확인은 남아 있다.
- 공개판 `917f080f-1b48-47b2-a40d-722fc600e5c5` (`index-C6FEsHvF.js`), 테스트판 `aa3494c4-ba22-4d98-8d3d-8ede2f0152c7` (`index-qZdan19s.js`). 두 주소에서 받은 HTML·JS·CSS와 대표 수채화 파일이 배포 빌드와 일치한다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/?v=20261119-life)

## 2026-11-19 첫날 시장·생활 이벤트 체험

- [첫날 체험](https://stuck-again-today-test.dhplay.workers.dev/?first-day=1&v=20261119-dinner)은 테스트판에서 1월 2일 07:00부터 일회용 계좌로 시작한다. 출근하기를 누르면 기존 09:43 검은황금에너지 공장 특근 속보가 열린다. 속보를 닫거나 관련 종목을 보고 개미증권을 닫으면 18:30 동기 저녁 약속이 열린다. 관련 종목에서 체결한 주문은 기존 결산의 `오늘의 판단`에 반영한다.
- 저녁 약속은 900×400 펜 수채화 한 컷과 본문, `같이 먹는다` −28,000원과 `집에 간다` 0원 버튼을 보여 준다. 선택 결과 확인을 누르면 20:00 결산으로 이어진다. 새로고침하면 체험의 계좌와 시각을 처음부터 다시 만든다. [생활 이벤트 삽화](src/assets/events/coworkerDinner.webp)
- 타입 검사와 자동 테스트 314개를 통과했다. 모바일 크기 Chrome에서 매수 및 지나가기, 양쪽 저녁 선택, 현금과 결산 반영을 확인했다. 320×480, 320×568, 390×844에서 생활 카드의 그림과 두 버튼이 함께 보인다. 공개 모드 빌드와 일반 테스트판 링크는 기존 로비에서 시작한다. iPhone 실기기 확인은 남아 있다.
- 테스트판 `8d47eff4-d3fb-4e52-88eb-8813ce9b9ad9` (`index-BdahsTyv.js`). 전용 주소의 HTML·JS·CSS와 수채화 파일이 배포 빌드와 일치한다.

## 2026-11-19 속보 방송의 박자

- 일반 속보는 0.9초, 내 종목 속보는 1.5초, 강한 TV 연출은 2.4초다. 화면 접힘과 지지직 뒤 방송 장면을 보여 주고 기사와 수채화로 이어진다.
- TV 효과는 시장 전반에 파장이 큰 공식 발표와 내 보유 종목의 당일 상·하한가에 쓴다. 같은 거래일의 두 번째 강한 속보부터는 1.5초 연출로 보여 준다.
- 타입 검사와 자동 테스트 314개 통과. 모바일 Chrome에서 세기별 시간, 방송에서 기사로 전환, 움직임 줄이기를 확인했다.
- 공개판 `3b0807f2-27f3-4ce2-bf3c-e49fc4f15661` (`index-B-TglO-W.js`), 테스트판 `f9043567-a089-4f15-bbd0-83b98360d141` (`index-D8_CIwuA.js`).

## 2026-11-19 속보 연출 단축

- 일반 속보는 0.9초, 내 종목 소식은 1초, TV 채널 전환은 1.5초다. 방송에서 기사로 넘어가는 전환을 0.95초에 시작한다.
- TV 효과는 시장 전반에 파장이 큰 공식 발표와 내 보유 종목의 당일 상·하한가에 쓴다. 하루 두 번째부터는 1초 연출을 쓴다. 기기의 움직임 줄이기 설정을 따르면 기사가 바로 열린다.
- 타입 검사, 자동 테스트 314개, 모바일 Chrome에서 세기별 시간과 기사 전환, 탭으로 즉시 읽기, 움직임 줄이기를 확인했다.
- 공개판 `41d05268-fb70-4395-8b52-12358dab6f5c` (`index-Br7zsgq7.js`), 테스트판 `1bf645c0-bcdb-4d22-aed9-635e140792e0` (`index-WUp_93Yn.js`).

## 2026-11-19 속보에서 개미증권 열기

- 속보는 기사 제목·본문과 수채화 한 컷을 보여 준다. 그림은 파일의 비율대로 끝까지 읽을 수 있고, 작은 화면에서 기사를 스크롤해도 `닫기`와 `관련 종목 보기`는 하단에 남는다.
- 기업 속보는 개미증권의 해당 종목 상세로, 업종 속보는 첫 관련 업종이 선택된 발견 탭으로, 거시 속보는 발견의 전체 목록으로 이어진다. 여러 업종은 발견 필터 앞쪽에서 바꿔 볼 수 있다. 기업 속보에서 연 종목의 당일 체결은 결산의 `오늘의 판단`에 남는다.
- 타입 검사와 Vitest 312개 통과. 속보 브라우저 검사에서 기업 상세와 주문, 장 마감 조회, 다업종 전환, 시장 전체를 확인했다. 320×568·390×844와 320×405 큰 글자 화면에서 그림 비율, 스크롤, 하단 버튼을 확인했다.
- 공개판 `88d2e468-ef24-46f8-9496-53d9649db3aa` (`index-D4nrLpAQ.js`), 테스트판 `21bb9786-f62a-4d09-9e04-388d59fcfae4` (`index-CO7zawhj.js`).

## 2026-11-19 보유·관심 목록과 배속 버튼

- 관심 목록도 보유와 같은 행 배치로 종목을 열고 숫자와 정렬을 바꾼다. 관심은 오늘 등락으로 시작한다. 평가 손익을 선택하면 보유 중인 관심 종목은 보유 탭과 동일한 수량·평가금액·손익을, 미보유 종목은 대시를 표시한다. 미보유는 수익률 정렬의 양 방향에서 맨 뒤에 온다. 표시 방식은 브라우저에 목록별로 기억하며 상세에서 뒤로 가도 선택한 목록과 정렬이 유지된다.
- 배속 버튼에는 오른쪽 삼각형 두 개와 현재 배율을 표시한다. Chrome 320×568·390×844에서 관심 추가·지표 전환·정렬·상세 복귀와 배속 터치를 확인했다. 타입 검사와 자동 테스트 312개 통과.
- 공개판 `4b195e9e-a02a-471d-a765-9d875d5892e3` (`index-CQwItqfu.js`), 테스트판 `f46205ed-7b53-4d38-b8cf-5228ac9499c7` (`index-BAwt9QHo.js`).

## 2026-11-19 빗속 퇴근길 로비

- 로비와 카카오톡 공유 표지에 보관 중인 [퇴근길 A안 원본](docs/art/redesign/commute.png)을 적용했다. 원본의 편의점, 우산과 헤드폰을 쓴 주인공을 살리고 예시 시각과 잔액을 잘라냈다. 로비·공유 표지 제목 아래에 `직장인 주식 인생`을 표시한다. [공개 로비](https://stuck-again-today.dhplay.workers.dev/?v=rain-a) · [공유 표지](https://stuck-again-today.dhplay.workers.dev/og-rain.png)
- Chrome 320×568·390×844에서 제목, 인물과 버튼 배치를 확인했고 공개·테스트 주소에서 로비 이미지, HTML·JS·CSS와 1200×630 공유 이미지가 배포 파일과 일치했다. 카카오톡 대화방 실기기 표시는 미확인.
- 공개판 `90381f6d-9d91-407a-bc31-0bc4605b202b`, 테스트판 `52d7a572-a9fc-4646-836d-b4167c1dad65`.

## 2026-11-19 로비와 게임 조작

- 일반 주소에서 전철 창가의 주인공이 보이는 로비가 열린다. 처음이면 게임 시작 → 이름 입력 → 오프닝, 저장이 있으면 이름·마지막 게임 날짜와 이어하기가 표시된다. 설정의 게임 탭에서 로비로 돌아올 수 있다.
- 첫 조작 안내는 `ⓘ 도움말`, 배속은 속도계 아이콘과 `x1 / x2 / x4`로 표시한다. 오프닝은 계속 버튼, 키보드와 화면 터치를 지원한다. 자산 띠에 개미증권 진입점을 표시했고 보유 목록에 정렬 방향을 적었다. 설정의 계정 탭과 결산·일기의 카드 미리보기 및 실제 공유·이미지 저장 동작을 구별했다.
- [공유 표지](public/og-lobby.png)는 로비와 같은 장면의 1200×630 이미지다. 파비콘과 홈 화면 아이콘은 하락 차트가 뜬 휴대폰과 서류 가방으로 맞췄다.
- 공개판 `cfefaab9-8038-44a4-a853-9c93a25b49f2` (`index-S2VXiC5C.js`), 테스트판 `28d10132-7ef2-435b-95c6-64a5706f7e07` (`index-CMjRdC2s.js`). 양쪽에서 시작·배속·로비 복귀·새로고침·이어하기를 확인했다. HTML, JS, CSS, 로비·공유 이미지와 설치 아이콘이 배포 빌드와 바이트 단위로 일치했다.
- Chrome 320×568·390×844, 타입 검사·자동 테스트 312개 통과. 오프닝 다섯 컷, 첫 매수·결산·잠자기와 테스트 배속 회귀도 통과했다. 카카오톡 대화방에서의 실제 링크 카드와 iPhone 실기기는 미검수다.

## 2026-11-19 첫날 안내와 하루 흐름

- 첫 매수 후 배속 설명을 남겨 두고 저녁 결산과 수첩을 닫으면, 잠자기 버튼이 보이는데도 배속을 안내했다. 이제 바로 잠자기를 가리킨다. 종목 상세의 매수 후 안내는 실제 보유 수량을 확인한다. [수정 전](docs/screens/2026-11-19-first-day/before.png) · [수정 후](docs/screens/2026-11-19-first-day/after.png)
- 첫날 안내의 건너뛰기와 가입 복구 코드의 복사 버튼에 화면 배율을 고려한 44px 터치 영역을 적용했다.
- Chrome 모바일 화면 390×844와 320×568에서 새 이름 입력 → 오프닝 → 출근 → 발견 → 한빛반도체 1주 매수 → 결산·수첩 → 잠자기 → 다음 거래일(1월 5일)과 재접속 요약을 확인했다. 대기 시간은 브라우저의 시계를 앞당겼다. 첫날 일반 플레이에 뜨지 않은 속보와 생활 선택은 테스트판에서 별도로 재현했다.
- 두 크기에서 보유·미보유 속보, 축의금 선택 후 지출, 빈 보유 목록의 발견 이동, 월급날, 이사 선택과 결과, 복귀 요약, 친구 알림과 신용 주문을 점검했다. 타입 검사와 자동 테스트 312개 통과. iPhone Safari·카카오톡 인앱 브라우저 실기기 검수는 남아 있다.
- 공개판 `7ed47fd6-e47c-4d45-a91f-311cd1adfadb` (`index-zAiE7oGx.js`), 테스트판 `5d42a41e-78e6-4c47-a8ec-3a2986a05096` (`index-BMc2ur7k.js`). [공개 게임](https://stuck-again-today.dhplay.workers.dev/) · [테스트 도구](https://stuck-again-today-test.dhplay.workers.dev/?tools=1)

## 2026-11-19 개미증권 가독성

- 내 주식은 총 자산·오늘 손익·주문 가능 금액 뒤에 보유 종목을 바로 보여 준다. `계좌 상세`에서 주식 평가 금액과 보유 현금을 펼친다. 음수 현금은 실제 잔액에 남고 주문 가능 금액은 0원이다. 신용과 담보 위험은 바로 표시한다.
- 종목 행 전체가 상세를 연다. 보유 목록 위에서 평가 손익과 오늘 등락을 바꾸며, 선택은 브라우저에 남는다. 현재 보는 수치에 맞춰 정렬한다. 발견은 이름·초성 검색과 업종 필터, 뉴스는 제목과 종목·등락·발표 단계 순서로 정리했다.
- 종목 상세는 현재가·기간 차트·내 보유와 최근 소식을 순서대로 보여 준다. 매수·매도는 하단에 고정한다. 주문과 상환 화면을 같은 구성으로 정리했고, 320×568에서도 주문 숫자판 전체와 실행 버튼에 손이 닿는다. 신용 안내나 상단 알림이 닫혀도 숫자판 자리는 유지한다.
- 기존 도트 배경과 남색 공통 UI에 토스증권 공개 자료에서 확인한 종목별 가격·등락 정렬, 제목 중심 뉴스, 주문 시점의 선택 구분을 적용했다. [2023 공개 발표](https://static.toss.im/assets/homepage/slash23/pt-session/slash23-2-2-1-cdg.pdf) · [토스피드 공개 화면과 인터뷰](https://toss.im/tossfeed/article/outsight-for-retail-investor)
- 타입 검사와 자동 테스트 312개를 통과했다. Chrome 모바일 320×568·390×660·390×844에서 펼치기·종목 전환·검색·뉴스·1주 매수와 매도를 확인했다. 신용 안내 전후 위치, 상환·반대매매, 속보에서 바로 주문, 보유·관심 각 30개와 음수 잔액도 검수했다. iPhone 실기기 확인은 남아 있다.
- 공개판 `ddcef9da-3d4c-4d58-8b32-93bc871f3a8f` / `index-CrGwc9f8.js`, 테스트판 `e8ad005d-b4ca-498f-92a3-b83202e6564f` / `index-at8EU1go.js`에 배포했다. 두 주소의 HTML·JS·CSS가 빌드와 일치한다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/?v=20261119-broker) · [내 주식 예시](https://stuck-again-today.dhplay.workers.dev/?v=20261119-broker#1410-d2-hold-open-nobody-still) · [테스트 도구](https://stuck-again-today-test.dhplay.workers.dev/?tools=1)

## 2026-11-19 A안 도트 콘솔 공통 UI

- 수첩·개미증권·속보·설정·친구와 생활 카드·갈림길·결산·복귀 화면에 공통 남색 패널, 제목 줄, 닫기·뒤로 아이콘, 선택 탭과 버튼을 적용했다. 글자는 Pretendard를 사용한다. 1인칭 도트 장면과 수채화 이벤트 컷은 기존 에셋을 사용한다. [공통 부품 규칙](docs/pixel/UI_RULES.md)
- 기본 도움말은 ⓘ와 본문을 함께 표시하고 오른쪽 닫기 아이콘으로 닫는다. 신용 위험 안내에는 경고 아이콘을 쓴다. 가계부 월간 수입 및 실제 수입 내역은 빨강 `+`, 지출과 실제 지출 내역은 파랑 `−`다. 월간 요약 버튼에서 해당 내역을 바로 펼친다. 개미증권은 하단 탭과 손잡이로 조작한다.
- 312개 자동 테스트와 타입 검사를 통과했다. 모바일 크기 Chrome에서 도움말, 가계부 요약·상세, 개미증권과 주문, 설정·친구, 도감, 첫날 매수·결산 및 테스트 도구를 확인했다. 320×568 속보는 보유 세 버튼과 미보유 두 버튼이 본문과 함께 스크롤 없이 보인다. 1080×1350 결산 PNG 저장을 확인했다. iPhone 실기기 검수는 남아 있다.
- 공개판 `4fc8e21a-7d81-4aed-8f13-555c4dd7344b` / `index-BQFhCaR0.js`, 테스트판 `7eb4f1c0-4af0-4470-bc59-33f1ac657e39` / `index-OhzL7z8Q.js`에 배포했다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/?v=20261119-console) · [가계부 예시](https://stuck-again-today.dhplay.workers.dev/?v=20261119-console#2135-d18-note-home-nobody-still) · [속보 예시](https://stuck-again-today.dhplay.workers.dev/?v=20261119-console#1410-official-own-still) · [별도 테스트판](https://stuck-again-today-test.dhplay.workers.dev/?tools=1)

## 2026-11-19 설정의 기록 탭 정리

- 설정에서 ‘처음부터 다시’ 버튼, 확인 창과 실행 기능을 제거했다. 기록 탭에는 계정 정보와 로그아웃만 있다. 기획서·로드맵·화면 규칙·인수인계·정적 시안을 함께 정리했다.
- 과거 저장의 장부와 손익 복원, 기기 간 저장 비교의 호환 처리를 보존했다. 자동 테스트 312개와 타입 검사를 통과했다. 모바일 크기 Chrome에서 기록 탭, 로그아웃 확인·취소, 이전 미리보기 주소를 검수했다.
- 공개판 `66202aa0-9bc7-4af8-a99d-f7f19de5ca5f` / `index-BcPYTd1s.js`, 테스트판 `efd20eee-59d6-4925-b5dd-b76ab983b2a6` / `index-BSrC4ZGC.js`에 배포했다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/?v=20261119-record) · [별도 테스트판](https://stuck-again-today-test.dhplay.workers.dev/?tools=1)

## 2026-11-19 모바일 정보 배치와 테스트 도구

- 기존 공개판과 테스트판에 배포했다. 공개판은 `c07186b3-3478-47ca-b2f5-1b2b41e8913d` / `index-DFEiKBAF.js`, 테스트판은 `7da03f7a-0359-4954-84b7-f657987b640d` / `index-C3mY58vi.js`다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/?v=20261119-mobile-ui) · [테스트 도구](https://stuck-again-today-test.dhplay.workers.dev/?tools=1) · [속보 예시](https://stuck-again-today.dhplay.workers.dev/?v=20261119-mobile-ui#1410-official-own-still)
- 배속은 `1배 → 2배 → 4배 → 1배`로 순환한다. 수첩·친구·설정을 열고 닫을 때 같은 자리에 남고, 창이 열려 있는 동안 가려진 조작은 받지 않는다. 빠른 배속과 다음 소식까지 감기는 별도 테스트판으로 옮겼다. 두 판의 계정과 저장을 분리하며, 테스트판에서 여러 보도 단계와 생활 이벤트를 체험할 수 있다. 정식 출시 전 제거 지시가 올 때까지 설정의 테스트 입구를 유지한다.
- 가계부는 현재 현금과 월간 수입·지출 요약을 먼저 보여 준다. 일기는 날짜·손익·공유와 그날의 한 줄을 묶었다. 개미증권은 총 자산·오늘 손익·주문 가능 금액을 먼저 배치했다. 종목 상세에서 차트와 정보를 읽을 때 매수·매도는 아래에 남는다. 속보·생활·갈림길은 제목·본문과 선택을 우선 배치해 일반 모바일 세로 화면 한 장에 맞추고, 큰 글 설정에서는 창 안을 스크롤해 읽을 수 있다.
- 타입 검사와 자동 테스트 314개를 통과했다. 두 배포 주소의 HTML·JS·CSS가 빌드와 일치한다. 공개판에서 배속 위치·순환과 별도 테스트판 링크를, 테스트판에서 강제 감기·속보·생활 카드와 첫날 매수·결산을 확인했다. 모바일 크기 Chrome에서 가계부 펼치기·일기 공유·1주 매수와 매도를 확인했고, 일반 글자에서 사건 팝업은 320×480부터 한 화면에 들어왔다. iPhone 실기기 검수는 남아 있다.
- 프로젝트 지침에 사용자 피드백의 목표와 실제 원인을 확인하고, 더 나은 대안이나 부작용이 있으면 플레이어 영향과 함께 설명하도록 기록했다. [협업 지침](AGENTS.md)

## 2026-11-19 장면 속 휴대폰 C안

- 기존 공개 Cloudflare Worker에 배포했다. 배포 버전은 `453df754-5b7a-4bfa-a30f-baae15bcddfa`, 브라우저 번들은 `index-TfKLVyb_.js`다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/?v=20261119-scene-props) · [월급날 오프닝](https://stuck-again-today.dhplay.workers.dev/?v=20261119-scene-props#start-cut2-still) · [크게 물린 날](https://stuck-again-today.dhplay.workers.dev/?v=20261119-scene-props#start-cut4)
- 일상 화면에서 손·팔과 휴대폰을 걷어 내고 배경을 1인칭으로 보여 준다. 기상은 침대 시점과 알람을 쓴다. 오프닝의 회사 컷은 책상 앞을 바라보는 시점이다. 평소 개미증권은 하단 `총 자산`을 눌러 연다.
- 월급날에는 책상 위 폰에 알림과 잔액을 표시한다. 차 안에서 월급날을 맞으면 운전 장면이 나온다. 크게 물린 날은 계좌 손실을 3.2초간 보여 준 뒤 방으로 돌아간다. 실제 플레이에서는 열린 안내나 주문 화면을 닫은 뒤 손실 화면 표시 시간을 잰다.
- 타입 검사, 자동 테스트 314개, 도트 장면 153개와 이벤트 삽화 85개 렌더 검사를 통과했다. 공개판 모바일 Chrome 390×660·390×844에서 월급날, 오프닝과 실제 플레이의 큰 손실, 기상·지하철·운전, `총 자산`을 통한 개미증권 진입을 확인했다. 1080×1350 결산 PNG도 저장했다. 첫날 매수와 주문 화면은 로컬에서 확인했다. iPhone 실기기와 기상 알람 청취는 검수 항목으로 남아 있다.

## 2026-11-19 폰을 쥔 손과 배속 배치

- 기존 공개 Cloudflare Worker에 배포했다. 배포 버전은 `7d1f2c32-b1ea-4368-b031-cd5c010897af`, 브라우저 번들은 `index-BHjxGOCP.js`다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/?v=20261119-grip-speed) · [월급날 오프닝](https://stuck-again-today.dhplay.workers.dev/?v=20261119-grip-speed#start-cut2-still) · [배속 조작](https://stuck-again-today.dhplay.workers.dev/?v=20261119-grip-speed#0930-d2-nobody-still)
- 한 손으로 폰을 드는 공용 장면과 기상·크게 물린 날에서 반대편에 따로 보이던 손 조각을 제거했다. 월급날 폰 폭은 96도트에서 88도트로 줄였다. 손바닥과 손목을 소맷단에 이어 주고, 잔액과 알림이 읽히도록 손과 글자의 자리를 맞췄다. 실제 월급날 장면에서는 폰을 누르면 개미증권이 열린다.
- 시계 아래에는 현재 배속과 다음 소식 감기만 표시한다. 배속을 눌러 1·2·4배를 펼치고, 선택·바깥 탭·Escape로 접는다. 390px 화면에서 평소 가로폭은 290px에서 112px로 줄었다. 320px 화면에서도 각 터치 영역은 최소 44px이다. 처음 안내와 첫날 말풍선은 새 배속 동작을 설명하고, 별도 감기 안내는 감기 버튼이 보일 때 띄운다.
- 타입 검사와 자동 테스트 314개, 도트 장면 153개와 이벤트 삽화 85개 렌더 검사를 통과했다. 공개판 320·390·430px 모바일 Chrome에서 배속 펼치기·선택, 월급날 컷의 알림·잔액과 실제 플레이 중 폰 열기를 확인했다. 로컬에서는 기상·화장실·지하철의 손과 감기 시작·중지도 확인했다.

## 2026-11-18 손·아이콘과 처음 안내 개선

- 기존 공개 Cloudflare Worker에 배포했다. 배포 버전은 `9d56d7da-4fc4-4c5e-9809-6551bd19a81f`, 브라우저 번들은 `index-CE3TcEyh.js`다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/?v=20261118-calm-ui) · [처음 안내와 상단 아이콘](https://stuck-again-today.dhplay.workers.dev/?v=20261118-calm-ui#0930-d2-nobody-still) · [월급날 오프닝](https://stuck-again-today.dhplay.workers.dev/?v=20261118-calm-ui#start-cut2-still)
- 폰을 쥐는 공용 손에서 손끝이 길게 드러나는 면과 엄지 길이를 줄였다. 기상·화장실·운전·책상에서 손목과 물건의 접촉을 다듬었다. 월급날은 폰을 쥔 손 하나로 정리하고, 크게 물린 날은 오른손이 아래에서 폰을 받친다. 수첩·친구·설정, 증권 탭, 배속·감기 아이콘은 원화 도트 밀도를 높였다.
- 처음 안내의 7초 자동 닫힘과 첫날 설명의 8초 자동 진행을 없앴다. 각각 `닫기`와 `다음`으로 조작한다. 폰 목록의 안내는 별도 자리에 두어 `발견으로` 단추가 보인다. 신용 안내를 띄우고 닫을 때 주문 숫자판과 매수 단추 자리를 유지했다.
- 타입 검사와 자동 테스트 314개, 도트 장면 153개와 이벤트 삽화 85개 렌더 검사를 통과했다. 로컬 Chrome에서 첫 시작부터 매수·결산·취침까지 확인했다. 공개판 390×660에서 안내를 9초 넘게 읽은 뒤 `다음`·`건너뛰기`·`닫기`와 `발견으로`를 직접 눌렀다. 320×667에서도 안내와 주문 위치를 확인했다.

## 2026-11-18 플레이와 오프닝 1인칭 전환

- 기존 공개 Cloudflare Worker에 배포했다. 배포 버전은 `e7a7be46-1a34-465b-affc-aff74276009c`, 브라우저 번들은 `index-CqLFlvJP.js`다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/?v=20261118-first-person) · [회사 책상](https://stuck-again-today.dhplay.workers.dev/?v=20261118-first-person#0930-d2-nobody-still) · [원룸 책상](https://stuck-again-today.dhplay.workers.dev/?v=20261118-first-person#1949-d1-nobody-still) · [투룸 책상](https://stuck-again-today.dhplay.workers.dev/?v=20261118-first-person#1949-d1-moved-nobody-still)
- 플레이와 오프닝 5컷은 플레이어의 눈높이를 따른다. 지하철·골목은 기존 배경을 사용하고, 기상·운전처럼 동작을 전달하는 장면에는 손과 폰을 쓴다. 결산과 공유 카드는 손익 차트가 찍힌 영수증으로 하루를 보여 준다. 이벤트 삽화는 사건을 보여 주는 수채화 한 컷이다.
- [회사](src/assets/redesign/scenes/dayOffice.png), [원룸](src/assets/redesign/scenes/homeNight.png), [투룸](src/assets/redesign/scenes/homeNightTwo.png)은 390×844 도트 원화다. 기존 공간을 참고해 앉은 눈높이로 그렸다. 회사는 낮 창과 책상 위 모니터, 원룸은 침대와 냉장고가 가까운 밤 책상, 투룸은 오른쪽의 별도 방 입구를 단서로 삼았다. 창 안의 비·눈은 게임에서 그린다.
- 타입 검사, 자동 테스트 314개, 도트 장면 153개(두 프레임씩)와 이벤트 삽화 85개 검사를 통과했다. 로컬 Chrome 390×660과 430×750에서 오프닝 5컷, 화면 가로폭과 터치 조작을 확인했다. 공개판에서는 회사·원룸·투룸과 오프닝 첫 컷과 마지막 컷, 기상·운전, 1080×1350 공유 PNG 저장을 확인했다. 회사 그림 요청이 실패하면 단색 배경을 표시하고 다음 정상 장면으로 넘어간다.
- 짧은 세로 화면에서는 운전 장면의 그림 속 휴대폰이 시계·배속 표시와 겹친다. iPhone 실기기에서 확인할 항목으로 남겼다.

## 2026-11-18 회사 장면과 세로 모바일 화면

- 기존 공개 Cloudflare Worker에 배포했다. 배포 버전은 `656015fa-f30c-49e1-9839-f039173afbb8`, 브라우저 번들은 `index-3Sn2-_fK.js`다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/?v=20261118-fullwidth) · [09:30 회사 장면](https://stuck-again-today.dhplay.workers.dev/?v=20261118-fullwidth#0930-d2-nobody-still)
- 회사 책상의 주인공 높이를 약 36% 늘리고 좌판 중심으로 옮겼다. 낮은 등받이와 좌판이 허리를 가려 어깨와 등이 보인다. 오전·한낮·저녁 회사 장면에 적용했다. 인물 이미지가 로드되지 않으면 기존 도트 장면을 표시한다.
- 세로 모바일 화면은 게임 영역이 실제 가로폭을 모두 쓴다. 짧은 브라우저 창에서는 배경에 있는 인물과 의자를 살리도록 위쪽 일부를 잘라낸다. 조작부·주문 화면·뉴스·수첩 높이는 가용 공간에 맞춘다.
- Chrome 모바일 320×667, 390×660, 390×844, 430×750에서 가로폭과 주요 버튼을 확인했다. 390×660에서 첫날 따라 하기부터 매수·결산·취침까지 통과했고, 주문 중 알림이 사라지는 전후에도 숫자판과 주문 버튼 위치가 같았다. 타입 검사와 자동 테스트 314개를 통과했다.

## 2026-11-18 모바일 플레이 개선

- 기존 공개 Cloudflare Worker에 배포했다. 배포 버전은 `a0b6a7bc-6fb4-4d96-b865-7641c98387d5`, 브라우저 번들은 `index-DO-r5kl2.js`다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/?v=20261118-mobile) · [복귀 요약 바로 보기](https://stuck-again-today.dhplay.workers.dev/?v=20261118-mobile#0930-d4-back-nobody-still)
- 주문 창 위에 알림과 처음 안내 자리를 확보했다. 알림 생성·만료와 신용 안내가 겹쳐도 숫자판과 매수·매도 버튼은 같은 자리에 있다. 주문 정보만 세로로 스크롤할 수 있다.
- 복귀와 주말에는 요약이 먼저 열린다. 보유·관심 종목에 진행 중인 이야기가 있으면 이미 나온 소식을 한 건 보여 준다. 지난 소식 그림은 선택해서 한 장씩 넘긴다.
- 320×667에서 숫자판·배속·상단 메뉴 터치 영역을 약 44px로 키웠다. 세로 모바일의 양옆에는 장면 가장자리 색을 흐리게 이어 붙인다.
- 시작 화면에 쓰이는 배경과 주인공 그림을 먼저 받고, 본문 글꼴은 42KB짜리 시작용 묶음을 사용한다. 390×844 Chrome, 캐시 없음, 1.6Mbps와 150ms 조건에서 첫 장면은 13.46초에서 3.95초, 본문 글꼴은 19.81초에서 4.25초에 표시됐다. 조작부는 3.36초에서 3.85초에 표시됐다. 시작 배경의 화면 표시 픽셀 82,290개가 이전 빌드와 일치했다.
- 자동 테스트 314개와 도트 장면 153개·이벤트 컷 85개 검사를 통과했다. 로컬 브라우저에서 현금·신용 매수, 매도, 반대매매, 이미지 로드 실패 시 대체 그림, 결산 카드 PNG 생성을 확인했다. 공개 주소에서는 알림 만료 전후 주문 버튼 좌표와 복귀 요약에서 그림을 열고 돌아오는 동작을 확인했다. 공개판 첫 장면은 같은 연결 제한에서 약 4.9초에 표시됐다.

## 2026-11-18 공개판 후속 검수

- 기존 공개 Cloudflare Worker에 수정판을 배포했다. 배포 버전은 `0f12e85d-b808-43d2-adce-74a8adb5a0e1`, 브라우저 번들은 `index-C1g0iDT7.js`다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/?v=20261118-audit) · [19:49 집 장면](https://stuck-again-today.dhplay.workers.dev/?v=20261118-audit#1949-d1-nobody-still)
- 원룸·투룸·사무실에서 의자 앞쪽을 주인공 위에 그려 앉은 자세가 자연스럽게 가려진다. 차량 3종에서 휴대폰 거치대가 대시보드에 닿는다. 주인공 그림을 받을 수 없으면 기존 도트 장면을 표시한다.
- 알림 띠를 시계·배속·수첩·친구·설정 아래에 배치했다. 폰이 열려 있으면 알림 아래에 폰을 배치하고 주문 칸을 스크롤할 수 있게 했다. 모바일 Chrome 390×844와 430×750에서 알림을 보면서 수첩·설정·친구 대화·배속을 조작하고, 주문 수량 입력과 매수까지 확인했다.
- 화면 배율을 실제 게임 영역의 폭과 높이로 계산해 320×667에서 상하 잘림을 수정했다. 화면 비율을 유지하므로 430×750에서는 한쪽에 약 42px의 여백이 생긴다. 390×844와 가로로 회전한 화면도 전체 게임 영역이 들어오는 것을 확인했다.
- 새 그림을 쓰는 도트 장면 153개를 두 시점에 렌더링하고 이벤트 삽화 85개를 모두 불러왔다. 공개판 모바일 Chrome에서 원룸·투룸·회사·차량·이벤트 창을 확인했다. 캐릭터 이미지 요청을 차단해 기존 도트 장면이 표시되는 것도 확인했다.
- 게임 테스트 313개, 서버 테스트 24개, 로컬 Worker/D1 연동 검사 124개를 통과했다.
- 로컬 브라우저로 주요 화면 21개와 오프닝·첫날 따라 하기·매매·속보·신용 및 반대매매·감기·결산·취침을 확인했다. 결산 카드가 뜰 때까지 기다린 뒤 1080×1350 PNG를 실제로 저장했다.
- 예전 브라우저 검사에는 도감 총 108개, 11월 25일 월급날 등의 고정값과 결산 고정 대기 시간이 남아 있다. 현재 도감 0/111과 결산 PNG 저장은 직접 확인했다.

## 2026-11-18 공개판

- 기존 공개 Cloudflare Worker `stuck-again-today`에 새 디자인을 배포했다. 배포 버전은 `a8946317-59b3-4d36-9e0e-3486f7d64e66`, 브라우저 번들은 `index-lckqhoKe.js`다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/)
- 공개판은 `wrangler.public.jsonc`로 `dist/public`을 배포한다. Vite의 `public` 모드와 기존 공개 API를 사용했다. [공개 API](https://stuck-again-today-api.dhplay.workers.dev/api)
- A안의 새 도트 배경 21장과 주인공 스프라이트 5장을 연결했다. 펜 수채화 이벤트 삽화 85종을 사건 창·도감·결산 공유 카드에서 같은 파일로 불러온다. [디자인 기준과 에셋 위치](handoff/design.md#확정된-것)
- 본문·금액·버튼에 Pretendard를 적용하고 주요 버튼과 매수·매도·비활성 상태를 정리했다. 폰을 쥔 손과 운전대 위 손을 새 배경에 맞췄다. 앱 아이콘과 링크 미리보기도 갱신했다.
- 타입 검사와 테스트 313개, 공개 빌드를 통과했다. 배포 URL에서 받은 JS·실적 쇼크 컷·글꼴이 공개 빌드 파일과 일치하고 공개 API에 정상 응답이 오는 것을 확인했다. [실적 쇼크 바로 보기](https://stuck-again-today.dhplay.workers.dev/?v=20261118-redesign#1410-d40-art.earnings.miss-still)

## 다음 확인

- iPhone 브라우저와 카카오톡에서 가로폭, 첫 화면, 주문 중 터치 조작, 뉴스 사건 창, 결산 공유를 확인한다.

작업 역할과 검수 도구는 [메인 인수인계](handoff/main.md)를 참고한다. 새 Codex 채팅은 [프로젝트 지침](AGENTS.md)과 [역할 설정](.codex/agents/)을 사용한다.
