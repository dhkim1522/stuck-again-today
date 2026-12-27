// 집·걷는 퇴근길·차 안 퇴근길이 같은 시각에 같은 하늘(낮·노을·밤)인지 한 장에 모아 본다 (2.1 그림 L3~L11, V1~V6, D13).
//   node tests/sky-capture.mjs
// 게임과 같은 코드로 고른다: 장면은 pickScene(장소·계절·날씨·시각),
// 차 이름 뒤 Car는 App.tsx variantScene처럼 도트 판이나 원화가 있을 때만 붙이고, 그림은 게임 화면과 같은 paintPixelScene으로 195×422 캔버스에 그린다.
// 결과: docs/screens/game-2.0/street/sky-390.jpg (위부터 집 · 걷는 퇴근길 · 차 안, 칸 아래에 장면 → 원화 이름)
//       docs/screens/game-2.0/street/sky-special-390.jpg (상한가·월급날·연말·눈. 게임처럼 원화가 온 줄만 보고(SHOWN_SCENES) 그날의 특별한 때를 넘긴다.
//       특별 장면 줄이 골라진 칸은 이름 앞에 ★. 꽃잎·낙엽·비·눈·꼬마전구 덧그림은 1.5초 지점)
//       docs/screens/game-2.0/street/sky-winter-390.jpg (겨울 새벽·노을·밤 방과 겨울 사무실 H1~H7, 사무실·집에서 여는 월말 표·고지서·명세서·휴대폰 카드 O1~O6, N1~N4)
//       docs/screens/game-2.0/street/sky-office-390.jpg (날씨별 사무실 W1~W6과 H7: 맑음·흐림·비·눈 × 봄/겨울, 겨울 노을·밤, 책상 아래 폰)
//       docs/screens/game-2.0/street/sky-weather-{store,morning,home}-390.jpg (편의점 T1~T6 · 출근길 전철 P1~P6과 차 안 · 밤의 집 특별 장면 M·J·B, 다시 산 아침 R, 겨울 비 아침 방 K)
//       docs/screens/game-2.0/street/sky-snow-390.jpg · sky-snow-320.jpg (맑은 밤과 눈 오는 밤의 골목·사무실·집을 게임 화면과 같은 배율로. 320은 게임처럼 가운데 320×568만 보인다)
// SKY_SHOTS에 폴더를 주면 결과를 그 폴더에 쓴다(주지 않으면 docs/screens/game-2.0/street)
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createServer } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const shotDir = process.env.SKY_SHOTS ? resolve(process.env.SKY_SHOTS) : resolve(root, 'docs/screens/game-2.0/street');
const out = resolve(shotDir, 'sky-390.jpg');
const outSpecial = resolve(shotDir, 'sky-special-390.jpg');
const outWinter = resolve(shotDir, 'sky-winter-390.jpg');
const outOffice = resolve(shotDir, 'sky-office-390.jpg');
const outWeather = (part) => resolve(shotDir, `sky-weather-${part}-390.jpg`);
const outSnow = (width) => resolve(shotDir, `sky-snow-${width}.jpg`);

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
// [계절, 날씨, 시각, 제목, 특별한 때(moment), 특별일(special)]
const SPECIAL = [
  ['spring', 'clear', h(18, 12), '상한가 봄 맑음 18:12', 'upperDay', []],
  ['spring', 'clear', h(18, 52), '상한가 봄 맑음 18:52', 'upperDay', []],
  ['summer', 'clear', h(18, 20), '상한가 여름 맑음 18:20', 'upperDay', []],
  ['spring', 'cloudy', h(18, 12), '상한가 봄 흐림 18:12', 'upperDay', []],
  ['winter', 'clear', h(18, 30), '상한가 겨울 맑음 18:30', 'upperDay', []],
  ['spring', 'rain', h(21), '월급날 봄 비 21:00', 'payday', []],
  ['spring', 'clear', h(21), '월급날 봄 맑음 21:00', 'payday', []],
  ['winter', 'snow', h(21), '월급날 겨울 눈 21:00', 'payday', []],
  ['winter', 'clear', h(13), '연말 맑음 13:00', undefined, ['yearEnd']],
  ['winter', 'clear', h(17), '연말 맑음 17:00', undefined, ['yearEnd']],
  ['winter', 'clear', h(18, 30), '연말 맑음 18:30', undefined, ['yearEnd']],
  ['winter', 'rain', h(18, 30), '연말 비 18:30', undefined, ['yearEnd']],
  ['winter', 'snow', h(13), '연말 눈 13:00', undefined, ['yearEnd']],
  ['winter', 'snow', h(18, 30), '겨울 눈 18:30', undefined, []],
];
// 겨울 방(원룸·투룸)과 사무실. 07:10은 해 뜨기 전 새벽(SUNRISE 07:30), 17:00은 맑은 노을, 21:00은 밤이고 13:40은 책상 아래 폰
const WINTER = [
  ['winter', 'clear', h(7, 10), '겨울 맑음 07:10'],
  ['winter', 'snow', h(7, 10), '겨울 눈 07:10'],
  ['winter', 'rain', h(7, 10), '겨울 비 07:10'],
  ['winter', 'clear', h(9), '겨울 맑음 09:00'],
  ['winter', 'cloudy', h(13, 40), '겨울 흐림 13:40'],
  ['winter', 'clear', h(17), '겨울 맑음 17:00'],
  ['winter', 'clear', h(21), '겨울 맑음 21:00'],
  ['winter', 'rain', h(21), '겨울 비 21:00'],
  ['winter', 'snow', h(21), '겨울 눈 21:00'],
];
const WINTER_ROWS = [['집', 'home', ''], ['투룸 집', 'home', 'Two'], ['사무실', 'office', '']];
// 날씨별 사무실. 09:00은 맑은 아침 빛, 13:40은 책상 아래 폰(13:30~13:50), 겨울 17:00은 노을(W5), 17:50은 노을 끝 뒤의 밤(W6)
const OFFICE = [
  ['spring', 'clear', h(9), '봄 맑음 09:00'],
  ['spring', 'clear', h(13), '봄 맑음 13:00'],
  ['spring', 'cloudy', h(13), '봄 흐림 13:00'],
  ['spring', 'rain', h(13), '봄 비 13:00'],
  ['spring', 'rain', h(13, 40), '봄 비 13:40'],
  ['winter', 'clear', h(9), '겨울 맑음 09:00'],
  ['winter', 'clear', h(13, 40), '겨울 맑음 13:40'],
  ['winter', 'cloudy', h(13), '겨울 흐림 13:00'],
  ['winter', 'rain', h(13), '겨울 비 13:00'],
  ['winter', 'snow', h(13), '겨울 눈 13:00'],
  ['winter', 'snow', h(13, 40), '겨울 눈 13:40'],
  ['winter', 'clear', h(17), '겨울 맑음 17:00'],
  ['winter', 'clear', h(17, 50), '겨울 맑음 17:50'],
  ['winter', 'snow', h(17, 50), '겨울 눈 17:50'],
];
const OFFICE_ROWS = [['사무실', 'office', '']];
// 고지서·월말 표 카드(사무실 O1)와 명세서 카드(사무실 O2, 그 밖은 낮 O3·O4, 밤 O5·O6)를 여는 곳과 시각. [곳, 시각, 계절, 제목]
const CARD_AT = [
  ['office', h(14), 'winter', '사무실 14:00'],
  ['office', h(17, 40), 'winter', '사무실 17:40'],
  ['commute', h(7, 40), 'winter', '겨울 출근길 07:40'],
  ['home', h(9), 'summer', '집 09:00'],
  ['home', h(14), 'summer', '집 14:00'],
  ['commuteHome', h(18, 20), 'summer', '여름 퇴근길 18:20'],
  ['commuteHome', h(18, 20), 'winter', '겨울 퇴근길 18:20'],
  ['home', h(21), 'summer', '집 21:00'],
  // 겨울 집 낮은 은퇴·무직이거나 출근 전후라야 연다. 명세서 카드(재직 카드)는 이 칸이 게임에 나오지 않는다
  ['home', h(10), 'winter', '겨울 집 10:00'],
  ['home', h(21), 'winter', '겨울 집 21:00'],
];
// 창밖이 앞뒤 장면과 이어지는 판. [계절, 날씨, 시각, 제목, 특별한 때, 특별일, 곳, 이름 뒤]
const WEATHER = [
  ['spring', 'clear', h(18, 38), '봄 맑음 18:38', undefined, [], 'commuteHome', ''],
  ['spring', 'clear', h(18, 45), '봄 맑음 18:45', undefined, [], 'commuteHome', ''],
  ['spring', 'cloudy', h(18, 38), '봄 흐림 18:38', undefined, [], 'commuteHome', ''],
  ['spring', 'rain', h(18, 38), '봄 비 18:38', undefined, [], 'commuteHome', ''],
  ['spring', 'rain', h(18, 45), '봄 비 18:45', undefined, [], 'commuteHome', ''],
  ['summer', 'clear', h(18, 36), '여름 맑음 18:36', undefined, [], 'commuteHome', ''],
  ['winter', 'snow', h(18, 40), '겨울 눈 18:40', undefined, [], 'commuteHome', ''],
  ['winter', 'rain', h(18, 40), '겨울 비 18:40', undefined, [], 'commuteHome', ''],
  ['spring', 'clear', h(7, 35), '봄 맑음 07:35', undefined, [], 'commute', ''],
  ['summer', 'clear', h(7, 35), '여름 맑음 07:35', undefined, [], 'commute', ''],
  ['spring', 'cloudy', h(7, 35), '봄 흐림 07:35', undefined, [], 'commute', ''],
  ['spring', 'rain', h(7, 35), '봄 비 07:35', undefined, [], 'commute', ''],
  ['winter', 'clear', h(7, 35), '겨울 맑음 07:35', undefined, [], 'commute', ''],
  ['winter', 'snow', h(7, 35), '겨울 눈 07:35', undefined, [], 'commute', ''],
  ['winter', 'rain', h(7, 35), '겨울 비 07:35', undefined, [], 'commute', ''],
  ['spring', 'clear', h(7, 35), '봄 맑음 07:35 차', undefined, [], 'commute', 'Car'],
  ['winter', 'clear', h(7, 35), '겨울 맑음 07:35 차', undefined, [], 'commute', 'Car'],
  ['spring', 'clear', h(21), '반대매매 봄 맑음 21:00', 'marginCall', [], 'home', ''],
  ['spring', 'clear', h(14), '반대매매 봄 맑음 14:00', 'marginCall', [], 'home', ''],
  ['winter', 'snow', h(21), '반대매매 겨울 눈 21:00', 'marginCall', [], 'home', ''],
  ['winter', 'rain', h(21), '반대매매 겨울 비 21:00', 'marginCall', [], 'home', ''],
  ['winter', 'snow', h(21), '큰 수익 겨울 눈 21:00', 'bigWin', [], 'home', ''],
  ['winter', 'rain', h(21), '파산 겨울 비 21:00', 'bankrupt', [], 'home', ''],
  ['spring', 'cloudy', h(7, 10), '다시 산 봄 흐림 07:10', 'rebuy', [], 'home', ''],
  ['winter', 'clear', h(7, 10), '다시 산 겨울 07:10', 'rebuy', [], 'home', ''],
  ['winter', 'rain', h(7, 10), '겨울 비 07:10', undefined, [], 'home', ''],
  ['winter', 'rain', h(7, 10), '겨울 비 07:10 투룸', undefined, [], 'home', 'Two'],
];
// 눈이 보이는 정도. [계절, 날씨, 시각, 제목]
// 17:50은 집·골목·사무실이 모두 겨울 밤이다(사무실은 21:00에 밤 그림이 없다)
const SNOW = [
  ['winter', 'clear', h(17, 50), '겨울 맑음 17:50'],
  ['winter', 'snow', h(17, 50), '겨울 눈 17:50'],
  ['winter', 'cloudy', h(13), '겨울 흐림 13:00'],
  ['winter', 'snow', h(13), '겨울 눈 13:00'],
];
const SNOW_ROWS = [['집', 'home', ''], ['골목', 'commuteHome', ''], ['사무실', 'office', '']];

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
// 브라우저 안에서 표 하나를 그린다. special이면 게임처럼 원화가 온 줄(SHOWN_SCENES)과 그날의 특별한 때로 고른다.
// rows를 주면 그 줄(집·투룸·사무실 등)로 그린다
// view를 주면 캔버스를 게임 화면처럼 390×844로 키워 그 폭([390, 844] 또는 [320, 568])의 가운데 아래만 보인다(style.css #scene)
async function render(cases, special, rows = [['집', 'home', ''], ['걷는 퇴근길', 'commuteHome', ''], ['차 안 퇴근길', 'commuteHome', 'Car']], view) {
  const [{ pickScene, skyAt }, { hasVariantArt, preparePixelDesign, pixelDesignAsset, SHOWN_SCENES }, { paintPixelScene }] = await Promise.all([
    import('/src/engine/scenes.ts'), import('/src/ui/sceneRedesign.ts'), import('/src/ui/pixel.ts'),
  ]);
  const drawn = globalThis.PXScenes ?? {};
  const cond = (season, weather, minute, place, days) => ({
    date: '2064-04-16', day: 1, minute, weekday: 3, place, placeName: '', timeOfDay: 'day', session: 'regular',
    season, weather, special: days ?? [], events: { today: [], ongoing: [] }, fearGreed: 50, account: 'normal',
  });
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
    for (const [season, weather, minute, , moment, days, casePlace, caseTail] of cases) {
      const at = casePlace ?? place;
      const tl = caseTail ?? tail;
      const variants = { ...(tl === 'Two' ? { home: 'tworoom' } : {}), ...(tl === 'Car' ? { commute: 'car' } : {}) };
      const rule = special ? pickScene(cond(season, weather, minute, at, days), SHOWN_SCENES, variants, moment) : pickScene(cond(season, weather, minute, at), undefined, variants);
      const base = rule?.scene ?? 'homeNight';
      const scene = tl && (drawn[base + tl] || hasVariantArt(base, tl, at)) ? base + tl : base;
      await preparePixelDesign(scene);
      const cell = tr.insertCell();
      const canvas = document.createElement('canvas');
      canvas.width = 195; canvas.height = 422;
      paintPixelScene(canvas.getContext('2d'), scene, 1.5);
      const note = document.createElement('small');
      note.textContent = (rule?.moment ? '★ ' : '') + scene + ' → ' + pixelDesignAsset(scene);
      if (view) {
        const frame = document.createElement('div');
        frame.style.cssText = `position:relative;overflow:hidden;width:${view[0]}px;height:${view[1]}px`;
        canvas.style.cssText = 'position:absolute;left:50%;bottom:0;width:390px;height:844px;translate:-50% 0;image-rendering:pixelated';
        frame.append(canvas);
        note.style.width = view[0] + 'px';
        cell.append(frame, note);
      } else cell.append(canvas, note);
      shown.push(label + ' ' + season + ' ' + weather + ' ' + minute + ' ' + (moment ?? days?.join('') ?? '') + ' ' + note.textContent);
    }
  }
  return shown;
}

// 월말 표 카드·고지서 카드·명세서 카드(연말 성과급)·휴대폰 카드(동료의 종목 추천)를 연 곳과 시각에 나오는 그림을 한 줄씩 붙인다 (src/ui/phoneArt.ts, src/ui/lifeCardArt.ts)
async function renderCards(cardAt) {
  const [{ phoneArtAt }, { lifeCardArt }, { LIFE_CARDS }, { default: billsArt }] = await Promise.all([
    import('/src/ui/phoneArt.ts'), import('/src/ui/lifeCardArt.ts'), import('/src/data/lifeCards.ts'), import('/src/assets/events/lifeBills.jpg?url'),
  ]);
  const bonus = LIFE_CARDS.find(card => card.id === 'bonus');
  const tip = LIFE_CARDS.find(card => card.id === 'tip');
  const name = url => decodeURIComponent(url.split('/').pop()).replace(/\.[^.]+$/, '').replace(/-[\w-]{8}$/, '');
  const kinds = [
    ['고지서·월말 표', (place, minute, season) => ({ url: phoneArtAt(billsArt, place, minute, season), alt: '' })],
    ['명세서', (place, minute, season) => lifeCardArt(bonus, { place, minute, season })],
    ['휴대폰', (place, minute, season) => lifeCardArt(tip, { place, minute, season })],
  ];
  const t = document.createElement('table');
  document.body.appendChild(t);
  const head = t.insertRow();
  head.insertCell().textContent = '';
  for (const [, , , title] of cardAt) {
    const th = document.createElement('th');
    th.textContent = title;
    head.appendChild(th);
  }
  const shown = [];
  for (const [label, pick] of kinds) {
    const tr = t.insertRow();
    const th = document.createElement('th');
    th.textContent = label;
    tr.appendChild(th);
    for (const [place, minute, season, title] of cardAt) {
      const art = pick(place, minute, season);
      const cell = tr.insertCell();
      const img = document.createElement('img');
      img.src = art.url;
      img.style.cssText = 'display:block;width:195px';
      await img.decode().catch(() => { throw new Error('그림을 못 읽었다: ' + art.url); });
      const note = document.createElement('small');
      note.textContent = name(art.url) + (art.alt ? ' · ' + art.alt : '');
      cell.append(img, note);
      shown.push(label + ' ' + title + ' ' + note.textContent);
    }
  }
  return shown;
}

let browser;
try {
  await server.listen();
  const { port } = server.httpServer.address();
  browser = await launch({ width: 14 * 203 + 90, height: 3 * 470 + 60 });
  const sheet = async (cases, file, special, rows, cards, view) => {
    await browser.goto(`http://127.0.0.1:${port}/sky`, 1500);
    const result = await browser.eval(`(${render})(${JSON.stringify(cases)}, ${special}, ${rows ? JSON.stringify(rows) : 'undefined'}, ${view ? JSON.stringify(view) : 'undefined'})`);
    if (cards) result.push(...await browser.eval(`(${renderCards})(${JSON.stringify(cards)})`));
    // 창 높이를 표에 맞춘다(카드 줄이 붙은 표는 창보다 길고, 한 줄짜리 사무실 표는 짧다)
    const height = await browser.eval('Math.ceil(Math.max(...[...document.body.children].map(el => el.getBoundingClientRect().bottom)) + 16)');
    const width = await browser.eval('Math.ceil(Math.max(14 * 203 + 90, document.getElementById("t").getBoundingClientRect().right + 16))');
    await browser.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await sleep(300);
    const png = join(tmpdir(), `sat-sky-${process.pid}.png`);
    await browser.shot(png);
    await sharp(png).jpeg({ quality: 82, mozjpeg: true }).toFile(file);
    await rm(png, { force: true });
    console.log(result.join('\n'));
    console.log(`캡처 ${file}`);
  };
  await sheet(CASES, out, false);
  await sheet(SPECIAL, outSpecial, true);
  await sheet(WINTER, outWinter, false, WINTER_ROWS, CARD_AT);
  await sheet(OFFICE, outOffice, false, OFFICE_ROWS);
  for (const [part, place] of [['store', 'commuteHome'], ['morning', 'commute'], ['home', 'home']]) {
    await sheet(WEATHER.filter((row) => row[6] === place), outWeather(part), true, [['그림', place, '']]);
  }
  await sheet(SNOW, outSnow(390), false, SNOW_ROWS, undefined, [390, 844]);
  await sheet(SNOW, outSnow(320), false, SNOW_ROWS, undefined, [320, 568]);
} finally {
  browser?.close();
  await server.close();
}
