# 새 게임의 내 모습

기준 4257c3a · [화면 목록](../../docs/pixel/SCREEN_INDEX.md) · [첫 외형 선택](../../src/ui/CharacterSetup.tsx) · [게임 중 옷장](../../src/ui/CharacterWardrobe.tsx)

## 문제와 목표

앞선 전수 검토에서 초기 외형의 미리보기 배경과 글자 크기(76·371·372번)는 유지 대상으로 분류했다. 플레이어는 같은 옷을 고르는데 오프닝 직후에는 글자 버튼이 14개이고 게임 중 옷장에서는 부위와 도트 카드를 누른다. 두 화면의 선택 방식을 맞추고 별도의 사용 설명은 추가하지 않는다.

## 현재 제안 · 두 줄 세로 스크롤과 가로 세 칸 비교

[390 비교](../../docs/screens/game-2.0/initial-look/options/390-comparison.png) · [320 비교](../../docs/screens/game-2.0/initial-look/options/320-comparison.png) · [360 화면](../../docs/screens/game-2.0/initial-look/options/360-grid.png) · [게임 중](../../docs/screens/game-2.0/initial-look/options/390-game-grid.png) · [목록 끝](../../docs/screens/game-2.0/initial-look/options/390-grid-scrolled.png)

- 전신 크기와 시작하기 위치를 그대로 두고, 머리·상의·하의·액세서리 아래 두 줄에 옷을 두 벌씩 배치하는 안을 추천한다. 기본 상의 네 벌을 한 번에 비교할 수 있고 옷이 많아지면 목록만 위아래로 넘긴다. 다른 안은 가로 세 칸에 좌우 스와이프와 버튼을 쓴다.
- 로컬 비교본은 out/qa/tabs/variants/try-grid.html 및 try-three.html이다. try-grid-game.html 게임 중 시안에서는 상점 상품까지 포함한 상의 11벌로 목록을 넘길 수 있다. 게임에 연결할 때는 기존 소유 조건을 지킨다. 시작하기·닫기와 저장은 현재 미연결이다.
- 양쪽 모두 기존 CharacterPortrait, UiChrome, WardrobeOptions 데이터와 옷 그림을 사용했고 카드 배열과 스크롤은 비교용이다. 채택하면 내 모습 하나로 통일하고 같은 부품으로 첫날 진입과 게임 중 갈아입기를 처리한다. 승인 전에는 구현하지 않는다.
- 320·360·390에서 목록 스와이프가 옷을 바꾸지 않고 스크롤만 하는지, 전신과 하단 버튼 위치가 유지되는지 확인했다.

## 지난 제안 · 하단 탭과 좌우 선택

[같은 크기로 비교](../../docs/screens/game-2.0/initial-look/tabs/390-comparison.png) · [상의 변경](../../docs/screens/game-2.0/initial-look/tabs/390-changed.png) · [액세서리](../../docs/screens/game-2.0/initial-look/tabs/390-accessory.png) · [게임 중](../../docs/screens/game-2.0/initial-look/tabs/390-game.png) · [작은 화면](../../docs/screens/game-2.0/initial-look/tabs/320-comparison.png) · [360 화면](../../docs/screens/game-2.0/initial-look/tabs/360.png)

- 오프닝 완료 또는 건너뛰기 → 내 모습 → 머리·상의·하의·액세서리 탭 → 좌우 넘기기와 착용 → 시작하기. 초기 전신 크기를 유지하고 두 장의 그림 중 현재 착용한 항목에 체크를 표시한다.
- 기존 초기 미리보기와 CharacterPortrait, UiChrome의 탭·버튼, 기존 옷장 카드의 그림을 사용했다. 가로 배열과 넘기기는 시안 전용이다. 승인 후 두 화면에서 하나의 선택 컴포넌트를 공유하고 옷장 표기를 내 모습으로 통일한다. 게임 중에는 시작하기 대신 닫기를 둔다.
- 390×844, 320×568에서 좌우 이동과 부위 변경, 회색 후드 착용과 [탭 재진입](../../docs/screens/game-2.0/initial-look/tabs/390-reentry.png)을 확인했다. 목록 끝에서는 해당 방향의 화살표를 흐리게 하고 비활성화한다. 360×780 및 PC에서도 체험본을 확인했다. 로컬 체험본은 out/qa/tabs/try-offline.html이다. 게임 시작·닫기와 상태 저장은 연결하지 않았다. 공개판과 제품 코드는 변경하지 않았다.
- 승인 후 첫날 시작 확정, 기존 착용·구매·이어하기 경로를 아래 검수 계획과 함께 확인한다.

## 지난 제안 · 내 정보에서 옷장 열기

[기존 화면 → 내 모습 → 옷장 비교](../../docs/screens/game-2.0/initial-look/reuse/390-comparison.png)

- 오프닝 완료 또는 건너뛰기 → 내 모습 → 바로 시작하기 또는 옷장 열기 → 부위와 옷 선택 → 닫기 → 내 모습에서 확인 → 시작하기.
- [CharacterInfo](../../src/ui/CharacterInfo.tsx)와 [CharacterWardrobe](../../src/ui/CharacterWardrobe.tsx)를 미리보기에서 직접 렌더했다. 양쪽에서 [CharacterPortrait](../../src/ui/CharacterPortrait.tsx)를 공유한다. 제목과 시작하기에는 [PanelHeader와 ActionButton](../../src/ui/UiChrome.tsx)을 사용한다. 내 정보의 한 줄 평, 옷장 안의 기존 부위 버튼과 세 열 선택지를 그대로 유지했다.
- 테스트용 날짜, 남은 거래일과 한 줄 평을 넣은 격리 미리보기다. 브라우저에서 옷장을 열고 회색 후드 집업 선택 후 닫으면 초상이 바뀐다. 시작하기와 저장은 연결하지 않았다. 제품에는 아직 반영하지 않았다.
- 채택 시 첫날 상태를 연결하고 [첫날 시작](../../src/ui/ChapterApp.tsx)의 확정 시점을 지킨다. 미리보기 단계에서는 결제나 착용 저장을 하지 않는다. 게임 중 옷장과 구매 기록은 기존 규칙을 따른다.

| 화면 | 내 모습 | 옷장 | 닫은 후 |
|---|---|---|---|
| 390×844 | [기본](../../docs/screens/game-2.0/initial-look/reuse/390-info.png) | [상의](../../docs/screens/game-2.0/initial-look/reuse/390-wardrobe.png) | [후드](../../docs/screens/game-2.0/initial-look/reuse/390-changed.png) |
| 320×568 | [기본](../../docs/screens/game-2.0/initial-look/reuse/320-info.png) | [상의](../../docs/screens/game-2.0/initial-look/reuse/320-wardrobe.png) | [후드](../../docs/screens/game-2.0/initial-look/reuse/320-changed.png) |

## 검수 계획

- 320×568, 360×780, 390×844에서 같은 나이와 기본 착장으로 비교한다. 부위 네 곳과 선택지 14개, 긴 이름, 액세서리 없음, 초상 갱신, 키보드 이동과 시작하기를 확인한다.
- [기본 화면 검사](../../tests/chapter-ui-layout-check.mjs)와 [Android 검사](../../tests/android/mobile-smoke.mjs)의 기존 글자 버튼 경로를 확인한다. [새 판 초기화](../../tests/lib/character-aging.mjs)와 [옷장·상점](../../tests/character-wardrobe-coverage.mjs)의 경로를 함께 유지한다.

## 이전 시안

초기 2열 정적 시안은 기존 컴포넌트를 직접 재사용하지 않아 제외했다. 현재 검토 대상은 두 줄 세로 스크롤과 가로 세 칸 시안이다.
