import assert from 'node:assert/strict';

const DEFAULT_LOOK = { hair: 'black', outfit: 'puffer', bottom: 'jeans', accessory: 'headset' };
const SLOT_LABEL = { hair: '머리', outfit: '상의', bottom: '하의', accessory: '액세서리' };
const MOOD_POSITION = { 'very-happy': '0%', happy: '25%', calm: '50%', sad: '75%', 'very-sad': '100%' };
const INFO = '.character-info-portrait .character-portrait';
const CLOSET = '.chapter-more[aria-label="내 모습"]';
const LOBBY = '.lobby-wardrobe';

async function inspectLook(selector) {
  const root = document.querySelector(selector);
  if (!root?.getClientRects().length || root.closest('[hidden], [inert]')) return;
  const { age, hair, outfit, bottom, accessory, mood } = root.dataset;
  const layers = [...root.querySelectorAll('[data-layer]')];
  const face = layers.find(layer => layer.dataset.layer === (mood ? 'body' : 'hair'));
  if (!face) return;
  const style = getComputedStyle(face);
  const source = face.getAttribute('href') ?? /^url\("(.+)"\)$/.exec(style.backgroundImage)?.[1];
  if (!source) return;
  const image = new Image();
  image.src = source;
  await image.decode();
  return {
    age: Number(age), look: { hair, outfit, bottom, accessory }, mood,
    layers: layers.map(layer => layer.dataset.layer),
    file: new URL(image.src).pathname.split('/').at(-1),
    size: [image.naturalWidth, image.naturalHeight],
    positions: mood && layers.filter(layer => layer.dataset.layer !== 'tear')
      .map(layer => getComputedStyle(layer).backgroundPositionY),
  };
}

async function checkLook(chrome, poll, selector, age, look) {
  const expected = Object.entries({ age, ...look }).map(([key, value]) => `[data-${key}="${value}"]`).join('');
  const result = await poll(() => chrome.eval(`(${inspectLook})(${JSON.stringify(selector + expected)})`),
    `${age}세 ${selector}`);
  assert.equal(result.age, age);
  assert.deepEqual(result.look, look);
  const { hair, outfit, bottom, accessory } = look;
  const equipped = accessory === 'none' ? [] : ['accessory'];
  const portrait = selector !== LOBBY;
  const startingLayer = portrait ? 'body' : `hair-${hair}`;
  const basename = age === 29 ? startingLayer : `${age}-${hair}`;
  assert.match(result.file, new RegExp(`^${basename}(?:-[\\w-]+)?\\.webp$`));
  assert.deepEqual(result.size, portrait ? [328, 2560] : [221, 440]);
  const scarfBehindFace = result.mood === 'very-sad' && ['scarf', 'yellow-check-scarf'].includes(accessory);
  const layers = portrait ? [
    'bottom', 'outfit', ...(scarfBehindFace ? equipped : []),
    'body', ...(age === 29 ? ['hair'] : []), ...(scarfBehindFace ? [] : equipped),
    ...(result.mood === 'very-sad' ? ['tear'] : []),
  ] : [
    'base', ...(bottom === 'jeans' ? [] : ['bottom']), ...(outfit === 'puffer' ? [] : ['outfit']),
    'hair', ...(outfit === 'hoodie' ? ['hoodie-collar'] : []), ...equipped,
    ...(outfit === 'puffer' ? [] : ['reflection-outfit']), ...(bottom === 'jeans' ? [] : ['reflection-bottom']),
  ];
  assert.deepEqual(result.layers, layers);
  if (portrait) assert.ok(result.positions.every(position => position === MOOD_POSITION[result.mood]));
  return result;
}

function inspectLobbyControls() {
  const figure = document.querySelector('.lobby-wardrobe');
  const actions = document.querySelector('.lobby-actions');
  if (!figure || !actions?.firstElementChild) return;
  // 로비 원화의 신발은 852×1557 좌표에서 y 1347까지 보인다.
  const shoeBottom = new DOMPoint(0, 1347).matrixTransform(figure.getScreenCTM()).y;
  const controlsTop = actions.firstElementChild.getBoundingClientRect().top;
  const buttons = [...actions.querySelectorAll('button')].map(button => {
    const { x, y, width, height } = button.getBoundingClientRect();
    return { label: button.textContent.trim(), reachable: button.contains(document.elementFromPoint(x + width / 2, y + height / 2)) };
  });
  return { shoeBottom, controlsTop, buttons };
}

async function checkLobbyControls(chrome, poll, labels) {
  const layout = await poll(() => chrome.eval(`(${inspectLobbyControls})()`), '로비 인물과 조작 영역');
  assert.ok(layout.shoeBottom < layout.controlsTop, `로비 인물 하단 ${layout.shoeBottom}, 조작 영역 시작 ${layout.controlsTop}`);
  assert.deepEqual(layout.buttons, labels.map(label => ({ label, reachable: true })));
}

async function leaveToLobby(tap) {
  await tap('설정', '.chapter-more-tabs');
  await tap('게임 나가기', '.chapter-more-settings');
  await tap('로비로 나가기', '.exit-confirm');
}

export async function selectWardrobeSlot(chrome, tap, slot) {
  const tab = `${CLOSET} [data-wardrobe-slot="${slot}"]`;
  if (await chrome.eval(`document.querySelector('${tab}')?.ariaSelected === 'true'`)) return;
  await tap(SLOT_LABEL[slot], `${CLOSET} .character-wardrobe`);
  assert.equal(await chrome.eval(`document.querySelector('${tab}')?.ariaSelected`), 'true');
}

async function selectWardrobeItem(chrome, tap, slot, id, label) {
  await selectWardrobeSlot(chrome, tap, slot);
  await chrome.eval(`document.querySelector('${CLOSET} [data-wardrobe-item="${id}"]').scrollIntoView({ block: 'nearest' })`);
  await tap(label, `${CLOSET} .character-wardrobe-items`);
}

export async function checkPlayingAge({ chrome, tap, poll, progress, reload, dismissIntervening, shot, checkShop }, age, wardrobe) {
  const current = wardrobe ?? DEFAULT_LOOK;
  const previewLook = {
    ...current,
    hair: current.hair === 'black' ? 'brown' : 'black',
    accessory: 'beanie',
  };
  const next = {
    ...previewLook,
    outfit: 'hoodie',
    bottom: 'slacks',
  };
  const openInfo = () => tap('메뉴', '.hud', () => dismissIntervening(true));
  const openCloset = () => tap('내 모습', '.character-info-content');
  const choose = (slot, id, label) => selectWardrobeItem(chrome, tap, slot, id, label);
  const preview = `${CLOSET} .character-portrait`;

  await openInfo();
  assert.equal(await chrome.eval('document.querySelector(".character-age").textContent'), `${age}세`);
  await checkLook(chrome, poll, INFO, age, current);
  if (wardrobe) await shot(`${age}-info-${current.hair}`);
  await openCloset();
  await choose('hair', next.hair, next.hair === 'black' ? '검은 머리' : '밤갈색 머리');
  await choose('accessory', 'beanie', '주황 비니');
  await checkLook(chrome, poll, preview, age, previewLook);
  const waitForWardrobe = (expected, reason) => poll(async () => {
    const { wardrobe: saved } = await progress();
    return Object.entries(expected).every(([slot, value]) => saved?.[slot] === value);
  }, reason);
  await waitForWardrobe(previewLook, `${age}세 옷장을 닫기 전에 착용 기록 저장`);
  await shot(`${age}-wardrobe-preview`);
  await tap('닫기', `${CLOSET} .character-wardrobe-footer`);
  await checkLook(chrome, poll, INFO, age, previewLook);
  assert.deepEqual((await progress()).wardrobe, previewLook, `${age}세 닫은 뒤에도 착용 기록 유지`);

  await openCloset();
  if (current.outfit !== next.outfit) await choose('outfit', 'hoodie', '회색 후드 집업');
  if (current.bottom !== next.bottom) await choose('bottom', 'slacks', '정장 바지');
  await tap('닫기', `${CLOSET} .character-wardrobe-footer`);
  await checkLook(chrome, poll, INFO, age, next);
  await shot(`${age}-info-${next.hair}`);
  assert.deepEqual((await progress()).wardrobe, next, `${age}세 착용 저장`);

  const equipped = await checkShop?.(age, next) ?? next;
  await checkLook(chrome, poll, INFO, age, equipped);
  await leaveToLobby(tap);
  await checkLook(chrome, poll, LOBBY, age, equipped);
  await checkLobbyControls(chrome, poll, ['이어하기', '새로 시작']);
  await shot(`${age}-lobby`);
  const saved = await progress();
  await reload();
  await checkLook(chrome, poll, LOBBY, age, equipped);
  await tap('이어하기', '.lobby');
  await openInfo();
  await checkLook(chrome, poll, INFO, age, equipped);
  const resumed = await progress();
  assert.deepEqual(resumed.wardrobe, saved.wardrobe);
  assert.deepEqual(resumed.ownedWardrobe, saved.ownedWardrobe);
  assert.deepEqual(resumed.holdings, saved.holdings);
  assert.deepEqual(resumed.ids, saved.ids);
  assert.deepEqual(resumed.history, saved.history);
  await tap('메뉴 닫기', '.chapter-more-header');
}

export async function checkCompletedLook({ chrome, poll, shot, reload }, wardrobe) {
  await checkLook(chrome, poll, LOBBY, 67, wardrobe);
  await checkLobbyControls(chrome, poll, ['게임 시작', '완주 기록']);
  await shot('67-completed-lobby');
  await reload();
  await checkLook(chrome, poll, LOBBY, 67, wardrobe);
  await checkLobbyControls(chrome, poll, ['게임 시작', '완주 기록']);
}

export async function checkNewCharacterAfterEnding({ chrome, tap, poll, shot, reload, dismissIntervening }) {
  await tap('로비로', '.chapter-record-list');
  await tap('게임 시작', '.lobby');
  await poll(() => chrome.eval('!!document.querySelector("#player-name")'), '완주 후 새 게임 이름');
  await chrome.eval('document.querySelector("#player-name").focus()');
  await chrome.send('Input.insertText', { text: '새게임검수' });
  await tap('시작하기', '.lobby-form-buttons');
  await tap('건너뛰기', '.opening');
  await checkLook(chrome, poll, '.character-setup .character-wardrobe-preview .character-portrait', 29, DEFAULT_LOOK);
  await shot('29-new-after-ending');

  const openInfo = () => tap('메뉴', '.hud', () => dismissIntervening(true));
  await tap('시작하기', '.character-setup .character-wardrobe-footer');
  await openInfo();
  await checkLook(chrome, poll, INFO, 29, DEFAULT_LOOK);
  await leaveToLobby(tap);
  await checkLook(chrome, poll, LOBBY, 29, DEFAULT_LOOK);
  await checkLobbyControls(chrome, poll, ['이어하기', '새로 시작', '완주 기록']);
  await shot('29-saved-with-records-lobby');
  await reload();
  await checkLook(chrome, poll, LOBBY, 29, DEFAULT_LOOK);
  await checkLobbyControls(chrome, poll, ['이어하기', '새로 시작', '완주 기록']);
  await tap('완주 기록', '.lobby');
  await tap('로비로', '.chapter-record-list');
  await tap('이어하기', '.lobby');
  await openInfo();
  await checkLook(chrome, poll, INFO, 29, DEFAULT_LOOK);
}
