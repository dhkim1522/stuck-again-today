# 2.0 모바일 검수와 출시 준비

2026-12-12. iOS 포팅과 첫 모바일 검수는 웹 기준 `ea103f6`에서 진행했다. `codex/mobile-readiness`의 통합 모바일 후보 `eda479d`는 45·55·67세 기사까지 반영한 공개 시장 병합 `7eb4537`의 웹 번들을 포함한다. 앱 기동과 저장의 재현 절차는 아래에 기록했다. 이후 다른 웹 변경을 출시판에 넣을 때는 그 커밋으로 다시 빌드하고 동일 경로를 확인한다.

실기기와 내부 테스트용으로 이후 일정 변경을 포함한 후보를 별도로 만들었다. 최신 빌드와 계정·서명 확인 상태는 [모바일 실기기와 내부 테스트](mobile-device-internal-qa.md)에 있다.

## 플레이 흐름

로비에서 게임을 시작해 이름과 외형을 고르면 기기 안에 1월 12일 첫 아침의 진행을 저장한다. 현금 4,975,000원에는 첫 생활비 25,000원이 반영된다. 홈 화면에서 게임으로 돌아오면 현재 화면이 이어진다. 앱 프로세스를 종료하면 다음 실행에서 로비의 `이어하기`를 눌러 같은 이름·날짜·현금·외형으로 돌아오고, 출근과 거래를 진행할 수 있다. 웹 저장 이전과 온라인 순위는 [모바일 출시 계획](mobile-launch-plan.md)에서 이어서 다룬다.

## 산출물 재생성

Node.js 22.12 이상과 Xcode, JDK 21, Android SDK 36을 준비한다. 대상 웹 게임 변경을 반영한 동일 커밋에서 아래 명령을 순서대로 실행한다. 두 플랫폼이 모두 `out/chapters`를 다시 만들므로 순차로 실행한다.

```sh
git rev-parse HEAD
npm ci
npm run typecheck
npm test
npm run build:ios
npm run build:android
(cd android && ./gradlew --no-daemon :app:bundleRelease)
npm run test:ui
node tests/chapter-store-check.mjs
```

| 산출물 | 생성 위치 | 상태 |
|---|---|---|
| Android 디버그 APK | `android/app/build/outputs/apk/debug/app-debug.apk` | 설치 가능. 디버그 서명, `com.dhplay.stuckagaintoday.debug`, 최소 API 24·대상 API 36. |
| Android Release AAB | `android/app/build/outputs/bundle/release/app-release.aab` | `bundletool validate` 통과. `com.dhplay.stuckagaintoday`, 버전 0.1·코드 1. Play 내부 테스트에 올리기 전 업로드 키 서명이 필요하다. |
| iOS Debug 앱 | `ios/DerivedData/Build/Products/Debug-iphonesimulator/App.app` | iPhone 시뮬레이터용. `com.dhplay.stuckagaintoday.debug`. |
| iOS 무서명 기기용 Release 앱 | `ios/DerivedData/Build/Products/Release-iphoneos/App.app` | SDK 18.5에서 arm64 컴파일 완료. `com.dhplay.stuckagaintoday`, 버전 1.0·빌드 1·최소 iOS 15. [iOS 빌드와 검수](ios-app-bootstrap.md) |

iOS 기기용 컴파일은 `npm run sync:ios` 뒤 다음 명령으로 재현한다.

```sh
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release \
  -destination 'generic/platform=iOS' -derivedDataPath ios/DerivedData \
  CODE_SIGNING_ALLOWED=NO build
```

통합 APK·AAB·iOS 두 앱의 2.0 자산 각각 230개가 `7eb4537` 출시 빌드와 SHA-256으로 일치했다. Capacitor는 Cordova 자리표시 파일 두 개를 덧붙인다. Android AAB는 `bundletool validate`를 통과했고 대상 API는 36이다. iOS 두 빌드에 Capacitor와 Cordova 프레임워크의 개인정보 매니페스트가 들어 있다. 최종 스토어 후보에서 SDK·권한과 실제 네트워크 처리를 대조한다.

## 모바일 검수

- 통합 빌드 독립 검수에서 iPhone 16 Pro iOS 18.6의 HTTP(S) 차단 첫 실행·홈 복귀·강제 종료 뒤 이어하기와 일반 실행을 통과했다. 캡처에서 키보드와 이름 폼·시작 버튼, 상단 시계와 하단 투자 영역을 확인했다. Pixel 7 API 36에서는 비행기 모드 첫 아침, 메뉴 뒤로가기·홈 복귀, 강제 종료와 동일 APK 덮어쓰기 뒤 이름·날짜·현금·외형 복원을 통과했다. 별도의 실제 터치와 시스템 뒤로가기에서도 메뉴가 닫히고 게임이 이어졌다. 중첩 주문에서 단계별 뒤로가기와 배포 버전 간 업데이트는 미검증이다.
- Android 검수 도구는 재실행 직후 DOM이 생길 때까지 기다리도록 조정했다. Node 22.24.0으로 이 경로를 재실행해 통과했다.
- 통합 산출물은 로컬 아티팩트 폴더의 `integrated/`에 보존했다. `SHA256SUMS`로 네 빌드의 파일을 확인할 수 있다. 독립 iOS 테스트 결과와 Android 재생 및 캡처는 `integrated/qa/`에 있다.

- iPhone 16 Pro, iOS 18.6 시뮬레이터. XCUITest로 WKWebView의 HTTP(S)를 막은 상태에서 이름과 네 부위 외형을 정하고 첫 아침에 도착했다. 홈 복귀, 강제 종료 후 이름·날짜·현금·외형 복구, 일반 모드의 이어하기를 통과했다. [iOS 재현 절차와 화면](ios-app-bootstrap.md#전용-iphone-시뮬레이터에서-재현)
- Android Pixel 7 AVD, API 36. 일반 로비와 비행기 모드(활성 기본 네트워크 없음)의 첫 아침을 확인했다. 뒤로가기로 메뉴 닫기, 홈 복귀, 강제 종료 후 이어하기 및 같은 APK 덮어쓰기 뒤 이름·날짜·현금·외형 복구를 통과했다. [재현과 화면](mobile-app-bootstrap.md#최신-android-후보)
- 연결된 iPhone 16 Pro는 개발자 모드와 개발자 서비스를 사용할 수 있었다. 기존 앱 ID와 분리한 QA ID로 수동 서명을 시도하자 Xcode가 `"App" requires a provisioning profile`을 반환했다. 기기에는 앱을 설치하지 않았다. Android 기기는 adb에 연결된 실기기가 없었다.
- 타입 검사, 320×568·390×844의 화면 회귀 54개와 실제 IndexedDB 97개 판정을 통과했다. 전체 Vitest는 681개 중 674개 통과, 7개가 시장·완주 테스트 시간 제한을 넘겼다. 대상 파일 재실행에서 5개가 통과했고, 남은 2개는 단일 워커로 재실행해 통과했다. [빌드별 검증](mobile-app-bootstrap.md#최신-android-후보)
- 검수용 iPhone 시뮬레이터와 Pixel 7 AVD는 종료·삭제했다. 실제 기기의 앱 설치·업데이트, 실제 음향, 긴 백그라운드 체류, 최소 지원 iOS 15·Android API 24와 iPad 화면을 검수해야 한다. 앱 생명주기와 2.0 첫날의 거래·결산은 서명한 테스트 후보에서 다시 확인한다.

## 스토어 준비

| 항목 | 현재 상태와 다음 작업 |
|---|---|
| iOS 툴체인과 물리 기기 | 이 Mac은 macOS 15.5·Xcode 16.4·SDK 18.5다. App Store Connect는 Xcode 26 이상으로 빌드한 SDK 26 이상을 요구한다. 호환 macOS 또는 Mac을 준비하고, 별도 QA ID가 포함된 로컬 프로비저닝과 실기기 검수를 진행한 뒤 스토어용 앱 ID와 팀으로 아카이브한다. [Apple 제출 요건](https://developer.apple.com/support/upcoming-requirements/) · [Xcode 호환표](https://developer.apple.com/xcode/system-requirements/) |
| Android API와 업로드 키 | 대상 API 36은 현재 새 앱 요건을 충족한다. 실제 검수 기기, Play Console 계정·권한, 확정 패키지 ID·버전 및 Play App Signing 업로드 서명이 필요하다. 계정에서 요구하는 기기 인증과 비공개 테스트 일정도 확인한다. [대상 API](https://support.google.com/googleplay/android-developer/answer/11926878) · [Android 서명](https://developer.android.com/studio/publish/app-signing) |
| 스토어 문구·개인정보·지원·한국 등급 | [등록 및 심사 초안](mobile-store-check.md)에 문구와 자료를 모았다. 최종 후보의 동작과 화면, 운영자 연락처·공개 개인정보 및 지원 URL, 실제 네트워크 사용과 한국 등급분류 결과를 확정해야 한다. |
| 내부 테스트와 배포 | 사용 중인 실제 스토어 계정의 역할과 앱 등록을 확인한다. 서명한 후보에 대해 Google Play 내부 테스트 및 TestFlight 설치·오프라인·업데이트 검증을 진행한다. [모바일 출시 계획](mobile-launch-plan.md#3-빌드와-병행할-스토어-준비) |
