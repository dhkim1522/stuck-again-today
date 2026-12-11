# 오늘도 물렸다 2.0 Android 첫 빌드 인수인계

## 플레이 흐름

- 홈 화면에서 ‘오늘도 물렸다’를 열고 `게임 시작 → 이름 입력 → 오프닝 → 외형 선택 → 첫 아침`을 진행한다. 네트워크 없이 APK에 들어 있는 시장·그림·폰트를 읽는다. 첫 아침까지 저장된 상태에서 앱을 강제 종료하면, 다시 실행할 때 로비의 `이어하기`가 같은 이름·날짜·현금으로 돌아간다. 출근과 거래는 기존 2.0 경로로 계속한다.
- 기록은 2.0의 `stuck-again-today-chapters` IndexedDB에 같은 형식으로 저장한다. 앱의 출처 `https://stuck-again-today.invalid`는 Capacitor가 APK 파일을 제공하는 내부 HTTPS 주소다. 웹 개발용 `localhost:8787` 및 공개 순위 API에는 연결되지 않는다. 업데이트에서 패키지 ID와 출처를 유지해야 기존 앱 기록을 읽을 수 있다. 앱 삭제나 데이터 초기화는 로컬 기록도 지운다.
- Android 뒤로가기는 WebView의 방문 기록을 사용한다. 열린 주문·종목·주식 화면 등은 기존 `popstate` 처리 순서로 닫히고, 기록이 비면 Android의 기본 뒤로가기가 동작한다. Capacitor 8의 System Bars가 상태·내비게이션 바 및 화면 컷아웃을 피하도록 WebView 영역을 맞춘다. 기존 저장 및 재생 상태는 WebView의 생명주기 이벤트를 사용한다. [뒤로가기](../../src/ui/backstep.ts) · [Android Activity](../../android/app/src/main/java/com/dhplay/stuckagaintoday/MainActivity.java) · [Capacitor 8 System Bars](https://capacitorjs.com/docs/v8/apis/system-bars)
- A안 ‘비 오는 퇴근길’을 실행기·최근 앱·앱 시작 화면에 적용했다. Adaptive 전경·배경은 승인된 PNG를 사용하고, Android 7의 실행기 아이콘은 Play 원본에서 192px로 만든다. Gradle이 원본에서 리소스를 생성한다. 로컬 검수용 패키지는 `com.dhplay.stuckagaintoday.debug`이며 스토어 제출 전에 배포용 ID와 서명을 확정한다. 첫 앱의 Android 자동 백업은 끈다. [원본](../../assets/app-icons/) · [출시 계획](mobile-launch-plan.md)

## 새 PC에서 빌드

Node.js 22.12 이상, JDK 21, Android SDK Platform 36이 필요하다. Android Studio의 SDK Manager에서 Build-Tools 35.0.0과 Platform-Tools를 준비한다. 에뮬레이터 검수에는 API 36 시스템 이미지도 설치한다. Gradle Wrapper 8.14.3이 첫 빌드에 필요한 Gradle과 Maven 의존성을 받는다. `JAVA_HOME`을 JDK로, `ANDROID_HOME`을 SDK로 설정하거나 Android Studio가 만든 `android/local.properties`의 `sdk.dir`을 사용한다.

```sh
npm ci
npm run build:android
```

이 명령은 `build:chapters → cap sync android → :app:assembleDebug`를 실행한다. 결과는 `android/app/build/outputs/apk/debug/app-debug.apk`다. SDK 위치가 기본값인 Mac의 예시는 아래와 같다.

```sh
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$ANDROID_HOME/platform-tools:$PATH"
npm run build:android
```

Play 내부 테스트 준비용 무서명 AAB는 APK 빌드로 웹 자산을 동기화한 뒤 만든다.

```sh
(cd android && ./gradlew --no-daemon :app:bundleRelease)
```

산출물은 `android/app/build/outputs/bundle/release/app-release.aab`다. 실제 Play 트랙에 넣을 때는 팀의 패키지 ID·버전을 확인하고 업로드 키로 서명한다. [Android 서명](https://developer.android.com/studio/publish/app-signing)

Android Studio에서 열려면 먼저 `npm run build:android`를 실행하고 `android/`를 프로젝트로 연다. 브랜치에는 APK, 복사된 2.0 번들, 로컬 SDK 설정, 서명 키가 포함되지 않는다.

## Android 검수 경로

새 전용 검수 AVD를 시작하고 `adb devices -l`에서 그 기기만 선택한다. 아래 명령은 adb로 앱 설치·비행기 모드·홈·프로세스 종료를 제어하고, Debug 앱의 WebView에서 UI를 조작하고 표시된 화면을 확인한다. 에뮬레이터의 상태와 캡처를 다음 검수에 넘기려면 캡처 폴더를 보존한다. 아래 `SERIAL`은 전용 AVD의 ID로 바꾼다.

```sh
SERIAL=emulator-5554
adb -s "$SERIAL" shell getprop sys.boot_completed
node tests/android/mobile-smoke.mjs "$SERIAL" \
  android/app/build/outputs/apk/debug/app-debug.apk out/android-smoke
```

수동으로 확인할 때는 아래 명령으로 시작한다.

```sh
SERIAL=emulator-5554
APP=com.dhplay.stuckagaintoday.debug
ACTIVITY=com.dhplay.stuckagaintoday.MainActivity
APK=android/app/build/outputs/apk/debug/app-debug.apk
adb -s "$SERIAL" install -r "$APK"
adb -s "$SERIAL" shell cmd connectivity airplane-mode enable
adb -s "$SERIAL" shell svc wifi disable
adb -s "$SERIAL" shell am start -n "$APP/$ACTIVITY"
```

1. 실행기의 우산·얼굴·휴대폰과 앱 이름, 앱 시작 화면과 로비에서 시스템 상태·내비게이션 영역을 확인한다. 비행기 모드인 로비에서 `게임 시작`을 누르고 이름을 입력한다. 소프트 키보드 위에서 이름과 조작 버튼에 닿는지 확인한다.
2. 오프닝을 진행하거나 건너뛰고 외형을 고른 뒤 첫 아침에 도착한다. 화면의 날짜·시각을 기록하고 메뉴의 `내 정보`와 `자산`에서 이름과 현금을 기록한다.
3. Android 뒤로가기를 눌러 메뉴가 먼저 닫히는지 확인한다. 동일하게 `주식 → 종목 상세 → 주문`을 연 뒤 Android 뒤로가기가 한 단계씩 닫는지 확인한다. 키보드가 올라와 있을 때는 먼저 키보드가 닫히는지 본다.
4. 첫 아침에서 `adb -s "$SERIAL" shell input keyevent KEYCODE_HOME`으로 홈 화면에 갔다가 같은 Activity를 다시 열어, 화면·시간·소리가 이어지는지 확인한다.
5. `adb -s "$SERIAL" shell am force-stop "$APP"`으로 종료하고 같은 `am start` 명령으로 재실행한다. 오프라인 로비의 `이어하기`로 아침과 기존 이름·날짜·현금을 비교한다. 기존 앱을 둔 채 `adb install -r`로 APK를 다시 설치해 업데이트 경로도 확인할 수 있다.

`adb -s "$SERIAL" exec-out screencap -p > first-morning.png`로 AVD 화면을 남길 수 있다. 필요하면 Android Studio의 WebView 검사에서 보이는 내부 출처와 IndexedDB의 `progress/current`를 읽어 화면에서 확인한 내용을 대조한다.

## 개발 확인과 남은 검수

- Java 21 · Android 36의 첫 `:app:assembleDebug`와 Node.js 22.24.0의 `npm run build:android`가 같은 결과를 냈다. QA APK는 41,555,568바이트이고 SHA-256은 `43d3f1135783667ffd6ff0637f7a9e969d6a4fdd3cfda0366c6d928eeed9b3e4`다. `aapt dump badging`으로 표시 이름, 앱 ID, min API 24·target API 36을, `apksigner verify`로 Android 디버그 서명을 확인했다.
- `out/chapters`의 228개 파일이 APK의 `assets/public/`와 바이트 단위로 일치했다. Capacitor가 생성한 브리지 파일 2개가 추가된다. `npm run typecheck`, `npm run build:chapters`, `npm test` 609개(Node.js 22.24.0), 320×568·390×844 `npm run test:ui` 54개 화면, `node tests/chapter-store-check.mjs`를 통과했다. Node.js 26.13.0의 첫 전체 검사에서 기존 1.x 계정 백업 테스트가 저장 시각 1ms 차이로 한 번 실패했고, 해당 파일을 단독으로 재실행해 이 브랜치와 기준 브랜치에서 각각 20개를 통과했다.
- `npm audit`은 기존 `posthog-js → dompurify`와 새 개발용 `@capacitor/cli@8.6.3 → tar@7.5.24`를 표시한다. Capacitor 8의 공식 의존 범위 `^7.5.3`에는 수정된 tar 릴리스가 없다. tar는 개발 도구 의존성이며 APK에 들어가지 않는다.
## 독립 Android 에뮬레이터 검수 (2026-12-11)

- 고정 SHA의 APK를 Pixel 7 API 36 AVD에 설치했다. 비행기 모드에서 Wi-Fi·모바일 데이터가 꺼졌고 Android 기본 네트워크가 없음을 확인했다. [A안 실행기](../../docs/screens/game-2.0/mobile-app/android-launcher.jpg) · [오프라인 첫 아침](../../docs/screens/game-2.0/mobile-app/android-first-morning.jpg)
- `QATest`로 시작해 2026-01-12, 현금 4,975,000원과 선택 외형을 저장했다. `am force-stop` 뒤 다시 실행해 `이어하기`를 눌렀고 같은 날짜·현금·이름·외형으로 복귀했다. [강제 종료 뒤 이어하기](../../docs/screens/game-2.0/mobile-app/android-continue.jpg)
- 실제 터치로 메뉴를 연 뒤 Android 시스템 뒤로가기로 닫았다. 홈 화면으로 이동한 뒤 앱으로 복귀해 이름·날짜·현금의 유지도 확인했다.
- 앱을 빠져나간 직후 Chromium 렌더러 종료 로그가 한 번 나타났다. AndroidRuntime 치명 오류나 재현되는 플레이 중단은 관찰되지 않았고, 재실행과 저장 복구는 정상 동작했다.
- Android 실기기와 최소 지원 API 24, 실제 음향, 긴 백그라운드 대기 및 중첩 주문 뒤로가기, iOS 포팅, 웹 저장 이전, 앱 계정·랭킹과 스토어 제출은 후속 검수 범위다.


## 최신 Android 후보

- 웹 기준은 `ea103f6`다. JDK 21과 SDK 36에서 `npm run build:android` 및 `:app:bundleRelease`를 완료했다. APK의 디버그 서명을 검증했고, AAB는 무서명이며 `bundletool validate`를 통과했다. Android 파일의 2.0 웹 자산 230개가 iOS 앱과 같은 `out/chapters`에 일치했다. [산출물 경로와 재생성](mobile-readiness.md#산출물-재생성)
- `npm run typecheck`, Chrome 320×568·390×844 화면 54개, 실제 IndexedDB 97개 판정을 통과했다. Android 앱은 [전용 AVD 검사](#android-검수-경로)로 빌드별 실행을 기록한다.
- Pixel 7 API 36 전용 AVD에서 adb와 Debug WebView 검사로 일반 로비, 비행기 모드 첫 아침, 메뉴의 시스템 뒤로가기와 홈 복귀를 확인했다. 강제 종료 후 `이어하기`에서 `AndQA`·1월 12일·4,975,000원과 선택한 외형을 복구했다. 같은 APK를 덮어쓴 뒤에도 같은 기록을 열었다. 검수 후 전용 AVD를 종료하고 삭제했다. [오프라인 첫 아침](../../docs/screens/game-2.0/mobile-app/android-readiness-first-morning.jpg) · [복구한 자산](../../docs/screens/game-2.0/mobile-app/android-readiness-restored-assets.jpg)
