// 15장 비교 페이지를 만든다.
//   node docs/compare/build.cjs          → out/compare.html (멈춘 그림 없이)
//   bash docs/compare/thumbs.sh          → out/thumbs/*.jpg (헤드리스 크롬으로 15장 캡처)
//   node docs/compare/build.cjs          → 다시 실행하면 캡처한 그림을 표에 넣는다
const fs = require('fs');
const path = require('path');
const dir = __dirname, docs = path.join(dir, '..');
const read = (p) => fs.readFileSync(path.join(docs, p), 'utf8');
const list = (d, f) => fs.readdirSync(path.join(docs, d)).filter(f).sort().map((n) => read(path.join(d, n)));

const fonts = [['G9', 'Galmuri9'], ['G11', 'Galmuri11'], ['G14', 'Galmuri14']]
  .map(([fam, file]) => `@font-face{font-family:${fam};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(docs, 'pixel', 'fonts', file + '.woff2')).toString('base64')}) format('woff2');font-display:block}`)
  .join('\n');
const A = [read('pixel/engine.js'), read('pixel/scene-home-night.js'), ...list('pixel', (n) => /^scene-(a-|event-rumor-close)/.test(n))].join('\n');
const B = [read('watercolor/wc.js'), ...list('watercolor', (n) => n.startsWith('scene-'))].join('\n');
const C = [read('pixel3d/kit.js'), ...list('pixel3d', (n) => n.startsWith('scene-'))].join('\n');

const thumbDir = path.join(dir, 'out', 'thumbs');
const thumbs = {};
if (fs.existsSync(thumbDir)) for (const f of fs.readdirSync(thumbDir).filter((n) => n.endsWith('.jpg') || n.endsWith('.png'))) {
  thumbs[f.replace(/\.(jpg|png)$/, '')] = `data:image/${f.endsWith('.jpg') ? 'jpeg' : 'png'};base64,` + fs.readFileSync(path.join(thumbDir, f)).toString('base64');
}

const page = fs.readFileSync(path.join(dir, 'page.src.html'), 'utf8')
  .replace('/*__FONTS__*/', () => fonts)
  .replace('/*__A__*/', () => A).replace('/*__B__*/', () => B).replace('/*__C__*/', () => C)
  .replace('/*__THUMBS__*/{}', () => JSON.stringify(thumbs));
fs.mkdirSync(path.join(dir, 'out'), { recursive: true });
fs.writeFileSync(path.join(dir, 'out', 'compare.page.html'), page);
fs.writeFileSync(path.join(dir, 'out', 'compare.html'),
  '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>' + page + '</body></html>');
console.log('만듦: compare', (page.length / 1024 / 1024).toFixed(2) + 'MB, 멈춘 그림', Object.keys(thumbs).length + '장');
