// Run directly after preparing chapter markets. DAILY_SHOTS optionally retains the screenshots.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { createServer } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';

let server, page;
const exists = selector => `!!document.querySelector(${JSON.stringify(selector)})`;
async function waitFor(expression) {
  for (let i = 0; i < 100; i++) {
    if (await page.eval(expression)) return;
    await sleep(80);
  }
  throw Error(expression + '\n' + await page.text() + '\n' + page.logs.slice(-3).join('\n'));
}
async function click(label) {
  assert(await page.clickText(label), 'Missing control ' + label);
}
async function capture(name) {
  if (process.env.DAILY_SHOTS) await page.shot(join(process.env.DAILY_SHOTS, name + '.png'));
}
async function resume() {
  await page.send('Page.reload', { ignoreCache: true });
  await waitFor(exists('.lobby-continue'));
  await click('이어하기');
}
async function saved() {
  return page.eval("(async () => (await (await import('/src/ui/chapterStore.ts')).loadChapter()).progress)()");
}
try {
  server = await createServer({ mode: 'chapters', logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
  await server.listen();
  page = await launch({ width: 390, height: 844, port: Number(process.env.CHROME_PORT ?? 19630) });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    Date.now = () => ${Date.now()};
    const normal = fetch.bind(window);
    window.fetch = (url, init) => String(url).includes('/api/life-') ? Promise.resolve(new Response('{}', { status: 503 })) : normal(url, init);
  ` });
  await page.goto(server.resolvedUrls.local[0], 150);
  await waitFor(exists('.lobby-start'));
  const headline = await page.eval(`(async () => {
    const { beginChapter } = await import('/src/ui/chapterPlay.ts');
    const { save } = await import('/src/ui/game.ts');
    const { game } = (await beginChapter('하루 검수', null, reason => { throw Error(reason); }, true)).session;
    const day = game.account.startDay;
    const item = game.world.day(day).news.find(n => n.stock && n.date === game.world.calendar.dateOf(day) && n.minute > 480 && n.minute < 1110);
    game.account.watch = [item.stock];
    game.breaking = { day, minute: 420, ids: ['earlier1','earlier2'] };
    if (!await save(game)) throw Error('Could not save');
    return item.title;
  })()`);
  await resume();
  await waitFor(exists('.daily-outline'));
  await click('오늘 신경 쓸 일');
  await waitFor(exists('.daily-attention'));
  assert(!(await page.text()).includes(headline));
  await capture('attention');
  await click('직접 시간 보내기');
  await click('출근하기');
  await waitFor(exists('.daily-actions .btn.main'));
  await click('다음 할 일까지');
  await waitFor(exists('.event-layer.brk'));
  assert((await page.text()).includes(headline));
  const arrival = await saved();
  assert.equal(arrival.play.dailyArrival.kind, 'news');
  await capture('news');
  await resume();
  await waitFor(exists('.event-layer.brk'));
  assert((await page.text()).includes(headline));
  assert.deepEqual((await saved()).account, arrival.account);
  await click('닫기');
  for (let i = 0; i < 12; i++) {
    await waitFor(exists('.daily-actions .btn.main'));
    await click('다음 할 일까지');
    if (await page.eval(exists('.card-modal'))) break;
    await waitFor(exists('.event-layer.brk'));
    await click('닫기');
  }
  await waitFor(exists('.card-modal'));
  await click('집에 간다');
  await waitFor(exists('.daily-actions .btn.main'));
  await click('다음 할 일까지');
  await waitFor(exists('.settle-modal'));
  const settle = await saved();
  assert.equal(settle.account.at.minute, 1200);
  assert.equal(settle.account.days.filter(day => day.day === settle.account.at.day).length, 1);
  await resume();
  await waitFor(exists('.settle-modal'));
  assert.deepEqual((await saved()).account, settle.account);
  console.log('PASS daily attention, natural work, quota-exempt news, reload, choice, settlement and saved account');
} finally {
  page?.close();
  await server?.close();
}
