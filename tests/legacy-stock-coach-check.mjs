// 1.x 빌드에서 단계별 안내를 사용하는 저장을 재현한다.
// LEGACY_BUILD=dist node tests/legacy-stock-coach-check.mjs
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

const output = resolve(process.env.LEGACY_SHOTS ?? 'out/approved/market/legacy-coach');
const stage = '#stage';
const coach = '.tut .r1';
const rows = '.discover-list button.stock-row';
const detail = '.stock-detail .bar .nm .t11b';
let app, page;

async function waitFor(expression, label) {
  const limit = Date.now() + 10_000;
  do {
    const value = await page.eval(expression);
    if (value) return value;
    await sleep(60);
  } while (Date.now() < limit);
  throw new Error(`${label}: ${(await page.text()).slice(0, 500)}`);
}

async function touch(selector) {
  const point = await waitFor(`(() => {
    const button = document.querySelector(${JSON.stringify(selector)});
    if (!button) return null;
    const { x, y, width, height } = button.getBoundingClientRect();
    const center = { x: x + width / 2, y: y + height / 2 };
    return button.contains(document.elementFromPoint(center.x, center.y)) ? center : null;
  })()`, selector);
  await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

try {
  app = await preview({
    mode: 'development', logLevel: 'error', build: { outDir: resolve(process.env.LEGACY_BUILD ?? 'dist') },
    preview: { host: '127.0.0.1', port: Number(process.env.MARKET_PREVIEW_PORT ?? 17623), strictPort: true },
  });
  page = await launch({ width: 390, height: 844, port: 9468 });
  await page.goto(new URL('#0805-open-discover-tut-still', app.resolvedUrls.local[0]).href, 200);
  await waitFor("document.querySelector('.bubble .btxt')?.textContent.includes('끌리는 종목')", '종목 고르기 단계');
  const geometry = await waitFor(`(() => {
    const path = document.querySelector('${coach}');
    const target = [...document.querySelectorAll('${rows}')].slice(0, 3);
    if (!path || target.length !== 3) return null;
    const { y: stageTop, width, height } = document.querySelector('${stage}').getBoundingClientRect();
    const scale = width / 390;
    const actual = path.getBBox();
    const expectedTop = (target[0].getBoundingClientRect().top - stageTop) / scale;
    const expectedBottom = Math.min(height / scale, (target[2].getBoundingClientRect().bottom - stageTop) / scale);
    return { top: actual.y, bottom: actual.y + actual.height, expectedTop, expectedBottom };
  })()`, '앞 세 종목의 강조 테');
  assert.ok(Math.abs(geometry.top - geometry.expectedTop) <= 8, '강조가 첫 행 위에 시작');
  assert.ok(Math.abs(geometry.bottom - geometry.expectedBottom) <= 8, '강조가 세 번째 행까지 표시');
  await page.shot(resolve(output, 'pick.png'));
  const name = await page.eval(`document.querySelector('${rows} .nm .t11').textContent`);
  await touch(rows);
  await waitFor(`document.querySelector('${detail}')?.textContent === ${JSON.stringify(name)}`, '터치한 종목 상세');
  await waitFor("document.querySelector('.bubble .btxt')?.textContent.includes('매수를 눌러요')", '매수 단계');
  await page.shot(resolve(output, 'selected.png'));
  await touch('.stock-detail [aria-label="종목 목록으로"]');
  await waitFor("document.querySelector('.bubble .btxt')?.textContent.includes('끌리는 종목')", '뒤로 돌아가 종목 고르기 강조 복원');
  console.log('PASS 1.x 기존 따라 하기 저장에서 종목 세 행 강조, 실제 터치로 상세 열기, 뒤로 돌아가 강조 복구');
} finally {
  page?.close();
  await app?.close();
}
