import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('화면 목록은 src/ui의 TSX와 CSS 파일을 빠짐없이 가리킨다', () => {
  const index = readFileSync(new URL('../docs/pixel/SCREEN_INDEX.md', import.meta.url), 'utf8');
  const sources = readdirSync(new URL('../src/ui/', import.meta.url), { withFileTypes: true })
    .filter(entry => entry.isFile() && /\.(?:tsx|css)$/.test(entry.name) && !/\.(?:test|spec)\.tsx$/.test(entry.name))
    .map(entry => entry.name)
    .sort();
  const documented = new Set([...index.matchAll(/`([^`\r\n/\\]+\.(?:tsx|css))`/g)].map(match => match[1]));

  expect(sources.filter(name => !documented.has(name)), '화면 목록에서 빠진 파일').toEqual([]);
  expect([...documented].filter(name => !sources.includes(name)), '화면 목록에 남은 없는 파일').toEqual([]);
});
