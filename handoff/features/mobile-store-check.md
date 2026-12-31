# 모바일 내부 테스트와 스토어 제출 초안

2026-12-12 기준. 첫 내부 테스트는 한국어·무료·오프라인 게스트판으로 준비한다. 새 게임부터 67세 엔딩까지 기기에서 플레이할 수 있는 현재 2.0을 먼저 검수한다. 웹 저장 가져오기와 온라인 순위표는 만들지 않는다(사용자 결정, 2026-12-30·12-31). 남은 출시 조건은 [모바일 출시 계획](mobile-launch-plan.md)에 있다.

콘솔 입력용 한국어 원고, 피처 그래픽, 개인정보와 등급분류 자료는 [개발자 계정 발급 전 준비 기록](mobile-pre-account-release.md)에서 이어 간다.

## 스토어 등록 문구

| 항목 | 한국어 초안 |
| --- | --- |
| 이름 | 오늘도 물렸다 |
| App Store 부제 | 월급과 생활비 사이의 투자 인생 |
| Google Play 짧은 소개 | 장중 속보를 읽고 가상 주식을 거래하며, 일과 살림 사이에서 은퇴를 준비하세요. |
| 카테고리 | 게임 · 시뮬레이션 |
| 설명 | 29세 첫 출근부터 67세 은퇴까지, 월급으로 살림을 꾸리고 가상 종목을 거래합니다. 장중 속보를 읽고 다시 살지, 팔지, 기다릴지 고르세요. 주거비와 생활 속 선택은 다음 장의 통장에 남습니다. 오프라인에서 새 게임을 시작하고 같은 기기에서 이어할 수 있습니다. |
| 심사 메모 | 기기에서 앱을 열고 `새 게임`을 누른 뒤 게임에서 사용할 이름과 외형을 정하면 첫 출근을 시작합니다. 가상 주식과 주말 경마장은 게임 안의 원화 잔액으로 진행합니다. 게임 원화는 현금으로 교환하거나 실제 종목 거래에 사용할 수 없습니다. 심사용 로그인은 필요 없습니다. |
| 이미지 | 스토어 아이콘은 비 오는 퇴근길 원본을 사용한다. 최종 서명 후보에서 로비, 첫 아침, 장중 기사와 주문, 결산을 촬영한다. 한국 등급 심사용 별도 자료에 주말 경마의 출전표·가상 베팅·결과·가계부를 담는다. |

App Store 부제는 30자 이내, Google Play 짧은 소개는 80자 이내로 작성했다. 스토어 이미지 크기와 앱 아이콘 원본은 제출하는 기기 유형·지역을 기준으로 선택한다. [App Store 등록 문구](https://developer.apple.com/app-store/product-page/) · [Google Play 등록 문구](https://support.google.com/googleplay/android-developer/answer/13393723) · [iOS 스크린샷 규격](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications) · [Google Play 등록 이미지](https://support.google.com/googleplay/android-developer/answer/9866151) · [아이콘 원본과 검수](launch-app-icon.md)

## 개인정보와 한국 등급분류

- 현 후보의 이름·외형·플레이·거래 저장은 앱의 IndexedDB에 남는다. 순위 API는 2.0 공개 웹 호스트와 개발 호스트에서만 활성화되며, 2.0의 PostHog 호출은 비활성화돼 있다. 제출 빌드에서 오프라인과 온라인의 신규 실행 및 이어하기를 확인하고, 외부 요청·SDK·권한을 검토한 뒤 Apple 앱 개인정보와 Google Play 데이터 보안 응답을 확정한다. 나중에 앱에서 가입을 제공하면 실제 데이터 흐름·삭제 경로를 다시 검수한다. [순위 API](../../src/net/lifeVerification.ts) · [분석 설정](../../src/ui/metrics.ts) · [Apple 앱 개인정보](https://developer.apple.com/app-store/app-privacy-details/) · [Google Play 데이터 보안](https://support.google.com/googleplay/android-developer/answer/10787469)
- 계정 소유자가 운영자 표기, 문의처, 공개 개인정보·지원 URL과 문의 정보 보유 기간을 확정하면 아래 초안을 검토하고 스토어 메타데이터와 대조한다.
- 공개 스토어 설문에는 주말 경마의 가상 베팅과 배당을 포함한다. Google의 한국 배포 안내는 시뮬레이션 도박 기능이 있는 게임에 한국 등급분류를 요구한다. iOS도 실제 콘텐츠 빈도와 지역 등급 결과를 기준으로 필요한 등급분류번호를 확인한다. 정확한 등급과 등급분류번호는 제출 결과로 남긴다. [경마장 설계](../../docs/game-2.0/game-design.md#주말-경마장) · [Google Play 한국 배포](https://support.google.com/googleplay/android-developer/answer/6223646#zippy=%2Ckorea) · [Apple 한국 등급분류번호](https://developer.apple.com/kr/help/app-store-connect/reference/app-information/app-and-compliance-information/#availability-in-the-republic-of-korea-game-rating-classification-number)

### 개인정보처리방침 문구 초안

> 오늘도 물렸다 앱은 같은 기기에서 게임을 계속하기 위해 입력한 게임 이름, 캐릭터 외형, 이야기 선택과 가상 거래 내역을 기기의 앱 저장 공간에 보관합니다. 기기 설정에서 앱 데이터를 지우거나 앱을 삭제하면 진행 기록이 지워질 수 있습니다.
>
> 게임에 관한 문의는 [운영 문의처]로 보낼 수 있습니다. 문의에 포함해 보내신 연락처와 내용은 답변과 오류 확인에 사용하며 [확정 보유 기간] 이후 삭제합니다. 개인정보 관련 요청도 같은 문의처로 보낼 수 있습니다.
>
> 운영자 [확정 운영자명] · 시행일 [확정 시행일]

### 지원 페이지 문구 초안

> 이어하기가 보이지 않으면 직전에 플레이한 기기에서 앱을 열었는지 확인해 주세요. 진행이 멈추거나 저장을 열 수 없다면 앱 버전, 기기 종류, 운영체제, 문제가 생기기 직전에 누른 메뉴를 [운영 문의처]에 알려주세요. 보내기 전에 화면에 본인 연락처 등 개인 정보가 들어 있는지 확인해 주세요.

## 트랙별 시작 조건

| 트랙 | 시작 조건 | 확인할 플레이 |
| --- | --- | --- |
| TestFlight 내부 | Apple 개발자 팀과 앱 레코드, 배포 프로비저닝, Xcode 26 이상과 iOS 26 SDK 이상으로 서명한 아카이브 | 실제 iPhone 설치와 업데이트, 비행기 모드 첫날, 결산, 재시작 후 이어하기, 백그라운드 복귀, 키보드·안전 영역·음향 |
| Google Play 내부 | Play Console 앱 레코드와 업로드 키, 배포용 서명 AAB. 현 프로젝트의 대상 API는 36이다. | 실제 Android에서 같은 경로와 시스템 뒤로가기, 화면 안전 영역 및 앱 업데이트 전후의 저장 |
| Google Play 비공개 | 신규 개인 계정 요건이 적용되면 12명 이상이 14일 연속 참여한 뒤 프로덕션 액세스 신청 | 짧은 신규 플레이, 매매 후 재실행, 최소 기기와 최신 기기에서 화면 확인, 재현 절차가 담긴 피드백 |

운영 계정의 트랙이 열리면 후보 커밋과 빌드 번호를 고정하고 각 트랙에서 내려받은 앱으로 검수한다. 설치 여부, 직전 앱 위 업데이트, 오프라인 여부, 저장 복구, 기기와 OS, 결과를 남긴다. [Apple SDK 제출 요건](https://developer.apple.com/support/upcoming-requirements/requirement-20260428a) · [Google Play 대상 API](https://support.google.com/googleplay/android-developer/answer/11926878) · [Google Play 신규 개인 계정 테스트](https://support.google.com/googleplay/android-developer/answer/14151465)
