# 오늘도 물렸다 2.0 iOS 앱

## 플레이 흐름

- ‘오늘도 물렸다’를 열면 A안 ‘비 오는 퇴근길’과 로비가 나온다. `게임 시작 → 이름 입력 → 오프닝 → 내 모습 → 첫 아침`을 진행한다. 같은 2.0 번들에서 그림·시장 데이터·글꼴을 읽는다. 상태 표시줄과 홈 인디케이터 바깥에서 WebView의 안전 영역을 잡는다.
- 외형을 확정하면 첫 아침의 계좌와 외형이 저장된다. 앱을 강제 종료했다 다시 열면 로비의 `이어하기`로 같은 이름·날짜·현금·외형에 돌아간다. 이어서 출근과 거래를 진행한다. [저장 구현](../../src/ui/chapterStore.ts) · [플레이 흐름 기준](../../docs/game-2.0/play-flow-guidelines.md)
- 앱 내부 파일은 `capacitor://stuck-again-today.invalid`에서 제공한다. 이후 업데이트에서도 출처와 Bundle ID를 유지해야 해당 앱의 IndexedDB 저장을 읽을 수 있다. 앱 삭제는 로컬 저장도 지운다. Debug ID는 `com.dhplay.stuckagaintoday.debug`, Release의 작업 ID는 `com.dhplay.stuckagaintoday`다. 웹 저장 이전·앱 계정과 순위·스토어용 ID는 [출시 계획](mobile-launch-plan.md)에 정리했다.

## 빌드

Node.js 22.12 이상, Capacitor 8.6.3의 공식 지원 대상인 Xcode 26 이상과 iOS 시뮬레이터 런타임을 사용한다. Swift Package Manager가 Capacitor와 Cordova 8.6.3을 받는다. [Capacitor 환경](https://capacitorjs.com/docs/v8/getting-started/environment-setup) · [Xcode 시스템 요구 사항](https://developer.apple.com/xcode/system-requirements/)

```sh
npm ci
npm run build:ios
```

`build:chapters → cap sync ios → xcodebuild` 순서로 실행한다. Debug 시뮬레이터 앱은 `ios/DerivedData/Build/Products/Debug-iphonesimulator/App.app`에 생성된다. Xcode에서 실행할 때는 `npm run sync:ios`로 웹 자산을 갱신하고 `ios/App/App.xcodeproj`의 `App` 스킴을 실행한다. 카탈로그 아이콘은 [A안 승인 원본 PNG](../../assets/app-icons/ios-app-icon-1024.png)와 일치한다.

## 전용 iPhone 시뮬레이터에서 재현

```sh
xcrun simctl list devicetypes
xcrun simctl list runtimes
QA_SIM=$(xcrun simctl create 'Stuck Again iOS QA' '<device-type-id>' '<runtime-id>')
xcrun simctl boot "$QA_SIM"
xcrun simctl bootstatus "$QA_SIM" -b
npm run sync:ios
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug \
  -destination "platform=iOS Simulator,id=$QA_SIM" -derivedDataPath ios/DerivedData \
  -parallel-testing-enabled NO -resultBundlePath out/ios-smoke.xcresult \
  CODE_SIGNING_ALLOWED=NO test
xcrun simctl spawn "$QA_SIM" log show --last 10m --style compact \
  --predicate 'process == "App" AND eventMessage CONTAINS "GameSmoke: blocked HTTP(S)"'
xcrun xcresulttool export attachments --path out/ios-smoke.xcresult --output-path out/ios-smoke
xcrun simctl shutdown "$QA_SIM"
xcrun simctl delete "$QA_SIM"
```

[GameSmokeUITests.swift](../../tests/ios/GameSmokeUITests.swift)는 처음부터 화면을 조작한다. 이름을 입력하고 오프닝을 건너뛴 뒤 기본값과 다른 네 부위의 외형을 고른다. 1월 12일 아침과 보유 현금 4,975,000원을 확인한다. 홈 화면으로 나갔다 돌아온 뒤 앱을 종료하고, 로비의 `이어하기`에서 이름과 날짜·현금·외형을 확인한다. 마지막에는 같은 앱을 일반 모드로 다시 실행해 저장을 확인한다.

오프라인 모드는 전용 시뮬레이터 Debug 앱의 `--block-web-network` 인자로 켠다. WebView 생성 전에 WebKit 규칙을 등록해 HTTP(S) 요청을 차단하며, `capacitor://` 리소스는 정상 로드된다. 차단 후 처음 실행과 강제 종료 뒤 재실행에는 iOS 로그가 한 줄씩 생긴다. 실기기의 비행기 모드 검수는 별도로 진행한다.

## 최신 검수와 남은 일

- 최신 main `c9de0fd`를 Xcode 27.2로 빌드했다. iPhone 16 Pro iOS 27.2에서 WebView의 HTTP(S)를 차단하고 첫 아침, 홈 복귀, 강제 종료 뒤 이어하기, 일반 재실행을 통과했다. [iOS 27.2 검수](ios-27-2-qa.md)

- 기준 `ea103f6`에 iOS 프로젝트를 포팅했다. macOS 15.5, Xcode 16.4, SDK 18.5에서 빌드했으며 iPhone 16 Pro iOS 18.6에서 오프라인·일반 실행, 선택 외형, 홈 복귀 및 강제 종료 후 이어하기를 1개 XCUITest로 통과했다. 상태 표시줄과 홈 인디케이터 위쪽에 주요 조작부가 보이는 것을 확인했다. [오프라인 첫 아침](../../docs/screens/game-2.0/mobile-app/ios-first-morning.jpg) · [강제 종료 후 복구한 자산](../../docs/screens/game-2.0/mobile-app/ios-restored-assets.jpg)
- 연결된 iPhone은 개발자 모드와 개발자 서비스를 사용할 수 있었다. 별도 검수 ID를 수동 서명하려 했으며, Xcode가 `"App" requires a provisioning profile`을 반환했다. 해당 프로필이 준비되면 iPhone에 별도 QA 빌드를 설치해 비행기 모드, 강제 종료·이어하기, 실제 음향과 업데이트 후 저장을 확인한다.
- App Store Connect에 올리는 빌드는 Xcode 26 이상과 iOS 26 SDK 이상이 필요하다. 현재 작업 Mac은 macOS 27.2.1과 Xcode 27.2·iOS SDK 27.2를 사용한다. 서명용 ID·팀·프로필을 확정한 뒤 스토어 아카이브와 기기 테스트를 진행한다. iOS 15 최소 지원과 iPad 레이아웃·캡처는 출시 후보에서 검사한다. [Xcode 호환표](https://developer.apple.com/xcode/system-requirements/) · [Apple 제출 요건](https://developer.apple.com/support/upcoming-requirements/)
