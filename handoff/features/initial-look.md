# 새 게임과 내 정보의 내 모습

기준 2a91370 · [화면 목록](../../docs/pixel/SCREEN_INDEX.md) · [공통 선택 화면](../../src/ui/CharacterWardrobe.tsx) · [새 게임](../../src/ui/CharacterSetup.tsx) · [내 정보 진입](../../src/ui/ChapterMore.tsx)

## 승인과 범위

[두 줄과 가로 세 칸 비교](../../docs/screens/game-2.0/initial-look/options/390-comparison.png) · [작은 화면 비교](../../docs/screens/game-2.0/initial-look/options/320-comparison.png)

사용자가 기존 전신 크기를 유지하는 두 열 두 줄 안을 새 게임과 내 정보 양쪽에 승인했다. 두 경로에서 같은 `CharacterWardrobe`를 렌더한다. 상점의 구매 결과를 포함해 플레이어가 보는 옷장 명칭을 ‘내 모습’으로 바꾼다. 새 설명이나 별도 구현 예외는 없다.

## 플레이 흐름과 확정 기록

- 오프닝 완료 또는 건너뛰기 → 내 모습 → 머리·상의·하의·액세서리 탭에서 선택 → 시작하기 → 첫날. 시작 전에는 임시 선택이다.
- 메뉴 → 내 정보 → 내 모습 → 착용과 저장 → 닫기 → 내 정보. 보유한 아이템만 표시하고 목록이 두 줄을 넘으면 해당 영역만 위아래로 움직인다. 착장과 구매 기록은 로비와 이어하기, 다음 나이에 그대로 연결한다.
- 35세 이후 내 정보 → 상점 → 구매 → 내 모습. 구매한 카드에 초점을 두고 직접 골랐을 때만 입는다. 상점 구매 비용, 저장 형식, 게임 시간, 거래 규칙은 바꾸지 않는다.

## 실제 화면 비교

| 경로 | 이전 화면 | 적용 화면 |
|---|---|---|
| 새 게임 | [기존 글자 목록](../../docs/screens/game-2.0/initial-look/before/390-headset-setup.png) | [상의 탭](../../docs/screens/game-2.0/initial-look/after/390-headset-setup.png) |
| 내 정보 | [기존 진입](../../docs/screens/game-2.0/initial-look/before/390-headset-info.png) | [내 모습 진입](../../docs/screens/game-2.0/initial-look/after/390-headset-info.png) |
| 게임 중 | [기존 부위 목록](../../docs/screens/game-2.0/initial-look/before/390-headset-wardrobe.png) | [액세서리 탭](../../docs/screens/game-2.0/initial-look/after/390-headset-wardrobe.png) |
| 구매 완료 | [기존 버튼](../../docs/screens/game-2.0/ui-polish/320-shop-last-done.png) | [내 모습](../../docs/screens/game-2.0/initial-look/after/320-shop-last-done.png) |

이전 비교안은 [내 정보에서 별도 창 열기](../../docs/screens/game-2.0/initial-look/reuse/390-comparison.png)와 [가로 두 칸](../../docs/screens/game-2.0/initial-look/tabs/390-comparison.png)이다. 사용자는 기본 의상 네 벌을 한 번에 볼 수 있는 세로 목록을 선택했다.

## 검수와 재실행

- 공개 2.0 빌드 `npm run build:chapters`의 진입 파일은 `index-DClyWbds.js`와 `index-CequWoT_.css`다. Chrome 격리 프로필에서 320×568, 360×780, 390×844로 확인했다. [첫날 선택](../../docs/screens/game-2.0/initial-look/after/390-setup-draft-outfit.png)과 [내 정보에서 같은 착장](../../docs/screens/game-2.0/initial-look/after/390-wardrobe-outfit-entry.png)에서 전신과 카드, 하단 행동의 위치가 같다.
- `npm run test:ui` 70개 경로와 `node tests/chapter-reading-scale-check.mjs` 33건 통과. 임시 선택, 실패 후 재시도, 키보드, 빠른 착용 변경, 닫기와 포커스 복귀를 포함한다. 저장 대기 14px와 오류 15px가 세 크기에서 유지된다.
- `node tests/character-wardrobe-coverage.mjs`로 초상 3,350건, 로비 670건과 두 화면 폭에서 29·35·45·55·67세 착용·저장·복귀를 확인했다. 마우스 수정 전 빌드에서 확인한 연령 검사다. 상점 경로는 `WARDROBE_SHOP_ONLY=1`로 따로 반복할 수 있다. 11벌에서 드래그가 멈추는 것을 기존 후보로 재현했다. 320px에서 한 행 75px 중 9px만 이동했다. 포인터 캡처가 풀린 뒤 드래그가 이어지도록 수정하고 세 폭에서 터치·마우스·휠·구매·저장 복구를 다시 통과했다. [마우스 이동](../../docs/screens/game-2.0/initial-look/after/320-tops-mouse-wheel.png) · [구매 직후](../../docs/screens/game-2.0/initial-look/after/390-shop-last-in-closet.png)
- `node tests/chapter-store-check.mjs`의 이전 외형·다중 탭·실패 복구, `node tests/place-audio-shop-play.mjs`의 BGM과 효과음 설정 조합을 확인했다. `RECOVERY_KEEP_SW=1 RECOVERY_COMPAT_OLD_BUILD=out/qa/original node tests/chapter-recovery-compat-check.mjs`에서 직전 공개판의 캐시와 저장을 유지하고 시세·재매수·잔액·거래 장부·재접속을 확인했다.
- 단위 테스트 74개 파일 840건 통과. 최종 사용 경로의 로컬 기록은 `out/qa/prod{UI,Shop,R,Audio,Compat}.log`에 있다. Android와 iOS 검사 스크립트를 갱신했으며 이번 공개 웹 작업에서 네이티브 앱을 실행하거나 배포하지 않았다.

## 독립 검수

look_review는 두 진입점에서 같은 컴포넌트와 스타일을 쓰는지 확인했다. 새 게임과 내 정보에서 같은 옷을 고른 390px 화면, 320px 저장 대기와 오류, 구매 후 내 모습 동선 및 세 폭의 마우스 이동 캡처를 직접 비교했다. 이전 빌드에서 한 줄도 움직이지 못하던 마우스 조작은 보류 사유였다. 수정 빌드 `index-DClyWbds.js`의 재생 기록에서 드래그로 한 줄 이상 이동해도 착장이 유지되고 직후 클릭으로 저장되는 것을 확인했다. 터치, 키보드, 초점 복귀, 구매 후 직접 착용, 구판 복원과 설정별 효과음 검사도 통과해 최종 승인했다.
