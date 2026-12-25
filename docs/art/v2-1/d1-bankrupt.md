# D1 파산한 날 밤

- 2026-12-25, OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 같은 방의 밤 장면(`src/assets/redesign/scenes/homeNight.png`)을 구도·화풍 기준으로 넣었고 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 대상은 `src/assets/redesign/scenes/specialBankrupt.png`다. 재기 판에서 파산이 정해진 날(결산 확인으로 `bankrupt` 기록이 남은 날) 그 기록 시각부터 자정까지 집에 있으면 나온다. 다음 날부터는 평소 집 장면이다. 쉬는 기간이어도 나온다. 비·눈 오는 밤에는 같은 원화의 창 안에 기존 빗줄기·눈을 덧그린다(`specialBankruptRain`·`specialBankruptSnow`). 투룸으로 이사한 판에서는 방이 달라 평소 장면이 나온다([장면 목록](../../../src/data/scenes.ts), [특별한 때](../../../src/ui/moments.ts), [원화 고르기](../../../src/ui/sceneRedesign.ts)).
- 조건은 저장되는 재기 기록(`account.recovery.events`)의 날짜·시각·나이에서만 읽는다. 이야기 2 「바닥에서 사흘」의 상태는 보지 않는다. 그래서 새로고침하거나 이어하기로 다시 열어도 같은 밤에는 같은 장면이다.
- 원본 PNG(853×1844)의 SHA-256은 `dee07bbe20b7ba9d04b8570bcf58c24e925aed33881974d04ea5e65a37eb7986`다. 원본 파일은 저장소에 넣지 않는다.
- 요청은 [그림 요청서 D1](../../game-2.0/revamp/6-art-briefs.md#d1-파산한-날-밤)이다. 결과와 요청의 차이: 스탠드·방 불·모니터가 꺼졌고 머그잔 하나만 남았다. 창밖 동네 불빛이 책상에 푸르게 떨어진다. 사람·손·글자·압류 딱지·술병·약은 없다. 왼쪽 스탠드, 창과 블라인드, 창가 화분, 오른쪽 책장 자리는 `homeNight`와 겹쳐 보아 같은 자리다(창 다각형도 같아 비·눈 영역을 그대로 쓴다).
- 변환: 내용은 고치거나 덧그리지 않았다. sharp(libvips) `lanczos3`로 가운데를 기준 삼아 390×844로 줄이고 알파를 뺀 PNG(압축 9, adaptive filtering)로 저장했다. 결과는 62,735색, 399,736바이트다.
- 결산 공유 카드 사진은 도트 장면만 쓰므로 이 그림은 쓰이지 않는다. 효과음은 따로 두지 않았다.
- 교체 시: 대상 파일 하나와 이 기록의 원본 SHA-256, `tests/fixtures/art/provenance.json`의 해시만 바꾼다.
- 확인: `npx vitest run src/ui/recoveryMoments.test.ts`, `npm run build:chapters && node tests/chapter-recovery-scenes-check.mjs`(실제 2.0 빌드에서 엔진으로 만든 재기 저장을 이어하기로 열고 장면 원화를 픽셀로 견준다). 캡처 [390](../../screens/game-2.0/recovery-scenes/wired-390.jpg) · [320](../../screens/game-2.0/recovery-scenes/wired-320.jpg).
