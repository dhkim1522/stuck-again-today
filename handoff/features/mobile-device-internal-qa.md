# 모바일 실기기와 내부 테스트 인수인계

2026-12-12. 기준은 최신 웹 `8bc84f3`과 [모바일 포팅 PR #182](https://github.com/dhkim1522/stuck-again-today/pull/182)를 합친 `85f3bb2`다. 기존 공개 웹은 별도로 운영한다. 새 모바일 후보는 시장 사건과 다음 출근 때 놓친 공시를 확인하는 최근 일정 변경을 포함한다.

## 준비한 후보

| 산출물 | 상태 |
| --- | --- |
| Android 실기기 검사 APK | `out/device-internal-qa/android-deviceqa-debug.apk`. 개발용 `.debug` 앱, v2 서명 검증 통과. |
| Play 내부 테스트 후보 | `out/device-internal-qa/android-play-unsigned.aab`. 버전 `0.1 (1)`, 대상 API 36. Bundletool 검증 통과, 업로드 키 서명 대기. |
| iPhone 검사 앱 | `out/device-internal-qa/ios-deviceqa-unsigned.app`. ARM64 컴파일 통과. 배포용과 분리한 `.deviceqa` 앱 ID로 개발 서명 대기. |

세 산출물의 게임 자산 230개는 빌드와 바이트 단위로 일치한다. 보존한 파일은 같은 디렉터리의 `SHA256SUMS`로 확인한다. 실제 배포 식별자는 두 플랫폼 모두 `com.dhplay.stuckagaintoday`다.

최신 APK를 전용 Pixel 7 API 36 AVD에서 독립 검수했다. 비행기 모드 새 게임, 1월 12일 첫 아침, 현금 4,975,000원과 외형, 메뉴 뒤로가기·홈 복귀·강제 종료 뒤 이어하기, 동일 APK 덮어쓰기 후 저장 복구를 확인했다. `out/device-internal-qa/test-android/captures/`에 기록했다. 현재 웹 번들의 타입 검사와 일정 단위 검사 24개를 통과했다.

개발용 소스를 반영하기 전 같은 웹 번들을 새 iPhone 16 Pro iOS 18.6 시뮬레이터의 XCUITest로 재생했다. HTTP(S) 요청을 막고 새 게임·이름·외형·첫 아침·홈 복귀·강제 종료 뒤 같은 저장의 이어하기를 확인한 뒤 일반 실행에서도 같은 저장을 열었다. 결과와 캡처는 `out/device-internal-qa/merge-ios/`에 보존했다.

이후 main `c9de0fd`를 Xcode 27.2로 빌드하고 iPhone 16 Pro iOS 27.2 시뮬레이터에서 오프라인 새 게임·홈 복귀·강제 종료 뒤 이어하기를 다시 통과했다. [iOS 27.2 검수와 재현](ios-27-2-qa.md)

## 실기기와 스토어 재개 조건

| 경로 | 확인한 상태 | 재개할 때 |
| --- | --- | --- |
| iPhone 실기기 | iPhone 16 Pro iOS 27.2.1이 페어링됐고 개발자 모드가 켜져 있다. Xcode 16.4 자동 개발 서명은 `No Accounts`와 프로비저닝 프로필 없음으로 멈췄다. | Xcode의 Apple 계정을 확인하고 기존 앱과 분리한 개발 서명으로 같은 기기에 설치한다. 개발 서비스 연결이 되지 않으면 잠금 해제 상태에서 USB 신뢰와 호환 Xcode를 확인한다. |
| Android 실기기 | 실제 단말이 ADB 목록에 나타나지 않았다. | USB 디버깅을 허용한 단말을 지정한다. 기존 앱 설치 여부를 먼저 확인하고 QA 앱으로 오프라인 첫날·거래/결산·재시작·메뉴 뒤로가기를 조작한다. |
| TestFlight 내부 | 이 Mac에 macOS 27.2.1·Xcode 27.2·iOS SDK 27.2를 준비했다. 운영 App Store Connect 팀 연결과 배포 서명이 필요하다. | 운영 Apple Developer 팀을 연결하고 배포용 앱 ID로 빌드를 아카이브한다. 내부 전용으로 내보내 업로드하고 승인된 내부 테스터 계정에서 설치한다. |
| Play 내부 | 현재 로그인 계정은 개발자 등록 화면으로 이동한다. 업로드 키와 앱 레코드는 확인되지 않았다. | 운영 Play Console 계정으로 접근한 뒤 앱 레코드와 업로드 키의 일치 여부, 이미 올린 빌드 번호를 확인한다. 서명 AAB를 내부 테스트 트랙에만 올리고 승인된 테스트 계정으로 설치한다. |

내부 테스트 빌드에서 첫 설치와 직전 빌드 위 업데이트, 비행기 모드, 체결 및 20시 결산, 강제 종료 뒤 이어하기, 화면과 음향을 확인한다. 증거에는 기기·OS, 파일 SHA-256, 앱 및 빌드 버전, 재생 경로와 확인한 저장을 남긴다. 계정·인증값은 트래킹 문서와 Git에 저장하지 않는다. [기존 모바일 검수](mobile-readiness.md) · [등록 문구와 심사 준비](mobile-store-check.md) · [Xcode 호환표](https://developer.apple.com/xcode/system-requirements/) · [Apple 업로드 요건](https://developer.apple.com/support/upcoming-requirements/requirement-20260428a) · [Play 테스트 트랙](https://support.google.com/googleplay/android-developer/answer/9845334)
