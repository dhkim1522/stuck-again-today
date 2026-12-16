# 화면 공통 컴포넌트 전수 조사

- 기준 커밋 `17ba6aa`. 같은 행동의 진입 경로, 실제 사용 부품과 저장·복귀 시점을 조사한다. 제품의 디자인·문구·게임 규칙은 유지한다.
- 새 게임 → 내 모습 → 시작 때 확정, 내 정보 → 내 모습 → 즉시 착용, 상점 → 보유 항목에 초점 이동을 구분한다. 지원 현황은 조회 전용이며 결정은 생활 이벤트에 남긴다.
- [24개 영역 전수 조사](../../docs/design-system/reuse-audit.md) · [기준 화면](../../docs/pixel/SCREEN_PATTERNS.md) · [행동 목록](../../docs/design-system/actions.json)

## 범위와 동작

- 새 게임·내 정보·상점은 기존 [CharacterWardrobe](../../src/ui/CharacterWardrobe.tsx)와 [useCharacterPortrait](../../src/ui/CharacterPortrait.tsx)를 그대로 쓴다. [새 게임](../../src/ui/CharacterSetup.tsx)과 [내 정보](../../src/ui/ChapterMore.tsx)의 저장 시점, 상점에서 보유한 옷에 초점을 맞추는 동작을 유지했다.
- [ConfirmationDialog](../../src/ui/ConfirmationDialog.tsx) → [ConfirmationPanel](../../src/ui/UiChrome.tsx)로 새로 시작·나가기·퇴사와 구판 로그아웃·친구 삭제·차단을 통합했다. 취소는 원래 위치로 돌아가고, 진행 중에는 중복 입력을 차단하며, 게임 나가기의 저장 실패와 퇴사의 처리 실패는 다시 시도할 수 있다.
- [LifeChoiceDialog](../../src/ui/LifeChoiceDialog.tsx)와 [LifeChoiceActions](../../src/ui/LifeChoiceActions.tsx)가 생활 카드·소개팅과 채용·갈림길의 공통 영역을 맡는다. 선택 전에 닫을 수 있는지와 결과가 확정되는 시점은 원래 호출부에서 결정한다. 지원 현황은 [ArticleRow](../../src/ui/ArticleRow.tsx)의 읽기 전용 경로를 유지한다.
- 주말의 [장소 선택 행](../../src/ui/WeekendPlaceCard.tsx)과 [가입·비밀번호 재설정](../../src/ui/Account.tsx)의 새 비밀번호 필드는 해당 파일 안의 한 부품을 쓴다. 주말 활동의 비용·시간·현금 부족과 경마장 복귀, 비밀번호의 자동 완성·입력 오류·제출 조건을 유지한다.
- [호출 검사](../../tests/ui-design-actions.test.mjs)는 등록된 행동의 실제 JSX 호출 파일을 확인하고 두 개 이상의 외부 화면 파일에서 렌더하는 게임 부품의 누락을 잡는다. 같은 파일 안의 진입점과 다른 이름으로 만든 유사 화면은 독립 검수도 필요하다. 카탈로그의 생활·확인 창은 제품의 컴포넌트를 직접 불러온다.
- 기존 UI의 위험 안내를 옮긴 세 건은 친구 끊기, 차단, 로그아웃에 따른 기록과 메시지 처리 안내다. 문구, CSS, 캡처 승인 목록, 게임 규칙, 서버와 저장 형식은 변경하지 않았다.

## 검수 환경

- 기준 `17ba6aa`의 2.0 빌드 `index-Baspzhch.js`, 1차 후보 `index-D1H_vBAf.js`, 키보드 수정 후 2차 후보 `index-DKtZ2-5Q.js`, 구판 취소 후 초점까지 수정한 3차 후보 `index-PkYLkdSB.js`. 320×568, 390×844의 기본·읽기 125%를 Chrome에서 비교했다. 360×780에서도 주요 화면과 상점 흐름을 검사했다.
- 타입 검사, 단위 테스트 929건, 정책 검사 81건, 디자인 카탈로그의 클릭·Tab·Shift+Tab·Enter·Escape·브라우저 뒤로 가기·비활성·초점 복귀와 저장 상태를 확인했다.
- 최초 `test:ui:full` 실행 때 검수용 Vite가 후보 트리 안에 둔 이전 빌드의 React까지 읽었다. 이전 소스·의존성과 캐시를 분리하고 실패한 일정·뉴스·빈 화면 및 결산·복귀 검사를 각각 두 폭에서 다시 통과했다. 이후 3차 빌드에서 별개로 무작위 생활 카드가 같은 검사의 전제와 충돌하는 문제도 확인했다.
- 환경을 분리한 뒤 기준판과 후보판 27개 상태 × 두 폭 × 두 배율 비교 108건을 다시 통과했다. 1차 후보의 `out/reuse-visual-clean/report.json`에서 104건이 완전 일치했고 나머지 4건은 기존 모서리 채널 반올림 허용 범위였다. 예외 승인과 시각 기준 변경은 없다.
- 구판 기본 빌드에서 로그아웃 취소·실행을 320·390px로 확인했다. 구판 `tests/friends-check.mjs`는 차단·해제·끊기와 가입·복구 코드 표시에 성공했다. 알림에서 대화 열기와 틀린 비밀번호·올바른 비밀번호 로그인 총 세 검사는 실패했다. 별도로 빌드한 기준판에서도 전체 로그가 동일했다. 공개 2.0의 랭킹에서 계정 열기, 가입·재설정·로그인과 초점 복귀는 두 폭 모두 성공했다.

## 비교 자료

동일한 390×844에서 정장 재킷을 선택한 [새 게임](../../docs/screens/game-2.0/ui-reuse/setup-selected.png) · [내 정보](../../docs/screens/game-2.0/ui-reuse/wardrobe-selected.png). 전자는 시작할 때 저장하고 후자는 즉시 저장한 후 닫는다.

같은 검수용 저장·시각·기본 배율로 재생한 Chrome 320×568 캡처다. Git 검사는 기준과 결과에 서로 다른 PNG 원본을 요구한다. 브라우저에서 기준은 기본 압축, 후보는 별도 재생 중 CDP의 `optimizeForSpeed`를 켜고 직접 캡처했다. 각 원본을 그대로 보관하고 압축을 푼 픽셀도 비교했다.

| 경로 | 기준 | 변경 |
|---|---|---|
| 직업 → 퇴사 | [이전](../../docs/screens/game-2.0/ui-reuse/before/resign.png) | [이후](../../docs/screens/game-2.0/ui-reuse/after/resign.png) |
| 생활 → 면접 | [이전](../../docs/screens/game-2.0/ui-reuse/before/interview.png) | [이후](../../docs/screens/game-2.0/ui-reuse/after/interview.png) |
| 주말 → 출근 | [이전](../../docs/screens/game-2.0/ui-reuse/before/weekend-work.png) | [이후](../../docs/screens/game-2.0/ui-reuse/after/weekend-work.png) |
| 계정 → 가입 | [이전](../../docs/screens/game-2.0/ui-reuse/before/320-signup-id.png) | [이후](../../docs/screens/game-2.0/ui-reuse/after/320-signup-id.png) |
| 계정 → 복구 | [이전](../../docs/screens/game-2.0/ui-reuse/before/320-reset-id.png) | [이후](../../docs/screens/game-2.0/ui-reuse/after/320-reset-id.png) |

면접, 주말, 퇴사 세 쌍의 픽셀은 일치했다. 가입·복구는 창 바깥의 배경 모서리 4픽셀에서 채널별 최대 1단계 차이가 났다. 입력칸과 오류 표시는 일치했다.

## 독립 검수

- reuseqa가 첫 후보의 320×568, 390×844 화면과 재생 기록을 확인했다. 옷장 선택·저장 중·실패·상점 진입은 `character-wardrobe.css`와 `wardrobe-options.css`의 같은 부품에서 동작했다. 임시 착장, 즉시 저장, 보유 의상 초점과 실패 복귀를 구분했다.
- 두 폭에서 같은 판으로 29세 첫 출근 → 직업 → 복수 지원 → 면접 보류와 일정 재개 → 이직 → 주말 출근 → 스카우트 → 35세 상점 → 45세 퇴사 취소·확정 → 전업·재취업 → 55세 → 67세 회고를 확인했다. 긴 대기는 검수 시계를 옮겼다. 첫 후보의 소개팅 일반·비용 부족 대체 선택과 엔딩도 통과했다.
- 생활 선택은 `event-layout.css`, `reading-layout.css`의 공통 배치를 사용한다. 면접의 시간, 급여와 거절, 선택 후 복귀를 확인했다. 주말 행은 `weekend-place.css`에서 같은 그림·설명·화살표를 쓴다. 경마장 취소와 다음 거래일 저장, 자금 부족과 처리 중 비활성 상태를 확인했다. 랭킹 → 계정 → 가입·복구의 아이디 오류, 제출 차단, 비밀번호 자동 완성과 복귀를 확인했다.
- 첫 검수에서 구판만 확인 창의 키 처리를 건너뛰는 문제가 발견됐다. 3차 후보는 해당 분기를 제거해 초기 초점, 양방향 Tab 순환과 Escape 취소를 공유한다. 구판의 닫기 연출은 유지했다.
- 2차 후보의 `out/reuse-final-visual/report.json`에서 기준과 비교한 108건 중 실패 0건, 100건 완전 일치, 8건은 지정된 모서리 허용 범위 안이었다. 45세 퇴사 캡처는 1차 후보와 PNG 원본이 같았다. 주말 행의 이름을 실제 역할에 맞게 WeekendPlaceButton으로 변경한 뒤 재빌드한 모든 결과 파일은 2차 후보와 바이트 단위로 일치했다.
- 3차 빌드의 일정·결산 자동 검사에서는 새 판을 만들 때만 [검수용 시드](../../tests/lib/chapter-fixture.mjs)를 사용한다. 검수용 데이터 생성이 끝나면 바로 복원한다. 빈 일정과 결산 초점의 기대값, 이벤트 생성기와 실제 게임의 난수는 그대로다.
- reusekeys가 320·390px에서 로비의 새로 시작, 메뉴의 게임 나가기, 45세 퇴사의 초점 순환과 취소·복귀를 확인했다. `App.tsx`, `ChapterMore.tsx`, `EmploymentPanel.tsx`가 `ConfirmationDialog.tsx`와 `UiChrome.tsx`를 거쳐 같은 `settings.css`, `console-ui.css`의 초점 표시를 사용한다.
- 구판은 닫기 연출 뒤 초점이 문서로 빠져나갔다. 수정한 3차 빌드에서 reusekeys가 로그아웃·친구 차단·끊기의 Tab 양방향 순환, Escape와 그만두기 클릭 뒤 로그아웃 또는 더 보기로의 복귀를 두 폭에서 확인했다. 2.0 새로 시작·나가기도 3차 빌드에서 재확인했다. 개발 검수에서는 기본 움직임과 움직임 줄이기, Enter 재진입과 확정도 통과했다.
- 일정과 결산 검사는 검수용 판을 고정한 뒤 각각 두 번 통과했다. 모바일 실기기와 장기 연출의 청감, 모든 무작위 판은 확인하지 않았다.
- 3차 빌드 비교 기록 `out/reuse-verified-visual/report.json`은 총 108건 중 103건 완전 일치, 5건 허용 범위 내 차이, 실패 0건이다.

- 최종 후보 `index-BJsepbAu.js`에서 모달 클래스는 공통 Panel의 속성으로 관리한다. 생활과 확인 창의 클래스 순서 및 접근성 속성은 유지했다. 기존 main 검사로 재확인했다. 단위 검사 929건, 타입과 디자인 검사를 통과했다. `out/reuse-panel-visual/report.json`에서 108건 중 102건 완전 일치, 6건 허용 범위 내 차이, 실패 0건이었다.
- reusepanelcheck가 최종 후보에서 320·390px 새로 시작·나가기의 초기 초점, Tab 양방향 순환, Escape 취소·복귀와 면접·합격, 45세 퇴사 취소·확정을 재검수했다. 확인 창과 생활 선택 창이 같은 Panel에 모달 표시를 맡기며 화면별 덮어쓰기는 없었다. `out/reuse-panel-review`의 두 폭별 캡처를 확인했다. 이 재검수에서는 장기 스카우트 구간을 생략했다.

## 다음 작업

[추가 디자인 조사](../../docs/design-system/reuse-audit.md#추가로-확인할-디자인-문제)의 좁은 화면 제목 배율과 화면별 CSS 차이는 같은 폭에서 비교한 뒤 별도로 결정한다. 구판의 기존 친구 알림·로그인 검사 세 건은 해당 경로를 변경할 때 기준판과 함께 재현한다.
