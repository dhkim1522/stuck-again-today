# 공개 2.0 링크 미리보기

## 플레이어 경로

- 공개 게임 링크를 공유하면 메신저가 게임 제목과 기존 빗속 표지를 읽는다. 미리보기에서 링크를 열면 2.0 로비가 나온다. 쿼리가 있는 공유 링크도 미리보기에 같은 공개 루트와 표지를 사용한다.
- `npm run build:chapters`가 공개 루트 주소로 `og:url`을 채우고 같은 주소의 `og-rain.png`를 `og:image`와 `twitter:image`로 지정한다. 최초 공개 때 사용한 수동 HTML 치환을 빌드로 옮겼다. [2.0 최초 공개 배포](public-2-release.md)
- 기존 `public`과 `testing` 빌드는 각 공개 및 테스트 주소를 쓴다. `chapters-local` 빌드와 `dev:chapters` 서버는 공개 주소 태그 없이 HTML을 제공한다.

## 빌드와 검수

- `npm run typecheck`, `npm test`(61개 파일, 609개 테스트), `npm run build:chapters`를 통과했다.
- 빌드 결과는 `out/chapters/`에 있다. 빌드 끝에 자동으로 실행되는 `node tests/chapter-link-preview-check.mjs`는 HTML의 세 절대 주소와 표지 파일 복사를 확인한다. 이 검사는 수정 전 산출물에서 `og:url` 누락으로 실패했다.
- 직전 공개 빌드와 비교한 226개 파일 중 변화가 있는 파일은 `index.html` 하나였다. 차이는 공유 태그 세 줄이며 JS·CSS·시장 데이터·서비스 워커·1200×630 빗속 표지를 포함한 나머지 225개 파일은 바이트 단위로 같았다.
- 로컬 정적 미리보기에서 `kakaotalk-scrap` 사용자 에이전트로 `/`와 `/?invite=ABC234`가 같은 공유 태그를 반환하고 `/og-rain.png`가 `200 image/png`로 원본 이미지와 같은 데이터를 반환하는 것을 확인했다. Vite의 `public`, `testing`, `chapters-local` 산출물도 각 모드의 공유 태그를 확인했다.
- 독립 Chrome 320×568·390×844에서 `npm run test:ui`와 `node tests/chapter-daily-play-check.mjs`가 통과했다. 390×844에서 새 게임 → 이름 입력 → 외형 설정 → 첫 아침 → 새로고침 → 이어하기 → 같은 아침을 별도로 재생했다. 첫 아침과 다시 열린 아침 화면을 캡처로 확인했다.
- 2026-12-10 공개 배포 후 루트 `/`와 `/?invite=ABC234`의 원본 HTML, `200 image/png` 표지, JS·CSS·매니페스트·서비스 워커가 검수한 빌드와 일치했다. 실제 카카오톡·문자 앱에서 받은 미리보기는 미검증이다. [배포 기록](../../HANDOFF.md#2026-12-10-20-공개-링크-미리보기)
