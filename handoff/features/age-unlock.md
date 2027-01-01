# 35세부터 여는 한 번 결제 구현

이슈 [#349](https://github.com/dhkim1522/stuck-again-today/issues/349). 결정과 완료 기준은 [결제 계획](age-unlock-plan.md)에 있다. 구매 화면·결제·웹 체험판을 이 브랜치에서 진행한다(사용자 결정, 2026-12-31).

## 확정된 결정

- **첫 출시는 iPhone과 Android 휴대폰이다(사용자 결정, 2026-12-31).** iPad에서는 게임이 가운데 휴대폰 크기로만 나온다. iOS 프로젝트의 대상 기기를 iPhone으로 바꿨다. iPad에서는 iPhone용 앱으로 설치할 수 있다.
- **결제 연결은 `@capgo/native-purchases` 8.11.2를 후보로 정한다.** Capacitor 8용이고 StoreKit 2(iOS 15 이상)와 Google Play Billing 9.1.0을 쓴다. 라이선스는 MPL-2.0이다. 패키지 소스에서 스토어 외의 서버로 보내는 주소를 찾지 못했다. 9.x는 Capacitor 9가 필요해 쓰지 않는다. `cordova-plugin-purchase`는 Capacitor용 연결 패키지가 따로 필요하고, RevenueCat은 외부 서버를 거쳐서 고르지 않았다.
- **서버 없이 스토어의 구매 기록으로 판단한다.** iOS는 `getPurchases({ onlyCurrentEntitlements: true })`로 현재 유효한 구매만 본다. Android는 `purchaseState`가 `"1"`(구매 완료)일 때만 인정하고 `"2"`(승인 대기)는 열지 않는다. 플러그인 d.ts 주석의 「0=대기」는 소스와 달라 따르지 않는다. iOS 결과에는 `purchaseState`가 없다. 조회에 실패하면 마지막으로 확인한 결과를 그대로 쓴다.

- **구매 화면은 「상품 팝업」이다(사용자 결정, 2027-01-01).** 멈춘 35세의 방 위에 금빛 도트 테두리 창이 뜬다. 게임 창과 같은 디자인은 결제인지 게임 내용인지 구분되지 않아서, 흰 바탕의 결제 페이지는 웹페이지처럼 보여서 쓰지 않았다. 인앱결제 시안 다섯 개 중 골랐다.
- **가격 버튼에는 스토어에서 받은 가격만 쓴다(사용자 의견, 2027-01-01).** 「앱 내 구매」「한 번 결제」는 쓰지 않는다. 실제 결제 내용은 버튼을 누른 뒤 스토어의 결제 창이 보여 준다.
- **이 창은 공통 부품의 승인된 예외다.** 실제 돈을 내는 자리를 게임 속 창과 구분하려고 테두리·제목 띠·가격 버튼을 따로 둔다. 게임 안의 구매(옷 가게 등)에는 쓰지 않는다.

## 문구

모든 문구는 `src/ui/fullVersion.ts`의 `FULL_VERSION_COPY` 한곳에 있다. 특정 나이·은퇴 지점은 문구와 접근성 이름에 넣지 않는다.

- 제목 「전체 버전」, 본문 「내 주식 인생은 계속된다」, 작은 설명 「한 번 구매하면 게임 전체가 열려요」(320 폭에서 한 줄).
- 버튼: 스토어 가격(`Product.priceString`), 「구매 복원」, 「나중에」. 가격을 받기 전에는 「불러오는 중」.
- 안내: 「가격을 불러오지 못했어요」+「다시 시도」, 「결제 승인을 기다리고 있어요」, 「복원할 구매가 없어요」, 「구매하지 못했어요. 잠시 뒤 다시 시도해 주세요」, 복원 실패 안내, 구매 시간 초과 「구매를 확인하지 못했어요. 잠시 뒤 다시 시도해 주세요」. 구매·복원 취소는 안내 없이 창으로 돌아간다.
- 웹 체험판(개발자가 정함, 검토 필요): 작은 설명 자리에 「앱에서 게임 전체를 할 수 있어요」, 가격 버튼 대신 「앱 받기」. 웹에는 「구매 복원」이 없다.
- 폐기: 「게임 전체 열기」, 「은퇴하는 날까지 계속」, 「35세부터 67세 은퇴까지」, 「새로 시작하는 판에도 적용돼요」(새 판에도 적용되는 동작은 유지).

## 구현

- 상품 ID `full_version`(비소모성)은 `src/ui/fullVersion.ts`의 `FULL_VERSION_PRODUCT` 한곳에 둔다. 가격은 코드에 적지 않는다.
- 판단 함수(`needsFullVersion`, `decideAccess`, `buyOutcome`, `restoreOutcome`, `classifyPurchaseError` 등)는 `src/ui/fullVersion.ts`, 시험은 `src/ui/fullVersion.test.ts`.
- 스토어 연결은 `src/ui/fullVersionStore.ts`의 얇은 인터페이스다. 앱(`isNativeApp()`)에서만 `@capgo/native-purchases`를 동적으로 불러와 웹 번들 첫 화면에 플러그인이 없다. 가짜 스토어(`src/ui/fullVersionFakeStore.ts`)는 로컬 테스트판 `/test/?store=fake&price=ok|fail|slow&buy=ok|slow|cancel|fail|pending|ask|hang&restore=ok|none|cancel|fail&owned=0|1|pending&wait=<ms>`에서만 불러온다. `buy=slow`는 2.5초 늦게 구매 완료, `buy=ask`는 대기 응답만 주고 조회에는 대기가 안 보이는 iOS 흉내, `buy=hang`은 끝나지 않는 구매, `wait`는 구매 기다림 한도(기본 60초)를 바꾼다.
- 상태 훅 `src/ui/useFullVersion.ts`: 마지막 조회 결과를 판 저장과 따로 기기에 저장한다. 시작·앱 복귀·`transactionUpdated` 때 다시 조회한다. 조회에 성공했고 유효한 구매가 없을 때만 잠그고, 실패·오프라인이면 마지막 결과를 쓴다.
- 흐름은 `createPurchaseFlow`(`src/ui/fullVersion.ts`)가 맡는다. 조회마다 세대 번호를 붙여 늦게 온 「없음」이 구매 기록을 덮지 않는다. 구매는 60초, 앱 복귀 뒤에는 10초가 지나면 처리 중을 풀고 「구매를 확인하지 못했어요…」를 보인 뒤 다시 조회한다. 그 뒤 늦게 온 구매 완료는 기록하고 안내는 버린다. 처리 중에 다시 누른 구매·복원은 무시한다.
- 승인 대기 표시: 조회 결과가 대기(Android `purchaseState` `"2"`)이거나, 이번 실행에서 구매·복원이 대기 응답을 받았으면(늦게 온 응답 포함) 창을 열 때부터 「결제 승인을 기다리고 있어요」를 보인다. iOS는 조회로 대기를 알 수 없어 받은 응답을 기억하고, 창을 닫았다 열어도 유지한다. 구매 완료, 대기가 아닌 구매 결과, 대기가 없는 조회가 오면 지운다. 새 안내가 오면 그것을 먼저 보인다. 구매 중 승인 대기(Android `PURCHASE_PENDING`, iOS 「Transaction pending」)는 reject로 와서 승인 대기 안내로 바꾼다.
- 스토어 호출은 `fullVersionStore.ts`의 직렬 큐로 하나씩 보내고, 한 호출이 20초를 넘으면 다음으로 넘어간다. 진행 중인 구매가 있으면 새 구매는 그 구매에 합류해 두 번 결제하지 않는다. 플러그인을 불러오지 못하면 다음 호출에서 다시 불러온다. Android 8.11.2는 구매 흐름이 도는 동안 billing client를 닫지 않아 조회가 겹쳐도 구매가 끊기지 않는다(소스 확인).
- 구매 창이 열리면 방 장면의 상단 표시(hud)를 숨긴다(`ChapterInterlude.tsx`).
- 창은 `src/ui/FullVersionDialog.tsx` + `src/ui/full-version.css`(승인된 예외). `role="dialog"`, 제목 연결, Tab 가두기, 닫을 때 초점 되돌리기, 처리 중 구매·복원 잠금과 초점 유지, 44px 버튼. 처리 중에도 「나중에」·Esc·뒤로가기로 나갈 수 있다.
- 연결은 `src/ui/ChapterApp.tsx`: 결제가 켜진 앱에서 안 열렸으면 35세 아침 결산의 `닫기`가 구매 창을 연다. 배경은 도착한 방(`ChapterInterlude`의 장면)을 멈추고 어둡게 한 것이다. 구매·복원 성공은 같은 판 35세 아침으로 바로 간다. `나중에`는 로비, 로비 `이어하기`는 바로 창(구매가 아직 진행 중이면 결제를 다시 열지 않고 처리 중으로 보인다), `새로 시작`은 기존 확인을 거쳐 29세. 재시작하면 결산이 다시 나오고 닫으면 창이 뜬다. 나간 뒤 구매가 늦게 끝나면 산 사실만 기록하고 로비의 플레이어를 옮기지 않는다. 다음 `이어하기`에서 35세 아침 결산을 닫으면 창 없이 이어진다. 환불은 플레이 중에 끊지 않고 다음 이어하기에서 로비 위에 창을 연다. 엔딩 화면은 잠그지 않는다.
- 웹은 이번에 바뀌지 않는다. `VITE_WEB_TRIAL=1`이면 같은 창에 「앱 받기」가 나오고, 주소는 `VITE_APP_STORE_URL`에서 받는다(없으면 버튼을 만들지 않는다).
- 부품 등록: `scripts/policy/ui-registry.mjs`, `docs/design-system/actions.json`(`full-version`), 카탈로그(`tests/design/catalog.tsx`), `docs/pixel/SCREEN_INDEX.md`·`SCREEN_PATTERNS.md`·`UI_RULES.md`. `scripts/policy/ui-scan.mjs`에 `full-version.css` 예외를 더했다.

## 다음 할 일

1. 웹 체험판은 앱을 출시할 때 켠다.
2. 개발자 계정이 생긴 뒤:
   - App Store Connect와 Play Console에 비소모성 상품 `full_version`을 등록하고 가격을 정한다.
   - iOS 샌드박스와 Play 내부 테스트 트랙에서 구매·복원·취소·승인 대기(Ask to Buy, 느린 카드)·환불을 실제로 시험한다. 승인 대기 뒤 앱 복귀와 재시작에서 열리는지 본다.
   - 웹 체험판을 켤 때 `VITE_APP_STORE_URL`을 정한다. iOS·Android 주소를 나눌지 결정한다.

## 검수 상태

- 로컬 테스트판 크롬 재생 `node tests/age-unlock-check.mjs <base> <outDir>` 통과: 390·320 기본·불러오는 중·가격 실패·승인 대기·복원 없음·취소·실패, 나중에·이어하기·처리 중 나가기(나중에·Esc)와 다시 들어오기(처리 중 유지)·시간 초과 안내·열 때부터 승인 대기·대기 응답 뒤 닫았다 열어도 유지·나간 뒤 늦게 끝난 구매(로비 유지, 이어하기에서 창 없이 진행)·구매(같은 날 35세)·환불·새로 시작(29세 첫날), 재시작 뒤 결산→창, 창이 열리면 상단 표시 숨김. 캡처는 `out/age-unlock-check/`(커밋하지 않음).
- `src/ui/fullVersion.test.ts` 49개(호출 순서·시간 제한·늦은 결과·복원·불러오기 재시도·처리 중 재진입·승인 대기 기억 포함), 전체 `npx vitest run` 160개 파일 2052개, `npx tsc --noEmit`, `npm run test:ui:standards`, `npm run test:design` 통과.
- 공개 번들(`npm run build:chapters`)에 가짜 스토어와 고정 가격이 없고, 플러그인은 동적 import로만 불린다.
- `npm run build:ios`(시뮬레이터) 성공. `npm run build:android` 성공(`ANDROID_HOME`을 Android SDK 경로로 줘야 한다).
- 플러그인은 소스와 문서만 확인했고 실제 스토어와 기기에서 실행하지 않았다.
- 남은 한계: iOS 복원은 `AppStore.sync()`가 던지면 그대로 reject되어, 복원 창을 취소해도 복원 실패 안내가 나올 수 있다. 구매가 스토어 쪽에서 멈추면 같은 실행 안에서는 새 구매가 그 구매에 합류해 다시 결제 창을 띄우지 못한다(앱을 다시 켜면 풀린다).

### 독립 검수

제작에 참여하지 않은 tester-age-unlock이 로컬 테스트판의 가짜 스토어를 크롬 390×844와 320×568에서 직접 조작했다.

- 첫 검수에서 두 가지가 나왔다. 구매 응답이 없을 때 60초 동안 나갈 수 없고 안내가 없던 문제, 승인 대기 중에 다시 들어오면 안내가 없던 문제다. 둘 다 고친 뒤 다시 확인해 통과했다.
- 시안과 문구, 세 번 연타해도 구매 한 번, 처리 중 나가기와 늦게 끝난 구매, 새로 시작 도중 끝난 구매, 환불, 복원할 구매 없음, 키보드 순서와 초점, 웹 체험판 설정을 통과했다. 구매 전후 판의 기록은 같고 35세는 한 번만 시작한다. 구매 뒤 줄어든 현금 25,000원은 35세 첫날 생활비다.
- 결제를 켜지 않은 일반 웹은 구매 창 없이 35세로 이어진다. 공개 빌드에 가짜 스토어 코드가 없다.
- 결제 플러그인을 넣은 디버그 앱은 iOS 시뮬레이터에서 로비까지, Android 가상 기기에서 `mobile-smoke.mjs`의 첫 아침·저장 복구·재설치까지 통과했다. 스토어를 쓸 수 없는 Android에서 구매 조회는 오류로 끝나고 앱은 계속된다.
- 미검증: 실제 스토어의 구매·복원·승인 대기·환불, 실제 휴대폰, 앱 안에서 35세 구매 창까지의 진행.

캡처: [결산](../../docs/screens/game-2.0/age-unlock/before-390.png) · [승인 시안](../../docs/screens/game-2.0/age-unlock/approved-390.png) · [구매 창](../../docs/screens/game-2.0/age-unlock/after-390.png) · [작은 화면](../../docs/screens/game-2.0/age-unlock/after-320.png) · [처리 중](../../docs/screens/game-2.0/age-unlock/busy-390.png) · [승인 대기](../../docs/screens/game-2.0/age-unlock/pending-390.png) · [실패](../../docs/screens/game-2.0/age-unlock/failed-320.png) · [로비에서](../../docs/screens/game-2.0/age-unlock/lobby-390.png)

별도 구현 승인과 예외 목록은 [승인 기록](full-version-approval.md#별도-구현-승인)에 있다. 검수 뒤 `ChapterApp`이 스토어 연결 함수를 `useFullVersion`에 넘기게 바꿨고(동작 같음), 전체 테스트 2,052개와 `tests/age-unlock-check.mjs`를 다시 통과했다.
