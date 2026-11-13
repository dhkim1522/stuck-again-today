import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    include: ['src/**/*.test.ts'],
    // 100종목 × 몇 달치를 돌리는 시험이 있어 기본 5초보다 넉넉히
    testTimeout: 60_000,
  },
});
