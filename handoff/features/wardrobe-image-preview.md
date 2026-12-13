# 이미지로 고르는 옷장 비교 시안

## 비교 조건

[나이별 옷장 상점](age-wardrobe-shop.md) 공개 직후의 게임을 기준으로 했다. 테스트 저장에서 67세, 투자 기분 평온, 상점 상품 12개를 모두 보유한 상태로 메뉴 → 내 정보 → 옷장 열기로 들어간다. 검은 머리, 버건디 코치 재킷, 카키 와이드 팬츠, 빨간 헤드셋을 착용한다.

## 제안한 흐름

- 전신 옆에 현재 차림 네 줄을 표시한다. 부위를 누르면 해당 부위의 보유품을 그림과 이름으로 보여 준다.
- 아이템을 누르면 전신과 착용 이름, 체크 표시가 함께 바뀐다. 목록을 내려도 차림과 닫기 버튼은 화면에 남는다.
- 검토용 시안에서만 선택이 바뀐다. 실제 게임 적용은 사용자 결정 뒤 진행한다. 신규 게임, 상점과 구매 확인, 저장 데이터, 장부, 로비는 이번 시안의 변경 범위에서 제외했다.

## 구현을 승인한 뒤 확인할 사항

[옷장](../../src/ui/CharacterWardrobe.tsx)과 [새 게임도 공유하는 선택 컴포넌트](../../src/ui/WardrobeOptions.tsx)의 적용 범위를 구분한다. 실제 게임은 아이템을 고르는 즉시 저장하고, 닫으면 바뀐 모습으로 내 정보에 돌아간다. 동일한 판의 이어하기와 다음 나이에서 보유품 및 착용 상태를 확인한다. 29세 상점 미노출, 35세 이후 구매와 옷장 복귀, 액세서리 해제, 늦은 이미지 로딩, 저장 실패 복구도 확인한다.

## 시안과 검수

[비교판](../../docs/screens/game-2.0/wardrobe-image-preview/compare.html)을 로컬에서 열고 크기를 바꿔 본다. 현재 화면은 캡처이고 이미지 옷장만 조작할 수 있다. 상점 진입, 닫기와 실제 저장은 연결하지 않았다.

- [320×568 비교](../../docs/screens/game-2.0/wardrobe-image-preview/comparison-320.png) · [390×844 비교](../../docs/screens/game-2.0/wardrobe-image-preview/comparison-390.png). 두 화면 모두 같은 너비의 현재 캡처와 같은 배경, 나이, 보유품, 착용 상태를 쓴다.
- [하의](../../docs/screens/game-2.0/wardrobe-image-preview/proposed-320-bottom.png) · [액세서리](../../docs/screens/game-2.0/wardrobe-image-preview/proposed-320-accessory.png) · [긴 착용 이름](../../docs/screens/game-2.0/wardrobe-image-preview/proposed-320-long-names.png) · [마지막 상의 선택](../../docs/screens/game-2.0/wardrobe-image-preview/proposed-320-scroll.png).
- 사용자가 옷만 보이길 원했다. 착용 그림에서 몸을 지운 것처럼 보였던 초기 방식은 폐기했다. 상단 전신에는 게임의 실제 67세 평온 그림을 합성하고 하단은 독립된 상품 원화로 표시한다. 머리 두 색은 색상 견본, 액세서리 빼기는 없음으로 표시한다.
- 상의 11벌, 하의 6벌, 액세서리 6종은 옷장 전용 그림이다. [기본 11종](../../docs/screens/game-2.0/wardrobe-image-preview/basic.png)은 [내장 ImageGen 생성 기록](../../docs/screens/game-2.0/wardrobe-image-preview/image-prompt.md)을 참고한다. [상의 7벌](../../docs/screens/game-2.0/wardrobe-image-preview/tops.png)과 [하의 및 액세서리 5종](../../docs/screens/game-2.0/wardrobe-image-preview/bottoms-accessories.png)은 이전 상점의 프로젝트 원화를 그대로 사용했다. 상품 그림의 자세와 세부 묘사는 착용 그림과 다를 수 있다. 특히 카멜 트렌치코트의 실착 밑단은 손에 맞춰 더 짧다.

최종 비교 문서를 Chrome에서 열었다. 320×568과 390×844에서 올리브 바람막이 → 밤갈색 머리 → 푸른 회색 조거 팬츠 → 없음 → 노란 체크 머플러를 차례로 골랐다. 열 번의 선택에서 착용명과 체크가 바뀌고 선택한 카드 전체가 보였다. 부위 안에서 선택할 때 스크롤이 유지됐고 전신과 닫기는 움직이지 않았다. 버튼의 너비와 높이가 각각 44px 이상이고 가로 넘침과 콘솔 오류가 없었다. 실기기와 게임 저장은 시안 검수 범위에 포함하지 않았다.
