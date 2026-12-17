# 아침 승강장

- 2026-12-17, OpenAI 내장 ImageGen으로 이 프로젝트를 위해 생성. 게임의 출근 장면을 참고했고 외부 이미지나 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 대상은 `src/assets/chapter-interlude/platform.webp`와 `platform-motion.webp`다. 29세의 출근길과 55세의 마지막 출근을 앞둔 회고에서 같은 그림을 사용한다.
- 원본 PNG의 SHA-256은 `1283fec08b8038a3e0f9d80de7a4d5fdd58f252140a66aec989c2b7931fc7baa`다.
- 생성 요청 요약은 “crowded Korean morning subway platform at standing eye level in first person, backs and shoulders of commuters, train, morning sunlight, detailed atmospheric pixel art, lower caption space, no text or UI”이다.
- 195×422로 축소한 뒤 왼쪽 앞사람의 가방이 바닥 위에서 끊어져 보이는 부분을 발견했다. 상단 중앙의 150×324 영역을 다시 195×422로 맞췄다. 천장 전등의 밝기만 미세하게 바뀌도록 무손실 WebP 루프로 저장했다. 정지화는 첫 프레임이다.
- [검수 기록](../../../handoff/features/art-provenance.md)
