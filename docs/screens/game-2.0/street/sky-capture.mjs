// 집·걷는 퇴근길·차 안 퇴근길이 같은 시각에 같은 하늘(낮·노을·밤)인지 한 장에 모아 본다 (2.1 그림 L3~L11, V1~V6, D13).
//   node docs/screens/game-2.0/street/sky-capture.mjs
// 게임과 같은 코드로 고른다: 장면은 pickScene(장소·계절·날씨·시각),
// 차 이름 뒤 Car는 App.tsx variantScene처럼 도트 판이나 원화가 있을 때만 붙이고, 그림은 게임 화면과 같은 paintPixelScene으로 195×422 캔버스에 그린다.
// 결과: docs/screens/game-2.0/street/sky-390.jpg (위부터 집 · 걷는 퇴근길 · 차 안, 칸 아래에 장면 → 원화 이름)
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createServer } from 'vite';
import { launch, sleep } from '../../../../tests/lib/chrome.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const out = resolve(here, 'sky-390.jpg');

const h = (hh, mm = 0) => hh * 60 + mm;
// [계절, 날씨, 시각, 제목]
const CASES = [
  ['spring', 'clear', h(7, 40), '봄 맑음 07:40'],
  ['spring', 'clear', h(13), '봄 맑음 13:00'],
  ['spring', 'clear', h(18, 7), '봄 맑음 18:07'],
  ['spring', 'cloudy', h(18, 7), '봄 흐림 18:07'],
  ['spring', 'rain', h(13), '봄 비 13:00'],
  ['spring', 'clear', h(19, 30), '봄 맑음 19:30'],
  ['spring', 'rain', h(21), '봄 비 21:00'],
  ['winter', 'clear', h(13), '겨울 맑음 13:00'],
  ['winter', 'clear', h(17), '겨울 맑음 17:00'],
  ['winter', 'cloudy', h(13), '겨울 흐림 13:00'],
  ['winter', 'rain', h(13), '겨울 비 13:00'],
  ['winter', 'snow', h(13), '겨울 눈 13:00'],
  ['winter', 'clear', h(18, 30), '겨울 맑음 18:30'],
  ['winter', 'rain', h(18, 30), '겨울 비 18:30'],
];

const page = `<!doctype html><meta charset="utf-8"><title>sky</title><style>
body{margin:0;background:#16151a;color:#eee;font:12px/1.35 system-ui,sans-serif}
table{border-collapse:collapse}td,th{padding:4px;vertical-align:top;text-align:left}
th{font-size:13px;white-space:nowrap}canvas{display:block;width:195px;height:422px}small{display:block;width:195px;color:#bbb;word-break:break-all}
</style><table id="t"></table>`;

const server = await createServer({
  root, logLevel: 'error', cacheDir: join(await mkdtemp(join(tmpdir(), 'sat-sky-vite-')), 'cache'),
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null, ws: false },
  plugins: [{ name: 'sky-capture-page', configureServer(vite) {
    vite.middlewares.use('/sky', (_request, response) => { response.setHeader('Content-Type', 'text/html'); response.end(page); });
  } }],
});
let browser;
try {
  await server.listen();
  const { port } = server.httpServer.address();
  browser = await launch({ width: 14 * 203 + 90, height: 3 * 470 + 60 });
  await browser.goto(`http://127.0.0.1:${port}/sky`, 1500);
  const result = await browser.eval(`(async () => {
    const [{ pickScene, skyAt }, { hasVariantArt, preparePixelDesign, pixelDesignAsset }, { paintPixelScene }] = await Promise.all([
      import('/src/engine/scenes.ts'), import('/src/ui/sceneRedesign.ts'), import('/src/ui/pixel.ts'),
    ]);
    const drawn = globalThis.PXScenes ?? {};
    const cond = (season, weather, minute, place) => ({
      date: '2064-04-16', day: 1, minute, weekday: 3, place, placeName: '', timeOfDay: 'day', session: 'regular',
      season, weather, special: [], events: { today: [], ongoing: [] }, fearGreed: 50, account: 'normal',
    });
    const cases = ${JSON.stringify(CASES)};
    const rows = [['집', 'home', ''], ['걷는 퇴근길', 'commuteHome', ''], ['차 안 퇴근길', 'commuteHome', 'Car']];
    const t = document.getElementById('t');
    const head = t.insertRow();
    head.insertCell().textContent = '';
    for (const [season, weather, minute, title] of cases) {
      const th = document.createElement('th');
      th.textContent = title + ' · ' + ({ day: '낮', dusk: '노을', night: '밤' })[skyAt(season, weather, minute)];
      head.appendChild(th);
    }
    const shown = [];
    for (const [label, place, tail] of rows) {
      const tr = t.insertRow();
      const th = document.createElement('th');
      th.textContent = label;
      tr.appendChild(th);
      for (const [season, weather, minute] of cases) {
        const base = pickScene(cond(season, weather, minute, place))?.scene ?? 'homeNight';
        const scene = tail && (drawn[base + tail] || hasVariantArt(base, tail, place)) ? base + tail : base;
        await preparePixelDesign(scene);
        const cell = tr.insertCell();
        const canvas = document.createElement('canvas');
        canvas.width = 195; canvas.height = 422;
        paintPixelScene(canvas.getContext('2d'), scene, 1.5);
        const note = document.createElement('small');
        note.textContent = scene + ' → ' + pixelDesignAsset(scene);
        cell.append(canvas, note);
        shown.push(label + ' ' + season + ' ' + weather + ' ' + minute + ' ' + scene + ' → ' + pixelDesignAsset(scene));
      }
    }
    return shown;
  })()`);
  await sleep(300);
  const png = join(tmpdir(), `sat-sky-${process.pid}.png`);
  await browser.shot(png);
  await sharp(png).jpeg({ quality: 82, mozjpeg: true }).toFile(out);
  await rm(png, { force: true });
  console.log(result.join('\n'));
  console.log(`캡처 ${out}`);
} finally {
  browser?.close();
  await server.close();
}
