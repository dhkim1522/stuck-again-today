# 앱 아이콘의 주인공을 게임 속 주인공과 맞추기

## 목표와 결정

- 사용자가 스토어 대표 이미지와 앱 아이콘의 주인공 외모가 다르다고 지적했다(2027-01-01). 대표 이미지는 로비의 주인공과 같고 아이콘만 달랐다.
- 새로 그린 시안 2개는 「모두 다 달라」로 거절됐다. 로비 원화를 그대로 잘라 쓰는 안을 사용자가 승인했다. 다시 그리거나 보정하지 않는다.
- 주인공 부분의 원화가 171픽셀이라 1024로는 6배 확대다. 크게 보면 도트가 굵고 경계가 조금 부드럽다. 사용자가 이 점을 확인하고 골랐다.

## 한 일

- iOS 앱 아이콘과 시작 화면, Android 일반·adaptive 아이콘, Play 등록용 512, 웹 설치 아이콘·maskable·Apple touch, 브라우저 탭 아이콘을 모두 바꿨다. 스토어 대표 이미지와 게임 화면은 그대로다.
- 출력: `uv run docs/pixel/launch-icon-preview/export-lobby.py --review <파일>`. 예전 `export-final.py`는 이전 아이콘 기록용이며 실행하면 이전 그림이 나온다.
- Android adaptive는 전경이 화면 전체를 덮는 불투명 그림이다. 배경도 같은 그림이다.
- 탭 아이콘은 얼굴만 더 가깝게 잘랐다. 16px에서는 안경과 헤드폰 정도만 구분된다.
- 이전 캐시와 구분하도록 아이콘 주소를 `?v=launch-lobby`로 바꿨다.
- 출처: [앱 아이콘](../../docs/art/app-icon.md)

[비교](../../docs/screens/game-2.0/icon-hero-match/compare.png) · [크기와 잘림](../../docs/screens/game-2.0/icon-hero-match/review.png)

## 검수 상태

- `npm run test:assets` 12개, 전체 `npm test` 2,052개, `npm run build:chapters`(아이콘 규격 검사 포함) 통과.
- iOS 시뮬레이터(iPhone 16 Plus, iOS 27.2) 홈 화면, Android 가상 기기의 앱 목록·홈 화면·시작 화면에서 새 아이콘을 확인했다. [기기 화면](../../docs/screens/game-2.0/icon-hero-match/devices.png)
- iOS 시작 화면은 시뮬레이터에서 아이콘 없이 검게 나온다. 이전 아이콘으로 빌드해도 같아 이번 변경과 무관하다. 시뮬레이터만의 현상인지는 확인하지 못했다.

## 다음 할 일

- iOS 시작 화면(`LaunchScreen.storyboard`의 `LaunchArt`)이 왜 검게 나오는지 실제 iPhone에서 먼저 확인한다.
- 실제 iPhone과 Android 휴대폰의 홈 화면은 내부 테스트 때 확인한다.
- 이미 홈 화면에 추가한 웹 아이콘은 기기에 따라 바로 바뀌지 않을 수 있다.
- Android 빌드는 `ANDROID_HOME="$HOME/Library/Android/sdk"`를 줘야 한다. `node_modules`를 심볼릭 링크로 쓴 작업 폴더에서 `cap sync`를 하면 `capacitor.settings.gradle`과 `Package.swift`의 경로가 바뀌므로 커밋 전에 되돌린다.

### 독립 검수

제작에 참여하지 않은 tester가 커밋 `0fa86f2e`의 빌드를 확인했다. 변경 범위, 아이콘 주소와 새 버전 쿼리, 규격 검사, 대표 이미지와의 일치, 원형 잘림, iOS 심볼릭 링크를 통과했다. 헤드리스 캡처에서 로비가 불러오는 중에 머물러 메인이 `tests/chapter-ui-layout-check.mjs`를 390×844와 320×568에서 돌려 로비·매매·이어하기·새로 시작이 통과하는 것을 확인했다. Android 전경 그림은 알파가 모두 255다. 실제 휴대폰은 미검증이다.

## 배포

2027-01-01 공개 웹 `9478241a-bb30-4a8c-a758-990af66d3842`. 공개 주소의 아이콘 7개가 저장소 파일과 바이트 단위로 같고 규격 검사를 통과했다. Cloudflare 계정이 둘이면 `CLOUDFLARE_ACCOUNT_ID`로 이 Worker가 있는 계정을 지정해야 배포된다. 배포 폴더에 `node_modules` 심볼릭 링크가 있으면 작업 트리가 깨끗하지 않다고 막힌다.
