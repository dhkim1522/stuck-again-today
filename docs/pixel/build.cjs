// mock.src.html에 글꼴·도구·장면을 끼워 넣어 한 파일짜리 시안을 만든다.
// out/mock.page.html : 아티팩트로 올리는 본문
// out/mock.html      : 브라우저에서 바로 여는 완성 문서
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');

const fonts = [['G9', 'Galmuri9'], ['G11', 'Galmuri11'], ['G11B', 'Galmuri11-Bold'], ['G14', 'Galmuri14']]
  .map(([fam, file]) => `@font-face{font-family:${fam};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(dir, 'fonts', file + '.woff2')).toString('base64')}) format('woff2');font-display:block}`)
  .join('\n');

const scenes = fs.readdirSync(dir).filter((n) => n.startsWith('scene-')).sort().map(read).join('\n');
const variants = [
  {
    file: 'mock', scene: 'homeNight', theme: '', t0: 1500,
    title: '오늘도 물렸다 도트 시안', clock: '20:35', place: '11월 13일 화 · 집',
    sleep: '  <button type="button" class="sleep px6 t11b" id="sleep">잠자기</button>',
    aria: '밤의 자취방. 창밖으로 전철이 지나가고, 주인공이 책상에 앉아 주식 차트를 보고 있다. 스탠드 불빛 아래 고양이가 방석에서 잔다.',
  },
  {
    file: 'mock-morning', scene: 'stationMorning', theme: 'light', t0: 3200,
    title: '오늘도 물렸다 아침 승강장 시안', clock: '08:12', place: '11월 14일 수 · 승강장',
    sleep: '',
    aria: '아침 출근길 승강장. 맞은편에 전철이 들어왔다 떠나고, 주인공이 커피를 들고 서 있다. 옆 의자에서는 직장인이 졸고, 바닥에는 비둘기가 돌아다닌다.',
  },
];
fs.mkdirSync(path.join(dir, 'out'), { recursive: true });
const wrapDoc = (page) => '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>' + page + '</body></html>';
{ // 이벤트 모달과 그림체 비교
  const page = read('event.src.html')
    .replace('/*__FONTS__*/', () => fonts)
    .replace('/*__ENGINE__*/', () => read('engine.js'))
    .replace('/*__SCENE__*/', () => scenes);
  fs.writeFileSync(path.join(dir, 'out', 'mock-event.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', 'mock-event.html'), wrapDoc(page));
  console.log('만듦: mock-event', (page.length / 1024 / 1024).toFixed(2) + 'MB');
}
for (const v of variants) {
  const page = read('mock.src.html')
    .replace('/*__FONTS__*/', () => fonts)
    .replace('/*__ENGINE__*/', () => read('engine.js'))
    .replace('/*__SCENE__*/', () => scenes)
    .replace('__TITLE__', v.title).replace('__THEME__', v.theme).replace('__ARIA__', v.aria)
    .replace('__CLOCK__', v.clock).replace('__PLACE__', v.place).replace('__SLEEP__', v.sleep)
    .replace('__SCENE_NAME__', v.scene).replace('__T0__', String(v.t0));
  fs.writeFileSync(path.join(dir, 'out', v.file + '.page.html'), page);
  fs.writeFileSync(path.join(dir, 'out', v.file + '.html'),
    '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>' + page + '</body></html>');
  console.log('만듦:', v.file, (page.length / 1024 / 1024).toFixed(2) + 'MB');
}
