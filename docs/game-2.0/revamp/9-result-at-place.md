# 고른 뒤, 그 장소에서 결과 보기

사용자 결정(2026-12-26). 새 판(life-v3)에만 쓴다. `cdfeadc4`에 넣은 「같은 창에서 바로 결과」 방식은 이 순서로 바꾼다.

## 순서

1. 고르면 카드가 닫힌다. 선택은 고른 순간 한 번만 저장한다.
2. 시간이 걸리는 선택은 화면이 어두워지고 시계가 걸린 시간만큼 감긴다.
3. **그 일이 있었던 장소**의 장면이 밝아진다. 시계 옆 장소 이름도 그곳이다.
4. 그 장면 위에 결과 문장과 쓴 돈이 함께 나온다. 읽는 동안 게임 시간은 멈춘다.
5. 화면을 누르면 닫히고 시간표의 장소로 돌아와 시간이 다시 흐른다.

시간이 걸리지 않는 선택(답장, 거절, 넘기기)과 그 자리에서 하는 일(통화, 집 정리)은 지금 장면 위에 결과를 보여 준다. 장소 그림이 없다고 집이나 회사로 대신하지 않는다. 그림이 없으면 만든다.

## 장소 그림

세로 390×844 도트. 화풍은 `src/assets/redesign/scenes/`와 같다. 주인공은 그리지 않는다. 실내는 창밖이 보이지 않게 해 낮·밤·계절에 함께 쓴다. Codex가 만든다.

| 이름 | 장소 | 쓰는 카드 |
|---|---|---|
| `placeRestaurant` | 고깃집 식탁 | meetup, coworker-dinner, 동기 재회 저녁, 사흘의 친구 |
| `placeGym` | 동네 헬스장 | gym-text |
| `placeClinic` | 병원 대기 복도 | first-checkup, checkup-two-stars, knee-stairs, friend-cast, 가족 병원 동행 |
| `placeMoving` | 상자가 쌓인 이삿집 | friend-moving |
| `placeFuneral` | 장례식장 접객실 | obituary-text |
| `placeLibrary` | 도서관 대출대 | library-card |
| `placeContest` | 노래자랑 무대 | song-contest |
| `placePromo` | 2층 홍보관 | free-tissue |
| `placeLaundry` | 세탁소 | laundry-coat |
| `placeBloodBus` | 헌혈 버스 안 | blood-donation |
| `placeCafe` | 카페 자리 | 소개팅, 같이 차 마시기, 다시 만난 사람 |
| `placeWedding` | 예식장 | 결혼식 참석 |
| `placeMeeting` | 주주총회장 | 주총 참석 |
| `placeEmptyHome` | 둘러보는 빈집 | lease-visit |
| `placeHallway` | 집 앞 복도와 계단 | doorstep-cat, fire-alarm |
| `placeDiner` | 동네 밥집 | flyer-face |
| `placePark` | 정자가 있는 공원 낮 | park-exercise, janggi-coffee, paper-plane, 이웃과 만남 |
| `placeExit` | 지하철 출구 앞 낮 | exit-three |
| `placeCrossing` | 학교 앞 건널목 낮 | crossing-flag |
| `placeBlossom` | 벚꽃 한 그루가 선 길 낮 | spring-one-tree |

동네 걷기(checkup-clean, wrist-band, 사진 이야기, 같이 동네 한 바퀴)는 이미 있는 골목 장면을 쓴다. 바깥 그림은 비 오는 날과 겨울에 어긋날 수 있으므로 연결할 때 카드가 뜨는 날의 날씨와 계절을 대조하고, 필요한 변형만 더 만든다.
