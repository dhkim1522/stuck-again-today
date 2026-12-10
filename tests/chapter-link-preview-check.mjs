import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const publicSite = 'https://stuck-again-today.dhplay.workers.dev/';
const imageName = 'og-rain.png';
const build = new URL('../out/chapters/', import.meta.url);

const html = await readFile(new URL('index.html', build), 'utf8');
const head = html.match(/<head>([\s\S]*?)<\/head>/)?.[1];
assert.ok(head, '공개 2.0 HTML에 head가 있어야 한다');
assert.ok(!head.includes('__SITE__'), '공개 2.0 HTML에 주소 자리표가 남아 있다');

const metaTags = head.match(/<meta\b[^>]*>/g) ?? [];
for (const [attribute, name, expected] of [
  ['property', 'og:url', publicSite],
  ['property', 'og:image', publicSite + imageName],
  ['name', 'twitter:image', publicSite + imageName],
]) {
  const values = metaTags
    .filter(tag => tag.includes(`${attribute}="${name}"`))
    .map(tag => tag.match(/\bcontent="([^"]*)"/)?.[1]);
  assert.deepEqual(values, [expected], `공개 2.0의 ${name} 주소`);
}

const [builtImage, lobbyImage] = await Promise.all([
  readFile(new URL(imageName, build)),
  readFile(new URL(`../public/${imageName}`, import.meta.url)),
]);
assert.ok(builtImage.equals(lobbyImage), '공개 2.0에 기존 빗속 표지가 복사되어야 한다');

console.log('공개 2.0 링크 미리보기 주소 3개와 빗속 표지 확인');
