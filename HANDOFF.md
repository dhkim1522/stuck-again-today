# 오늘도 물렸다 인수인계

## 2026-11-18 공개판

- 기존 공개 Cloudflare Worker `stuck-again-today`에 새 디자인을 배포했다. 배포 버전은 `a8946317-59b3-4d36-9e0e-3486f7d64e66`, 브라우저 번들은 `index-lckqhoKe.js`다. [공개 게임](https://stuck-again-today.dhplay.workers.dev/)
- 공개판은 `wrangler.public.jsonc`로 `dist/public`을 배포한다. Vite의 `public` 모드와 기존 공개 API를 사용했다. [공개 API](https://stuck-again-today-api.dhplay.workers.dev/api)
- A안의 새 도트 배경 21장과 주인공 스프라이트 5장을 연결했다. 펜 수채화 이벤트 삽화 85종을 사건 창·도감·결산 공유 카드에서 같은 파일로 불러온다. [디자인 기준과 에셋 위치](handoff/design.md#확정된-것)
- 본문·금액·버튼에 Pretendard를 적용하고 주요 버튼과 매수·매도·비활성 상태를 정리했다. 폰을 쥔 손과 운전대 위 손을 새 배경에 맞췄다. 앱 아이콘과 링크 미리보기도 갱신했다.
- 타입 검사와 테스트 313개, 공개 빌드를 통과했다. 배포 URL에서 받은 JS·실적 쇼크 컷·글꼴이 공개 빌드 파일과 일치하고 공개 API에 정상 응답이 오는 것을 확인했다. [실적 쇼크 바로 보기](https://stuck-again-today.dhplay.workers.dev/?v=20261118-redesign#1410-d40-art.earnings.miss-still)

## 다음 확인

- 실제 폰에서 첫 시작, 게임 내 폰 열기, 뉴스 사건 창, 결산 공유를 확인한다.
- 좌우 여백은 `App.tsx`가 390×844 스테이지를 비율 유지로 맞추고 확대 배율을 0.5 단위로 내릴 때 생긴다. 모바일 Chrome에서 390×844는 한쪽 0px, 430×750은 약 42px이었다. 레이아웃을 가용 높이와 너비에 맞추는 방안을 검토한다.

작업 역할과 검수 도구는 [메인 인수인계](handoff/main.md)를 참고한다. 새 Codex 채팅은 [프로젝트 지침](AGENTS.md)과 [역할 설정](.codex/agents/)을 사용한다.
