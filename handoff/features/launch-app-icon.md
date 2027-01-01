# 출시 앱 아이콘 비교 시안

2027-01-01에 [로비 원화를 그대로 자른 아이콘](icon-hero-match.md)으로 바꿨다. 아래는 이전 아이콘의 기록이다.

## 첫 비교 시안

- 범위: 사용자 선택 전 비교 시안. 제품 에셋과 코드는 바꾸지 않았다.
- 방향: A는 로비의 비 오는 퇴근길, 우산·주황 외투와 폰. B는 우산 아래 큰 청색 하락 차트. 추천 A: 로비 주인공의 실루엣이 먼저 보여 게임의 정체성을 더 잘 전한다.
- 출처: 프로젝트 `src/assets/lobby/rain.webp`와 `docs/pixel/scene-night-rain.js`를 시각 참고한 코드 수작업 도트. 외부 소스나 이미지 생성 없음. 현행 비교는 `public/favicon-32.png`, `icon-512.png`, `apple-touch-icon.png`, `icon-maskable-512.png`를 사용. 프로젝트 내 자체 시안이며 신규 외부 라이선스 없음.
- 제작: `docs/pixel/launch-icon-preview/render.py`. A·B는 64×64에서 작성하고 A의 인물과 우산을 확대해 재구성, 1024 RGB로 최근접 확대. A의 16px 탭은 별도 16×16 도트. 비교판의 16/32px과 60px은 실제 표시 픽셀 크기. 1024 이미지는 출시 확정 에셋이 아니다.
- 비교: `/Users/dhkim1522/.codex/visualizations/2026/12/10/01a25da4-b767-7b60-9a80-02f870368128/launch-icon-comparison.png`; 개별 `launch-icon-A.png`, `launch-icon-B.png`, `launch-icon-A-favicon-16-preview.png`, `launch-icon-contact.png` 같은 폴더. `uv run docs/pixel/launch-icon-preview/render.py --out <출력 폴더>`로 재현한다. macOS 기본 글꼴 대신 `--font <글꼴 경로>`를 지정할 수 있다. 임시 출력 네 파일을 고정 시안과 바이트 비교해 동일함을 확인했다.
- QA: asset_report `--json --expect-size 1024x1024 --max-colors 48` A/B 통과; 16px도 `--expect-size 16x16 --max-colors 48` 통과. 스킬 contact sheet와 비교판을 직접 열었다. Android 원형과 iOS 둥근 사각은 실제 기기가 아닌 잘림 모사다.
- 다음 행동: 사용자 선택 후 선택안의 최종 크기별 에셋을 만들고 실제 탭·홈 화면에서 검수한다. Android 66/108 안전 영역을 모사한 흰 선에서 A의 우산 가장자리와 발이 벗어난다. maskable 전용으로 구도를 조정하고 실제 기기와 다양한 마스크에서 확인한다. A의 16px 수작업 판을 favicon 산출에 반영한다. 최종 파일 출처와 검사 결과를 다시 기록한다.

- 시안별 출처·규격·검수 상태: [에셋 매니페스트](../../docs/pixel/launch-icon-preview/asset-manifest.json). 세 에셋 모두 미승인 시안이다.

## v2 고해상도 원화 비교 (사용자 재요청)

- 현행 개선안은 폰·하락 차트·가방을 유지하며 입체감을 더했고, A는 로비의 주인공과 우산을 가까이 잡았다. 선택 전 시안이다. [비교판](/Users/dhkim1522/.codex/visualizations/2026/12/10/01a25da4-b767-7b60-9a80-02f870368128/v2/comparison-v2.png)은 16/32 탭과 48/60 홈 화면, 안전 영역을 같은 조건으로 보여 준다. 홈 화면은 기기 캡처가 아닌 마스크 모사다.
- 1254×1254 RGB 대표 원화 두 장과 A 파비콘 전용 원화는 `docs/pixel/launch-icon-preview/originals/`에 보관한다. AI 생성 도구, 참조, 정확한 프롬프트와 검사는 에셋 매니페스트에 남겼다. 외부 이미지 검색 소스 없음. 생성 원화는 다양한 색과 부드러운 경계를 포함해 실제 균일 픽셀 격자라고 단정할 수 없다.
- `uv run docs/pixel/launch-icon-preview/render-v2.py --rain docs/pixel/launch-icon-preview/originals/rain.png --rain-tab docs/pixel/launch-icon-preview/originals/rain-tab.png --improved docs/pixel/launch-icon-preview/originals/improved.png --out <폴더>`로 원화 중심 정사각형을 1024로 축소하고 16/32 및 마스크 비교를 재생성한다. 축소는 Lanczos. 원화와 출력은 시각화 v2 폴더에도 있다. 비교판과 크기별 출력 9개가 재생성 결과와 바이트 단위로 일치했다.
- `asset_report.py --json` 1024·32·16 크기 통과. contact sheet와 비교판을 직접 열었다. 대표 A안의 폰과 개선안의 가방 일부가 Android의 66/108 안전 영역 밖에 있으므로 선택 후 maskable 전용 재구성과 실제 기기 검수가 필요하다. 원형 미리보기는 안전 영역 밖 잘림 가능성까지 보장하지 않는다.
- 다음: 사용자가 시안을 고르면 크기별 아이콘과 maskable 구도를 별도로 다듬고 실제 기기에서 검사한다. 제품 적용 전이다.

- A 탭은 대표 그림과 별도로 생성한 소형 전용 원화 `docs/pixel/launch-icon-preview/originals/rain-tab.png`를 16/32px로 축소해 사용한다. 정확한 프롬프트와 출처는 매니페스트 참고. 두 크기의 asset_report 통과 및 밝고 어두운 탭과 contact sheet를 직접 확인했다. 16px에서는 청색 폰·우산·얼굴이 대비되지만 안경의 세부는 사라진다. 대표 그림과 홈 화면은 변경하지 않았다.

## 승인된 A안 출시 에셋 (2026-12-10)

- 사용자가 A ‘비 오는 퇴근길’을 승인했다. 웹 최종 출력은 `/Users/dhkim1522/.codex/visualizations/2026/12/10/01a25da4-b767-7b60-9a80-02f870368128/final/web/`: favicon-16/32.png 및 16/32/48 멀티 `favicon.ico`는 소형 전용 원화, apple-touch-icon.png 180과 icon-192.png·icon-512.png는 대표 원화, icon-maskable-512.png는 대표 원화 기반의 안전 영역 구성이다. `favicon-48.png`도 보조 출력이다. 제품 파일 연결은 개발 담당이다.
- 네이티브 승인 원화 출력은 `assets/app-icons/`: iOS `ios-app-icon-1024.png` (불투명 RGB), Play `android-play-icon-512.png`, Android 108dp @4× `android-adaptive-foreground-432.png` (투명 RGBA)와 `android-adaptive-background-432.png` (불투명 RGB). 합성 확인용 `android-adaptive-composite-preview-432.png`도 함께 둔다. Android 리소스 연결 및 실기기 테스트는 이후 구현에서 한다.
- 마스크용은 원화를 각각 82% PWA, 76% Android로 줄이고 가장자리를 어두운 블러 배경에 부드럽게 합성했다. 중앙 얼굴과 청색 폰의 시각적 무게를 각각 반지름 40%, 반지름 33/108에 두었다. [W3C manifest](https://www.w3.org/TR/appmanifest/#icon-masks)와 [Android adaptive icon](https://developer.android.com/develop/ui/compose/system/icon_design_adaptive)의 기준을 참고했다. 장식 일부는 안전 영역 밖에 있다.
- 재현: `uv run docs/pixel/launch-icon-preview/export-final.py --out <웹과 비교판 출력 폴더> --native <네이티브 출력 폴더>`. 이미지 생성 출처와 프롬프트는 위 매니페스트의 `v2-rain`, `v2-rain-tab` 이력에 있다.
- asset_report `--json` 크기·전경 알파 검사 통과, ICO 포함 16/32/48 확인. 비교판과 contact sheet를 직접 열어 48/60px 원형 및 안전 원을 확인했다. [비교판](/Users/dhkim1522/.codex/visualizations/2026/12/10/01a25da4-b767-7b60-9a80-02f870368128/final/final-icon-review.png). 홈 화면은 모사이고 실제 기기·브라우저 적용은 미검증이다.
- PWA 설명 제안: **주식과 일상 선택으로 이어지는 직장인 인생 시뮬레이션**.

## 공개 2.0 웹 적용 (2026-12-10)

- 브라우저 탭과 홈 화면에 추가할 때 A ‘비 오는 퇴근길’이 표시된다. 홈 화면에서 열면 기존 2.0 로비의 새 게임 또는 이어하기로 들어간다. 16·32px 탭 PNG를 지정하고 구형 호환용 16·32·48px ICO, iOS용 180px Apple touch, 설치용 192·512px와 전용 512px maskable을 연결했다. [HTML](../../index.html) · [설치 매니페스트](../../public/manifest.webmanifest)
- 기존 HTTP 캐시와 구분할 수 있도록 HTML과 웹 매니페스트의 관련 링크에 `?v=launch-rain`을 붙였다. `./` 실행 주소와 범위, 실행 주소 기반 앱 ID를 유지한다. 매니페스트 설명은 승인 에셋 기록의 제안을 반영했다.
- `npm run typecheck`, `npm test` 61파일·609개, `npm run build:chapters` 통과. 빌드에 포함된 아이콘 검사로 웹 경로, 7개 이미지의 크기·포맷·불투명 여부, maskable 목적과 기존 설치 주소를 확인했다. Vite 미리보기 URL에서도 같은 버전 쿼리로 파일을 받았다. [재실행 검사](../../tests/chapter-app-icons-check.mjs)
- `out/chapters`를 직전 기준과 SHA-256으로 대조했다. 226개 중 219개는 게임 JS/CSS·시장 데이터·공유 그림·서비스 워커를 포함해 동일했다. HTML, 매니페스트와 기존 아이콘 5개가 바뀌었으며 16px PNG 및 ICO가 추가됐다.
- 독립 검수에서 빌드의 브라우저 탭과 설치 진입, 다시 열기의 저장 복귀를 확인한다. iPhone Safari와 Android Chrome의 실제 홈 화면 표시는 기기 검수가 필요하다. 배포 후 `CHAPTER_ICON_SITE=https://stuck-again-today.dhplay.workers.dev/ node tests/chapter-app-icons-check.mjs`로 버전 쿼리가 붙은 공개 에셋과 설치 경로를 반복 검사한다.

## 공개 배포와 최종 검수

- 최종 병합 `01631e7`에서 `npm run build:chapters`, Vitest 609개, 320×568·390×844 독립 Chrome `npm run test:ui`를 통과했다. 기존 판의 자산 랭킹 왕관, 새 게임, 매수·매도, 이어하기를 다시 확인했다.
- 모바일 Chrome에서 매니페스트 `id`, `start_url`, `scope`가 기존 루트로 해석됐고 승인 에셋 7개의 응답과 내용이 일치했다. 공개 Worker `569475c8-d5e1-4642-a028-7fa1037f279d`에서도 아이콘 7개, 매니페스트, 기존 공유 표지·서비스 워커, 로비 JS·CSS, 루트·초대 HTML을 검수용 빌드와 대조했다. `CHAPTER_ICON_SITE=https://stuck-again-today.dhplay.workers.dev/ node tests/chapter-app-icons-check.mjs`로 공개 규격 검사를 재실행할 수 있다.
- iOS 1024px는 Xcode 16.4의 iOS 18 시뮬레이터용 `actool`로 universal 아이콘 카탈로그를 컴파일했다. Android adaptive 전경·배경과 브라우저용 maskable은 마스크 모사에서 확인했다. 앱 프로젝트에 가져오는 일과 두 플랫폼 실기기 설치 화면 확인은 포팅 단계에 진행한다. [배포 기록](../../HANDOFF.md#2026-12-10-20-비-오는-퇴근길-아이콘)
