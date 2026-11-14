// mock.src.html에 도구와 장면을 끼워 넣어 한 파일짜리 시안을 만든다.
// out/mock.page.html : 아티팩트로 올리는 본문 / out/mock.html : 브라우저에서 바로 여는 문서
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const page = read('mock.src.html')
  .replace('/*__WC__*/', () => read('wc.js'))
  .replace('/*__SCENE__*/', () => fs.readdirSync(dir).filter((n) => n.startsWith('scene-')).sort().map(read).join('\n'));
fs.mkdirSync(path.join(dir, 'out'), { recursive: true });
fs.writeFileSync(path.join(dir, 'out', 'mock.page.html'), page);
fs.writeFileSync(path.join(dir, 'out', 'mock.html'),
  '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>' + page + '</body></html>');
console.log('만듦:', (page.length / 1024).toFixed(0) + 'KB');

// 이벤트 그림 모아 보기 (아티팩트로 올리는 본문): out/gallery.page.html
{
  const ev = ['scene-event-window.js', 'scene-event-oil.js', 'scene-event-drug.js'].map(read).join('\n');
  const g = read('gallery.src.html').replace('/*__WC__*/', () => read('wc.js')).replace('/*__SCENE__*/', () => ev);
  fs.writeFileSync(path.join(dir, 'out', 'gallery.page.html'), g);
  // 같은 사건의 도트판과 나란히: out/compare.page.html
  const px = ['engine.js', 'glyphs.js', 'kit.js', 'scene-event-rumor-window.js', 'scene-event-oil-dusk.js', 'scene-event-drug.js'].map((f) => fs.readFileSync(path.join(dir, '..', 'pixel', f), 'utf8')).join('\n');
  const cmp = read('compare.src.html').replace('/*__PIXEL__*/', () => px).replace('/*__WC__*/', () => read('wc.js')).replace('/*__SCENE__*/', () => ev);
  fs.writeFileSync(path.join(dir, 'out', 'compare.page.html'), cmp);
  fs.writeFileSync(path.join(dir, 'out', 'compare.html'), '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>' + cmp + '</body></html>');
  fs.writeFileSync(path.join(dir, 'out', 'gallery.html'), '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>' + g + '</body></html>');
}

// 장면 확인용 페이지: out/test.html#장면이름@초 (?still)
const testPage = read('test.src.html')
  .replace('/*__WC__*/', () => read('wc.js'))
  .replace('/*__SCENE__*/', () => fs.readdirSync(dir).filter((n) => n.startsWith('scene-')).sort().map(read).join('\n'));
fs.writeFileSync(path.join(dir, 'out', 'test.html'), '<!doctype html><html lang="ko"><head><meta charset="utf-8"></head><body>' + testPage + '</body></html>');
