# 내 정보의 옷장과 상점

[진입 위치 비교](wardrobe-shop-entry-preview.md)에서 사용자가 C안을 선택했다. [이미지 옷장](wardrobe-image-preview.md)과 상점을 메뉴의 내 정보에서 따로 연다. 메인, 로비, 옷장 상단에는 별도 상점 버튼을 두지 않는다.

## 확정한 동작

- 29세에는 내 정보에서 옷장 열기만 보인다. 35세부터 옷장과 상점을 나란히 표시한다. 35·45·55·67세에 각각 3·6·9·12개 품목을 판매한다. [품목·가격](../../src/data/wardrobeShop.ts)과 [소유·구매 규칙](age-wardrobe-shop.md)은 유지한다.
- 옷장에서 전신과 착용 중인 네 부위, 닫기를 계속 보여 준다. 부위를 누르면 보유품의 그림과 이름이 나온다. 상품을 고르면 즉시 착용하고 저장한다. 머리는 색상 견본으로 고르며 액세서리는 ‘없음’으로 해제한다. [그림 출처](../../docs/pixel/wardrobe-items.md)
- 상점에서 부위별로 보거나 전체를 둘러보고 상품을 골라 잔액을 확인한다. 구매가 확정되면 현금, 보유품, 지출 내역이 한 번 갱신된다. 취소하면 보던 목록으로 돌아간다. 구매 직후 옷장을 열면 해당 상품이 보이며 직접 선택하기 전까지 기존 착용 상태를 유지한다.
- 옷장과 상점을 닫으면 내 정보로 돌아간다. 같은 판에서 저장한 차림은 내 정보·로비·이어하기·다음 나이에 이어진다. 새 게임의 첫 차림 선택 화면과 기존 저장 형식은 유지한다.

## 실제 화면

- 320×568에서 [29세 내 정보](../../docs/screens/game-2.0/wardrobe-image-shop/320-info-29.png), [35세 내 정보](../../docs/screens/game-2.0/wardrobe-image-shop/320-info-35.png), [첫 상점](../../docs/screens/game-2.0/wardrobe-image-shop/320-shop-35.png), [67세 구매 완료](../../docs/screens/game-2.0/wardrobe-image-shop/320-purchased.png)를 확인했다.
- [320×568 옷장](../../docs/screens/game-2.0/wardrobe-image-shop/320-closet.png)과 [390×844 옷장](../../docs/screens/game-2.0/wardrobe-image-shop/390-closet.png)은 모든 상품을 보유한 67세 저장으로 비교했다. 긴 이름이 카드 테두리에 닿지 않도록 두 줄 높이를 확보했다.

## 검수와 재실행

- 2.0 정적 빌드에서 타입 검사, 공유 미리보기·앱 아이콘 검사, 단위 테스트 733개와 두 폭의 `npm run test:ui` 58개를 통과했다. `node tests/chapter-store-check.mjs`로 저장 복구를, `node tests/chapter-budget-check.mjs`로 구매의 장부 반영과 이어하기를 확인했다.
- `node tests/character-wardrobe-coverage.mjs`로 초상 합성 3,350건, 로비 합성 670건과 두 폭의 실제 브라우저 동작을 검사했다. 현금 부족, 취소, 저장 실패와 복구, 구매 후 직접 착용, 빠른 연속 선택, 그림 요청 지연·실패, 닫기와 이어하기를 통과했다.
- Chrome에서 `STORY_WARDROBE_SHOP=1 STORY_BUILD=out/chapters STORY_WIDTH=320 node tests/blind-date-life-play.mjs A`와 폭 390을 각각 실행했다. 게임 시간을 빠르게 진행해 29세부터 35·45·55·67세에 각각 3·6·9·12개 상품, 구매품 재착용과 지출, 67세 엔딩, 일대기, 투자 성적, 새 판의 기본 옷 복귀를 확인했다. 실제 모바일 기기는 확인하지 않았다.
- 독립 검수자가 두 폭에서 위 경로의 재생 기록과 실제 캡처를 확인했다. 320px 상점에서 하단 상품은 목록을 스크롤해서 고른다. 재현된 결함이나 남은 필수 검수는 없다.
