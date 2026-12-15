# 공통 화면 재사용 검사와 비교 시안

2026년 12월 15일 · 기준 162bdcc · [9개 비교 대상과 전체 경로](ui-parity-audit.md) · [공통 기준](../../docs/pixel/UI_RULES.md#같은-행동에는-같은-컴포넌트)

## 확정 범위

공통 부품을 가져온 뒤 화면마다 내부 디자인이나 입력 처리를 다시 만드는 경우를 재발 방지 대상에 포함했다. 이번 변경은 지침·검사·검수 자료에 한정한다. 게임 소스, 저장 형식, 계정 처리와 공개판은 그대로다. 아래 시안은 승인 전 비교용이다.

- [정책 검사](../../scripts/policy/ui-scan.mjs)는 중첩된 탭 상태, 필터의 가상 요소와 공통 CSS 파일에 섞인 화면별 스타일을 확인한다. [변경 비교](../../scripts/policy/ui.mjs)는 JSX의 공통 부품에 새로운 클래스가 연결되면 기존 CSS도 대조한다. 새로 발생한 위반을 검사하며 과거 차이를 일괄 허용하는 예외는 추가하지 않았다.
- 상점 필터의 네 칸 배치와 공통 선택 상태 정의는 허용한다. 상점에만 별도 테두리나 글자 굵기를 적용하면 실패한다. [회귀 검사](../../tests/policy-ui.test.mjs)에서 통과·실패를 함께 확인한다.
- 동적으로 만든 클래스와 재수출, 실제 입력 의미, 현재 적용되는 스타일 전부를 정적 검사로 판정할 수는 없다. [지침](../../AGENTS.md#화면과-문구를-바꿀-때), [검수 기록](../ui-evidence/README.md), [PR 양식](../../.github/pull_request_template.md)에 경로별 조작·초점·오류와 스타일 출처 비교를 명시했다.

## 현재와 추천안

공개 2.0 소스에서 격리한 화면으로 비교했다. 원본은 390×844다. 계정은 모의 응답을 사용했고 실제 제출은 하지 않았다. 업무 중 종목의 시세와 생활 카드의 선택 조건을 동일하게 맞췄다.

| 비교할 동작 | 현재 | 추천안 |
|---|---|---|
| 동기 저녁 · 소요 시간은 해당 선택에만 | ![저녁 현재](ui-parity-audit/dinner.png) | ![저녁 제안](ui-reuse-guard/dinner.png) |
| 소개팅 · 두 선택을 같은 강도로 표시 | ![소개팅 현재](ui-parity-audit/story.png) | ![소개팅 제안](ui-reuse-guard/story.png) |
| 뉴스 · 제목과 열기 표시, 아래 분류와 시각 | ![뉴스 현재](ui-reuse-guard/news-before.png) | ![뉴스 제안](ui-reuse-guard/news.png) |
| 종목 상세 · 같은 기사 행 | ![최근 소식 현재](ui-reuse-guard/recent-before.png) | ![최근 소식 제안](ui-reuse-guard/recent.png) |
| 가입 · 원문 보존과 짧은 공백 오류 | ![가입 현재](ui-parity-audit/signup.png) | ![가입 제안](ui-reuse-guard/signup.png) |
| 로그인 · 같은 입력 처리 | ![로그인 현재](ui-parity-audit/login.png) | ![로그인 제안](ui-reuse-guard/login.png) |
| 새 비밀번호 · 같은 입력과 뒤로 아이콘 | ![복구 현재](ui-parity-audit/reset.png) | ![복구 제안](ui-reuse-guard/reset.png) |
| 메뉴 · 내 모습과 같은 탭 선택 표시 | ![메뉴 현재](ui-reuse-guard/menu-before.png) | ![메뉴 제안](ui-reuse-guard/menu.png) |
| 상점 · 네 칸 필터와 빈 상태 | ![상점 현재](ui-reuse-guard/empty-before.png) | ![상점 제안](ui-reuse-guard/empty.png) |

## 유지할 모습

- [보유](ui-reuse-guard/mine.png)와 [발견](ui-reuse-guard/discover.png)은 하나의 종목 행으로 렌더해도 각 경로의 현행과 PNG가 일치했다. 평가손익과 오늘 등락은 각각 유지한다.
- [일상](ui-reuse-guard/menu.png)·[부업](ui-parity-audit/drive.png)·나이 전환의 왼쪽 위 시계는 모양 유지가 제안이다. 표시 틀 추출은 승인 후 구현할 부분이다. 시각 출처와 경과 시간 계산은 각 흐름에 둔다.

## 검수와 다음 작업

정책 검사 24건, 게임 테스트 840건, 타입 검사와 UI 기준 검사 통과. 제품 화면 변경 파일은 0개다. 비교용 격리 렌더는 시안 검수에만 사용한다. 실제 적용 시 뉴스 필터·읽음·복귀, 생활 선택의 시간·지출과 후속 기록, 입력 오류와 기기 키보드, 저장·재개를 다시 확인한다. 일정·복귀 요약까지 기사 행을 연결하거나 경마장 뒤로 버튼을 바꾸는 제품 작업은 아직 하지 않았다.

## 독립 검수

독립 검수자는 선택된 탭, 공통 파일 안의 화면별 규칙과 필터 가상 요소를 검사하고 네 칸 배치가 허용됨을 확인했다. 호버 중 `transform: scale(0)`으로 버튼을 감출 수 있던 누락을 발견해 CSS와 인라인 스타일 회귀에 추가했다. 수정 후 차단되고 래퍼 이동과 기본 버튼 정의는 허용된다.

생활 선택과 아이디는 격리 빌드의 `LifeChoiceActions`와 `IdField`, 주식은 `ArticleRow`와 `StockRow`, 메뉴·상점은 `TabBar`·`TabButton`·`CompactFilterButton`·`EmptyState`로 렌더했다. 320px과 390px에서 입력·생활 선택·종목·기사·상점 자료를 대조했다. 320px 가입 하단은 스크롤해 접근한다. 최근 소식은 제목이 커져 상세에서 해당 기사로 이동했을 때 위쪽 차트 위치가 약간 달라진다. 메뉴와 상점은 같은 35세 저장과 고정 시각으로 비교했다.
