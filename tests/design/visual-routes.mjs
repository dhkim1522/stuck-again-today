import { strict as assert } from 'node:assert';
import { checkLayout } from '../lib/ui-layout.mjs';
import {
  delayLayer, exists, focused, holdWrite, key, navigate, query, releaseWrite, slot, tap, waitFor,
} from './visual-browser.mjs';

const menu = '.chapter-more[aria-label="메뉴"]';
const settings = '.chapter-more-settings';
const menuOpen = '.chapter-more-button[aria-label="메뉴"]';
const exitControl = `${settings} .set-lobby`;
const exit = '.exit-confirm';
const restart = '.set-confirm[aria-labelledby="lobby-restart-title"]';
const setup = '.character-setup .character-wardrobe';
const inGame = '.chapter-more[aria-label="내 모습"] .character-wardrobe';
const wardrobeOpen = '.character-info-wardrobe';
const wardrobeClose = '.character-wardrobe-action';
const order = '.trade-order';
const sheet = '.sheet.open';
const event = '.event-layer.brk .modal.nw';
const settle = '.settle-modal';
const life = '.evening-life-panel';
const confirmationParts = [':scope', 'h2', 'p', '.btns', '.btns button'];
const wardrobeParts = [
  ':scope', '.character-wardrobe-title', '.character-wardrobe-preview', '.character-wardrobe-tabs',
  '[data-wardrobe-slot]', '.character-wardrobe-items', '[data-wardrobe-item]',
  '.character-wardrobe-art', '.character-wardrobe-item-name', '.character-wardrobe-check',
  '.character-wardrobe-footer', wardrobeClose, '[role="status"]', '[role="alert"]',
];
const item = (root, id) => `${root} [data-wardrobe-item="${id}"]`;
const disable = selector => `${query(selector)}?.disabled`;

function assertNoJump(rootSelector) {
  const first = document.querySelector(rootSelector);
  if (!first) throw Error(`Panel missing for motion inspection: ${rootSelector}`);
  const samples = [];
  return new Promise(resolve => {
    function read() {
      const current = document.querySelector(rootSelector);
      const bounds = current?.getBoundingClientRect();
      samples.push({ same: first === current, values: bounds?.toJSON() ?? null });
      if (samples.length < 8) requestAnimationFrame(read);
      else resolve(samples);
    }
    read();
  });
}

async function stable(page, target) {
  const samples = await page.eval(`(${assertNoJump})(${JSON.stringify(target)})`);
  assert.ok(samples.every(sample => sample.same), `${target}: 같은 부품이 전환 중 유지됨`);
  assert.deepEqual(samples.slice(1).map(sample => sample.values), samples.slice(1).map(() => samples[0].values),
    `${target}: 움직임 줄이기에서 레이아웃이 흔들리지 않음`);
}

// Compare shared internals at matching states. Their wrappers supply available
// width/height, action variant or copy, and where the dialog returns focus.
export function compareEntrances(definitions) {
  const mismatches = [];
  const compare = (label, left, right, selectors) => {
    for (const selector of selectors) {
      const first = left[selector], second = right[selector];
      if (first.length !== second.length || !first.length) {
        mismatches.push({ label, selector, first: first.length, second: second.length });
        continue;
      }
      for (const [index, entry] of first.entries()) {
        const other = second[index];
        for (const field of ['tag', 'role', 'disabled', 'focused', 'focusVisible', 'selected']) {
          if (entry[field] !== other[field]) mismatches.push({ label, selector, index, field, first: entry[field], second: other[field] });
        }
        for (const region of ['style', 'before', 'after']) {
          for (const [field, value] of Object.entries(entry[region])) {
            if (value !== other[region][field]) mismatches.push({ label, selector, index, region, field, first: value, second: other[region][field] });
          }
        }
      }
    }
  };
  const pairs = [
    ['확인 기본 상태', 'exit-confirm', 'restart-confirm', confirmationParts],
    ['확인 실행 버튼 초점', 'exit-focus', 'restart-focus', confirmationParts],
    ...['default', 'focus', 'selected'].map(state => [
      `내 모습 ${state}`, `setup-${state}`, `wardrobe-${state}`,
      ['.character-wardrobe-tabs', '[data-wardrobe-slot]', '[data-wardrobe-item]',
        '.character-wardrobe-art', '.character-wardrobe-item-name', '.character-wardrobe-check'],
    ]),
  ];
  for (const [label, before, after, selectors] of pairs) {
    if (definitions[before] && definitions[after]) {
      compare(label, definitions[before], definitions[after], selectors);
    }
  }
  return mismatches;
}

async function closeStockWithMotion(page) {
  const media = value => page.send('Emulation.setEmulatedMedia', { features: [
    { name: 'prefers-reduced-motion', value }, { name: 'prefers-color-scheme', value: 'light' },
  ] });
  await media('no-preference');
  await waitFor(page, "!document.documentElement.classList.contains('reduce-motion')", '기본 움직임 적용');
  try {
    await page.eval(`(() => {
      const sheet = document.querySelector('.sheet.open');
      const stage = document.getElementById('stage');
      const stageBounds = stage.getBoundingClientRect();
      const frames = window.designMotion = {
        start: sheet.getBoundingClientRect().top,
        end: stageBounds.bottom - 116 * stageBounds.height / stage.offsetHeight,
        positions: [], done: false,
      };
      const limit = performance.now() + 2_000;
      function read() {
        const position = sheet.getBoundingClientRect().top;
        if (sheet.classList.contains('phone-leaving')) frames.positions.push(position);
        if (sheet.querySelector('.peek-row')) frames.done = true;
        if (!frames.done && performance.now() < limit) requestAnimationFrame(read);
      }
      requestAnimationFrame(read);
    })()`);
    const point = await waitFor(page, `(() => {
      const shade = document.querySelector('.chapter-phone-shade');
      if (!shade) return null;
      const bounds = shade.getBoundingClientRect();
      const point = { x: bounds.x + bounds.width / 2, y: (bounds.top + document.querySelector('.sheet.open').getBoundingClientRect().top) / 2 };
      return document.elementFromPoint(point.x, point.y) === shade ? point : null;
    })()`, '주식 시트 바깥을 누를 수 있음');
    await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const { start, end, positions } = await waitFor(page, 'window.designMotion.done && window.designMotion', '주식 시트 닫힘');
    assert.ok(positions.some(position => position > start + 4 && position < end - 4), '주식이 접히는 동안 중간 위치를 그린다');
    assert.ok(positions.every((position, index) =>
      position <= end + 1 && (!index || position + 1 >= positions[index - 1])),
    '닫는 방향을 거슬러 주식 시트가 튀지 않는다');
  } finally {
    await media('reduce');
    await waitFor(page, "document.documentElement.classList.contains('reduce-motion')", '움직임 줄이기 복귀');
  }
}

async function checkConfirmation(page, panel, trigger, prefix, save, state) {
  const cancel = `${panel} .btns button:first-child`;
  const confirm = `${panel} .btns button:last-child`;
  const open = async () => {
    await tap(page, trigger);
    await waitFor(page, focused(cancel), `${prefix} 취소에 처음 초점`);
  };
  await open();
  await stable(page, panel);
  await save(`${prefix}-confirm`, panel, confirmationParts);
  await key(page, 'Tab', 9);
  await waitFor(page, focused(`${confirm}:focus-visible`), `${prefix} 실행에 키보드 초점`);
  await save(`${prefix}-focus`, panel, confirmationParts);
  await key(page, 'Tab', 9);
  await waitFor(page, focused(cancel), `${prefix} 초점 순환`);
  await key(page, 'Escape', 27);
  await waitFor(page, `!${exists(panel)} && ${focused(trigger)}`, `${prefix} 취소하면 열었던 버튼에 복귀`);
  if (state !== 'leave') return;
  await open();
  await holdWrite(page);
  try {
    await tap(page, confirm);
    await waitFor(page, `${disable(cancel)} && ${disable(confirm)}`, '나가기 저장 중 두 조작이 비활성');
    await save('exit-busy', panel, confirmationParts);
  } finally {
    await releaseWrite(page);
  }
  await waitFor(page, exists('.lobby-restart'), '저장 후 로비 복귀');
}

async function wardrobeStates(page, root, prefix, save, commit) {
  await waitFor(page, exists(item(root, 'puffer')));
  await waitFor(page, `${query(item(root, 'puffer'))}?.ariaPressed === 'true'`, '기본 패딩 선택');
  await stable(page, `${root} .character-wardrobe-items`);
  await save(`${prefix}-default`, root, wardrobeParts);
  const focusedTab = focused(`${root} [data-wardrobe-slot="outfit"]:focus-visible`);
  for (let step = 0; step < 8 && !await page.eval(focusedTab); step++) await key(page, 'Tab', 9);
  await waitFor(page, focusedTab, '고른 부위에 Tab 초점');
  await save(`${prefix}-focus`, root, wardrobeParts);
  if (prefix === 'setup') {
    const delayed = await delayLayer(page, '*outfit-suit-*.webp');
    try {
      await tap(page, item(root, 'suit'));
      await waitFor(page, `${query(item(root, 'suit'))}?.ariaPressed === 'true'`, '새 게임 초안에 정장 선택');
      assert.ok(await delayed.pending(), '정장 전신 레이어 요청 지연');
      assert.ok(await page.eval(exists(`${root} .character-portrait[data-outfit="puffer"] [data-layer="outfit"]`)),
        '정장 레이어를 내려받는 동안 기존 온전한 인물 표시');
    } finally {
      await delayed.release();
    }
    assert.equal(await page.eval(`${slot()}.then(saved => !!saved?.wardrobe)`), false, '시작하기 전에는 선택을 저장하지 않음');
    await waitFor(page, exists(`${root} .character-portrait[data-outfit="suit"]`));
    await save('setup-selected', root, wardrobeParts);
  } else {
    await tap(page, item(root, 'suit'));
    await waitFor(page, `${slot()}.then(saved => saved?.wardrobe?.outfit === 'suit')`, '플레이 중에는 정장 선택 즉시 저장');
    await waitFor(page, `!${disable(item(root, 'suit'))}`);
    await waitFor(page, exists(`${root} .character-portrait[data-outfit="suit"]`));
    await save('wardrobe-selected', root, wardrobeParts);
    // Return to the same selected item before reproducing the disabled state.
    await tap(page, item(root, 'puffer'));
    await waitFor(page, `${slot()}.then(saved => saved?.wardrobe?.outfit === 'puffer')`);
    await waitFor(page, `!${disable(item(root, 'puffer'))}`);
  }
  await holdWrite(page);
  try {
    await commit();
    if (prefix === 'setup') {
      await waitFor(page, `${disable(item(root, 'suit'))} && ${disable(`${root} [data-wardrobe-slot="outfit"]`)} && ${disable(`${root} ${wardrobeClose}`)}`,
        '시작 시 저장하는 동안 카드·탭·하단 행동 비활성');
    } else {
      await tap(page, `${root} ${wardrobeClose}`);
      await waitFor(page, `${exists(`${root} [role="status"]`)} && !${disable(item(root, 'suit'))}`,
        '플레이 중 옷 저장이 끝날 때까지 닫기를 기다리고 카드 선택을 허용');
    }
    await waitFor(page, exists(`${root} .character-portrait[data-outfit="suit"]`));
    await save(`${prefix}-busy`, root, wardrobeParts);
  } finally {
    await releaseWrite(page);
  }
}

export async function playRoutes(page, site, fixtures, save) {
  await navigate(page, site);
  await save('lobby');
  await tap(page, '.lobby-start');
  await waitFor(page, disable('.lobby-name [type=submit]'), '빈 이름으로 시작하기 비활성');
  await save('lobby-name');
  await tap(page, '#player-name');
  await page.send('Input.insertText', { text: '화면검수' });
  await tap(page, '.lobby-name [type=submit]');
  const firstPortrait = await delayLayer(page, '*/body-*.webp');
  try {
    await tap(page, '.opening .skip');
    await waitFor(page, exists(`${setup} .character-portrait`));
    assert.ok(await firstPortrait.pending(), '첫 전신 레이어 요청 지연');
    assert.equal(await page.eval(exists(`${setup} .character-portrait [data-layer]`)), false,
      '첫 전신 레이어를 받기 전에는 나머지 레이어를 따로 그리지 않음');
  } finally {
    await firstPortrait.release();
  }
  await wardrobeStates(page, setup, 'setup', save, () => tap(page, `${setup} ${wardrobeClose}`));
  await waitFor(page, `${slot()}.then(saved => saved?.wardrobe?.outfit === 'suit')`, '시작하기로 선택 확정');

  await navigate(page, site, fixtures.market);
  await tap(page, menuOpen);
  await tap(page, `${menu} .chapter-more-tabs button`, '내 정보');
  await save('menu-info', menu, [
    ':scope', '.chapter-more-header', '.chapter-more-tabs button', '.character-info-card',
    '.character-info-portrait', '.character-info-wardrobe', '.character-day',
  ]);
  await tap(page, wardrobeOpen);
  await wardrobeStates(page, inGame, 'wardrobe', save, () => tap(page, item(inGame, 'suit')));
  await waitFor(page, `${slot()}.then(saved => saved?.wardrobe?.outfit === 'suit')`);
  await waitFor(page, focused(wardrobeOpen), '옷장 닫고 내 모습 열기 버튼에 초점 복귀');
  await tap(page, `${menu} .chapter-more-tabs button`, '일정');
  await save('menu-schedule');
  await tap(page, `${menu} .chapter-more-tabs button`, '설정');
  await save('menu-settings');
  await checkConfirmation(page, exit, exitControl, 'exit', save, 'leave');
  await checkConfirmation(page, restart, '.lobby-restart', 'restart', save);

  await tap(page, '.lobby-continue');
  await save('market');
  await tap(page, '.sheet .peek-row');
  const stockTabs = `${sheet} .tabs button`;
  const stockList = `${sheet} .discover-list:not([hidden])`;
  const stockTabName = await waitFor(page, `(() => {
    const matchingTabs = [...document.querySelectorAll(${JSON.stringify(stockTabs)})]
      .map(tab => tab.textContent.trim())
      .filter(name => name === '발견' || name === '종목');
    return matchingTabs.length === 1 ? matchingTabs[0] : null;
  })()`, '종목 목록 탭 하나가 표시됨');
  await tap(page, stockTabs, stockTabName);
  await waitFor(page, exists(stockList), `${stockTabName} 탭에서 종목 목록 열기`);
  await save('discover');
  await tap(page, `${stockList} button.stock-row`);
  await save('stock');
  await tap(page, '.stock-detail .act.buy');
  await waitFor(page, disable(`${order} .acts button`), '수량을 넣기 전 주문 비활성');
  await save('order-empty');
  await tap(page, `${order} input`);
  await page.send('Input.insertText', { text: '1' });
  await key(page, 'Enter', 13);
  await waitFor(page, `!${disable(`${order} .acts button`)}`, '1주 입력 후 주문 가능');
  await save('order-quantity');
  await tap(page, `${order} [aria-label="종목 화면으로"]`);
  await tap(page, '.stock-detail [aria-label="종목 목록으로"]');
  await closeStockWithMotion(page);
  await page.eval(`window.designClock += ${fixtures.market.play.clock.msPerMinute}`);
  await waitFor(page, `${query(`${event} .hd`)}?.textContent === ${JSON.stringify(fixtures.article)}`, '지정한 장중 소식');
  await save('event');

  await navigate(page, site, fixtures.evening);
  await page.eval(`window.designClock += ${fixtures.evening.play.clock.msPerMinute}`);
  await waitFor(page, focused(`${settle} [role="heading"]`), '20시 결산 제목 초점');
  await save('settlement');
  await key(page, 'Escape', 27);
  await waitFor(page, focused('.sleep:not(.work)'), '결산 닫고 잠자기로 복귀');
  await navigate(page, site, fixtures.life);
  await tap(page, 'button', '생활하기');
  await waitFor(page, exists(life), '오늘의 생활');
  await save('evening-list');
  await tap(page, `${life} .evening-life-row`);
  await waitFor(page, exists(`${life} .evening-life-detail`));
  await save('evening-detail');
}

export async function checkRenderBounds(page, name, viewport, readingScale, { baseline = false } = {}) {
  const size = await page.eval(`(() => {
    const stage = document.getElementById('stage');
    return {
      viewport: [innerWidth, innerHeight, devicePixelRatio],
      ratio: Math.max(1, stage.offsetWidth / stage.getBoundingClientRect().width),
      zoom: Number(getComputedStyle(stage).getPropertyValue('--reading-scale')) || 1,
    };
  })()`);
  assert.deepEqual(size.viewport, [...viewport, 1], `${name}: 같은 모바일 뷰포트`);
  assert.ok(Math.abs(size.zoom - size.ratio * readingScale) < .015, `${name}: 읽기 배율 적용 (${size.zoom})`);
  const layout = {
    'exit-confirm': { root: exit, targets: ['h2', '.btns'], touch: ['.btns button'] },
    'restart-confirm': { root: restart, targets: ['h2', '.btns'], touch: ['.btns button'] },
    'order-quantity': { root: order, targets: ['input', '.acts'], touch: ['.acts button'] },
    settlement: { root: settle, targets: ['.ui-header', '.settle-btns'], scroll: ['.console-dialog-content'] },
  }[name];
  // 창 주 버튼 높이는 후보 빌드에서만 잰다. 기준 빌드가 옛 높이여도 비교 캡처는 남긴다.
  if (layout) await checkLayout(page, name, { ...layout, actionHeight: baseline ? 0 : 52 });
}
