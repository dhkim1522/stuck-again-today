# 폐점한 카페와 물류 로봇 수주

모든 이미지는 시안용이다. `render.py`를 macOS에서 `uv run --with pillow python render.py`로 실행하면 재생성된다.

- 카페는 195×422 도트를 두 배로 저장한 390×844 WebP다. 첫 만남 그림 `src/assets/events/lifeBlindDateMeet.jpg`에서 펼친 메뉴판, 꽃가지 무늬의 내 찻잔, 파란 잎 무늬의 맞은편 찻잔, 유리병을 가져왔다. 기존 엔딩 배경은 `src/assets/ending/freeMorning.webp`다.
- `closing-visit`의 실제 활동 기록에 따라 `together`, `alone`, `walk`를 쓴다. 혼자 들른 판은 같은 탁자에 꽃무늬 잔만 있다. 걸은 판은 가게 밖에서 유리문 뒤의 불이 꺼진다. 켜진 상태는 `cafe-walk.webp` 위에 같은 크기의 `cafe-walk-light.png`를 포갠다. 기존 엔딩의 화면 가림이 걷힌 뒤 450ms 유지하고 240ms에 걸쳐 한 번 소등한다. 움직임 줄이기에서는 꺼진 기본 그림을 바로 쓴다. 메시지·미방문 기록은 기존 엔딩을 따른다.
- 로봇친구(`robot-chingu`)에 일어날 수 있는 `robot-order` 사건은 `rumor`에서 `signed` 또는 `test`로 갈린다. `src/data/events.ts`의 두 뉴스는 시범 운행 영상과 500대 공급 발표다. 원래 공통 그림 `src/assets/events/robotNight.jpg`의 물류센터를 인화 사진으로 넣었다. 소문은 봉한 서류, 공식 발표는 같은 탁자에서 펼친 공급 계약서와 인영이다. 해명에는 기존 그림을 쓴다.
- 시장 그림은 900×400이다. `robot-signed.webp`에는 최종 인영이 있다. `robot-seal.png`는 같은 크기의 투명 레이어이며, 그림 표시 시 0→18 원본 px 내려와 한 번 찍고 위로 12px 들리며 사라진다. 460ms 내외로 끝낸다. 움직임 줄이기에서는 레이어를 생략한다.
