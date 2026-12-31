// 2.0 로컬 미리보기를 띄운 뒤 실행한다. 67세 완주 주식 성적의 「내 주식 인생」 카드 미리보기와 공유·저장을 확인한다.
// node tests/ending-share-card-check.mjs http://127.0.0.1:5180/ [캡처 폴더]
// 390·320 폭과 기본·큰 글자에서 준비 중·실패·다시 시도·공유·취소·저장·키보드 스크롤을 차례로 본다.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from './lib/chrome.mjs';
import { checkLayout } from './lib/ui-layout.mjs';
const base = new URL(process.argv[2] ?? 'http://127.0.0.1:5180/');
const shots = process.argv[3] ?? null;
if (shots) mkdirSync(shots, { recursive: true });
const menu = '.hud button[aria-label="메뉴"]';
const wrench = '.hud button[aria-label="테스트 도구"]';
const dialog = '[role=dialog][aria-label="테스트 도구"]';
const ageJump = `${dialog} .tgrid:last-child > button:last-child`;
const interlude = '.chapter-interlude';
const arrival = `${interlude}-morning`;
const summary = `${arrival} .chapter-arrival`;
const card = '.life-ending-action';
const cardButton = `${card} button`;
const select = selector => `document.querySelector(${JSON.stringify(selector)})`;
const exists = selector => `!!${select(selector)}`;
const chrome = await launch({ width: 390, height: 844 });

// 공유 창과 파일 저장은 브라우저 밖이라 가짜로 받아 둔다. 카드 크기는 제품 코드가 만든 캔버스에서 읽는다.
// touch가 켜져 있으면 터치 기기처럼 파일 공유를 지원한다. 화면이 다시 열릴 때 값을 읽는다.
// blobDelay는 카드 준비를 늦춰 준비 중 상태를 본다. __readingScale은 큰 글자 설정을 흉내 낸다(tests/design/visual-browser.mjs와 같은 방식).
const stub = `(() => {
  const c = window.__card = { touch: true, abort: false, fail: 0, open: 0, delay: 200, blobDelay: 0, shares: [], saves: [], sizes: [] };
  const media = window.matchMedia.bind(window);
  window.matchMedia = q => q.includes('pointer: coarse') && c.touch
    ? { matches: true, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; } }
    : media(q);
  Object.defineProperty(navigator, 'canShare', { configurable: true, value: data => c.touch && !!data?.files?.length });
  Object.defineProperty(navigator, 'share', { configurable: true, value: async data => {
    c.shares.push(data);
    c.open += 1;
    try {
      await new Promise(done => setTimeout(done, c.delay));
      if (c.abort) throw new DOMException('닫음', 'AbortError');
    } finally { c.open -= 1; }
  } });
  const toBlob = HTMLCanvasElement.prototype.toBlob;
  HTMLCanvasElement.prototype.toBlob = function (done, ...rest) {
    c.sizes.push({ width: this.width, height: this.height });
    const later = value => c.blobDelay > 0 ? setTimeout(() => done(value), c.blobDelay) : done(value);
    if (c.fail > 0) { c.fail -= 1; setTimeout(() => later(null)); return; }
    return toBlob.call(this, later, ...rest);
  };
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (!this.download) return click.call(this);
    c.saves.push({ name: this.download, href: this.href, linked: this.isConnected });
  };
  new MutationObserver((_, observer) => {
    const stage = document.querySelector('#stage');
    if (!stage) return;
    const updateScale = () => {
      const want = window.__readingScale ?? 1;
      if (want === 1) return;
      const natural = Math.max(1, stage.offsetWidth / stage.getBoundingClientRect().width);
      const requested = String(natural * want);
      if (stage.style.getPropertyValue('--reading-scale') !== requested) stage.style.setProperty('--reading-scale', requested);
    };
    observer.disconnect();
    updateScale();
    new MutationObserver(updateScale).observe(stage, { attributeFilter: ['style'] });
  }).observe(document, { childList: true, subtree: true });
})()`;


async function waitFor(expression) {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    const result = await chrome.eval(expression);
    if (result) return result;
    await sleep(60);
  }
  throw new Error(`${expression}\n${(await chrome.text()).slice(0, 350)}`);
}

async function clickAt(x, y) {
  for (const type of ['mousePressed', 'mouseReleased']) {
    await chrome.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  }
}

async function tap(selector, label) {
  const { x, y } = await waitFor(`(() => {
    const element = [...document.querySelectorAll(${JSON.stringify(selector)})].find(el =>
      el.getClientRects().length && !el.disabled &&
      (${label === undefined ? 'true' : `el.textContent.trim() === ${JSON.stringify(label)}`}));
    if (!element) return null;
    element.scrollIntoView({ block: 'nearest' });
    const r = element.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    return element.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
  })()`);
  await clickAt(x, y);
}

async function start(name) {
  await tap('.lobby-start');
  await tap('#player-name');
  await chrome.send('Input.insertText', { text: name });
  await tap('.lobby-name button[type=submit]');
  await tap('.opening .skip');
  await tap('.character-setup-start');
  await waitFor(exists(menu));
}

async function jumpToDeadline(label) {
  await tap(wrench);
  await waitFor(exists(`${dialog} select[aria-label="사건"]`));
  const date = await waitFor(`${select(ageJump)}?.textContent.trim()`);
  assert.ok(date.startsWith(`${label} · `), date);
  await tap(ageJump);
  await waitFor(`!${select(dialog)} && (${exists(interlude)} || ${exists('.life-ending-scene')})`);
}

const state = () => chrome.eval(`(() => {
  const button = ${select(cardButton)};
  return {
    status: ${select(card)}?.dataset.endingCard,
    label: button?.textContent.trim(),
    icon: !!button?.querySelector('svg'),
    disabled: !!button?.disabled,
    alert: ${select(`${card} [role=alert]`)}?.textContent.trim() ?? null,
    shares: window.__card.shares.length,
    saves: window.__card.saves.length,
  };
})()`);
// 공유 창이 열려 있는 동안에는 단추 모양이 그대로라, 창이 닫히고 마무리될 때까지 기다린다.
const settled = async label => {
  await waitFor(`window.__card.open === 0 && ${select(card)}?.dataset.endingCard !== 'busy' && ${select(cardButton)}?.textContent.trim() === ${JSON.stringify(label)}`);
  await sleep(50);
};
const lastCanvas = () => chrome.eval('window.__card.sizes.at(-1)');
const fileOf = expression => chrome.eval(`(async () => {
  const file = await (${expression});
  const bitmap = await createImageBitmap(file);
  return { name: file.name, type: file.type, width: bitmap.width, height: bitmap.height };
})()`);

const outside = [];
try {
  await chrome.send('Network.enable');
  chrome.on('Network.requestWillBeSent', ({ request }) => {
    const { protocol, origin } = new URL(request.url);
    if (!['data:', 'blob:'].includes(protocol) && origin !== base.origin) outside.push(request.url);
  });
  await chrome.send('Page.addScriptToEvaluateOnNewDocument', { source: `Date.now = () => ${Date.now()}` });
  await chrome.send('Page.addScriptToEvaluateOnNewDocument', { source: stub });
  await chrome.goto(new URL('test', base).href, 100);
  await start('카드검수');

  for (const age of [35, 45, 55, 67]) {
    await jumpToDeadline('나이 전환점으로');
    await tap(`${interlude} button`, '일시정지');
    const firstShot = await waitFor(`${select(`${interlude}-copy p`)}?.textContent`);
    await tap(`${interlude} button`, '다음 ›');
    const cutText = `${select(`${interlude}-copy p`)}?.textContent`;
    await waitFor(`${cutText} && ${cutText} !== ${JSON.stringify(firstShot)}`);
    await tap(`${interlude} button`, '다음 ›');
    await waitFor(`${select(`${arrival} .hud`)}?.textContent.includes('${age}세')`);
    await tap(`${arrival} button`, '다음 ›');
    assert.equal(await waitFor(`${select(`${summary} h1`)}?.textContent`), `${age}세의 아침`);
    await tap(`${summary} button`, '닫기');
    await waitFor(exists(wrench));
  }

  await jumpToDeadline('엔딩 전환점으로');
  await waitFor(exists('.life-ending-scene[data-ready="true"]'));
  await tap('.life-ending button', '일대기 보기');
  assert.equal(await waitFor(`${select('.life-ending h1')}?.textContent`), '나의 일대기');
  assert.equal(await chrome.eval(exists(card)), false, '카드는 주식 성적에만 있다');
  const navigation = () => chrome.eval(`[...document.querySelectorAll('.life-ending-nav button')].map(button => button.textContent.trim())`);


  outside.length = 0;
  const shot = name => shots ? chrome.shot(join(shots, name)) : null;
  const amounts = '.life-ending-amounts';
  const preview = '.life-ending-preview';
  const layout = label => checkLayout(chrome, label, {
    root: '.life-ending-panel',
    targets: [card, '.life-ending-nav'],
    touch: [cardButton, '.life-ending-nav button'],
    scroll: [amounts],
  });
  const rects = () => chrome.eval(`(() => {
    const box = el => { const r = el?.getBoundingClientRect(); return r ? { top: r.top, left: r.left, width: r.width, height: r.height } : null; };
    return { preview: box(${select(preview)}), action: box(${select(card)}), nav: box(${select('.life-ending-nav')}) };
  })()`);
  const near = (a, b, message) => {
    for (const key of ['top', 'left', 'width', 'height']) assert.ok(Math.abs(a[key] - b[key]) <= 0.5, `${message} ${key} ${a[key]} → ${b[key]}`);
  };
  const key = async (code, name) => {
    for (const type of ['rawKeyDown', 'keyUp']) {
      await chrome.send('Input.dispatchKeyEvent', { type, key: name, code: name, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code });
    }
  };
  const story = async () => {
    const shown = await waitFor(`(() => {
      const h1 = ${select('#life-ending-heading')};
      return h1?.textContent === '나의 일대기' && h1.getBoundingClientRect().height > 10 && !${exists(card)} ? h1.textContent : null;
    })()`);
    assert.equal(shown, '나의 일대기', '일대기 제목은 그대로 보인다');
    assert.deepEqual(await navigation(), ['이전', '주식 성적 보기']);
  };
  const fonts = {};

  for (const [width, height, scale] of [[390, 844, 1], [390, 844, 1.25], [320, 640, 1], [320, 640, 1.25]]) {
    const cell = `${width}-${scale === 1 ? '기본' : '큰글자'}`;
    await chrome.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await chrome.eval(`(() => {
      window.__readingScale = ${scale};
      window.dispatchEvent(new Event('resize'));
    })()`);
    await sleep(400);
    await chrome.eval(`(() => {
      const stage = document.querySelector('#stage');
      if (${scale} === 1) return;
      const natural = Math.max(1, stage.offsetWidth / stage.getBoundingClientRect().width);
      stage.style.setProperty('--reading-scale', String(natural * ${scale}));
    })()`);
    await story();

    // 준비 중: 보이는 제목 없이 9:16 자리가 먼저 잡힌다. 초점은 숨긴 제목으로 간다.
    const cellShares = (await state()).shares;
    await chrome.eval('Object.assign(window.__card, { fail: 1, blobDelay: 1500 })');
    await tap('.life-ending-nav button', '주식 성적 보기');
    const busy = await waitFor(`(() => {
      const action = ${select(card)};
      if (action?.dataset.endingCard !== 'busy') return null;
      const button = ${select(cardButton)};
      const header = ${select('.life-ending-header')};
      const box = ${select(preview)};
      const r = box?.getBoundingClientRect();
      return {
        label: button.textContent.trim(), disabled: button.disabled, busy: button.getAttribute('aria-busy'),
        heading: ${select('#life-ending-heading')}.textContent, headerWidth: header.offsetWidth,
        focus: document.activeElement?.id, img: !!box?.querySelector('img'),
        ratio: r ? r.height / r.width : 0,
        totals: getComputedStyle(${select('.life-ending-totals')}).display,
      };
    })()`);
    assert.deepEqual({ ...busy, ratio: Math.round(busy.ratio * 1000) / 1000 }, {
      label: '카드 준비 중…', disabled: true, busy: 'true', heading: '나의 주식 기록', headerWidth: 1,
      focus: 'life-ending-heading', img: false, ratio: Math.round(16 / 9 * 1000) / 1000, totals: 'none',
    }, `${cell} 준비 중`);
    await shot(`ending-${cell}-1-busy.png`);

    // 실패: 카드가 없으니 원래 제목과 금액 글이 보이고 다시 시도할 수 있다.
    await settled('다시 시도');
    const failed = await chrome.eval(`(() => {
      const header = ${select('.life-ending-header')};
      return {
        alert: ${select(`${card} [role=alert]`)}?.textContent.trim(),
        header: header.offsetWidth > 1 && header.getBoundingClientRect().height > 10,
        totals: getComputedStyle(${select('.life-ending-totals')}).display !== 'none',
        preview: getComputedStyle(${select(preview)}).display,
        paddingTop: getComputedStyle(${select(amounts)}).paddingTop,
      };
    })()`);
    assert.deepEqual(failed, { alert: '카드를 만들지 못했어요.', header: true, totals: true, preview: 'none', paddingTop: '0px' }, `${cell} 실패`);
    assert.deepEqual(await navigation(), ['일대기', '완료']);
    assert.equal((await state()).shares, cellShares, '실패에서는 공유하지 않는다');
    await shot(`ending-${cell}-2-error.png`);
    await layout(`${cell} 실패`);

    // 다시 시도: 준비 중 자리와 완료 카드의 위치가 같다.
    await chrome.eval('window.__card.blobDelay = 700');
    const sharesBefore = (await state()).shares;
    await tap(cardButton, '다시 시도');
    await waitFor(`${select(card)}?.dataset.endingCard === 'busy'`);
    await sleep(100);
    const waiting = await rects();
    await settled('카드 공유');
    const ready = await rects();
    near(waiting.preview, ready.preview, `${cell} 카드 자리`);
    near(waiting.action, ready.action, `${cell} 버튼 자리`);
    assert.equal((await state()).shares, sharesBefore, '다시 시도는 카드만 다시 만든다');
    const image = await chrome.eval(`(() => {
      const img = ${select(`${preview} img`)};
      const body = ${select(amounts)};
      body.scrollTop = 0;
      const pad = parseFloat(getComputedStyle(body).paddingTop);
      const zoom = body.getBoundingClientRect().height / body.offsetHeight;
      return { width: img.naturalWidth, height: img.naturalHeight, alt: img.alt, pad,
        gap: (img.getBoundingClientRect().top - body.getBoundingClientRect().top) / zoom };
    })()`);
    assert.deepEqual([image.width, image.height], [1080, 1920]);
    assert.ok(image.alt.includes('생애 주식 손익') && image.alt.includes('최종 순자산'), image.alt);
    assert.ok(image.pad >= 16 && Math.abs(image.gap - image.pad) <= 1, `${cell} 위 여백 ${image.pad} / ${image.gap}`);
    await shot(`ending-${cell}-3-ready.png`);

    // 공유: 미리보기와 같은 PNG 한 장을 보낸다.
    await tap(cardButton, '카드 공유');
    await waitFor(`window.__card.shares.length === ${sharesBefore + 1}`);
    const shape = await chrome.eval(`(() => { const d = window.__card.shares.at(-1); return { title: d.title, files: d.files.length, keys: Object.keys(d).sort() }; })()`);
    assert.deepEqual(shape, { title: '오늘도 물렸다', files: 1, keys: ['files', 'title'] });
    assert.deepEqual(await fileOf('window.__card.shares.at(-1).files[0]'), { name: '내 주식 인생.png', type: 'image/png', ...(await lastCanvas()) });
    assert.equal(await chrome.eval(`(async () => {
      const a = new Uint8Array(await window.__card.shares.at(-1).files[0].arrayBuffer());
      const b = new Uint8Array(await (await fetch(${select(`${preview} img`)}.src)).arrayBuffer());
      return a.length === b.length && a.every((v, i) => v === b[i]);
    })()`), true, '미리보기와 공유 파일이 같다');
    await settled('카드 공유');

    // 빠르게 여러 번 눌러도 공유 창은 한 번만 연다.
    await chrome.eval('window.__card.delay = 600');
    const rapid = (await state()).shares;
    await chrome.eval(`(() => { const b = ${select(cardButton)}; b.click(); b.click(); b.click(); })()`);
    await sleep(100);
    await clickAt(...Object.values(await chrome.eval(`(() => { const r = ${select(cardButton)}.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`)));
    await sleep(800);
    await settled('카드 공유');
    assert.equal((await state()).shares, rapid + 1, '공유 창은 한 번만 연다');

    // 취소: 공유 창을 닫아도 오류가 아니다.
    await chrome.eval('Object.assign(window.__card, { abort: true, delay: 100 })');
    const cancel = (await state()).shares;
    await tap(cardButton, '카드 공유');
    await waitFor(`window.__card.shares.length === ${cancel + 1}`);
    await sleep(300);
    const closed = await state();
    assert.equal(closed.status, 'ready');
    assert.equal(closed.alert, null, '취소는 오류가 아니다');
    await chrome.eval('Object.assign(window.__card, { abort: false, delay: 200 })');

    // 키보드 스크롤: 끝까지 내려도 버튼과 탐색 바는 제자리다.
    await chrome.eval(`(() => { ${select(`${amounts} details`)}.open = true; ${select(amounts)}.focus(); })()`);
    const fixed = await rects();
    await key(35, 'End');
    await waitFor(`(() => { const b = ${select(amounts)}; return b.scrollTop >= b.scrollHeight - b.clientHeight - 1; })()`);
    await shot(`ending-${cell}-4-end.png`);
    const scrolled = await rects();
    near(fixed.action, scrolled.action, `${cell} 끝까지 내린 버튼`);
    near(fixed.nav, scrolled.nav, `${cell} 끝까지 내린 탐색 바`);
    assert.ok(scrolled.action.top + scrolled.action.height <= scrolled.nav.top + 0.5, '버튼은 탐색 바 바로 위다');
    assert.ok(scrolled.nav.top + scrolled.nav.height <= await chrome.eval('innerHeight') + 0.5, '탐색 바가 화면 안에 있다');
    await key(36, 'Home');
    await waitFor(`${select(amounts)}.scrollTop === 0`);
    await key(34, 'PageDown');
    await waitFor(`${select(amounts)}.scrollTop > 0`);
    const { nodes } = await chrome.send('Accessibility.getFullAXTree');
    const named = (role, test) => nodes.some(node => !node.ignored && node.role?.value === role && test(String(node.name?.value ?? '')));
    assert.ok(named('region', name => name === '주식 성적'), '스크롤 영역 이름');
    assert.ok(named('button', name => name === '카드 공유'), '공유 버튼 이름');
    assert.ok(named('image', name => name.includes('생애 주식 손익')), '카드 대체 글');
    assert.ok(named('heading', name => name === '나의 주식 기록'), '숨긴 화면 제목');
    assert.equal(await chrome.eval('document.documentElement.scrollWidth <= innerWidth'), true, '가로 넘침 없음');
    await layout(`${cell} 완료`);
    fonts[cell] = await chrome.eval(`({
      summary: parseFloat(getComputedStyle(${select(`${amounts} summary`)}).fontSize),
      button: parseFloat(getComputedStyle(${select(cardButton)}).fontSize),
    })`);

    // 일대기로 돌아가면 카드 주소를 돌려준다.
    const src = await chrome.eval(`${select(`${preview} img`)}.src`);
    await tap('.life-ending-nav button', '일대기');
    await story();
    assert.equal(await chrome.eval(`fetch(${JSON.stringify(src)}).then(() => 'kept', () => 'revoked')`), 'revoked', '카드 주소를 돌려준다');

    // 저장: 터치가 아닌 기기는 같은 자리에서 파일로 받는다.
    await chrome.eval('Object.assign(window.__card, { touch: false, blobDelay: 0 })');
    const saves = (await state()).saves;
    await tap('.life-ending-nav button', '주식 성적 보기');
    await settled('카드 저장');
    assert.equal((await state()).icon, true, '저장 아이콘');
    await tap(cardButton, '카드 저장');
    await waitFor(`window.__card.saves.length === ${saves + 1}`);
    const saved = await chrome.eval('window.__card.saves.at(-1)');
    assert.equal(saved.name, '내 주식 인생.png');
    assert.ok(saved.href.startsWith('blob:'), saved.href);
    assert.equal(saved.linked, true);
    assert.equal(await chrome.eval(exists('a[download]')), false, '저장 링크를 남기지 않는다');
    const { type, width: savedWidth, height: savedHeight } = await fileOf(`fetch(${JSON.stringify(saved.href)}).then(r => r.blob())`);
    assert.deepEqual({ type, width: savedWidth, height: savedHeight }, { type: 'image/png', width: 1080, height: 1920 });
    await shot(`ending-${cell}-5-save.png`);
    await tap('.life-ending-nav button', '일대기');
    await story();
    await chrome.eval('window.__card.touch = true');
  }

  assert.ok(fonts['390-큰글자'].summary > fonts['390-기본'].summary, JSON.stringify(fonts));
  assert.ok(fonts['320-큰글자'].summary > fonts['320-기본'].summary, JSON.stringify(fonts));
  assert.ok(fonts['320-기본'].summary > fonts['390-기본'].summary, JSON.stringify(fonts));

  // 처음 여는 경로: 준비 중에서 완료로 넘어갈 때 자리가 움직이지 않는다.
  await chrome.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
  await chrome.eval(`(() => { window.__readingScale = 1; window.__card.blobDelay = 700; window.dispatchEvent(new Event('resize')); })()`);
  await sleep(400);
  await tap('.life-ending-nav button', '주식 성적 보기');
  await waitFor(`${select(card)}?.dataset.endingCard === 'busy'`);
  await sleep(100);
  const first = await rects();
  await settled('카드 공유');
  const done = await rects();
  near(first.preview, done.preview, '처음 카드 자리');
  near(first.action, done.action, '처음 버튼 자리');

  assert.deepEqual(outside, [], '카드는 서버를 부르지 않는다');
  await tap('.life-ending-nav button', '완료');
  await waitFor(exists('.lobby-start'));
  const errors = chrome.logs.filter(line => line.startsWith('EXCEPTION'));
  assert.deepEqual(errors, []);
  console.log(`엔딩 카드 확인 통과: ${Object.entries(fonts).map(([cell, f]) => `${cell} 요약 ${f.summary}px·버튼 ${f.button}px`).join(', ')}`);
} finally {
  await chrome.close();
}
