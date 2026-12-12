# iPhone 실기기에서 오프라인 새 게임과 이어하기

2026-12-12. `19546cb`의 2.0 번들을 macOS 27.2.1, Xcode 27.2 (27B52), iOS SDK 27.2로 빌드했다. 검수 기기는 USB로 연결한 iPhone 16 Pro, iOS 27.2.1이다. [같은 번들의 iOS 시뮬레이터 검수](ios-27-2-qa.md)

## 빌드와 설치

검수 앱은 Release 설정으로 빌드한 버전 1.0, 빌드 1이다. 앱 ID `com.dhplay.stuckagaintoday.deviceqa`로 기존 앱과 저장을 분리했다. Xcode Apple 계정에 연결된 개발 팀으로 검수 앱과 XCTest 러너를 서명했다. `codesign --verify --deep --strict`를 통과했고 기기의 설치 목록에서 QA 앱의 ID와 버전을 확인했다.

## 재현

1. iPhone에서 개발자 모드를 확인하고, 잠금을 풀어 Mac과 USB로 연결한다. Xcode의 Apple Accounts에서 사용할 개발 팀을 확인한다.
2. 대상 커밋에서 `npm ci`와 `npm run sync:ios`를 실행한다. `App` 스킴의 Release 빌드를 별도 QA 앱 ID로 자동 개발 서명한다. 설치 뒤 `xcrun devicectl device info apps`에서 QA 앱이 보이는지 확인한다.
3. Xcode가 개발자 인증서 미신뢰를 보고하면 iPhone을 인터넷에 연결하고 **설정 → 일반 → VPN 및 기기 관리 → 개발자 앱**에서 해당 인증서를 신뢰한다.
4. iPhone 설정에서 비행기 모드를 켜고 Wi-Fi를 끈다. 검수 동안 USB를 유지한다. 기존 저장 없는 QA 앱의 `게임 시작`에서 이름과 외형을 고르고 첫 아침에 도착한다.
5. 첫날 날짜와 보유 현금을 확인한다. 홈으로 나갔다 돌아온 뒤 앱 프로세스를 종료한다. 다시 열어 `이어하기`로 이름·날짜·외형·보유 현금이 같은지 확인한다.

자동화에 사용한 로컬 `DeviceQASmoke` 스킴은 [기존 시뮬레이터 XCUITest](../../tests/ios/GameSmokeUITests.swift)의 화면 조작을 재사용한다. 실기기용 앱 ID에 연결하고 시뮬레이터의 WebView 차단 인자를 제외한다. 개발 서명한 `.xctestrun`을 USB 대상으로 `xcodebuild test-without-building`으로 실행한다. XCTest가 UI 자동화 모드를 초기화하지 못하면 Device Hub의 `View Screen`에서 같은 흐름을 조작한다. 강제 종료는 QA 앱의 프로세스 ID를 확인한 뒤 `xcrun devicectl device process terminate --device "$QA_DEVICE" --pid "$QA_PID" --kill`로 실행한다.

## 실기기 결과

- iPhone 설정에서 비행기 모드를 켜고 Wi-Fi를 끈 것을 확인했다. USB Device Hub에서 새 게임으로 `iOSQA`와 밤갈색 머리·정장 재킷·연청바지·주황 비니를 선택하고 1월 12일 첫날을 시작했다. 보유 현금 4,975,000원과 홈에서 앱 복귀를 확인했다.
- 앱 프로세스를 강제 종료하고 다시 열었다. 로비의 `이어하기`로 같은 이름과 날짜, 보유 현금 4,975,000원과 외형을 복구했다. 캡처에 비행기 모드 아이콘이 보인다.
- iPhone에서 인증서를 신뢰한 뒤 XCTest 러너는 실행됐으나 UI 자동화 모드 활성화가 시간 초과됐다. 같은 앱에서 Device Hub 수동 검수를 완료했다. 서명된 앱의 게임 파일 230개는 웹 빌드와 SHA-256이 일치했다.

[비행기 모드 첫날 자산](../../docs/screens/game-2.0/mobile-app/ios-device-first-day-assets.png) · [강제 종료 뒤 복원한 자산](../../docs/screens/game-2.0/mobile-app/ios-device-restored-assets.png)

## 다음 검수

TestFlight 내부용 배포 서명을 준비한다. 내부 빌드에서 기존 앱 위 업데이트와 저장, 거래와 20시 결산, 실제 음향을 검수한다. [실기기와 내부 테스트 인수인계](mobile-device-internal-qa.md)
