# 이야기 카드 검수 화면

[preview.tsx](preview.tsx)는 점심 내기(`src/ui/lunchBet.ts`)와 수익 인증방(`src/ui/proofRoomText.ts`)의 글을 실제 `BlindDateCard`와 `Stage`로 띄운다. 게임을 처음부터 플레이하지 않고 채워진 종목 이름, 순위 문장과 줄바꿈을 본다.

- `#offer` 첫 점심 내기 제안, `#result` 첫 종목을 고른 날 20시 결과, `#room` 초대를 받아들인 다음 날 공지
- 캡처는 390×844와 320×568이다. 판 시드는 파일 안에 고정했다.
- 휴대폰 그림을 시각에 맞춰 고르는 일은 `App.tsx`가 맡으므로 이 화면의 그림은 기본 그림이다. 카드가 열리고 닫히는 흐름은 `tests/lunch-bet-play.mjs`와 `tests/proof-room-story-play.mjs`가 본다.

`npm run dev:chapters`처럼 `chapters` 모드로 실행하는 Vite 진입 HTML에서 이 파일을 불러오면 다시 볼 수 있다.
