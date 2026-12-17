# 나이 전환 이미지와 자동 검수 공개 기록

2026-12-17 · [제품 PR #307](https://github.com/dhkim1522/stuck-again-today/pull/307) · [교체 범위와 비교 화면](art-provenance.md) · [그림 추가 절차](../../docs/art/README.md)

## 검수한 변경

- 2.0의 회고 그림 17장과 루프 15개를 교체했다. 사진 모임과 집 방문, 창가 정리에는 각 상황에 맞는 정지화 3장을 더했다. 생활 기록과 자막, 장 마감 및 도착 규칙은 유지했다.
- 독립 검수에서 이미지 검사 11개와 회고 검사 28개를 다시 실행했다. 전환 WebP 37개가 빌드와 일치했다. 320×568과 390×844에서 새 세 경로와 기존 연인 경로, 빈 카페를 대조했다. 같은 전환 화면에서 일시정지와 재개, 동작 줄이기, 지연 다운로드와 35세 아침 결산을 확인했다.
- [PR 저장소 검사](https://github.com/dhkim1522/stuck-again-today/actions/runs/49982289158)와 [디자인 검사](https://github.com/dhkim1522/stuck-again-today/actions/runs/49982288662)가 통과해 `3b8adb0`으로 병합했다.

## 공개 2.0

- 병합 뒤 [저장소 검사](https://github.com/dhkim1522/stuck-again-today/actions/runs/49985153540)와 [디자인 검사](https://github.com/dhkim1522/stuck-again-today/actions/runs/49985153719)가 통과했다. 첫 실행은 계정 선택에서 종료됐다. 직전 공개 버전 `b950c207-f9d0-4bfb-90a9-2f1086627830`을 서비스하던 계정을 배포 이력에서 확인하고 깨끗한 main에서 `npm run deploy:chapters`를 다시 실행했다.
- [공개 게임](https://stuck-again-today.dhplay.workers.dev/)의 Worker 버전 `226ede74-9800-49da-a020-326b90ab797f`에 100%가 연결됐다. 앱 버전 전환이나 서버·테스트판 배포는 하지 않았다.
- 루트 문서와 서비스 워커, index와 ChapterApp의 JS·CSS, 나이 전환 WebP 37개를 내려받았다. 43개 응답 모두 상태 200이고 배포 빌드와 SHA-256이 일치했다.
- 공개 주소를 `BASE`로 지정하고 [재생 검사](../../tests/interlude-art-play.mjs)를 실행했다. 새 Chrome 프로필의 검수용 저장만 사용했다. 320×568, 390×844 양쪽에서 29세 장 마감 뒤 모션 다운로드를 지연해 정지화를 확인했다. 재생, 일시정지, 계속 재생, 35세 2032년 1월 12일 07시 도착과 결산 닫기, 동작 줄이기를 통과했다. 실물 기기와 전체 선택 조합은 확인하지 않았다.
