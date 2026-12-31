# 오늘도 물렸다 2.0 앱 출시 인수인계

2026-12-31 기준. 최신 2.0으로 Android와 iOS 앱을 다시 빌드했다. 가상 기기에서 오프라인 첫 아침, 강제 종료 뒤 이어하기, 67세 엔딩 카드의 공유·저장을 확인했다. 스토어 제출은 실제 휴대폰 검수와 두 플랫폼의 서명이 남아 있다. [앱 재빌드와 카드 공유](app-refresh.md) · [첫 앱 준비](mobile-readiness.md) · [Android](mobile-app-bootstrap.md) · [iOS](ios-app-bootstrap.md)

> **2026-12-30 변경:** 앱은 로그인·랭킹 없는 싱글 게임으로 출시한다. 2절의 순위표와 로그인, 3절의 계정 삭제 준비는 필요 없다. [싱글 게임 전환](single-player-direction.md)
>
> **2026-12-31 변경:** 웹 기록을 앱으로 옮기는 내보내기·가져오기는 만들지 않는다(사용자 결정). 정식으로 공개한 적이 없어 옮길 기존 플레이어의 기록이 없다.

## 완료한 것과 이어받을 파일

| 상태 | 작업 | 이어받을 근거 |
|---|---|---|
| 완료 | 공개 2.0 공유 이미지 복구 | 기존 공개 루트에 OG·Twitter 태그와 빗속 표지 연결. [공유 기능 인수인계](web-share-preview.md) |
| 완료 | A안 ‘비 오는 퇴근길’ 웹 적용 | 16·32px 파비콘, ICO, Apple touch, PWA 일반·maskable 공개 적용. 브라우저에서 새 게임·매매·이어하기 검수. [배포 기록](../../HANDOFF.md#2026-12-10-20-비-오는-퇴근길-아이콘) |
| 완료 | 네이티브 아이콘 에셋 준비 | [iOS 1024px](../../assets/app-icons/ios-app-icon-1024.png), [Google Play 512px](../../assets/app-icons/android-play-icon-512.png), Android adaptive [전경](../../assets/app-icons/android-adaptive-foreground-432.png)·[배경](../../assets/app-icons/android-adaptive-background-432.png). iOS 카탈로그 컴파일과 마스크 모사까지 검수. [아이콘 인수인계](launch-app-icon.md#공개-배포와-최종-검수) |
| 완료 | Android 첫 앱 빌드 | `android/`와 디버그 APK 빌드 명령 추가. Pixel 7 API 36에서 A안 실행기 아이콘과 오프라인 저장 복구 검수. [재현 절차](mobile-app-bootstrap.md#android-검수-경로) |
| 완료 | iOS 프로젝트와 시뮬레이터 검수 | `npm run build:ios`로 같은 2.0을 설치한다. iPhone 16 Pro iOS 27.2에서 오프라인 첫 아침과 저장 복구를 확인했다. [iOS 27.2 빌드와 검수](ios-27-2-qa.md) |
| 완료 | 최신 2.0 앱 재빌드와 엔딩 카드 공유 | 앱에서 「내 주식 인생」 카드를 시스템 공유 창으로 보낸다. Android 창 위 뒤로가기 결함 수정. 가상 기기 검수 기록. [앱 재빌드 인수인계](app-refresh.md) |
| 대기 | 실기기·스토어 트랙 | iOS는 로컬 QA 프로비저닝과 스토어 배포 서명, Android는 검수용 실기기와 Play 업로드 서명이 필요하다. [작업별 차단 항목](mobile-readiness.md#스토어-준비) |

공개 게임은 [기존 Cloudflare 주소](https://stuck-again-today.dhplay.workers.dev/)의 루트에서 2.0을 제공한다. 스토어 첫 공개 범위는 **한국어·한국 스토어**를 권장한다. 내려받기와 29세는 무료이고 35세부터 2,900원 한 번 결제다(사용자 결정, 2026-12-31). [결제 계획](age-unlock-plan.md) 출시 국가는 제출 전에 사용자와 확정한다.

## 새 작업 PC에서 시작하기

1. GitHub의 [저장소](https://github.com/dhkim1522/stuck-again-today)에 접근할 수 있는 계정으로 최신 `origin/main`을 받는다. Git 원격 인증은 새 PC에서 설정한다. 아래는 처음 받는 경우의 예시다. 기존 체크아웃이 있으면 `git fetch origin main`부터 실행한다. 이미 포팅 작업 브랜치가 원격에 있으면 해당 인수인계에서 브랜치와 이어갈 검사를 먼저 찾는다. [공통 작업 지침](../../AGENTS.md)

   ```sh
   git clone git@github.com:dhkim1522/stuck-again-today.git
   cd stuck-again-today
   git fetch origin main
   git worktree add -b codex/mobile-release-qa ../stuck-again-mobile-qa origin/main
   cd ../stuck-again-mobile-qa
   npm ci
   npm run build:chapters
   npm run test:ui
   ```

2. **공통 환경**은 Git, Node.js 22.12 이상과 npm, 브라우저 회귀 검사용 Chrome이다. Chrome 위치가 기본 경로와 다르면 `CHROME` 환경 변수에 실행 파일 경로를 지정한다. `npm run build:chapters`가 `out/chapters/`를 생성하고 공유·아이콘 검사도 실행한다. 이 폴더가 첫 앱에 넣을 2.0 웹 번들이다. [빌드 명령](../../package.json) · [Chrome 검사 도구](../../tests/lib/chrome.mjs)
3. **Android**는 Android Studio에서 Android SDK 36 이상, Platform-Tools, Emulator 및 시스템 이미지를 준비하고 Device Manager에서 가상 기기를 띄운다. 이전 작업 Mac에는 SDK 36과 가상 기기가 설치돼 있었다. 새 PC에서는 `emulator -list-avds`와 `adb devices`로 확인하거나 Device Manager를 사용한다. Google Play 제출 시점에 대상 API 요건을 다시 확인한다. [Android Emulator](https://developer.android.com/studio/run/emulator) · [Google Play 대상 API](https://support.google.com/googleplay/android-developer/answer/11926878)
4. **iOS**는 Mac에서 Xcode 26 이상과 시뮬레이터 런타임을 준비한다. 현재 작업 Mac의 조합은 macOS 27.2.1·Xcode 27.2·iOS SDK와 시뮬레이터 런타임 27.2다. 새 Mac에서 Xcode를 처음 열면 사용 약관을 확인하고 초기 설치를 마친다. `sw_vers -productVersion`, `xcodebuild -version`, `xcodebuild -showsdks`, `xcrun simctl list runtimes`로 확인한다. Capacitor 8과 App Store Connect용 iOS 26 SDK 요구를 충족하는 조합을 쓴다. [Capacitor 환경](https://capacitorjs.com/docs/v8/getting-started/environment-setup) · [Xcode 호환표](https://developer.apple.com/xcode/system-requirements/) · [Apple 제출 요건](https://developer.apple.com/support/upcoming-requirements/)

## 1. 첫 앱 빌드

- [x] **Android 첫 앱 실행.** Capacitor 8의 공통 설정과 `android/` 프로젝트에서 `out/chapters`를 묶어 실행했다. A안 앱 아이콘과 오프라인 첫 아침, 강제 종료 후 이어하기를 Pixel 7 API 36에서 확인했다. 스토어용 앱 ID와 서명은 등록 전에 배포 계정과 함께 확정한다. [Android 빌드 환경](mobile-app-bootstrap.md#새-pc에서-빌드)
- [x] **iOS에서도 같은 흐름 재생.** 같은 게임 번들과 A안 iOS 아이콘을 `ios/`에 넣었다. iPhone 시뮬레이터에서 HTTP(S)를 차단한 뒤 첫 아침과 이름·날짜·현금·외형의 복구를 확인했다. [iOS 자동 검수 명령](ios-app-bootstrap.md#전용-iphone-시뮬레이터에서-재현)
- [ ] **완료 기준.** 두 플랫폼에서 설치 후 오프라인으로 첫 아침까지 진행하고, 강제 종료 후 `이어하기`로 같은 플레이어·날짜·현금에 돌아온다. 에뮬레이터의 메뉴 뒤로가기와 두 플랫폼의 홈 복귀, 화면 안전 영역을 확인했다. 2026-12-31 최신 2.0 재빌드에서 Android 가상 기기(API 36)와 iPhone 시뮬레이터(iOS 27.2)로 첫 아침·이어하기, 창 위 뒤로가기, 엔딩 카드 공유를 다시 확인했다. [검수 상태](app-refresh.md#검수-상태) 실제 기기에서 중첩 주문 뒤로가기와 음향, 업데이트 뒤 저장을 확인한다. 네트워크가 필요한 기능이 실패해도 본편 진입과 저장을 계속할 수 있어야 한다.

## 2. 저장과 실기기 회귀

- 제외: **웹 → 앱 저장 이전.** 만들지 않는다(사용자 결정, 2026-12-31). 정식으로 공개한 적이 없어 옮길 기존 플레이어의 기록이 없다. 앱을 업데이트해도 같은 기기의 저장이 남는지는 아래 실기기 회귀에서 확인한다.
- 제외: **순위표와 로그인.** 싱글 게임으로 출시해 앱에서 연결하지 않는다(사용자 결정, 2026-12-30). [싱글 게임 전환](single-player-direction.md)
- [ ] **실기기 회귀.** iPhone·Android에서 첫 설치 및 앱 업데이트 후 같은 기기의 저장, 엔딩 카드의 시스템 공유와 게임 링크 복귀, 음향·화면 안전 영역을 확인한다. iPhone Safari·Android Chrome 홈 화면 아이콘과 카카오톡·문자 링크 미리보기는 웹 실기기 검수에 함께 넣는다. [2.0 플레이 흐름 검수 기준](../../docs/game-2.0/play-flow-guidelines.md)

## 3. 빌드와 병행할 스토어 준비

[스토어 등록·개인정보·지원·등급분류 초안](mobile-store-check.md)에서 한국어 문구와 서명 후보로 준비할 자료를 확인한다.

- [ ] **개발자 계정.** Apple Developer와 Google Play Console의 계정 소유자·개인/조직 유형·앱 ID·서명 권한을 확인한다. 새 개인 Google Play 계정의 기기 인증 조건이 표시되면 계정 소유자가 실제 Android 기기로 진행한다. 신규 개인 계정의 공개 테스트 요건이 적용되면 테스터 12명의 연속 14일 비공개 테스트를 일정에 포함한다. 서명 키와 계정 토큰은 승인된 보관처로 이동하고 저장소에는 재발급·접근 절차를 남긴다. [Apple Developer](https://developer.apple.com/programs/) · [Google 기기 인증](https://support.google.com/googleplay/android-developer/answer/14316361) · [Google 비공개 테스트](https://support.google.com/googleplay/android-developer/answer/14151465)
- [ ] **한국 등급분류.** 대상은 성인, 목표는 15세이용가다(사용자 결정, 2026-12-24). 게임 화폐단위 `원`과 경마 베팅을 신청 전에 문의한다. [판단 근거](../../docs/mobile-store/rating-evidence.md#이야기와-놀이의-수위). 제출판에 포함되는 가상 주식 매매와 주말 경마의 게임 원화 베팅·배당을 영상과 재화 흐름으로 정리한다. 실제 콘텐츠 기준으로 스토어 설문에 답하고 웹·iOS·Android의 한국 등급분류 경로와 등급분류번호 필요 여부를 확인한다. [주말 경마 설계](../../docs/game-2.0/game-design.md#주말-경마장) · [Apple 한국 등급 기준](https://developer.apple.com/kr/help/app-store-connect/reference/app-information/app-and-compliance-information/) · [Google Play 한국 배포 요건](https://support.google.com/googleplay/android-developer/answer/6223646)
- [ ] **개인정보와 지원.** 최종 앱에서 실제 수집하는 계정·닉네임·순위·분석 데이터를 확인해 개인정보처리방침, 문의처, Apple 앱 개인정보와 Google Play 데이터 보안을 일치시킨다. 가입을 제공하는 출시판은 앱 내 계정 삭제를 준비하고, Google Play용 웹 삭제 요청 경로를 공개한다. 검수는 계정 생성부터 삭제 및 관련 데이터 처리까지 포함한다. [Apple 앱 개인정보](https://developer.apple.com/app-store/app-privacy-details/) · [Apple 계정 삭제](https://developer.apple.com/go/?id=ar-ad-support) · [Google 계정 삭제](https://support.google.com/googleplay/android-developer/answer/13327111)
- [ ] **등록과 테스트 배포.** A안 아이콘, 출시 후보 화면의 스크린샷, Google Play 홍보 그래픽, 한국어 소개와 심사 메모를 준비한다. 스토어 콘솔에서 연령 등급과 Google Play의 타깃 연령·광고 여부·금융 기능 양식을 실제 앱에 맞춰 작성한다. 서명한 Android AAB를 Play 내부 테스트와 필요한 비공개 트랙으로, iOS 빌드를 TestFlight로 배포한다. 게임의 첫날·매매·결산·이어하기와 계정 기능을 실제 배포 후보에서 재검수하고, 통과한 빌드를 제출한다. [Apple 심사 준비](https://developer.apple.com/help/app-review/before-submitting-for-review/complete-review) · [Google Play 등록 이미지](https://support.google.com/googleplay/android-developer/answer/9866151) · [Google Play 금융 기능 양식](https://support.google.com/googleplay/android-developer/answer/13849271)

## 작업 PC를 다시 바꿀 때

- 해당 기능 인수인계에 브랜치·커밋·PR, 설치와 빌드 명령, 테스트한 플랫폼·기기·빌드, 통과·실패·미검증, 바로 다음 작업을 남겨 원격에 푸시한다. 기기 캡처는 다음 PC에서도 열 수 있도록 프로젝트나 접근 가능한 PR에 연결한다.
- 기능마다 최신 `origin/main`의 별도 워크트리에서 작업한다. 웹 배포 상태와 변경 이력은 [HANDOFF.md](../../HANDOFF.md), 전체 우선순위는 [메인 인수인계](../main.md)에서 확인한다.
