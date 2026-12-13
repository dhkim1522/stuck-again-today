# 옷장 초상 로딩

## 플레이 흐름

2.0의 **메뉴 → 내 정보 → 옷장 열기**에서 옷을 고르면 버튼과 착용 저장은 즉시 갱신된다. 해당 차림의 모든 이미지가 준비되면 초상 전체가 함께 바뀐다. 이미지가 늦는 동안 이미 보던 차림이 유지된다. 첫 초상이라면 옷장이나 내 정보의 초상 영역이 같은 크기로 남는다. 옷을 고른 직후 **닫기**로 내 정보에 돌아가도 같은 초상에서 이어진다. 새 게임의 **내 모습**도 같은 로딩을 사용한다.

[즉시 착용 배포](wardrobe-instant-equip.md) 직후 320px 공개판 캡처에서 처음 내려받는 상의와 인물 레이어가 빠져 머리와 바지가 따로 보였다. 기존 레이아웃 검사는 레이어 주소만 확인했다.

## 확정 기록과 이어지는 화면

- 저장은 기존 네 부위 선택과 같은 착용 명령을 사용한다. 초상 준비가 늦거나 실패해도 이미 확정한 차림은 저장에 남는다. 로비는 그 기록으로 빗길 장면을 그린다. 이어하기의 내 정보는 같은 기록과 현재 나이·표정을 사용한다.
- [초상 로딩](../../src/ui/CharacterPortrait.tsx)은 실제로 그릴 레이어와 매우 슬픈 표정의 눈물을 함께 디코딩한다. 요청을 바꾸면 늦게 완료된 이전 요청은 화면에 반영하지 않는다. 연결 오류는 한 번 자동 재시도하고, 새 차림을 고르거나 메뉴를 다시 열면 필요한 이미지를 다시 준비한다. 내 정보에서 옷장을 열고 닫는 동안 같은 완성 초상을 사용한다.

## 검수

- `npm run typecheck`, `npm test`, `npm run build:chapters`
- `LAYOUT_SHOTS=out/wardrobe-portrait-loading/layout npm run test:ui`로 320×568과 390×844에서 내 모습, 옷장 선택·저장·닫기, 내 정보, 로비, 이어하기를 검사한다. 화면 캡처 전 각 레이어의 디코딩을 확인한다.
- `WARDROBE_SHOTS=out/wardrobe-portrait-loading/combinations node tests/character-wardrobe-coverage.mjs`로 두 화면 크기에서 45세의 상의 이미지 요청을 늦춘다. 첫 초상은 자리만 먼저 표시되는지, 두 상의 중 최신 선택만 그려지는지, 이미지가 내려오기 전에 상의 선택과 저장이 이뤄지는지 확인한다. 옷장을 닫은 뒤 정장 요청을 실패시켜 내 정보에 직전 차림이 남는지와 재시도 성공 뒤 정장이 로비·이어하기에 남는지 확인한다. 이어서 3,200개 초상·640개 로비 소스 조합과 실제 빌드의 다섯 나이에서 차림·표정·눈물·이미지 배치를 검사한다.
- `STORY_BUILD=out/chapters STORY_WARDROBE_SHOTS=out/wardrobe-portrait-loading/aging node tests/blind-date-life-play.mjs A`로 다섯 나이에서 착용 기록과 이어하기, 67세 완주 전후의 로비를 확인한다.

320px와 390px Chrome에서 첫 이미지 대기, 직전 차림 유지, 최신 선택 완료, 내 정보 대기·복구 화면을 직접 열었다. [후드를 골라 저장한 뒤 초상은 기존 패딩을 표시](../../docs/screens/game-2.0/wardrobe-portrait-loading/320-slow-keeping-previous.png) · [나중에 고른 가디건이 준비된 뒤 완성된 초상](../../docs/screens/game-2.0/wardrobe-portrait-loading/320-slow-latest-decoded.png). 전체 캡처는 `out/wardrobe-portrait-loading/combinations`의 `320-slow-*.png`, `390-slow-*.png`에 있다.

타입 검사, 단위 테스트 719개, 2.0 빌드, UI 레이아웃 58개, 그림 조합 및 지연 검사, `node tests/chapter-store-check.mjs`가 통과했다. 390×844 생애 A에서 다섯 나이의 옷장과 이어하기, 67세 완주와 새 게임 흐름이 통과했다. 67세 옷장과 완주 로비 캡처를 직접 열었다.
