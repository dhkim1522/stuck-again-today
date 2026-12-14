import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

/** 판마다 게임 주소 (handoff/engine.md 배포 표). 링크 미리보기(og:url, og:image)는 절대 주소여야 한다 */
const SITE: Record<string, string> = {
  public: 'https://stuck-again-today.dhplay.workers.dev/',
  testing: 'https://stuck-again-today-test.dhplay.workers.dev/',
};

/** index.html의 __SITE__를 그 판의 주소로 바꾼다. 판 이름 없는 빌드(플레이 아티팩트·미리보기)는 그 줄을 뺀다 */
function linkPreview(mode: string): Plugin {
  const site = SITE[mode];
  return {
    name: 'link-preview',
    transformIndexHtml: (html) =>
      site
        ? html.replaceAll('__SITE__', site)
        : html
            .split('\n')
            .filter((l) => !l.includes('__SITE__'))
            .join('\n'),
  };
}

export default defineConfig(({ command, mode }) => ({
  // 2.0 공개 빌드는 기존 공개 주소의 루트에서 제공한다.
  plugins: [react(), linkPreview(command === 'build' && mode === 'chapters' ? 'public' : mode)],
  resolve: {
    alias: {
      // 2.0 전용 빌드에서만 생성된 시장 파일을 찾는다.
      '@chapter-market-assets': fileURLToPath(new URL(
        mode === 'chapters' || mode === 'chapters-local'
          ? './src/generated/chapter-markets' : './src/generated/disabled-chapter-markets',
        import.meta.url,
      )),
    },
  },
  // 어느 주소 아래에 올려도 돌도록 파일을 상대 경로로 잇는다
  base: './',
  test: {
    include: ['src/**/*.test.ts', 'tests/ui-*.test.mjs'],
    // 100종목 × 몇 달치를 돌리는 시험이 있어 기본 5초보다 넉넉히
    testTimeout: 60_000,
  },
}));
