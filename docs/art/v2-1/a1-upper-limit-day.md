# A1 상한가 날 퇴근길

- 2026-12-25, OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 같은 동네의 맑은 밤 장면(`src/assets/redesign/scenes/nightClear.png`)을 화풍 기준으로 넣었고 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 대상은 `src/assets/redesign/scenes/specialLimitUp.png`다. 가진 종목이 상한가를 친 날, 맑거나 흐린 날의 걸어서 퇴근하는 길(`specialLimitUp`, 겨울은 같은 원화에 겨울 색을 덧입힌 `specialLimitUpWinter`)에 나온다. 비·눈 오는 날과 자가용 퇴근은 이 그림을 쓰지 않는다([장면 목록](../../../src/data/scenes.ts), [원화 고르기](../../../src/ui/sceneRedesign.ts)).
- 원본 PNG(852×1846)의 SHA-256은 `085e47ec00f5b229e11b1003bf6075b6591763390dfc9e0ccd5a5c8505fd1287`다. 후보 원본 파일은 저장소에 넣지 않는다.
- 요청문은 [상한가 날 원화 요청문의 3안 큰 달](../../screens/game-2.0/upper-limit-day/image-prompt.md#3안-큰-달-확정-방향-손-없음)이다.
- 결과와 요청의 차이: 요청은 달이 "화면 폭의 절반쯤"이었지만 결과의 달 원판은 폭의 약 28%이고, 계단식 후광까지 합쳐야 절반쯤(약 47%)이다. 별똥별은 6개로 요청(5~6개) 안이다. 사람·손·소매·폰·글자는 없다. 위 95px은 빈 하늘이다. 담 위 검은 고양이, 오른쪽 전봇대와 가로등, 마른 골목은 요청대로 나왔다.
- 변환: 내용은 고치거나 덧그리지 않았다. sharp(libvips) `lanczos3`로 가운데를 기준 삼아 390×844로 줄였다(비율 차이로 세로 약 1px이 잘린다). 알파를 빼고 PNG(압축 9, adaptive filtering)로 저장했다. 같은 동네의 다른 장면(가로 이웃 화소 차이 평균 16~26)과 선명도가 비슷한 방식을 골랐다(lanczos3 19.9, mitchell 16.0, cubic 18.0). 결과는 76,875색, 439,380바이트로 기존 장면(약 8만~11만 색, 40만~60만 바이트)과 비슷하다.
- 교체 시: 다른 후보로 바꿀 때는 위 대상 파일 하나와 이 기록의 원본 SHA-256, `tests/fixtures/art/provenance.json`의 해시만 바꾼다. 코드는 원화 내용에 의존하지 않는다.
- 확인: `node tests/chapter-upper-limit-day-check.mjs`(실제 2.0 빌드에서 계절·날씨·자차별 퇴근길과 집 장면의 원화를 픽셀로 견주는 검사). [검수 기록](../../../handoff/features/v2-1-art-1.md)
