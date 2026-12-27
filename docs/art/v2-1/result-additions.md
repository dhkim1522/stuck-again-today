# 결과 장소와 계절 그림 32장

2026-12-27에 인계받은 프로젝트용 OpenAI 내장 ImageGen 원화다. 외부 이미지와 상표를 쓰지 않았으며 이 게임에서 사용한다. 원본 PNG는 저장소에 올리지 않는다. [기존 그림과 대조한 기록](../../../handoff/features/v2-1-result-art.md)

- #320의 선택 결과에 친구 집과 찻집, 비 오는 밤의 공원과 정류장, 계절과 비에 따라 달라지는 역 입구를 그렸다. 실내에서는 목발과 찻잔, 실외에서는 정자와 전철 표지를 기준으로 장소를 구분한다.
- 상한가 날 기존 둥근 달과 별똥별을 유지한 채 젖은 길과 눈 덮인 길을 그렸다. 차 안에서는 앞유리 너머로 달과 젖은 강변 도로가 보인다.
- 해원과 걷는 공원, 소개팅 상대와 걷는 겨울 골목, 겨울 경마장, 5월 인증방의 휴대폰은 주인공이 보는 구도로 그렸다.

각 원화 이름에 `.png`를 붙여 `art-inbox/`에 두고 [변환 도구](../../../scripts/art/import-v21-art.mjs)를 `npm run art:v21 -- placeFriendRoom`처럼 실행한다. sharp의 lanczos3로 가운데를 맞춰 cover로 줄이고 알파를 제거했다. 장면은 PNG 압축 9와 adaptive filtering을 적용했고 나머지는 WebP 품질 90으로 저장했다. 전환 컷은 정지화 한 장이다.

| 원화 | 원본 크기 | 원본 SHA-256 | 제품 파일 | 크기 |
|---|---|---|---|---|
| placeBusStopRainNight | 852×1846 | `862bff5d6d1791c1c7d809c541b7d26e770b761bd6772af0557e82a99c585c34` | `src/assets/redesign/scenes/placeBusStopRainNight.png` | 390×844 |
| placeFriendRoom | 852×1846 | `4649ba223503f8f91cf70b8a0abbd49c694b162c0acb960e307cffc7c26da638` | `src/assets/redesign/scenes/placeFriendRoom.png` | 390×844 |
| placeParkRainNight | 852×1846 | `09b2e3170236466350fbc19d7395c811e81ae51497e629d491673cf103b2bbf2` | `src/assets/redesign/scenes/placeParkRainNight.png` | 390×844 |
| placeTeaHouse | 852×1846 | `fdc610c4074369e5af8daa01df3bfa0484e255d4136813904bb536ebb33ad4c8` | `src/assets/redesign/scenes/placeTeaHouse.png` | 390×844 |
| placeStationNight | 852×1846 | `da9e233aa93220269a1adbaceb0f338dd1123e5daf6477bea196b09a30b31d4b` | `src/assets/redesign/scenes/placeStationNight.png` | 390×844 |
| placeStationNightWinter | 852×1846 | `3a3ed102fcfff122c534d6e0e7ca9ee0eaeddf0dc06b647d49c37db0683c44de` | `src/assets/redesign/scenes/placeStationNightWinter.png` | 390×844 |
| placeStationRainNight | 852×1846 | `fc803203630343d2cd9a546323b06953b4f5b521709a3d3b30d1bfa56d55a13e` | `src/assets/redesign/scenes/placeStationRainNight.png` | 390×844 |
| placeStationRainNightWinter | 852×1846 | `5573b104fc397aad12bc269cc22f82d5bb30316d65ae87b995584949693b079c` | `src/assets/redesign/scenes/placeStationRainNightWinter.png` | 390×844 |
| specialLimitUpCar | 853×1844 | `53527bc55c88368b70430ebc014933ec4a6854a40b662d55ef8efe0e210d4936` | `src/assets/redesign/scenes/specialLimitUpCar.png` | 390×844 |
| specialLimitUpRain | 852×1846 | `4bd0a2a917f3b11397cb537c0908192704f84bff5e17b892bac4bc6607e4871a` | `src/assets/redesign/scenes/specialLimitUpRain.png` | 390×844 |
| specialLimitUpSnowWinter | 852×1846 | `5c35ecfd6c68c286f3962633b426cbbe82db0a23debf60593374921eecdbb8cc` | `src/assets/redesign/scenes/specialLimitUpSnowWinter.png` | 390×844 |
| blindDateWalkWinter | 1881×836 | `55fa23eb6ebc1f3e029e8b407c7df2fac414b254b8fde5edee122875475c8e44` | `src/assets/events/blindDateWalkWinter.webp` | 900×400 |
| reunionWalkPark | 1881×836 | `76d1657fed3ab0be04252564d22cc75c656580e702d0da7237980e45aac9b920` | `src/assets/events/reunionWalkPark.webp` | 900×400 |
| racecourseCardWinter | 1220×1289 | `ff44cad2a61aa8cb44874dab180886647487f2bba224da50a2a5f28876482321` | `src/assets/weekend/racecourse-card-winter.webp` | 212×224 |
| proofRoomMay | 853×1844 | `7ba192a40857fedf057e31a5333a3a845a0d548b26e3980c2166ee25e8242e31` | `src/assets/chapter-interlude/proofRoomMay.webp` | 195×422 |

## 밤 공원과 카드 결과 장소 8장

2026-12-28에 같은 조건으로 인계받았다. 원화는 `art-inbox/cards2/`에 두고 같은 도구와 설정으로 변환했다. [기존 그림과 나란히 놓은 비교표](../../screens/game-2.0/result-at-place/result-art-comparison-2.jpg)

- 맑은 밤 공원은 비 오는 밤 공원과 같은 정자·가로등 구도에 비를 걷고 초록 잎을 그렸다. 겨울판은 잎이 지고 소나무만 초록이며 눈은 없다.
- 돌잔치 뷔페, 미용실, 안경점, 치과, 정비소, 파출소는 생활 카드 결과의 소품(케이크와 풍선, 염색 그릇, 시험테, 엎어 둔 견적서, 리프트 위 승용차와 새 타이어, 접수대의 갈색 지갑)으로 장소를 알아보게 했다. 실내는 창밖을 보이지 않게 해 시간대와 날씨에 묶이지 않는다.

| 원화 | 원본 크기 | 원본 SHA-256 | 제품 파일 | 크기 |
|---|---|---|---|---|
| placeParkNight | 852×1846 | `e5b2821725717012665aa746fe9bf75b35fd79dc8680ebab596aa51c4b42873e` | `src/assets/redesign/scenes/placeParkNight.png` | 390×844 |
| placeParkNightWinter | 852×1846 | `24575be88fb626d88ffd35551626f4af34a4ddd07c4c105f37f18ab9f27edd67` | `src/assets/redesign/scenes/placeParkNightWinter.png` | 390×844 |
| placeBirthdayHall | 852×1846 | `d84f382dc869c185ce33adf8fcb2edeb1372c373fa1b438a96f08df016b8f467` | `src/assets/redesign/scenes/placeBirthdayHall.png` | 390×844 |
| placeHairSalon | 852×1846 | `b768c831f1370edd7b39928110ed0c2034f7da474c2b65dbe61d272f0450fd53` | `src/assets/redesign/scenes/placeHairSalon.png` | 390×844 |
| placeOptician | 853×1844 | `be4de1a6050957b94b7354294fe21f59c226b8a04f31b5920c1a952d59b195a2` | `src/assets/redesign/scenes/placeOptician.png` | 390×844 |
| placeDentist | 852×1846 | `f12149481e9ad9a567ed8301e4ed5cf4145cac00061a6b5a0b424b432a54f309` | `src/assets/redesign/scenes/placeDentist.png` | 390×844 |
| placeCarInspection | 852×1846 | `5993f6aecd1d5ca64658ace958e3675ad5ec9db46c316003dd94562c8f115216` | `src/assets/redesign/scenes/placeCarInspection.png` | 390×844 |
| placePoliceBox | 853×1844 | `24a21bfa90f5bca01b6295e96a627b9b0da972b00d3586dbe675dd99ec18d7f7` | `src/assets/redesign/scenes/placePoliceBox.png` | 390×844 |

## 식당·마트·빵집·지하철·낮의 역 앞·작은 공연장 8장

2026-12-28에 같은 조건으로 인계받았다. 원화는 `art-inbox/cards2/`에 두고 같은 도구와 설정으로 변환했다. [기존 그림과 나란히 놓은 비교표](../../screens/game-2.0/result-at-place/result-art-comparison-3.jpg)

- 전골집, 국숫집, 요즘 식당(마라탕), 마트 계산대, 빵집, 지하철 객차, 작은 공연장은 생활 카드 결과의 소품(버너 위 전골, 곱빼기 국수, 연근과 청경채를 올린 마라탕, 라면 두 봉지와 달걀 한 판, 딸기 케이크와 초, 파란 긴 의자, 마이크와 통기타)으로 장소를 알아보게 했다. 실내는 창밖을 보이지 않게 했다.
- 낮의 역 앞은 맑은 하늘과 여름 잎·수국이 보이는 바깥 그림이다. 겨울 맑은 낮은 아래 겨울판을 쓰고, 흐림·비·눈 오는 낮은 지하철 출구 판으로 대신한다.

| 원화 | 원본 크기 | 원본 SHA-256 | 제품 파일 | 크기 |
|---|---|---|---|---|
| placeHotpotDiner | 853×1844 | `1943eb88a7d8a6108584a5fb40264c5fbce80c028f1f749e321cc896b941f2c5` | `src/assets/redesign/scenes/placeHotpotDiner.png` | 390×844 |
| placeNoodleStall | 852×1846 | `aa427e22d99f85d35bb148a3abc0435d2b4e96c3881b7b5cef28320d2a39f0d3` | `src/assets/redesign/scenes/placeNoodleStall.png` | 390×844 |
| placeMalaDiner | 853×1844 | `18d9efa4e245b97d7fff2e5c3939e41730e7193d0c10ea9a33441d81f7b8036d` | `src/assets/redesign/scenes/placeMalaDiner.png` | 390×844 |
| placeMart | 853×1844 | `c6442a9216309da5ddbe76e42aefcb0700307733262e4d610c8d12c11be5af79` | `src/assets/redesign/scenes/placeMart.png` | 390×844 |
| placeBakery | 853×1844 | `46222697166a9bb32ff2f4388e2f91c674095ff0dfecf7a82088a677e3c25655` | `src/assets/redesign/scenes/placeBakery.png` | 390×844 |
| placeSubway | 853×1844 | `d4381554222c132d5bb3a94bb54166ae99e14db4f96587073ea54bc04a118d64` | `src/assets/redesign/scenes/placeSubway.png` | 390×844 |
| placeStationDay | 852×1846 | `330e4d3c22c1df1608f962c97c9daae2255c634eb18f6053b0d9599f80949563` | `src/assets/redesign/scenes/placeStationDay.png` | 390×844 |
| placeSmallStage | 853×1844 | `23cd12b453570395c33b26c2a9af023d1ba2a1a2bbba7d21ba0ed22092e6dc3f` | `src/assets/redesign/scenes/placeSmallStage.png` | 390×844 |

## 겨울 맑은 낮의 역 앞 1장

2026-12-28에 같은 조건으로 인계받았다. 원화는 `art-inbox/cards2/`에 두고 같은 도구와 설정으로 변환했다. [기존 그림과 나란히 놓은 비교표](../../screens/game-2.0/result-at-place/result-art-comparison-4.jpg)

- 겨울 달 맑은 낮의 역 앞이다. 낮의 역 앞과 같은 지하철 입구·편의점·빵집 자리에 수국이 빠지고, 벽 덩굴과 가로수가 잎 없이 앙상하며 보도에 빈 가지 그림자가 깔린다. 눈은 없다.

| 원화 | 원본 크기 | 원본 SHA-256 | 제품 파일 | 크기 |
|---|---|---|---|---|
| placeStationDayWinter | 852×1846 | `6b1225679e9c2688a8f7cbe90f052c44263df3a289b029e7486e2a3c345fa907` | `src/assets/redesign/scenes/placeStationDayWinter.png` | 390×844 |
