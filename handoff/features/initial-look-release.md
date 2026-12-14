# 내 모습 공개판 검수

- [기능과 화면 비교](initial-look.md) · [PR #243](https://github.com/dhkim1522/stuck-again-today/pull/243) · [공개 웹](https://stuck-again-today.dhplay.workers.dev/)
- `main`의 `f7ee4e52ab89ba178af8cbbabaef4b30b4e069fc`에서 다시 빌드해 PR 검수 파일 297개와 일치함을 확인했다. 단위 840건, 29·35·45·55·67세 착장과 저장, 마우스와 터치가 포함된 전체 의상 회귀를 다시 통과했다. [병합 후 검사](https://github.com/dhkim1522/stuck-again-today/actions/runs/49362833722)와 배포 사전 검사를 통과했다.
- 기존 공개 2.0의 배포 이력을 대조해 같은 계정에서 `npm run deploy:chapters`를 실행했다. 공개 버전은 `7f8d0e43-ab59-4567-b569-bd5ff3446e08`, 진입 파일은 `index-DClyWbds.js`와 `index-CequWoT_.css`다. 공개 파일 297개의 SHA-256이 빌드와 일치했다. 테스트판·API·네이티브 앱은 배포 대상에서 제외했다.
- Chrome 격리 프로필로 공개 주소에서 320×568, 360×780, 390×844의 기본 흐름 70건, 가독성 33건, 의상·상점 14건을 확인했다. 320·390에서 상점 음악과 효과음 설정도 확인했다. 첫 시작 → 임시 선택과 시작 확정 → 이어하기, 내 정보 → 내 모습 → 착용 저장 → 닫기, 상점 → 구매한 의상 → 선택과 저장이 모두 통과했다. 11벌에서 스와이프·마우스 드래그·휠로 목록만 이동했다.
- 공개 주소의 같은 착장 두 화면, 320 구매 완료와 360 목록 끝을 직접 열어 확인했다. 로컬 검수 자료는 initial-look-release 작업 폴더의 `out/qa/public{Ui,Shop,R,Audio}.log`, `out/qa/hashes.log`, `out/qa/prod-layout`, `out/qa/prod-wardrobe`에 있다.
- 재확인할 때는 공개 주소를 `BASE`로 설정한 뒤 `npm run test:ui`, `node tests/chapter-reading-scale-check.mjs`, `WARDROBE_SHOP_ONLY=1 node tests/character-wardrobe-coverage.mjs`를 실행한다. 소리는 `PLACE_AUDIO_SITE`에 같은 주소를 지정하고 `node tests/place-audio-shop-play.mjs`로 확인한다.
