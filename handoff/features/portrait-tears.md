# 매우 슬픔의 눈물

당일 투자 손실이 5만 원 이상인 날, 내 정보에서 이마를 짚은 주인공의 안경 아래로 눈물 한 줄기가 흐른다. 내 정보에서 옷장을 열어도 눈물은 같은 쪽 뺨에 보인다. 로비는 확정한 차림으로 퇴근길에 선 원래 자세를 사용한다.

- 기존 매우 슬픔 시트의 의상 세 가지와 액세서리 세 가지 조합에 눈물을 그렸다. [같은 차림으로 전후 비교](../../docs/screens/game-2.0/portrait-tears/before-after.png)
- 캐릭터의 기분은 기존 당일 투자 손익을 읽는다. 저장 형식과 옷장 적용 흐름은 [로비 주인공과 옷장](lobby-wardrobe-sync.md)을 따른다.

## 검수

- Chrome 320×568과 390×844의 내 정보에서 투자 손실 5만 원을 재현하고 옷장에서 아홉 차림을 확인했다. 첫 시안에서 흐리게 보이던 눈물의 폭과 끝에 고인 방울을 키운 뒤 두 화면에서 다시 확인했다. [320 화면](../../docs/screens/game-2.0/portrait-tears/in-game-320.png) · [390 화면](../../docs/screens/game-2.0/portrait-tears/in-game.png) · [아홉 차림 비교](../../docs/screens/game-2.0/portrait-tears/actual-scale-comparison.png)
- 최종 그림은 245,318바이트다. 챕터 빌드와 타입 검사, 게임 자동 테스트 589개가 통과했다. 모바일 크기는 데스크톱 Chrome으로 확인했다.
