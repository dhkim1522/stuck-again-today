// 항목별 비교 이미지를 만든다. capture.mjs로 두 빌드를 찍은 뒤에 실행한다.
//   node docs/screens/game-2.0/ui-unify/compare.mjs
// 입력: out/ui-unify/shots/<before|after>/<폭>/<화면>.png
// 결과: docs/screens/game-2.0/ui-unify/<항목>.jpg (캡처를 그대로 나란히 놓고 이름표만 붙인다)
import { mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch } from '../../../../tests/lib/chrome.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../..');
const shots = resolve(root, 'out/ui-unify/shots');
const pages = resolve(root, 'out/ui-unify/compare');

const shot = (side, width, name) => pathToFileURL(resolve(shots, side, String(width), `${name}.png`)).href;
const pair = (width, name, label = '') => [
  { label: `${width}px 현재${label && ` · ${label}`}`, src: shot('before', width, name), width },
  { label: `${width}px 통일안${label && ` · ${label}`}`, src: shot('after', width, name), width, proposed: true },
];
const both = (name) => [...pair(320, name), ...pair(390, name)];
const order = (width) => [
  { label: `${width}px 현재 · 종목 상세`, src: shot('before', width, 'stock-detail'), width },
  { label: `${width}px 현재 · 주문`, src: shot('before', width, 'order-quantity'), width },
  { label: `${width}px 통일안 · 종목 상세`, src: shot('after', width, 'stock-detail'), width, proposed: true },
  { label: `${width}px 통일안 · 주문`, src: shot('after', width, 'order-quantity'), width, proposed: true },
];

const items = [
  { file: '1-2-breaking', title: '1 버튼 순서 · 2 창 닫기 — 속보',
    note: '주 버튼(관련 종목 보기)을 오른쪽으로, 머리줄에 X를 더한다. 버튼 높이는 390px에서 44 → 52 (항목 8).', panels: both('breaking') },
  { file: '3-date', title: '3 날짜 — 결산',
    note: '창과 문장은 1월 12일(월), 장면 위 시계는 1월 12일 월. 닫기 높이는 390px에서 44 → 52 (항목 8).', panels: both('settlement') },
  { file: '4-percent', title: '4 등락률 부호 — 종목 상세',
    note: '금액 옆 괄호 안에는 부호를 쓰지 않는다: +1,030원 (+18.4%) → +1,030원 (18.4%).', panels: both('stock-detail') },
  { file: '5-order-390', title: '5 주문 화면 — 390px',
    note: '상세에서 주문으로 넘어가도 창의 높이와 앱 머리줄(주식, X)이 그대로다. 실행 버튼은 44 → 52 (항목 8).', panels: order(390) },
  { file: '5-order-320', title: '5 주문 화면 — 320px',
    note: '상세에서 주문으로 넘어가도 창의 높이와 앱 머리줄(주식, X)이 그대로다.', panels: order(320) },
  { file: '6-sector', title: '6 업종 필터 — 종목 목록',
    note: '업종 줄의 양 끝을 흐리게 해서 옆에 더 있음을 알린다.', panels: both('stock-list') },
  { file: '7-amount', title: '7 금액 — 오늘의 생활',
    note: '선택지의 금액은 만 원 단위: 시급 20,000원 → 시급 2만 원. 만 원으로 나누어지지 않으면 전체 숫자.', panels: both('evening-list') },
  { file: '7-amount-life-card', title: '7 금액 · 2 창 닫기 — 생활 카드 (바뀌지 않는 예)',
    note: '-28,000원은 만 원으로 나누어지지 않아 그대로다. 닫을 수 있는 카드라 X도 그대로다.', panels: both('life-card') },
  { file: '8-height-scene', title: '8 버튼 높이 — 장면 위 버튼 (390px)',
    note: '장면 위 버튼은 56 한 가지: 로비 54 → 56, 저녁 생활하기·잠자기 44 → 56, 출근하기 56 그대로.', panels: [
      ...pair(390, 'lobby', '로비'), ...pair(390, 'scene-evening', '저녁'), ...pair(390, 'scene-morning', '아침'),
    ] },
  { file: '8-height-window', title: '8 버튼 높이 — 창의 주 버튼 (390px)',
    note: '창의 주 버튼은 52 한 가지: 속보·결산·주문 44 → 52, 종목 상세·나이 전환 52 그대로. 320px에서는 전부 화면상 44로 이미 같다.', panels: [
      ...pair(390, 'settlement', '결산'), ...pair(390, 'order-quantity', '주문'), ...pair(390, 'age-arrival', '나이 전환'),
    ] },
  { file: '9-interlude', title: '9 작은 글자 — 나이 전환',
    note: '조작 줄(계속 재생, 다음)의 글자를 다른 창 버튼과 같은 크기로: 390px 14 → 17, 320px 화면상 11.5 → 15.', panels: both('age-interlude') },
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
const browser = await launch({ width: 2500, height: 1100, port: await freePort() });
try {
  for (const item of items) {
    const page = resolve(pages, `${item.file}.html`);
    await writeFile(page, html(item));
    await browser.goto(pathToFileURL(page).href, 200);
    await browser.eval('Promise.all([...document.images].map((image) => image.decode()))');
    const box = await browser.eval(`(() => { const r = document.querySelector('#sheet').getBoundingClientRect(); return { width: Math.ceil(r.width), height: Math.ceil(r.height) }; })()`);
    const { data } = await browser.send('Page.captureScreenshot', {
      format: 'jpeg', quality: 80, clip: { x: 0, y: 0, ...box, scale: 1 }, captureBeyondViewport: true,
    });
    await writeFile(resolve(here, `${item.file}.jpg`), Buffer.from(data, 'base64'));
    console.log(`${item.file}.jpg ${box.width}×${box.height}`);
  }
} finally {
  browser.close();
}
