// C안 확인용 페이지를 만든다. out/test.html#장면이름@초 (?still 이면 멈춘 한 장)
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const fontDir = path.join(dir, '..', 'pixel', 'fonts');
const fonts = [['G9', 'Galmuri9'], ['G11', 'Galmuri11'], ['G11B', 'Galmuri11-Bold'], ['G14', 'Galmuri14']]
  .map(([fam, file]) => `@font-face{font-family:${fam};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(fontDir, file + '.woff2')).toString('base64')}) format('woff2');font-display:block}`)
  .join('\n');
const scenes = fs.readdirSync(dir).filter((n) => n.startsWith('scene-')).sort().map(read).join('\n');
const page = read('test.src.html').replace('/*__FONTS__*/', () => fonts).replace('/*__KIT__*/', () => read('kit.js')).replace('/*__SCENES__*/', () => scenes);
fs.mkdirSync(path.join(dir, 'out'), { recursive: true });
fs.writeFileSync(path.join(dir, 'out', 'test.html'), '<!doctype html><html lang="ko"><head><meta charset="utf-8"></head><body>' + page + '</body></html>');
module.exports = { fonts, scenes, read };
if (require.main === module) console.log('만듦: out/test.html');
