# iOS 27.2 빌드와 저장 복구 검수

2026-12-12. [모바일 포팅 PR #182](https://github.com/dhkim1522/stuck-again-today/pull/182)가 반영된 main의 `c9de0fd`를 검수 기준으로 잡았다. 작업 Mac은 macOS 27.2.1, Xcode 27.2 (27B52), iOS SDK 27.2이며 시뮬레이터는 iOS 27.2 (24B8117)다.

## 재현

1. 새 Mac이면 Xcode를 열어 약관과 초기 설치를 마친다. `xcodebuild -checkFirstLaunchStatus`가 0을 반환하는지 확인한다. `xcodebuild -showsdks`와 `xcrun simctl list runtimes`에서 iOS SDK와 시뮬레이터 런타임을 확인한다.
2. 검수 대상 커밋에서 `npm ci`와 `npm run sync:ios`로 2.0 웹 자산을 앱에 묶는다. [전용 iPhone 시뮬레이터에서 재현](ios-app-bootstrap.md#전용-iphone-시뮬레이터에서-재현)의 명령으로 새 iPhone 16 Pro에서 Debug 빌드와 XCUITest를 실행한다.
3. 첫 실행과 강제 종료 뒤 재실행에서 `GameSmoke: blocked HTTP(S)` 로그를 확인한다. [XCUITest](../../tests/ios/GameSmokeUITests.swift)는 네트워크를 차단한 WebView에서 이름과 외형을 정하고 1월 12일 첫 아침까지 진행한 뒤 홈 복귀, 강제 종료와 이어하기, 일반 실행의 저장 복구를 검사한다. iOS 27.2에서 통합 로그에 차단 메시지가 보이지 않으면 테스트 뒤 기기를 삭제하기 전에 아래 명령으로 앱 콘솔을 직접 확인한다.

```sh
xcrun simctl launch --terminate-running-process --console "$QA_SIM" \
  com.dhplay.stuckagaintoday.debug --block-web-network
```

## 결과

새 iPhone 16 Pro 시뮬레이터의 XCUITest `testOfflineFirstMorningAndColdResume` 1개가 통과했다. WebView의 HTTP(S)를 차단한 상태에서 이름과 네 부위 외형을 선택하고 첫 아침의 1월 12일 날짜와 현금 4,975,000원을 확인했다. 홈 복귀, 앱 프로세스 종료와 재실행, 로비의 `이어하기`, 일반 모드 재실행에서 같은 저장을 열었다. 같은 Debug 앱의 콘솔에서 WebView 초기화 전에 HTTP(S) 차단 규칙이 등록된 로그를 확인했다.

Debug 시뮬레이터 빌드와 서명 없는 arm64 기기용 Release 빌드가 통과했다. 두 앱에서 웹 빌드 파일 230개가 SHA-256 기준으로 일치했다. Release 앱은 iOS SDK 27.2로 빌드했으며 버전은 1.0, 빌드 번호는 1이다.

[오프라인 첫 아침 화면](../../docs/screens/game-2.0/mobile-app/ios-27-2-first-morning.png) · [강제 종료 뒤 복구한 현금 화면](../../docs/screens/game-2.0/mobile-app/ios-27-2-restored-assets.png)

같은 커밋의 웹 번들 빌드·Capacitor iOS 동기화, Vitest 694개와 `node tests/chapter-store-check.mjs`도 통과했다. 시뮬레이터 결과 번들과 화면은 검수 워크트리의 `out/device-internal-qa/post-update-ios/`에 보관했다. [테스트 재현 명령](ios-app-bootstrap.md#전용-iphone-시뮬레이터에서-재현)

## 출시 검수

개발 서명 QA 앱을 iPhone 16 Pro에 설치해 비행기 모드 새 게임과 강제 종료 뒤 이어하기를 확인했다. [실기기 검수 결과](ios-physical-smoke.md)

다음 단계는 운영 Apple Developer 팀의 TestFlight 배포 서명과 내부 테스트다. 거래·결산·앱 업데이트 뒤 저장을 확인한다. [실기기와 내부 테스트 인수인계](mobile-device-internal-qa.md)
