import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // 어느 주소 아래에 올려도 돌도록 파일을 상대 경로로 잇는다
  base: './',
  test: {
    include: ['src/**/*.test.ts'],
    // 100종목 × 몇 달치를 돌리는 시험이 있어 기본 5초보다 넉넉히
    testTimeout: 60_000,
  },
});
