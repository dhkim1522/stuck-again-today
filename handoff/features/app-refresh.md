# 앱 재빌드와 엔딩 카드 공유

## 목표와 범위

로그인 없이 혼자 하는 앱(사용자 결정, 2026-12-30)으로 출시하기 위해 최신 2.0으로 Android·iOS 앱을 다시 빌드하고 가상 기기에서 확인한다. 67세 엔딩의 「내 주식 인생」 카드(1080×1920 PNG)를 앱 안에서도 공유·저장할 수 있게 한다.

- 화면·버튼·문구·카드 그림은 바꾸지 않는다. 웹의 공유(`navigator.share`)와 내려받기 동작도 그대로 둔다. 앱 경로는 앱에서만 탄다.
- 기록 내보내기·가져오기는 만들지 않는다(사용자 결정, 2026-12-31). 정식으로 공개한 적이 없어 옮길 기존 기록이 없다.
- 실제 휴대폰, 서명, 스토어 계정은 범위 밖이다. 앱 ID `com.dhplay.stuckagaintoday`는 그대로다.
- 상위 계획은 [모바일 출시 계획](mobile-launch-plan.md), 카드 자체는 [엔딩 카드 공유](ending-share-card.md)에 있다.

## 확정된 결정

- **공식 플러그인 두 개를 더했다.** `@capacitor/share` 8.0.4와 `@capacitor/filesystem` 8.1.7(둘 다 MIT, Capacitor 8.6.3과 짝). 앱 웹뷰에는 `navigator.share`가 없고 `<a download>`도 조용히 실패해서, 그림을 앱 캐시에 파일로 쓰고 기기 공유 창에 넘기는 방법밖에 없다. filesystem을 따라 `@capacitor/synapse` 1.0.4(ISC)와 iOS SPM `ion-ios-filesystem` 2.0.1이 들어왔다. 새 권한이나 외부 요청은 없다.
- **앱 판별.** 앱이 심어 두는 `window.Capacitor.isNativePlatform()`으로만 본다. 플러그인은 앱일 때 동적으로 불러오므로 웹 번들의 첫 로드에는 영향이 없다.
- **캐시에는 한 장만.** 보낼 때마다 캐시의 `share-card/` 폴더를 비우고 새로 쓴다. 보낸 직후 지우면 받는 앱이 아직 읽는 중일 수 있어 다음 보낼 때 지운다. Capacitor 공유는 기본으로 캐시 폴더의 파일만 보낼 수 있다(Android FileProvider `cache-path`).
- **파일 이름은 영문.** Android 공유는 파일 이름의 확장자로 그림 종류를 정한다. 이름이 정해진 꼴(`[\w.-]+.png`)이 아니면 `stuck-again-today.png`로 바꾼다.
- **취소는 오류가 아니다.** 공유 창을 닫은 오류(`Share canceled`)와 iOS에서 고른 동작이 끝나지 못한 오류(`Error sharing item`, 사진 권한 거부 등)는 `cancelled`로 돌린다. 카드를 만들거나 파일로 쓰다 실패한 경우만 기존 버튼의 「다시 시도」로 보낸다.
- **iOS 「이미지 저장」을 넣는다(메인 결정, 2026-12-31).** 카드를 사진 앱에 남기는 것이 이 기능의 주된 쓰임이라 `Info.plist`에 `NSPhotoLibraryAddUsageDescription`을 넣었다. 사진을 읽는 권한은 요청하지 않으며, 「이미지 저장」을 누를 때만 추가 권한을 묻는다. 거절해도 다른 공유는 그대로 쓴다.
- **iOS 개인정보 선언.** `@capacitor/filesystem`은 파일 시각 API 사용 이유를 요구한다. 공식 안내대로 `ios/App/App/PrivacyInfo.xcprivacy`에 `NSPrivacyAccessedAPICategoryFileTimestamp`와 이유 `C617.1`을 넣고 앱 리소스에 포함했다. 수집 데이터 선언은 스토어 등록 자료를 만들 때 실제 동작과 맞춘다.
- **Android 뒤로가기 수정.** 창이 열린 채 뒤로가기를 두 번 누르면 앱이 닫혔다. 게임은 창을 하나 닫은 뒤 사용자 동작 없이 `inGame` 기록을 다시 넣는데, `WebView.canGoBack()`은 그런 기록을 건너뛰어 `false`를 낸다. `MainActivity`가 먼저 페이지의 `history.state.inGame`을 물어 맞으면 `history.back()`을 하고, 아니면 `canGoBack()`일 때 `goBack()`, 둘 다 아니면 기본 뒤로가기(앱 나가기)로 넘긴다.

## 한 일

- 코드: [nativeShare.ts](../../src/ui/nativeShare.ts)(새 파일), [shareCard.ts](../../src/ui/shareCard.ts)의 `canShareFiles`·`sendCard`에 앱 분기, [MainActivity.java](../../android/app/src/main/java/com/dhplay/stuckagaintoday/MainActivity.java).
- 테스트: [nativeShare.test.ts](../../src/ui/nativeShare.test.ts)(9개: 앱 판별, base64, 파일 이름, 취소 판별, 캐시 비우기→쓰기→공유 순서, 취소·실패 처리). [mobile-smoke.mjs](../../tests/android/mobile-smoke.mjs)에 「내 정보 → 내 모습」 두 겹 창에서 뒤로가기 두 번 뒤에도 앱이 남아 있는지 보는 검사를 더했다.
- 의존성·동기화: `package.json`, `package-lock.json`, `cap sync`가 바꾼 Android gradle 두 파일과 iOS `CapApp-SPM/Package.swift`·`Package.resolved`.
- 문서: 내보내기 제외 결정을 [ROADMAP.md](../../ROADMAP.md), [GAME_DESIGN.md](../../GAME_DESIGN.md), [handoff/main.md](../main.md), [single-player-direction.md](single-player-direction.md), [mobile-readiness.md](mobile-readiness.md), [mobile-store-check.md](mobile-store-check.md)에 반영했다. [mobile-launch-plan.md](mobile-launch-plan.md)에 이번 작업과 남은 출시 조건을 적었다.

## 검수 상태

환경: Android 가상 기기(API 36, 이번 작업에서 만들고 삭제), iPhone 시뮬레이터(iOS 27.2, 이번 작업에서 만들고 삭제). 둘 다 디버그 빌드(`com.dhplay.stuckagaintoday.debug`)다. 기준 커밋 `6afe8811`.

### 통과

- 웹: `npx tsc --noEmit`, `npx vitest run`(바뀐 영역), `npm run test:design`(40개), `node tests/ending-share-card-check.mjs`, `node tests/ending-reopen-check.mjs`. 웹 공유·내려받기 경로는 바뀌지 않았다.
- Android
  - 오프라인 첫 아침 → 강제 종료 → 「이어하기」: 같은 이름, 1월 12일 월, 같은 현금으로 돌아온다.
  - `mobile-smoke.mjs`: 수정 전 APK에서는 두 번째 뒤로가기에 앱이 닫혀 실패하고, 수정한 APK에서 통과한다.
  - 엔딩 카드 공유: 「카드 공유」 → 시스템 공유 창("Sharing image", 카드 미리보기). 취소 뒤 오류 문구 없이 다시 공유할 수 있다. 공유 뒤 캐시에는 1080×1920 PNG 한 장만 남는다.
  - 엔딩 「완료」 뒤 로비로 돌아오고 저장이 남지 않는다.
  - 권한 목록은 이전 APK와 같다. 늘어난 것은 공유용 FileProvider(`…debug.fileprovider`) 하나다.
- iOS
  - `npm run build:ios` 성공.
  - 오프라인 첫 아침 → 강제 종료 → 「이어하기」: 같은 이름·날짜·현금.
  - 엔딩 카드 공유: 시스템 공유 창("PNG 이미지 · 142KB"). 취소해도 오류가 없다. 캐시에는 PNG 한 장만 남는다.
  - 67세 엔딩 → 「완료」 → 로비에 「게임 시작」만 남는다.

캡처: [app-refresh](../../docs/screens/game-2.0/app-refresh/)

| 장면 | Android | iOS |
|---|---|---|
| 첫 아침 | [android-first-morning.png](../../docs/screens/game-2.0/app-refresh/android-first-morning.png) | [ios-first-morning.png](../../docs/screens/game-2.0/app-refresh/ios-first-morning.png) |
| 엔딩 카드 | — | [ios-ending-card.png](../../docs/screens/game-2.0/app-refresh/ios-ending-card.png) |
| 공유 창 | [android-share-sheet.png](../../docs/screens/game-2.0/app-refresh/android-share-sheet.png) | [ios-share-sheet.png](../../docs/screens/game-2.0/app-refresh/ios-share-sheet.png) |
| 공유된 원본 카드 | [android-shared-card.png](../../docs/screens/game-2.0/app-refresh/android-shared-card.png)(1080×1920) | — |
| 사진 추가 권한 창 | — | [ios-photo-permission.png](../../docs/screens/game-2.0/app-refresh/ios-photo-permission.png) |
| 허용 뒤 사진 저장 | — | [ios-photo-saved.png](../../docs/screens/game-2.0/app-refresh/ios-photo-saved.png) |
| 허용 안 함 뒤(수정 전) | — | [ios-photo-denied.png](../../docs/screens/game-2.0/app-refresh/ios-photo-denied.png) |
| 공유 창 취소 뒤 | — | [ios-share-cancelled.png](../../docs/screens/game-2.0/app-refresh/ios-share-cancelled.png) |

웹 화면은 바뀌지 않았다. 이번 빌드의 웹 엔딩 카드([web-390.png](../../docs/screens/game-2.0/app-refresh/web-390.png), [web-320.png](../../docs/screens/game-2.0/app-refresh/web-320.png))를 이전 작업의 기준 화면([after-390.png](../../docs/screens/game-2.0/ending-share-card/after-390.png), [after-320.png](../../docs/screens/game-2.0/ending-share-card/after-320.png))과 같은 상태로 비교했다. 순자산 숫자만 다르다. 화면 근거는 [app-refresh.json](../ui-evidence/app-refresh.json)에 있다.

### 실패·주의

- 「완료」를 누른 직후(1초 안) 앱을 강제 종료하면 다음 실행에 「이어하기」가 다시 나온다. 1.5~2초 기다린 뒤 종료하면 정상이다. 저장 삭제가 끝나기 전에 프로세스가 끝나는 것으로 보인다. 이번 범위에서 고치지 않았다.
- iOS 사진 권한을 「허용 안 함」으로 고르면 처음 후보에서는 「카드를 만들지 못했어요.」가 떴다. 카드는 멀쩡하므로, 공유 창이 열린 뒤 고른 동작이 끝나지 못한 오류(`Error sharing item`)를 취소와 같게 처리해 「카드 공유」 상태로 남긴다. 단위 테스트를 통과했다. 수정한 앱에서 거부 경우를 다시 돌린 결과는 PR에 남긴다.
- iOS 공유 창의 「이미지 저장」은 실행마다 처음 보이는 목록에 없을 때가 있다. 허용 경우 UI 테스트가 이 때문에 가끔 실패할 수 있다.

### 미검증

- 실제 휴대폰: 중첩 주문 창 뒤로가기, 음향, 공유 받는 앱(카카오톡·사진 등)에서 카드가 열리는지.
- 실제 휴대폰에서 스토어로 업데이트한 뒤 저장이 유지되는지. Android 가상 기기의 덮어 설치는 독립 검수에서 통과했다.
- iOS 시뮬레이터는 Mac의 네트워크를 그대로 써서 기기 단위의 오프라인 검수가 제한적이다. 외부 요청이 실패해도 진행되는지는 Android에서만 확인했다.
- 웹(Android Chrome)에서도 `canGoBack`과 비슷한 기록 건너뛰기로 뒤로가기가 한 번에 두 단계 넘어갈 수 있다. 확인하지 않았다.
- iOS 사진 권한 거부 뒤 다시 공유하는 흐름: 실제 iPhone에서 확인.
- iOS 「이미지 저장」으로 사진 앱에 들어간 카드를 사진 앱에서 열어 보는 것, 설정에서 권한을 바꾼 뒤의 동작: 실제 iPhone에서 확인.
- 일일 결산 카드([CardPreview.tsx](../../src/ui/CardPreview.tsx))는 `sendCard` 실패를 잡지 않는다. 앱에서 공유가 취소 아닌 이유로 실패하면 처리되지 않은 오류가 된다(화면 변화 없음). 엔딩 카드 버튼은 「다시 시도」로 간다.

## 다음 할 일

1. 실제 iPhone에서 사진 권한을 거부한 뒤 다시 공유하는 흐름과, 설정에서 권한을 바꾼 뒤의 저장을 확인한다.
2. 「완료」 직후 종료 문제: 엔딩을 끝낼 때 저장 삭제가 끝난 뒤 로비로 넘어가게 할지 검토한다.
3. 실제 휴대폰 검수와 업데이트 뒤 저장 유지는 [모바일 출시 계획](mobile-launch-plan.md) 2절을 따른다.
4. Android 검수 재현: [Android 인수인계](mobile-app-bootstrap.md)의 방법으로 디버그 APK를 만들고 `node tests/android/mobile-smoke.mjs <기기>`를 돌린다. 엔딩 카드 공유는 67세 엔딩까지 진행한 뒤 「카드 공유」를 눌러 공유 창이 뜨는지, 닫은 뒤 다시 누를 수 있는지 본다.

## 독립 검수

검수자 `tester-app-refresh`. 기준 커밋 6afe8811, 커밋하지 않은 후보 작업본.
환경: 웹 미리보기, Android 가상 기기(API 36 arm64), iOS 18.6 시뮬레이터(화면 없는 상태).
엔딩 저장은 인수인계의 방법대로 시험판 저장을 디버그 앱의 IndexedDB에 넣어 만들었다. 제품 코드는 고치지 않았다.

| 항목 | 결과 |
|---|---|
| 웹 회귀: tsc, nativeShare·endingReopen 단위 테스트 15건, ending-share-card-check | 통과 (웹 버튼 문구는 카드 저장 그대로) |
| Android 카드 공유: 시스템 공유창과 카드 썸네일, 취소 후 앱 복귀, 재공유, 홈에 갔다 온 뒤 재공유 | 통과 |
| Android 뒤로가기: 패널 겹침, 종목 목록→상세, 뉴스→상세→주문(현금 불변, 이중 주문 없음), 연타 2회·5회(저장 유지) | 통과 |
| Android 덮어쓰기 설치(기준 빌드→후보): 이름·날짜·현금 동일 | 통과 |
| iOS 엔딩에서 카드 공유: 공유창에 이미지 저장 항목 표시, 앱 멈춤 없음 | 통과 |
| iOS 덮어쓰기 설치: 저장(이름·날짜) 유지. 기준 빌드가 아니라 같은 후보 빌드 재설치이며 현금은 비교하지 못함 | 부분 확인 |
| iOS 이미지 저장 탭, 권한 창 표시 문구, 허용·허용 안 함 동작, 사진 앱의 1080x1920 확인, 공유창 취소 후 재공유 | 미검증 (환경: 시뮬레이터에 탭을 보낼 도구가 없고 Simulator 앱도 없음) |
| 설정·휴대폰 패널과 다른 패널이 겹친 상태의 뒤로가기 | 미검증 |

관찰: Android에서 엔딩 통계 화면은 history 상태가 없어 첫 뒤로가기에 앱이 나간다(기준 빌드와 동일). 재실행 시 엔딩 상태는 유지됐다.
결함: 재현되는 결함 없음.
Info.plist의 권한 문구("엔딩 카드를 사진 앱에 저장할 때만 사용해요.")와 PrivacyInfo.xcprivacy 포함은 빌드 산출물에서 정적으로 확인했다.

## 구현 측 추가 확인

독립 검수에서 미검증으로 남은 iOS 「이미지 저장」을 개발 측에서 UI 테스트로 확인했다. 독립 검수 결과가 아니다.
환경: iOS 27.2 iPhone 시뮬레이터(이번 작업에서 만들고 삭제), 디버그 빌드, 기준 커밋 `6afe8811`.

재현 방법
- 엔딩 저장: 앱 사본의 `public/index.html`에 시험판 67세 엔딩 저장을 localStorage에 넣는 스크립트를 더하고 다시 서명한다. 사본을 설치·실행해 저장을 만든 뒤 원래 앱을 다시 설치하면 로비에 「이어하기」가 나온다.
- 테스트: [GameSmokeUITests.swift](../../tests/ios/GameSmokeUITests.swift)의 `testEndingCardSaveToPhotos`(이어하기 → 일대기 보기 → 주식 성적 보기 → 카드 공유 → 이미지 저장)와 `testEndingCardShareCancelThenShareAgain`. 「이어하기」가 없으면 건너뛴다.
- 허용·거부는 `TEST_RUNNER_PHOTO_PERMISSION=allow|deny`로 고른다. 실행 전마다 `xcrun simctl privacy <기기> reset photos-add com.dhplay.stuckagaintoday.debug`로 권한을 되돌린다.

| 항목 | 결과 |
|---|---|
| 권한 창: 「‘오늘도 물렸다’이(가) 사진 및 비디오를 사용자의 사진 보관함에 추가하도록 허용하겠습니까?」, 본문 「엔딩 카드를 사진 앱에 저장할 때만 사용해요.」, 버튼 「허용 안 함」·「허용」 | 통과 |
| 허용: 사진 보관함에 1080×1920 PNG 한 장이 생긴다. 엔딩 화면은 그대로 | 통과 |
| 허용 안 함(수정 전 후보): 사진이 생기지 않고 앱은 멈추지 않지만 「카드를 만들지 못했어요.」가 뜬다 | 결함, 수정함(실패·주의 참고) |
| 공유 창 취소 → 다시 카드 공유 → 다시 취소: 오류 문구 없이 두 번 모두 공유 창이 뜬다 | 통과 |
| 거부 뒤 다시 공유 | 미검증(실제 iPhone에서 확인) |
