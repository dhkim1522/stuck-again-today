# 결과가 나오는 장소 그림 30장

- 2026-12-26, OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 기존 장면 원화(골목·집)를 구도·화풍 기준으로 넣었고 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 요청은 생활 카드 선택의 결과가 그 일이 일어난 장소에서 나오게 하는 일이다([resultPlaces.ts](../../../src/data/resultPlaces.ts)의 `PLACE_SCENES`, 장소와 카드는 [작업서](../../game-2.0/revamp/9-result-at-place.md)). 장소 20곳 가운데 바깥인 공원·지하철 출구·건널목은 맑음·흐림과 겨울 판 네 장, 벚꽃길은 맑음·흐림 두 장이다. 흐림 판은 비·눈 오는 날에도 쓰고, 장소 그림에는 하늘색 덧칠과 비·눈 덧그림을 하지 않는다([placeScenes.ts](../../../src/ui/placeScenes.ts), [sceneRedesign.ts](../../../src/ui/sceneRedesign.ts)). 원본 PNG는 저장소에 넣지 않는다.
- sharp(libvips) `lanczos3`로 가운데를 기준 삼아 390×844로 줄이고(cover, 원화 비율이 거의 같아 위아래가 1px 남짓만 잘린다) 알파를 뺀 PNG(압축 9, adaptive filtering)로 저장했다. 넣는 명령은 `npm run art:v21 -- <원화 이름>`이다([import-v21-art.mjs](../../../scripts/art/import-v21-art.mjs)).
- 확인: 공원 네 장, 식당, 장례식장을 원화와 나란히 놓고 봤다. 잘린 곳에 중요한 피사체가 없어 위치 조정은 하지 않았다. 제품 파일 30장을 붙인 대조 이미지는 [places-390.jpg](../../screens/game-2.0/result-at-place/places-390.jpg)다. 결과 화면에 연결한 뒤의 실제 화면 캡처는 연결 작업에서 다시 남긴다.

## 붙인 그림

| 원본 | 원본 크기 | 원본 SHA-256 | 파일 (바이트) | 장소와 나오는 때 |
|---|---|---|---|---|
| placeBloodBus | 852×1846 | `079fa1689a144664c0d9373fbfbc05bfc8410706d06183d8e995de947e4a829b` | `src/assets/redesign/scenes/placeBloodBus.png` (571,513) | 헌혈 버스 안(날씨·계절 판 없음) |
| placeBlossom | 852×1846 | `edb0010e825146aff24f4b02c0ffa6f5b6d0e751c9443d79992d2c46bf333295` | `src/assets/redesign/scenes/placeBlossom.png` (665,143) | 벚꽃 한 그루가 선 길, 맑은 날 |
| placeBlossomCloudy | 852×1846 | `81964fcea1e8af399afeb564c68eea5d9d32e130e171212b1acc4a12e661c0e9` | `src/assets/redesign/scenes/placeBlossomCloudy.png` (635,665) | 벚꽃 한 그루가 선 길, 흐림·비·눈 오는 날 |
| placeCafe | 852×1846 | `de6e4c51bab5c9f3f96974a873718d02eb8513709d67d61b471fd52a4848da29` | `src/assets/redesign/scenes/placeCafe.png` (529,645) | 카페 자리(날씨·계절 판 없음) |
| placeClinic | 852×1846 | `d67edc8a47c4ea6de7085aec1b16e8c601858f8abe4fa4528830b7865338eb4e` | `src/assets/redesign/scenes/placeClinic.png` (517,954) | 병원 대기 복도(날씨·계절 판 없음) |
| placeContest | 852×1846 | `1b6726049ff634705b6a43f928a66b4394187dfe57529f1c2789f1231bb32f3a` | `src/assets/redesign/scenes/placeContest.png` (571,391) | 노래자랑 무대(날씨·계절 판 없음) |
| placeCrossing | 852×1846 | `c1c12ff503f66f2f3202a58a0c47adcd1e3e79b613a9b5c5d257d228d7013b9c` | `src/assets/redesign/scenes/placeCrossing.png` (620,481) | 학교 앞 건널목, 맑은 날(겨울 아님) |
| placeCrossingCloudy | 852×1846 | `67e4e05afa93e083f7acc34c4ea4ffc06813f7f47a65d4fec767154a01a76fbf` | `src/assets/redesign/scenes/placeCrossingCloudy.png` (579,212) | 학교 앞 건널목, 흐림·비·눈 오는 날(겨울 아님) |
| placeCrossingCloudyWinter | 852×1846 | `8bc6efa43708418b468a6cca6365b67e715792e2e311ee7af387854c2000fe45` | `src/assets/redesign/scenes/placeCrossingCloudyWinter.png` (594,823) | 학교 앞 건널목, 겨울 흐림·비·눈 오는 날 |
| placeCrossingWinter | 852×1846 | `9bc3b94345ac74ec9b6a2f121e5cd71fc61ca4df59455671c0c5682f80e53d33` | `src/assets/redesign/scenes/placeCrossingWinter.png` (631,692) | 학교 앞 건널목, 겨울 맑은 날 |
| placeDiner | 852×1846 | `15d56f254171a4bdaa5fed57898c6c054d8323f243ee45c2e805e0128b0ce8e5` | `src/assets/redesign/scenes/placeDiner.png` (570,231) | 동네 밥집(날씨·계절 판 없음) |
| placeEmptyHome | 852×1846 | `9ff823156ba33d7e463bd5df64d0a0f6918b600ea0e89d3d96847678095c61ac` | `src/assets/redesign/scenes/placeEmptyHome.png` (555,438) | 둘러보는 빈집(날씨·계절 판 없음) |
| placeExit | 852×1846 | `7960d5bfcf49dd308263d0821d07319e267b138040294023b167d640714dfe67` | `src/assets/redesign/scenes/placeExit.png` (639,844) | 지하철 출구 앞, 맑은 날(겨울 아님) |
| placeExitCloudy | 852×1846 | `92a4ff81beea994b0f1097ef78c53c4a76ccd49c284818a2473e970296ef33f3` | `src/assets/redesign/scenes/placeExitCloudy.png` (613,417) | 지하철 출구 앞, 흐림·비·눈 오는 날(겨울 아님) |
| placeExitCloudyWinter | 852×1846 | `882046f7cf186df25e0644d00c78dc686daac60465f3e93d6577002603779cd6` | `src/assets/redesign/scenes/placeExitCloudyWinter.png` (602,737) | 지하철 출구 앞, 겨울 흐림·비·눈 오는 날 |
| placeExitWinter | 852×1846 | `70079f569ede7d73ddfe819518ed52151e86b95cf0c01032694549262f465abd` | `src/assets/redesign/scenes/placeExitWinter.png` (635,603) | 지하철 출구 앞, 겨울 맑은 날 |
| placeFuneral | 852×1846 | `5c414c9c05b81e0b2196ba1810b05772a6ddba7cf71b2317c0ced47c8f66b2ca` | `src/assets/redesign/scenes/placeFuneral.png` (593,123) | 장례식장 접객실(날씨·계절 판 없음) |
| placeGym | 852×1846 | `1a9e47ca485cf42933d629725e114b29e66a51f98a42d4abb280895738ac4dbc` | `src/assets/redesign/scenes/placeGym.png` (613,676) | 동네 헬스장(날씨·계절 판 없음) |
| placeHallway | 852×1846 | `c9c865d0fc3f075bf99dbcef2f45a340c8d5e60b897172fbb7c18b9b409a827d` | `src/assets/redesign/scenes/placeHallway.png` (555,974) | 집 앞 복도와 계단(날씨·계절 판 없음) |
| placeLaundry | 852×1846 | `2bbc8103ebca173904ca8e6228a9035840741a565829f568df4d0b07dd60f30e` | `src/assets/redesign/scenes/placeLaundry.png` (543,986) | 세탁소(날씨·계절 판 없음) |
| placeLibrary | 852×1846 | `2cde77235651036542f96a3e22fa486813d8a8f98690cd50b1e850225e6c7397` | `src/assets/redesign/scenes/placeLibrary.png` (563,597) | 도서관 대출대(날씨·계절 판 없음) |
| placeMeeting | 852×1846 | `a6bf20159f8c5fcef02cc026c212e4213d7e03ac339fbba85d92e1382a60a701` | `src/assets/redesign/scenes/placeMeeting.png` (577,729) | 주주총회장(날씨·계절 판 없음) |
| placeMoving | 852×1846 | `f578ac9e158178eee4ee0fa60e5bbc33de1258aff5267298b05429ca276c89dc` | `src/assets/redesign/scenes/placeMoving.png` (524,555) | 상자가 쌓인 이삿집(날씨·계절 판 없음) |
| placePark | 852×1846 | `a19b182da7a21203bced878babb5fe6e043700996979ca70b8eaf5375c6f0105` | `src/assets/redesign/scenes/placePark.png` (697,429) | 정자가 있는 공원, 맑은 날(겨울 아님) |
| placeParkCloudy | 852×1846 | `9aa1cae8dd1e3f70421d63bf7a614b0e1a5fc66e34921a5e872eb1036c5c93b3` | `src/assets/redesign/scenes/placeParkCloudy.png` (639,277) | 정자가 있는 공원, 흐림·비·눈 오는 날(겨울 아님) |
| placeParkCloudyWinter | 852×1846 | `d8fe276ef240ed2a4ea24500fc52657b124b756236903a811ed89afa3c452a2f` | `src/assets/redesign/scenes/placeParkCloudyWinter.png` (637,060) | 정자가 있는 공원, 겨울 흐림·비·눈 오는 날 |
| placeParkWinter | 852×1846 | `8c02894ddab318b772c66823947d3e7c954f74de22b124a0d2e4e766fdb6ca81` | `src/assets/redesign/scenes/placeParkWinter.png` (658,864) | 정자가 있는 공원, 겨울 맑은 날 |
| placePromo | 852×1846 | `6451f8769a6f47082e0750b8ba50c70ed52c169252d014a9fd43c722bf32dd9d` | `src/assets/redesign/scenes/placePromo.png` (588,557) | 2층 홍보관(날씨·계절 판 없음) |
| placeRestaurant | 852×1846 | `0e29ce45b4c52bc876ec436ca0cc051b82af8ada034b0f89a745b5fab79dccd5` | `src/assets/redesign/scenes/placeRestaurant.png` (541,979) | 고깃집 식탁(날씨·계절 판 없음) |
| placeWedding | 852×1846 | `90243d65a89c447b2b0e64e50776a9caaccec056d8f2576908bca754b1b1ab1c` | `src/assets/redesign/scenes/placeWedding.png` (561,749) | 예식장(날씨·계절 판 없음) |
