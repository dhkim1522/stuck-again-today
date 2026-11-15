import { defineConfig } from 'vitest/config';

// 서버의 작은 시험 (암호·시각·패스키). 서버와 게임 모듈을 함께 돌리는 큰 시험은 test/flow.ts (npm run flow)
export default defineConfig({
  test: { include: ['test/**/*.test.ts'] },
});
