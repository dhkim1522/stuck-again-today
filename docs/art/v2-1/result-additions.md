# 결과 장소와 계절 그림 15장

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
