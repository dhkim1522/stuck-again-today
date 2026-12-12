# 한국 등급분류 제출용 기능 자료

등급분류에 사용할 사실과 장면을 정리했다. 신청자의 공식 등급·번호와 양쪽 스토어의 최종 설문 응답을 제출 기록에 함께 적는다.

## 게임 진행

월급으로 살림을 꾸리는 29세 직장인이 67세에 은퇴할 때까지의 주식 인생을 다룬다. 화면의 선택지를 터치해 출근하고, 장중 속보를 읽고, 종목 상세에서 주문을 고른다. 하루가 끝나면 20시 결산에서 투자 손익과 생활 지출을 확인한다. 로비의 `이어하기`에서 같은 기기에 저장한 기록을 연다.

## 가상 주식 거래와 주말 경마

| 심사 항목 | 실제 게임 동작 |
|---|---|
| 가상 주식 | 가상의 종목과 시장에서 게임 원화로 주문한다. 손익은 게임 속 장부와 계좌에 반영된다. |
| 경마 진입 | 주말 장소 목록의 `경마장 가기`에서 별도 화면으로 이동한다. 한 주말에 경주 한 번이 가능하다. |
| 베팅 전 선택 | 출전표에서 네 마리의 최근 성적과 배당을 본다. 한 마리에 5,000원·10,000원·20,000원 중 게임 현금으로 감당할 수 있는 금액을 선택한다. `무료 관전`도 가능하다. |
| 결과 | 선택한 말의 순위에 따라 게임 현금을 잃거나 배당을 받는다. 주말 요약과 월별 가계부에 손익이 기록된다. |
| 재화 이동 | 게임에서 쓰는 원화는 실제 현금과 교환할 수 없다. 경마 선택 화면에는 실물 상품이나 현금 지급 경로가 없다. |

[경마장 게임 설계](../game-2.0/game-design.md#주말-경마장) · [공개판 재생 검수](../../handoff/features/weekend-racecourse.md)

## 첨부 장면 순서

1. [주말 장소 선택](../screens/game-2.0/weekend-racecourse/places-390.png)
2. [출전표와 가상 베팅 선택](../screens/game-2.0/weekend-racecourse/fullscreen/entry-390.png)
3. [경주 진행](../screens/game-2.0/weekend-racecourse/fullscreen/race-390.png)
4. [경주 결과](../screens/game-2.0/weekend-racecourse/fullscreen/result-390.png)와 [낙첨 손실](../screens/game-2.0/weekend-racecourse/lose-390.png)
5. [주말 요약](../screens/game-2.0/weekend-racecourse/fullscreen/summary-390.png)과 [무료 관전](../screens/game-2.0/weekend-racecourse/watch-390.png)

8a8db7d 로컬 2.0을 실제로 조작해 [경마 흐름 영상](media/weekend-race-evidence.mp4)을 만들었다. 영상은 주말 장소, 출전표, 가상 베팅, 경주, 적중 요약, 월별 경마 수입을 담는다. 브라우저 재생에서 낙첨과 무료 관전, 앱을 다시 연 뒤 한 번만 정산되는 흐름도 확인했다. 전체 신청 영상에는 로비, 첫날 가상 거래·20시 결산, 경마의 손익과 무료 관전까지 포함한다. [등급분류 신청 자료](https://www.law.go.kr/LSW/lsSideInfoP.do?docCls=jo&joBrNo=00&joNo=0009&lsiSeq=279203&urlMode=lsScJoRltInfoR)

## 스토어별 확인

- Google Play 한국 배포 안내는 모의 도박 요소가 있는 게임에 게임위 등급분류 증명을 요구한다. 제출할 기능 기준으로 신청 경로를 확인하고 번호를 등록 자료에 연결한다. [Google Play 한국 배포 기준](https://support.google.com/googleplay/android-developer/answer/6223646)
- App Store Connect에 가상 베팅과 배당을 실제 등장 빈도에 맞게 기입한다. 모의 도박이 빈번하거나 강한 수준으로 분류되는 등 한국 등급분류번호 적용 조건을 확인한다. [Apple 한국 연령 등급 기준](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/) · [등급분류번호 조건](https://developer.apple.com/help/app-store-connect/reference/app-information/app-and-compliance-information)
