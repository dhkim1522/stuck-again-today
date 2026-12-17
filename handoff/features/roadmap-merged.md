# 새 세션에서 최근 병합 작업 확인

[세션별 로드맵 조회](roadmap-session.md)의 최근 병합 PR 표시를 수정한다. 작업 순서, 개발 착수 여부, 게임과 공개판에는 영향이 없다.

## 재현과 판단

- #309가 먼저 병합되고 #308이 나중에 병합됐다. GitHub 검색 결과는 #309를 먼저 반환해 새 세션에서 직전 작업이 달라 보였다.
- [조회 명령](../../scripts/roadmap-next.mjs)은 원격 main의 마지막 커밋에 연결된 실제 병합 PR을 확인한다. 이슈나 PR 번호의 크기로 병합 순서를 판단하지 않는다.
- [회귀 검사](../../src/tools/roadmap-next.test.ts)와 실제 원격 결과를 확인한다. 저장소 병합 방식을 변경한다면 main의 최근 커밋과 PR의 대응도 다시 검증한다.

## 재개 지점

병합 후에는 `npm run --silent roadmap:next`의 최근 병합 항목과 `git log origin/main --first-parent -1`을 대조한다. 실제 배포 여부는 별도로 확인한다.
