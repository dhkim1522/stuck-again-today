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

// 장면 확인용 페이지: out/test.html#장면이름@초 (?still)
const testPage = read('test.src.html')
  .replace('/*__WC__*/', () => read('wc.js'))
  .replace('/*__SCENE__*/', () => fs.readdirSync(dir).filter((n) => n.startsWith('scene-')).sort().map(read).join('\n'));
fs.writeFileSync(path.join(dir, 'out', 'test.html'), '<!doctype html><html lang="ko"><head><meta charset="utf-8"></head><body>' + testPage + '</body></html>');
