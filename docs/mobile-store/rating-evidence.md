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

## 이야기와 놀이의 수위

2026-12-24에 Apple의 연령 등급 표를 확인했다. 스토어가 `드묾`과 `잦음`을 나누는 횟수는 공개하지 않으므로, 아래 판단은 제출 때 설문과 심사 결과로 다시 확인한다.

| 요소 | 한국 App Store 등급 표 | 이 게임의 선 |
|---|---|---|
| 암시적·성숙한 주제 (Mature or Suggestive Themes) | 드묾·잦음 모두 12+ | 질투, 배신, 다음 날 아침으로 넘어가는 암시 |
| 노골적이지 않은 성적 내용 (Sexual Content or Nudity) | 드묾 12+, 잦음 19+ | 가벼운 입맞춤까지. 노출과 성적 대사는 쓰지 않는다 |
| 모의 도박 (Simulated Gambling) | 드묾 12+, 잦음은 등급분류번호가 있어야 한국 배포 | 경마는 한 주말 한 번. 새 놀이에 배당과 판돈을 두지 않는다 |
| 음주·흡연 | 드묾 12+, 잦음 19+ | 배경 소품으로 드물게 |

- 연애 수위보다 모의 도박의 빈도가 등급에 더 큰 변수다. 경마 횟수나 베팅 놀이를 늘리려면 구현 전에 등급 영향을 먼저 확인한다.
- Apple은 노골적인 성적 묘사를 금지한다(심사 지침 1.1.4). Google Play도 성적 만족을 위한 콘텐츠와 성적으로 암시하는 자세를 금지한다. 앱 설명에 성인용 키워드를 쓰는 것도 규정 위반이 될 수 있다.
- 내용이 달라지면 두 스토어의 등급 설문을 다시 작성한다.
- 국내 등급분류의 연애·경마 세부 판단은 확인하지 못했다. 등급분류를 신청할 때 해당 기관에 문의한다.

[Apple 연령 등급](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/) · [Apple 심사 지침](https://developer.apple.com/app-store/review/guidelines/) · [Google Play 부적절한 콘텐츠](https://support.google.com/googleplay/android-developer/answer/9878810) · [글쓰기 기준](../../CONTENT_RULES.md#7-자극적인-이야기의-선-사용자-결정-2026-12-24)
