# 옷장에서 고른 옷 바로 입기

## 플레이 흐름

2.0 플레이 중 **메뉴 → 내 정보 → 옷장 열기**로 들어간다. 머리, 상의, 하의, 액세서리에서 항목을 고르면 차림과 선택 표시가 즉시 바뀌고 선택 순서대로 저장된다. 하단 **닫기**, 머리줄의 X, Escape, 브라우저·Android 뒤로 가기로 내 정보의 **옷장 열기** 버튼에 돌아간다. 새 게임의 **내 모습**에서는 첫 차림을 고르고 **시작하기**로 저장한다.

## 저장 기록과 이어지는 화면

- 기존 플레이 저장의 네 부위 정보를 같은 착용 명령으로 기록한다. 착장 정보는 내 정보, 로비, 이어하기와 다음 나이 화면에 이어진다. 같은 항목을 다시 누르면 저장을 생략한다. 착용에는 게임 시간과 현금을 사용하지 않는다.
- 여러 부위를 빠르게 바꾸어도 최신 선택을 표시한다. 저장 중에 닫으면 머리줄에 진행 상태를 표시하고 마지막 요청이 저장되면 닫는다. 마지막 요청의 저장이 실패하면 옷장에 마지막으로 저장된 차림을 보여 주고 새 선택으로 다시 시도할 수 있다. 두 탭의 저장 충돌은 기존 최신 기록 불러오기 화면으로 이어진다.
- 품목, 상점, 구매와 차감은 외부 시안 검토 범위로 남긴다.

## 검수

- `npm run typecheck`, `npm test`, `npm run build:chapters`
- `LAYOUT_SHOTS=out/wardrobe-instant-equip/layout npm run test:ui`로 320×568과 390×844에서 옷장 선택, 닫기와 초점, IndexedDB 즉시 저장, 빠른 연속 선택, 저장 오류 뒤 재시도, 로비와 이어하기를 확인한다.
- `WARDROBE_SHOTS=out/wardrobe-instant-equip/combinations node tests/character-wardrobe-coverage.mjs`로 전체 조합과 대표 옷차림의 화면을 확인한다.
- `STORY_BUILD=out/chapters STORY_WARDROBE_SHOTS=out/wardrobe-instant-equip/aging node tests/blind-date-life-play.mjs A`로 다섯 나이의 옷장, 로비, 이어하기를 확인한다.
- `node tests/chapter-store-check.mjs`로 이전 저장의 복원, 저장 실패, 두 탭 경합, 새 게임을 확인한다.

타입 검사와 단위 테스트 719개, 2.0 빌드, 레이아웃과 IndexedDB 검사가 통과했다. 두 화면 크기에서 닫기 버튼과 선택지의 실제 터치 영역이 44×44px 이상이었다. 옷장을 닫기 전 IndexedDB 기록, 연속 선택의 순서와 중복 저장 생략, 브라우저 뒤로 가기·X·Escape·하단 버튼 뒤 초점을 확인했다. 마지막 착용의 IndexedDB 쓰기를 지연한 뒤 중단해 닫기 대기 표시, 직전 성공 착장으로의 복귀, 오류 표시와 같은 항목 재선택 후 저장을 확인했다. 별도 IndexedDB 검사에서 옛 기록의 옷 복원과 두 탭의 충돌을 재현했다.

조합 검사에서 초상 3,200건과 로비 640건, 실제 빌드에서 두 화면 크기와 다섯 나이의 대표 8차림씩을 확인했다. 대표 생애 A는 29·35·45·55·67세의 착용 저장과 로비·이어하기, 67세 완주 로비와 완주 후 새 게임까지 통과했다.

[320×568 옷장 검수 화면](../../docs/screens/game-2.0/wardrobe-instant-equip/320-wardrobe.png). 작업트리의 `out/wardrobe-instant-equip/layout`에 두 크기의 기본·저장 중·오류 옷장과 내 정보·로비 캡처를 남겼다. 웹 Chrome에서 검수했으며 네이티브 기기와 공개 주소에서의 확인은 배포 담당에게 이어진다.
