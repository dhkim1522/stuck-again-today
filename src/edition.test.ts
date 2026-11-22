import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

it.each([
  ['chapters-local', 'http://127.0.0.1:5180/test', true],
  ['chapters-local', 'http://localhost:5180/test/', true],
  ['chapters-local', 'http://[::1]:5180/test/', true],
  ['chapters-local', 'http://127.0.0.1:5180/?tools=1', false],
  ['chapters-local', 'http://127.0.0.1:5180/test/other', false],
  ['chapters-local', 'http://127.0.0.1.example.org/test/', false],
  ['chapters', 'http://127.0.0.1:5180/test/', false],
  ['chapters', 'https://stuck-again-today.dhplay.workers.dev/test/', false],
] as const)('%s에서 %s의 로컬 테스트 모드가 %s', async (mode, url, expected) => {
  vi.stubEnv('MODE', mode);
  vi.stubGlobal('location', new URL(url));
  const { chapterEdition, chapterTestMode, preferenceKey } = await import('./edition.ts');
  expect(chapterEdition).toBe(true);
  expect(chapterTestMode).toBe(expected);
  expect(preferenceKey('sound')).toBe(expected ? 'stuck-again-today-chapters-test:sound' : 'stuck-again-today-chapters:sound');
});
