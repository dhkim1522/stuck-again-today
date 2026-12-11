# 오늘도 물렸다 2.0 iOS 첫 빌드

## 플레이 흐름

- 홈 화면의 ‘오늘도 물렸다’를 열면 승인된 A안 ‘비 오는 퇴근길’ 이미지가 시작 화면에 보인다. 로비에서 `게임 시작 → 이름 입력 → 오프닝 → 외형 선택 → 첫 아침`으로 간다. 같은 2.0 번들의 장면·시장 데이터·글꼴을 앱 내부에서 읽는다. WebView를 iOS 안전 영역에 맞춰 상태 표시줄, 다이내믹 아일랜드, 홈 인디케이터가 조작부를 가리지 않게 했다.
- 외형을 확정하면 기존 2.0 흐름에서 첫 아침의 계좌와 외형이 저장된다. 앱을 종료했다 다시 열면 로비의 `이어하기`로 같은 이름·날짜·현금·외형에 돌아간다. 이후 `출근하기`와 시장 거래는 같은 2.0 게임 흐름을 따른다. [저장 구현](../../src/ui/chapterStore.ts) · [플레이 흐름 기준](../../docs/game-2.0/play-flow-guidelines.md)
- WebView에서 `capacitor://stuck-again-today.invalid`로 앱 내부 파일을 제공한다. 디버그 앱 ID `com.dhplay.stuckagaintoday.debug`와 이 출처를 업데이트 중 유지해야 해당 앱의 IndexedDB 저장을 읽을 수 있다. 앱 삭제는 로컬 저장도 지운다. 웹 저장 이전, iOS 랭킹·계정 서버와 스토어용 앱 ID·서명은 출시 계획에서 이어서 다룬다. Release 설정의 `com.dhplay.stuckagaintoday`는 작업 값이다. [앱 출시 계획](mobile-launch-plan.md) · [Capacitor 설정](../../capacitor.config.ts)

## 새 Mac에서 빌드

Node.js 22.12 이상, 해당 macOS에서 실행 가능한 Xcode 26 이상과 iOS 시뮬레이터 런타임을 준비한다. Swift Package Manager가 Capacitor와 Cordova의 Swift 패키지를 8.6.3으로 받는다. [Capacitor 공식 환경](https://capacitorjs.com/docs/v8/getting-started/environment-setup) · [Xcode 시스템 요구 사항](https://developer.apple.com/xcode/system-requirements/)

```sh
npm ci
npm run build:ios
```

이 명령은 `build:chapters → cap sync ios → xcodebuild`를 실행한다. 서명 없는 Debug 시뮬레이터 앱은 `ios/DerivedData/Build/Products/Debug-iphonesimulator/App.app`에 생성된다. Xcode에서 실행할 때는 `npm run sync:ios`로 웹 자산을 먼저 갱신하고 `ios/App/App.xcodeproj`의 `App` 스킴을 연다. A안 아이콘과 시작 화면 카탈로그는 저장소의 [승인 원본 PNG](../../assets/app-icons/ios-app-icon-1024.png)를 참조한다. 번들 복사본과 빌드 파일, 개인 Xcode 설정·서명 키는 Git에서 제외한다.

## 시뮬레이터 검수 절차

```sh
xcrun simctl list devicetypes
xcrun simctl list runtimes
# 준비한 iOS 런타임과 iPhone 식별자로 새 검수용 시뮬레이터를 만든다.
SIM=$(xcrun simctl create 'Stuck Again iOS QA' '<device-type-id>' '<runtime-id>')
APP=com.dhplay.stuckagaintoday.debug
APP_PATH=ios/DerivedData/Build/Products/Debug-iphonesimulator/App.app
xcrun simctl boot "$SIM"
xcrun simctl bootstatus "$SIM" -b
xcrun simctl install "$SIM" "$APP_PATH"
xcrun simctl launch "$SIM" "$APP"
```

1. 실행기와 시작 화면의 A안 그림, 앱 이름과 로비 위아래 조작부를 본다. 이름 입력 화면에서 소프트 키보드를 띄우고 `시작하기`에 닿는지 확인한다.
2. 오프닝을 진행하거나 건너뛰고 기본값과 다른 외형으로 첫 아침에 도착한다. 날짜와 `메뉴 → 내 정보 → 자산`의 이름·외형·현금을 기록한다. 홈으로 이동했다 앱을 다시 열어 화면과 시간이 이어지는지 본다.
3. `xcrun simctl terminate "$SIM" "$APP"`와 `xcrun simctl launch "$SIM" "$APP"`로 앱 프로세스를 다시 띄운다. 로비에서 `이어하기`를 눌러 같은 이름·날짜·현금·외형을 대조한다. 설치 덮어쓰기 검수는 앱을 지우기 전에 같은 ID로 `simctl install`을 한 번 더 실행한다.
4. 캡처는 `xcrun simctl io "$SIM" screenshot first-morning.png`처럼 남긴다. 끝난 뒤 이번에 만든 기기만 `xcrun simctl shutdown "$SIM"` 및 `xcrun simctl delete "$SIM"`로 정리한다.

오프라인 검수에는 실기기의 네트워크를 끄거나, 같은 Capacitor 버전으로 복사한 검수 셸의 WKWebView에 HTTP(S) 요청을 막는 `WKContentRuleList`를 로드 전에 적용한다. 로컬 `capacitor://` 파일은 그대로 읽는다. 이번 검수용 셸은 별도 앱 ID `com.dhplay.stuckagaintoday.ios8offlineqa`를 쓰며, WebKit 로그의 차단 규칙 설치와 동일 규칙 목록의 진단 표시, 앱 내부 출처와 로컬 리소스 로드를 확인할 수 있다. `xcrun simctl spawn "$SIM" log show --last 10m --style compact --predicate 'eventMessage CONTAINS "iOS QA"'`로 진단을 조회한다.

### XCUITest 재실행

1. 테스트에 사용할 Xcode 프로젝트에 UI Testing Bundle 타깃을 추가하고 대상 앱을 `App`으로 고른다. [GameSmokeUITests.swift](../../tests/ios/GameSmokeUITests.swift)를 UI 테스트 타깃의 소스에 추가한 다음 스킴의 Test 목록에 이 타깃을 넣는다.
2. 테스트 기본 앱 ID는 HTTP(S) 차단을 건 검수용 `com.dhplay.stuckagaintoday.ios8offlineqa`다. 정상 앱에서 같은 흐름을 검사할 때는 테스트 복사본의 `XCUIApplication(bundleIdentifier:)`를 `com.dhplay.stuckagaintoday.debug`로 바꾼다. 오프라인 검수용 복사본은 `WKContentRuleListStore`에서 URL 패턴 `^https?://`에 `block` 규칙을 컴파일한 뒤, `GameViewController.webView(with:configuration:)`에 전달된 최종 `configuration.userContentController`에 등록하고 시작한다.
3. 새 검수용 기기에서 Xcode의 Product → Test를 실행한다. 테스트는 화면의 이름 입력과 버튼 조작으로 진행하며, 첫 아침과 앱 종료 후 복구 화면의 1월 12일·4,975,000원 및 로비의 `iOSQA`를 확인한다. 캡처 8장은 Xcode 테스트 결과 또는 `xcresulttool export attachments`에서 확인할 수 있다.

## 개발 확인과 남은 검수

- macOS 15.5, Xcode 16.4(16F6), iOS 18.5 SDK에서 Capacitor 8.6.3을 바꾸지 않고 `npm run build:ios`를 완료했다. 프로젝트·앱 plist와 아이콘 카탈로그, 화면 안전 영역 소스와 시작 스토리보드를 확인했다. 정상 앱과 오프라인 검수 앱의 228개 게임 파일은 `out/chapters`와 바이트 단위로 일치한다. Capacitor가 두 브리지 자리표시 파일을 추가한다.
- Node.js 22.24.0에서 `npm run typecheck`, `npm test` 609개, `npm run test:ui` 54개 화면(320×568·390×844), `node tests/chapter-store-check.mjs` 97개 판정을 통과했다. `build:chapters`의 공개 링크 미리보기와 웹 탭·홈 화면 아이콘 검사도 통과했다.
- iPhone 16 Pro 시뮬레이터(iOS 18.6)의 Capacitor 8.6.3 HTTP(S) 차단 검수 앱에서 XCUITest 1개를 통과했다. 새 게임에서 이름 입력과 외형 확인을 거쳐 1월 12일 첫 아침에 도착했다. 앱 프로세스 종료 후 `이어하기`로 이름과 날짜, 4,975,000원 현금이 복원됐다. 첫 아침과 복구 후 자산 캡처에서 상태 표시줄과 홈 인디케이터 안쪽에 조작부가 표시되는 것을 확인했다. 이 테스트는 기본 외형으로 진행했으며 별도 외형 선택과 업데이트 설치 후 복구는 남아 있다.
- Xcode 16.4 결과는 현재 Mac의 시뮬레이터 검수에 사용한다. Capacitor 8의 공식 지원 환경 및 App Store Connect 제출 요건은 Xcode 26 이상이다. Xcode 26과 iOS 26 SDK에서 다시 빌드해 iPhone에서 오프라인 첫 아침·종료 후 이어하기, 업데이트 후 기록, iOS 최소 지원 버전과 음향을 확인한다. 스토어용 ID와 서명을 확정한 후 물리 기기 설치와 TestFlight를 검수한다. [Capacitor 공식 환경](https://capacitorjs.com/docs/v8/getting-started/environment-setup) · [Apple 제출 요건](https://developer.apple.com/support/upcoming-requirements/)

- 검수 근거는 [오프라인 첫 아침](../../docs/screens/game-2.0/mobile-app/ios-first-morning.jpg)과 [강제 종료 뒤 복구한 자산](../../docs/screens/game-2.0/mobile-app/ios-restored-assets.jpg)이다. 이 Mac 소프트웨어 업데이트에 macOS Sequoia 15.8.3이 제공된다. macOS 업데이트와 재시작을 마친 뒤 Sequoia에서 호환되는 Xcode 26 계열과 iOS 시뮬레이터를 준비한다. 검수 후에는 앱을 다시 빌드한 Xcode·SDK·런타임 버전과 테스트 결과를 PR에 기록한다. [Apple Xcode 호환표](https://developer.apple.com/xcode/system-requirements/)
