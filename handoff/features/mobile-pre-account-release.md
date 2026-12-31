# 모바일 개발자 계정 발급 전 출시 준비

2026-12-12. 출시 준비는 `main`의 `8a8db7d` 앱 소스를 기준으로 한다. 작업 범위는 한국 스토어의 한국어 무료 게스트판이다. 한국 공개 범위와 버전 표기는 제출 전에 운영자가 확정한다. [기존 출시 계획](mobile-launch-plan.md) · [iPhone 실기기 검수](ios-physical-smoke.md)

## 제출 자료

- [한국어 스토어 등록과 심사 문구](../../docs/mobile-store/listing-ko.md)
- [개인정보처리방침·이용 안내·지원 페이지 초안](../../docs/mobile-store/policy-support-ko.md)
- [한국 등급분류용 기능 설명과 장면](../../docs/mobile-store/rating-evidence.md)
- [Google Play 1024×500 피처 그래픽 시안](../../docs/mobile-store/media/google-play-feature-graphic.png)과 [기존 승인 아이콘](launch-app-icon.md#승인된-a안-출시-에셋-2026-12-10)

## 계정 없이 만든 빌드

| 로컬 산출물 | 확인 결과 |
|---|---|
| `android-debug.apk` | Android 앱 버전 0.1, 빌드 1. v2 디버그 서명 검사 통과. |
| `android-release-unsigned.aab` | Android 앱 버전 0.1, 빌드 1. 대상 API 36, 최소 API 24. 무서명이며 Bundletool 구조 검사를 통과했다. |
| `ios-release-unsigned.xcarchive.zip` | iOS 앱 버전 1.0, 빌드 1. Xcode 27.2, iOS SDK 27.2, arm64, 최소 iOS 15. 빌드와 dSYM의 UUID를 확인했다. |
| `ios-simulator-debug.app` | iPhone·iPad 시뮬레이터 검수용이다. |

산출물은 작업 워크트리의 `out/mobile-pre-account-release/`에 있다. `SHA256SUMS`로 파일을 검사할 수 있다. 네 산출물에 들어간 웹 자산 230개의 SHA-256이 단일 웹 빌드와 일치한다. 타입 검사, Vitest 694개, 브라우저 저장 검사가 통과했다. 배포 후보 앱 식별자는 두 플랫폼 모두 `com.dhplay.stuckagaintoday`다.

재빌드는 기준 커밋에서 `npm ci`, `npm run build:chapters`, `npx cap sync`로 공통 자산을 준비하고, Android Gradle의 `assembleDebug`와 `bundleRelease`, iOS App 스킴의 Release 아카이브에 `CODE_SIGNING_ALLOWED=NO`를 사용한다. [Android 환경](mobile-app-bootstrap.md#새-pc에서-빌드) · [iOS 빌드](ios-app-bootstrap.md#빌드)

계정 발급 전에 만든 산출물은 로컬 검토용이다. 작업 중 원격 `main`에는 속보 종목 연결과 배속 설정 변경이 병합됐다. 실제 제출 커밋을 정할 때 변경점에 맞춰 다시 빌드하고 영향을 받은 화면을 대조한다. [속보 연결 PR #191](https://github.com/dhkim1522/stuck-again-today/pull/191)

## 실제 앱 캡처와 추가 검사

- iPhone 17 Pro Max와 iPad Pro 13형 시뮬레이터에서 XCUITest가 각각 통과했다. 두 기기에서 오프라인 검수 모드의 새 게임, 1월 12일 첫 아침과 현금 4,975,000원, 홈 복귀, 강제 종료 후 저장 복구를 확인했다.
- Pixel 7 API 36에서 디버그 APK를 실제 설치했다. 비행기 모드 첫날, 메뉴 뒤로가기, 홈 복귀, 강제 종료 및 동일 APK 덮어쓰기 후 저장 복구를 확인했다.
- [iPhone](../../docs/mobile-store/media/iphone-69/) 1320×2868, iPad 2064×2752, [Android](../../docs/mobile-store/media/android-phone/) 1080×1920으로 스토어용 실제 앱 이미지 4장씩을 확보했다. 소스 PNG와 결과 번들은 로컬 `store-captures/`에 있다. 이 이미지는 2026-12-31에 지금 화면으로 바꿨다. [갱신 기록](store-materials.md)
- 2.0 브라우저 빌드의 경마 검사를 재현해 적중·낙첨·무료 관전과 장부 반영을 확인했다. [경마 기능 자료와 영상](../../docs/mobile-store/rating-evidence.md)
- 게스트 후보의 소스와 번들에서 순위 API와 PostHog 비활성 조건을 확인했다. 스토어 개인정보 설문은 최종 서명 빌드의 온라인 상태에서 실제 외부 요청과 SDK를 확인한 뒤 확정한다.

## 운영자가 확정할 내용

공개 운영자명, 지원 이메일, 문의 기록 보유 기간, 공개 개인정보처리방침·이용 안내·지원 주소와 시행일을 확정한다. 정책 페이지는 앱을 설치하지 않아도 열 수 있는 HTTPS 주소에 게시한다. 가입과 분석 수집 여부는 제출용 빌드의 실제 동작과 대조한다.

한국 등급분류 신청에 사용할 배포 주체와 제출 경로를 확인한다. 게임 설명, 재화의 사용·지급 흐름, 주요 게임 진행 사진과 영상을 준비하고 공식 결과와 번호를 두 스토어 설문에 반영한다. [등급분류 신청 자료](https://www.law.go.kr/LSW/lsSideInfoP.do?docCls=jo&joBrNo=00&joNo=0009&lsiSeq=279203&urlMode=lsScJoRltInfoR)

## 계정 발급 뒤 진행 순서

1. App Store Connect와 Play Console의 운영 팀·권한·앱 등록·기존 업로드 이력을 확인한다. 앱 식별자가 가용한지 확인하고 버전 및 빌드 번호를 확정한다.
2. iOS 배포 서명과 Play 업로드 키를 준비하고, 동일 출시 소스를 서명해 TestFlight 및 Play 내부 테스트에 올린다. 신규 개인 Play 계정에 해당하면 12명 이상을 14일 연속 유지하는 비공개 테스트 일정을 등록한다. [Apple 배포 계정](https://developer.apple.com/help/account/membership/programs-overview/) · [Google Play 신규 개인 계정 기준](https://support.google.com/googleplay/android-developer/answer/14151465)
3. 스토어에서 설치한 빌드로 설치 및 업데이트 후 저장 유지, 오프라인 첫날, 거래·결산과 실제 음향을 확인한다. Android 실기기에서는 시스템 뒤로가기도 검사한다.
4. 두 스토어에 공개 정책 URL·지원 정보·한국 등급 결과와 실제 수집 내역을 입력한다. 최종 이미지와 빌드를 대조하고 심사를 제출한다. 앱의 한국 공개 시점은 운영자가 확정한다.

[Apple 업로드 SDK 요건](https://developer.apple.com/support/upcoming-requirements/requirement-20260428a) · [Google Play 대상 API 요건](https://support.google.com/googleplay/android-developer/answer/11926878)
