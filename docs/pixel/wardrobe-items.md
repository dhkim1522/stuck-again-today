# 옷장 상품 그림

이미지 옷장 시안 `docs/screens/game-2.0/wardrobe-image-preview/`의 `basic.png`, `tops.png`, `bottoms-accessories.png`에서 같은 폴더 `index.html`의 `artMap`, `artBounds`를 기준으로 23개 상품을 분리했다. 새 이미지는 생성하지 않았다. 원화의 사용 권한은 프로젝트의 승인 원화에 따른다. 별도 외부 소재는 사용하지 않았다.

각 파일은 `src/assets/wardrobe/items/<상품 id>.webp`이며 192×192, 불투명 무손실 WebP다. 원래 남색 배경을 유지하고 원본 비율로 최대 180×180 안에 중앙 배치했다. 상품의 윤곽과 인접 상품 혼입을 검사 시트에서 확인했다. 헤어 및 `none`은 이미지 대상이 아니다.

게임 적용 시 정사각 영역에 전체 이미지를 `contain`으로 표시한다. 바탕은 원화의 남색 계열이므로 카드 배경 `#161a2c`와 가깝지만 이미지 자체에 미세한 질감이 있다. Chrome 320×568과 390×844에서 23종이 모두 표시되는지 확인했다. [게임 화면](../screens/game-2.0/wardrobe-image-shop/)
