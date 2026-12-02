# 주말 경마장 에셋 시안 기록

2026-12-02. 세 파일 모두 OpenAI 내장 ImageGen으로 생성한 사전 생성 AI 시안. 제품 반영과 라이선스 적합성은 프로젝트 배포 절차에서 확인한다. 이 파일들은 아직 사용자 방향 승인 및 게임 내 검수 전이다.

| 파일 | 용도와 크기 | 후처리와 기술 확인 |
|---|---|---|
| `racecourse-card.webp` | 주말 활동 카드, 212×224 RGB | 원본 중앙 크롭, nearest-neighbor 축소, 무손실 WebP. 88px 및 106px 표시 대상. |
| `racecourse-track.webp` | 경주 배경, 768×256 RGB | 2172×724 원본을 nearest-neighbor 축소, 무손실 WebP. 3:1. 상단 풍경이 약 60%, 하단 주로 약 40%여서 상단 20% 목표에 맞는 화면 배치 조정 필요. 이어붙임 심리스 검증 안 됨. |
| `racehorse.png` | 우향 말·기수 단일 프레임, 48×32 RGBA | 원본 alpha 200 미만 제거, 외곽 크롭 후 nearest-neighbor 축소, 투명 여백. 단일 자세이며 4마리 구분과 움직임은 별도 작업. |

세 파일 모두 `create-game-assets/scripts/asset_report.py`의 명시한 크기 검사 통과. 말은 `--require-alpha` 통과, 알파 범위 0~255, 투명 픽셀 986개, 그림 경계 (1,2)~(47,30). 확대 시 생성 특유의 색 중간 단계가 존재하므로 엄격한 단일 격자나 제한 팔레트의 완성 도트 자산으로 보증하지 않는다. `card-native-check.png`는 실제 88px 폭에서 기존 공원과 나란히 열어 본 검토 이미지다. 게임 화면 내 배치 및 움직임 검수는 메인 작업에서 진행한다.

## 생성 프롬프트

### 카드

> Use case: stylized-concept. Asset type: game weekend activity card art, near-square portrait 212:224 aspect ratio. Reference image 1 is the existing weekend park card: match its rich pixel scale, subdued leafy greens, warm daylight, atmospheric Korean everyday-game tone. Reference image 2 is the approved pixel art world: borrow its crisp pixel clusters, light and depth. Create a new racetrack view from the front of the grandstand on a clear Saturday afternoon: prominent curving ochre dirt track, white rail fence and one or two very clearly recognizable galloping horses with jockeys as the large focal landmark. Include background green turf and modest grandstand details. Ensure horse and track remain immediately legible at 88 pixels wide. Cohesive high-density original pixel art, discrete crisp pixel clusters, no noisy dither, realistic visual proportions. No text, logos, signs, banner, UI, borders or watermark.

참조: `src/assets/weekend/park.png`, `docs/pixel/scene-day-alley.js`의 `dayAlley` 렌더.

### 트랙

> Use case: stylized-concept. Asset type: wide 2D game race background. Reference image is the visual style and palette: warm ochre track, leafy greens, white rail and sunny Korean racetrack. Create a wide side-on horizontal racetrack, no horses or people in the running lanes. Grandstand, trees and blue sky in the upper half, white horizontal safety rails and green infield in the middle, broad uninterrupted simple ochre dirt running track covering the lower half for four independently animated horse lanes. Crisp cohesive pixel art, warm daylight. No text, logos, numbers, banners, UI, borders or watermark.

참조: 위 카드 시안.

### 말

> Use case: stylized-concept. Asset type: single transparent 2D pixel-art game sprite, intended at approximately 48×32 pixels. Reference image establishes warm chestnut horse and bright jockey colors, sunny pixel art style. One galloping chestnut racehorse with jockey leaning forward, exact side profile facing right, entire silhouette visible with a little transparent margin. Clear simple recognizable horse anatomy and four legs in motion, vivid blue and yellow jockey. Consistent crisp pixel clusters, no ground, no shadow, no scenery, no text, no number, no border, no watermark. Transparent background.

참조: 위 카드 시안. 생성 도구의 투명 배경 옵션 사용.
