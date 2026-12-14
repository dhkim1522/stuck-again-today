# 새 게임의 내 모습

기준 4257c3a · [화면 목록](../../docs/pixel/SCREEN_INDEX.md) · [첫 외형 선택](../../src/ui/CharacterSetup.tsx) · [게임 중 옷장](../../src/ui/CharacterWardrobe.tsx)

## 문제와 목표

앞선 전수 검토에서 초기 외형의 미리보기 배경과 글자 크기(76·371·372번)는 유지 대상으로 분류했다. 플레이어는 같은 옷을 고르는데 오프닝 직후에는 글자 버튼이 14개이고 게임 중 옷장에서는 부위와 도트 카드를 누른다. 두 화면의 선택 방식을 맞추고 별도의 사용 설명은 추가하지 않는다.

## 현재 제안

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

초기 2열 정적 시안은 기존 컴포넌트를 직접 재사용하지 않아 제외했다. 현재 기준은 위의 원본 컴포넌트 시안이다.
