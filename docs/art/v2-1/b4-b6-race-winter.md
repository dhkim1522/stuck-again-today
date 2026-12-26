# B4~B6 겨울 경마장과 겨울 승패 컷

- 2026-12-25, OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 지금 경마장(`racecourse-portrait.webp`)과 승패 컷(`race-win.webp`, `race-lose.webp`)을 구도·화풍 기준으로 넣었고 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 요청은 [그림별 설명서](../../game-2.0/revamp/6-art-briefs.md#검수에서-더해진-그림-16장-2026-12-25)의 B4~B6이다. 원본 PNG는 저장소에 넣지 않는다. 메인이 세 장을 보고 채택했다.

## 붙인 그림

| 원본 | 원본 크기 | 원본 SHA-256 | 파일 (바이트) | 나오는 때 |
|---|---|---|---|---|
| B4-1 | 852×1846 | `a3967faaf9ac450cb737ecfd9e92f9f4cd83c1bb9dbd2f551ebc98b12fb44713` | `src/assets/weekend/racecourse-winter.webp` (51,906) | 겨울(12~2월) 주말 경마장 배경 |
| B5-1 | 1219×1290 | `51015d35b612ea4b6cc15fe621139cc715fae876c961dbc425c211e80d5114bc` | `src/assets/weekend/race-win-winter.webp` (252,278) | 겨울에 돈을 건 말이 이겼을 때 |
| B6-1 | 1219×1290 | `f11f28e02530d12769be41a147461b8fe9da5a28c8f7c9425cd3752162651a57` | `src/assets/weekend/race-lose-winter.webp` (208,222) | 겨울에 돈을 건 말이 졌을 때 |

- 결과: B4는 지금 경마장과 같은 난간·관중석·경주로 자리에 잎 없는 나무, 누런 잔디, 옅은 겨울 하늘이다. 말과 레인은 그림 위에 게임이 그리므로 경주로 위치가 맞아야 하는데, 390·320 경주 화면에서 레인이 경주로 위에 놓인다. B5는 외투와 목도리 차림의 관중과 빈 마권, B6은 파란 의자 아래 구겨진 마권이다. 말 번호와 글자는 없다.
- 변환: 내용은 고치거나 덧그리지 않았다. B4는 sharp(libvips) `lanczos3`로 390×845로 줄이고(cover), B5·B6은 원본 크기 그대로 두고 알파를 뺀 뒤 WebP(품질 86, effort 6, smartSubsample)로 저장했다. 승패 컷은 지금 컷과 같은 1219×1290이다.

## 고르는 규칙

- [게임 화면](../../../src/ui/App.tsx)이 그날의 계절(`seasonOf`)이 겨울이면 [경마 화면](../../../src/ui/WeekendRace.tsx)에 `winter`를 넘긴다. 화면은 `data-season="winter"`를 달아 [배경](../../../src/ui/weekend-race.css)을 B4로 바꾸고, 결과 컷을 B5·B6으로 고른다. 봄·여름·가을은 지금 그림 그대로다.
- 결과 그림은 결승 뒤 정해진 시간만 보인 뒤 정산으로 넘어간다. 그림이 늦게 오면 달리던 장면을 그대로 두는 지금 규칙을 그대로 쓴다.
- 경주 결과·배당·정산과 저장은 바뀌지 않는다. 계절은 그림만 고른다.

## 확인

- `npm run build:chapters && node tests/weekend-race-play.mjs`: 실제 2.0 빌드에서 1월 첫 금요일 저장으로 경마장에 가서, 결과 그림이 겨울 판(`race-win-winter`, `race-lose-winter`)이고 원본 크기로 디코딩됐는지, 경주 화면이 `data-season="winter"`와 겨울 배경인지 본다. 3월 경주 한 번은 겨울 그림이 아닌지 본다. 390과 320을 한 번에 돈다.
- 캡처: [겨울 경마장·적중·낙첨 390](../../screens/game-2.0/weekend-race/winter-390.jpg) · [320](../../screens/game-2.0/weekend-race/winter-320.jpg), [검수 기록](../../../handoff/features/v2-1-art-1.md)
- 남은 일: 주말 장소 고르기 카드의 작은 경마장 그림(`racecourse-card`)은 겨울 판이 없어 겨울에도 지금 그림이다.
- 원화를 같은 이름으로 다시 받으면 `npm run art:v21 -- B4-1 B5-1 B6-1`로 다시 넣고 위 검사와 `npm run test:assets`를 다시 돌린다.
