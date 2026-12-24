// 측정 스크립트만 돌리는 설정. 기본 vitest 범위(src, tests)에는 들어가지 않는다.
export default {
  root: new URL('../../../../', import.meta.url).pathname,
  test: { include: ['docs/game-2.0/revamp/measure/*.test.ts'], testTimeout: 60_000 },
};
