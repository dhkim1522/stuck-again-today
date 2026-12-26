// 시안별 비교 그림을 만든다. capture.mjs로 두 빌드를 찍은 뒤에 실행한다.
//   node docs/screens/game-2.0/clock-rules/compare.mjs
// 입력: out/clock-rules/shots/<before|after>/<폭>/<화면>.png
// 결과: out/decisions/clock-rules/<시안>.jpg (캡처를 그대로 나란히 놓고 이름표만 붙인다)
import { mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch } from '../../../../tests/lib/chrome.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const shots = resolve(root, 'out/clock-rules/shots');
const pages = resolve(root, 'out/clock-rules/compare');
const results = resolve(root, 'out/decisions/clock-rules');

const shot = (side, width, name) => pathToFileURL(resolve(shots, side, String(width), `${name}.png`)).href;
const now = (width, name, label) => ({ label: `${width}px 현재 · ${label}`, src: shot('before', width, name), width });
const idea = (width, name, label) => ({ label: `${width}px 시안 · ${label}`, src: shot('after', width, name), width, proposed: true });
const widths = panels => [320, 390].flatMap(panels);

const items = [
  { file: '1-settings', title: '1 설정의 자동 진행',
    note: '진행 속도 아래에 한 줄. 처음에는 끔이다. 다른 설정 줄과 같이 이름과 끔·켬뿐이고 덧붙인 설명은 없다.',
    panels: widths(width => [now(width, 'settings', '설정'), idea(width, 'settings', '끔(처음)'), idea(width, 'settings-on', '켬')]) },
  { file: '2-confirm', title: '2 켤 때의 확인 창',
    note: '켬을 누르면 뜬다. 끌 때는 묻지 않는다. 신용 문장은 신용이 열리는 나이(35~55세)에만 붙는다.',
    panels: widths(width => [now(width, 'settings', '창 없음'), idea(width, 'auto-confirm', '29세'), idea(width, 'auto-confirm-credit', '35세(신용)')]) },
  { file: '3-back', title: '3 자동 진행 뒤 돌아왔을 때',
    note: '기존 복귀 요약 그대로. 고르지 못하고 지나간 일을 한 묶음으로 올리고, 같은 줄을 "그동안 있었던 일"에 다시 적지 않는다.',
    panels: widths(width => [now(width, 'back', '복귀 요약'), idea(width, 'back', '복귀 요약')]) },
  ...[390, 320].map(width => ({ file: `4-watch-spot-${width}`, title: `4 지켜보기 버튼 위치 — ${width}px`,
    note: 'A안(추천): 장면 버튼 자리. 출근하기·잠자기와 같은 버튼, 같은 자리. B안: 주식 창의 내 주식 탭 아래.',
    panels: [now(width, 'scene', '낮 장면'), idea(width, 'scene', 'A안 장면(추천)'), now(width, 'mine', '내 주식'), idea(width, 'mine', 'B안 내 주식')] })),
  ...[390, 320].map(width => ({ file: `5-watching-${width}`, title: `5 넘어가는 동안과 멈춘 순간 — ${width}px`,
    note: '넘어가는 동안: 시계가 빨리 돌고 장소 자리에 ▶▶. 화면을 누르면 멈춘다. 멈춘 순간: 평소에 뜨던 창이 그대로 뜬다(여기서는 보유 종목 소식).',
    panels: [now(width, 'watching', '같은 시각의 평소 장면'), idea(width, 'watching', '넘어가는 동안'),
      now(width, 'stopped', '기다려서 본 소식'), idea(width, 'stopped', '멈춘 순간')] })),
];

const html = ({ title, note, panels }) => `<!doctype html><meta charset="utf-8">
<style>
  body { margin: 0; background: #1a2030; color: #e9eef7; font: 15px/1.4 -apple-system, 'Apple SD Gothic Neo', sans-serif; }
  #sheet { display: inline-block; padding: 16px 18px 18px; }
  h1 { margin: 0; font-size: 20px; }
  p { margin: 4px 0 12px; color: #b6c2d6; }
  .row { display: flex; gap: 12px; align-items: flex-start; }
  figure { margin: 0; }
  figcaption { margin-bottom: 6px; padding: 3px 8px; background: #2a3348; font-size: 14px; }
  .proposed figcaption { background: #f3d08a; color: #191f31; font-weight: 600; }
  img { display: block; }
</style>
<div id="sheet"><h1>${title}</h1><p>${note}</p><div class="row">${panels.map((panel) =>
  `<figure class="${panel.proposed ? 'proposed' : ''}"><figcaption>${panel.label}</figcaption><img src="${panel.src}" width="${panel.width}"></figure>`).join('')}</div></div>`;

const freePort = () => new Promise((done, fail) => {
  const probe = createServer();
  probe.once('error', fail);
  probe.listen(0, '127.0.0.1', () => { const { port } = probe.address(); probe.close(() => done(port)); });
});

await mkdir(pages, { recursive: true });
await mkdir(results, { recursive: true });
const browser = await launch({ width: 2500, height: 1100, port: await freePort() });
try {
  for (const item of items) {
    const page = resolve(pages, `${item.file}.html`);
    await writeFile(page, html(item));
    await browser.goto(pathToFileURL(page).href, 200);
    await browser.eval('Promise.all([...document.images].map((image) => image.decode()))');
    const box = await browser.eval(`(() => { const r = document.querySelector('#sheet').getBoundingClientRect(); return { width: Math.ceil(r.width), height: Math.ceil(r.height) }; })()`);
    const { data } = await browser.send('Page.captureScreenshot', {
      format: 'jpeg', quality: 88, clip: { x: 0, y: 0, ...box, scale: 1 }, captureBeyondViewport: true,
    });
    await writeFile(resolve(results, `${item.file}.jpg`), Buffer.from(data, 'base64'));
    console.log(`${item.file}.jpg ${box.width}×${box.height}`);
  }
} finally {
  browser.close();
}
