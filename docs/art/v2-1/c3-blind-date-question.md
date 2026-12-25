# C3 35세, 주말 산책 끝에 돌아보며 묻는 소개팅 상대

- 2026-12-25, OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. C1·C2를 같은 사람의 기준으로 넣었고 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 대상은 새 파일 `src/assets/events/blindDateQuestion.webp`다. 35세 「앞으로도 만날까요」(`relationship`)에 쓴다([소개팅 카드](../../../src/data/blindDateCards.ts), 고르는 곳은 [cardCopy](../../../src/ui/blindDate.ts)).
- 원본 PNG(1881×836)의 SHA-256은 `a7b02302ce70921c159abf88d5402b891112cc2ce122165136fc4473fdea05dc`다. 원본 파일은 저장소에 넣지 않는다.
- 요청은 [그림별 설명서](../../game-2.0/revamp/6-art-briefs.md)의 「상대의 모습」과 C3다.
- 결과: 눈 쌓인 저녁 산책길, 돌담과 가로등 곁에서 회색 코트와 크림색 목폴라 니트를 입은 여성이 어깨 너머로 돌아보며 웃는다. 어깨를 조금 넘는 검은 머리와 보는 쪽에서 오른쪽 눈 밑의 점이 C1·C2와 이어진다. 멀리 언덕과 탑, 켜진 가로등 줄이 있다. 주인공의 손과 글자, 포옹·입맞춤·반지는 없다.
- 카드와 맞춰 본 것: 카드는 산책한 주말 다음 월요일 08:05 사무실에서 뜬다. 처음 뜨는 날은 2032년 1월이나 2월이고(시드 300개씩 v1·v2·v3와 예전 판으로 계산), 답하지 않으면 판 끝(2033년 1월)까지 남는다. 그래서 그림은 「떠올린 주말」로 쓰고, 보는 날이 겨울(12~2월)일 때만 이 그림을, 3~11월에는 예전 휴대폰 그림(`lifeMessages.jpg`)을 그대로 보인다. 새 판(life-v3)의 글은 「주말 산책 끝에 그 사람이 물었다. 앞으로 어떻게 만나고 싶으냐고. 아직 답을 하지 못했다.」로 바꿨고, 예전 판(life-v1·v2)의 글과 선택·기록은 그대로다.
- 변환: 내용은 고치거나 덧그리지 않았다. 원본 비율이 2.25라 잘라 낸 곳 없이 sharp(libvips) `lanczos3`로 900×400으로 줄이고 알파를 뺀 뒤 WebP(품질 90, effort 6)로 저장했다. 131,700바이트.
- 확인: `npm run build:chapters && node tests/chapter-romance-art-check.mjs question,question-v3,question-april,question-april-v3`로 실제 2.0 빌드의 카드를 예전 판·새 판, 1·2월과 4월, 390·320 폭에서 캡처했다. 카드는 그림 전체(`contain`)가 보인다. [390 캡처](../../screens/game-2.0/romance-art/question-390.jpg), [320 캡처](../../screens/game-2.0/romance-art/question-320.jpg), [검수 기록](../../../handoff/features/v2-1-art-1.md)
