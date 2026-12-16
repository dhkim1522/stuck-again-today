# 오늘도 물렸다 · 도트 콘솔 디자인 시스템

2.0 게임의 조작부와 패널에 적용한다. [종이 테마](archive/paper/README.md)는 초기 시안으로 보관한다. 장면과 사건 그림은 [그림 규칙](../pixel/ART_RULES.md), 플레이어에게 보이는 글은 [문구 기준](../../CONTENT_RULES.md)을 따른다.

[24개 화면 영역의 재사용 조사](reuse-audit.md)에서 이미 통합한 행동과 따로 유지한 판단 근거를 확인할 수 있다.

## 같은 행동을 찾는 순서

1. [화면 목록](../pixel/SCREEN_INDEX.md)에서 플레이어가 하려는 행동을 찾는다. [화면별 기준](../pixel/SCREEN_PATTERNS.md)을 열어 앞뒤 조작과 확정 시점을 확인한다.
2. [행동 목록](actions.json)에서 같은 행동의 진입 경로와 허용 차이를 읽는다. 예를 들어 내 모습의 의상 카드는 첫날에도 메뉴에서도 같은 부품이다. 첫날에는 시작할 때 확정하고 이후에는 입는 즉시 저장한다.
3. [공통 부품](../../src/ui/UiChrome.tsx)과 [토큰 표](TOKENS.md)를 확인한다. 시안에도 실제 게임 컴포넌트를 사용한다. 화면에 맞춰 내용·이벤트를 넘기고, 호출부에서 부품 안쪽의 간격·글자·색·터치 크기를 바꾸지 않는다.
4. 동작이 늘어나면 [행동 목록](actions.json)에 부품과 실제 JSX 호출 파일, 확인할 상태, 차이를 허용할 이유를 기록한다. 새 공통 부품은 [레지스트리](../../scripts/policy/ui-registry.mjs), 카탈로그, 검수에도 추가한다. 새 유형이나 공통 모양을 바꾸는 경우 [시안 승인 절차](../pixel/UI_RULES.md#같은-행동에는-같은-컴포넌트)를 먼저 따른다.

두 개 이상의 다른 화면 파일에서 불러와 JSX로 렌더하는 게임 부품은 행동 목록에 등록한다. 기본 조작과 아이콘은 기존 카탈로그와 공통 목록에서 관리한다. 자동 검사는 등록된 부품과 직접 호출 파일의 일치를 확인한다. 한 파일 안에서 분기되는 경로와 다른 이름으로 복제한 화면은 검수자가 실제 행동을 비교한다.

## 제목과 본문의 위계

시안·공통 부품·제품 화면에 [제목과 본문의 들여쓰기](../pixel/UI_RULES.md#제목과-본문의-들여쓰기)를 함께 적용한다. 제목의 첫 글자보다 본문이 살짝 안쪽에 오도록 기존 여백을 고려한다. 소제목과 그에 딸린 설명은 함께 읽히게 배치하고, 다음 묶음이나 행동을 구분할 때는 위아래 여백을 활용한다. 반복되는 들여쓰기로 읽을 폭이 좁아지지 않는지 긴 문장과 여러 항목이 있는 화면에서 비교한다.

## 값의 원본

공통 색과 글자 단계, 패널 움직임은 [style.css](../../src/ui/style.css), 버튼·헤더·선택·초점과 터치 기준은 [console-ui.css](../../src/ui/console-ui.css), 작은 화면의 읽기 보정은 [reading-layout.css](../../src/ui/reading-layout.css)에 있다. 글꼴 파일과 굵기는 [fontSubsets.css](../../src/ui/fontSubsets.css)와 기본 스타일에서 확인한다.

실제 CSS 선언에서 `node scripts/design/tokens.mjs`로 [토큰 표](TOKENS.md)를 만든다. 표를 직접 고치지 않는다. 복수의 규칙이 적용되면 게임에서 실제 계산된 값도 확인한다. 기존 스타일에서 발견한 차이는 자동으로 일괄 교체하지 않는다.

## 부품을 직접 조작하기

`npm run design:catalog`로 로컬 서버를 시작해 [검수 카탈로그](http://127.0.0.1:5173/tests/design/catalog.html)를 연다. 다른 작업에서 기본 포트를 쓰면 `npm run design:catalog -- --port 5178`처럼 빈 포트를 사용한다. 전체 부품을 실제 게임 CSS로 표시한다. 마우스나 터치로 상태를 바꾼 뒤 Tab으로 초점 이동을 확인한다. 사용을 마치면 서버를 종료한다. 이 페이지는 게임 배포에 포함되지 않는다.

| 공통 조작 | 탭 선택과 초점 | 저장 실패 |
|---|---|---|
| <img src="../screens/game-2.0/design-system/catalog-390x844.png" width="195" alt="기본, 강조, 비활성 버튼과 탭"> | <img src="../screens/game-2.0/design-system/catalog-320x568-selection.png" width="160" alt="선택한 탭의 초점과 보유 종목이 없는 패널"> | <img src="../screens/game-2.0/design-system/catalog-320x568-error.png" width="160" alt="저장에 실패한 확인 창"> |

## 검사의 역할

| 검사 | 차단하는 문제 |
|---|---|
| 커밋·푸시와 PR 정책 | 공통 동작 복제, 새 직접 색상·글자 지정, 화면별 내부 스타일 변경, 변경 소스와 맞지 않는 검수 근거 |
| 디자인 시스템 | 제품과 토큰 표 불일치, 공통 부품이나 호출부 누락, 카탈로그에서 확인할 수 없는 조작 |
| 게임 레이아웃 | 작은 화면의 잘림, 터치, 저장·실패 시 복귀, 키보드 초점 문제 |
| 실제 게임 비교 | 같은 경로가 기준판과 다르게 보이는 문제, 같은 행동의 진입점별 표현 차이, 검사 구간에서의 의도치 않은 위치 변화 |

정적 정책은 기존 위반을 기준으로 삼아 새 위반을 막는다. 자동 검사 범위 밖의 경로·긴 문구·그림의 의미와 조작감은 [독립 검수](../../handoff/test.md)에서 확인하고 [검수 근거](../../handoff/ui-evidence/README.md)를 기록한다.

## 브라우저 비교

Chrome이 자동으로 검색되지 않으면 `CHROME`에 실행 파일의 절대 경로를 지정한다. 기준판은 PR의 기준 커밋에서, 후보판은 제출할 코드에서 빌드한다. 서로 다른 폴더를 사용한다. 아래는 깨끗한 작업 브랜치가 최신 main을 포함할 때의 예다.

```sh
npm run policy:start
npm run test:design
npm run build:chapters
npm run test:ui
WARDROBE_SHOP_ONLY=1 WARDROBE_SHOTS=out/design-review/shop node tests/character-wardrobe-coverage.mjs
(
  set -eu
  base=$(git rev-parse origin/main)
  git merge-base --is-ancestor "$base" HEAD
  reference=$(mktemp -d)
  trap 'rm -rf "$reference"' EXIT
  git archive "$base" | tar -x -C "$reference"
  (cd "$reference" && npm ci --ignore-scripts && npm run build:chapters)
  DESIGN_BASE_DIR="$reference/out/chapters" \
    DESIGN_APPROVALS="$reference/docs/design-system/visual-approvals.json" \
    node tests/design/visual.mjs
)
```

[디자인 워크플로](../../.github/workflows/design.yml)는 초안에서 정적 검사를 실행한다. 기준판의 경로 분류가 순수 운영 기록임을 확인한 PR은 화면 재생을 생략한다. 승인 근거와 검수 자료에 영향이 있는 변경은 전체 검사 대상이다. 검토 준비 단계에서는 PR의 기준과 검사 대상 커밋, 병합 뒤에는 직전 main과 병합 커밋을 같은 환경에서 비교한다. [병합·배포 검사](../../scripts/policy/remote.mjs)는 해당 실행과 작업 성공을 확인한다. 실패하면 GitHub Actions의 `design-review` 자료와 로컬의 `out/design-review/`를 확인한다.

### 결과를 읽는 방법

[비교 경로](../../tests/design/visual-routes.mjs)에서 로비와 이름, 두 옷장, 메뉴, 확인 창, 종목 목록·상세·주문, 기사, 결산, 생활 목록과 상세를 재생한다. 320×568과 390×844에서 기본과 읽기 125%를 조합해 27개 상태를 각각 확인한다. 검수용 시각·난수·저장 상태를 고정하고, 화면이 그려지면 같은 Chrome의 두 빌드를 비교한다. 확대는 게임의 읽기 배율에 적용한다.

- `out/design-review/index.html`에서 기준·변경·차이 이미지를 열고 `report.json`에서 조건과 픽셀 수·PNG 해시·실제 스타일 및 조작 실패를 확인한다. 특정 조건을 다시 볼 때만 `DESIGN_CONDITION=320x568-default`처럼 지정한다. 제출 전에는 전체 조건을 실행한다.
- 둥근 모서리에서 동일 빌드끼리도 작은 색 오차가 관찰됐다. 달라진 픽셀이 모두 기준 이미지의 인접 색 경계에 있고, 64픽셀 이하에서 채널 차이가 최대 1이거나 4픽셀 이하에서 최대 2인 경우만 오차로 기록한다. 공통 경로의 스타일과 상태는 따로 비교한다.
- 내 모습의 부위·의상 카드와 두 확인 창은 다른 진입점에서도 내부 표현을 대조한다. 게임의 시트가 닫히는 방향과 멈춘 패널의 위치도 확인한다. 모든 행동의 의미와 확정 결과를 자동 비교하는 것은 아니므로 새 경로마다 확인할 상태를 추가한다.

## 의도한 화면 변경

1. 실패한 조건의 기준·변경·차이를 열고 게임에서 같은 동작을 재현한다. 우연한 시간 차이, 글꼴·이미지 로딩 지연, 렌더링 오류라면 원인을 고치고 다시 검사한다.
2. 디자인 변경은 같은 조건의 비교와 영향받는 모든 경로를 사용자에게 보여 주고 승인받는다. [정적 검사 예외](../../handoff/ui-evidence/README.md)와 이미지 차이 승인은 각각 필요한 범위만 기록한다.
3. 승인을 받은 뒤 별도 선행 PR로 [시각 차이 승인 목록](visual-approvals.json)의 `approvals`에 조건별 `id`, `before`, `after`, `reason`을 기록한다. 비교 결과에서 두 PNG의 SHA-256 값을 가져온다. `reason`에는 이 저장소 GitHub의 이슈·PR 개별 승인 댓글 링크나 `handoff/features/<기능>.md#<섹션>` 경로를 쓴다. 로컬 문서는 실제 섹션의 한 줄에 `사용자 승인 근거`에 이어 승인 날짜·해당 시안·결정 범위를 기록한다. 전체 화면 일괄 허용은 두지 않는다.
4. 기준이 갱신되면 작업 브랜치에 최신 main을 반영한다. 변경 PR은 기준판의 승인만 사용한다. 조건과 두 해시가 전부 맞아야 해당 차이만 허용한다. 적용을 마친 항목은 변경 PR에서 제거한다. 조작·초점·경로 비교 실패는 이미지 승인으로 해제되지 않는다.
