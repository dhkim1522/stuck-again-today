import assert from 'node:assert/strict';
import { selectWardrobeSlot } from './character-aging.mjs';
import { checkLayout } from './ui-layout.mjs';

const CLOSET = '.chapter-more[aria-label="옷장"]';
const SHOP = '.chapter-more[aria-label="옷장 상점"]';
const SHOP_ENTRY = '.character-info-content .wardrobe-shop-entry';
const CONFIRM_TITLE = `${SHOP} .wardrobe-shop-confirm h2`;
const ITEMS = [
  [35, 'sage-sweatshirt', 'outfit', '세이지 맨투맨', 25_000],
  [35, 'burgundy-coach', 'outfit', '버건디 코치 재킷', 69_000],
  [35, 'beige-cap', 'accessory', '베이지 볼캡', 18_000],
  [45, 'khaki-wide-pants', 'bottom', '카키 와이드 팬츠', 29_000],
  [45, 'camel-trench', 'outfit', '카멜 트렌치코트', 89_000],
  [45, 'charcoal-knit-vest', 'outfit', '차콜 니트 조끼', 19_000],
  [55, 'cream-striped-knit', 'outfit', '크림색 줄무늬 니트', 35_000],
  [55, 'teal-short-coat', 'outfit', '청록색 숏코트', 99_000],
  [55, 'brick-bucket-hat', 'accessory', '벽돌색 버킷햇', 22_000],
  [67, 'blue-gray-joggers', 'bottom', '푸른 회색 조거 팬츠', 32_000],
  [67, 'olive-windbreaker', 'outfit', '올리브 바람막이', 79_000],
  [67, 'yellow-check-scarf', 'accessory', '노란 체크 머플러', 24_000],
];
const SLOTS = ['outfit', 'bottom', 'accessory'];
const BUY_AT = {
  35: ['sage-sweatshirt'],
  45: ['khaki-wide-pants'],
  55: ['brick-bucket-hat'],
  67: ['olive-windbreaker', 'blue-gray-joggers', 'yellow-check-scarf'],
};

const won = value => value.toLocaleString('ko-KR') + '원';

export async function checkShopDuringAge({ chrome, tap, poll, progress, shot }, age, original) {
  const before = await progress();
  const owned = [...before.ownedWardrobe];
  const openCloset = () => tap(age === 29 ? '옷장 열기' : '옷장', '.character-info-content');
  const openShop = () => tap('상점', '.character-info-content');
  const closeShop = () => tap('상점 닫기', `${SHOP} .ui-header-actions`);
  const closeCloset = () => tap('옷장 닫기', `${CLOSET} .ui-header-actions`);
  const focus = selector => poll(() => chrome.eval(`document.activeElement?.matches(${JSON.stringify(selector)})`), `초점 ${selector}`);
  const scrollTo = selector => chrome.eval(`document.querySelector(${JSON.stringify(selector)})?.scrollIntoView({ block: 'nearest' })`);
  const shopItem = id => `${SHOP} [data-item="${id}"]`;
  const closetItem = id => `${CLOSET} [data-wardrobe-item="${id}"]`;
  const escape = async () => {
    for (const type of ['keyDown', 'keyUp']) {
      await chrome.send('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    }
  };
  assert.equal(await chrome.eval(`!!document.querySelector('${SHOP_ENTRY}')`), age > 29);
  await openCloset();
  assert.equal(await chrome.eval(`!!document.querySelector('${CLOSET} .wardrobe-shop-entry')`), false);
  for (const slot of SLOTS) {
    await selectWardrobeSlot(chrome, tap, slot);
    const choices = await chrome.eval(`[...document.querySelectorAll('${CLOSET} [data-wardrobe-item]')]
      .map(button => button.dataset.wardrobeItem)`);
    for (const [, id, itemSlot, label] of ITEMS.filter(item => item[2] === slot)) {
      assert.equal(choices.includes(id), owned.includes(id), `${age}세 ${itemSlot} ${label} 보유 여부와 옷장 선택지`);
    }
  }
  await closeCloset();
  if (age === 29) {
    assert.deepEqual(owned, []);
    return original;
  }

  const checkCatalog = async () => {
    const rows = await chrome.eval(`[...document.querySelectorAll('${SHOP} .wardrobe-shop-item')].map(row => [
      Number(row.dataset.openAge),
      row.dataset.item,
      row.dataset.slot,
      row.querySelector('.wardrobe-shop-item-name').textContent,
      row.querySelector('.wardrobe-shop-item-price').textContent,
      row.querySelector('.wardrobe-shop-owned')?.textContent.trim() ?? null,
      row.dataset.owned,
      row.tagName,
    ])`);
    assert.deepEqual(rows, ITEMS.filter(([start]) => start <= age).map(([a, id, slot, label, price]) =>
      [a, id, slot, label, won(price), owned.includes(id) ? '보유' : null, String(owned.includes(id)), 'BUTTON']));
  };
  await openShop();
  await focus(`${SHOP} [aria-label="상점 닫기"]`);
  await checkCatalog();
  if (age === 35) await shot('35-shop');
  const selectItem = async (id, label) => {
    await scrollTo(shopItem(id));
    await tap(label, `${SHOP} .wardrobe-shop-catalog`);
    await focus(CONFIRM_TITLE);
    assert.equal(await chrome.eval(`document.querySelector('${CONFIRM_TITLE}').textContent`), '구매할까요?');
  };
  if (age === 35) {
    const id = 'sage-sweatshirt';
    for (const cancel of [
      () => tap('취소', '.wardrobe-shop-actions'),
      () => tap('구매 확인 닫기', `${SHOP} .wardrobe-shop-confirm-header`),
      escape,
      () => chrome.eval('history.back()'),
    ]) {
      await selectItem(id, '세이지 맨투맨');
      await cancel();
      await focus(shopItem(id));
      const afterCancel = await progress();
      assert.deepEqual(afterCancel.ownedWardrobe, before.ownedWardrobe);
      assert.deepEqual(afterCancel.wardrobeCharges, before.wardrobeCharges);
      assert.equal(afterCancel.living.cash, before.living.cash);
    }
    await chrome.eval('history.back()');
    await focus(SHOP_ENTRY);
    await openShop();
  }
  let cash = before.living.cash;
  for (const id of BUY_AT[age]) {
    const [, , , label, price] = ITEMS.find(item => item[1] === id);
    await selectItem(id, label);
    const summary = await chrome.eval(`[...document.querySelectorAll('.wardrobe-shop-confirm dl > div')]
      .map(row => [row.querySelector('dt').textContent, row.querySelector('dd').textContent])`);
    assert.deepEqual(summary, [['정가', won(price)], ['구매 후 현금', won(cash - price)]]);
    assert.equal((await progress()).living.cash, cash);
    await checkLayout(chrome, `${age}세 ${label} 구매 확인`, {
      root: SHOP, targets: ['.wardrobe-shop-confirm'], touch: ['.wardrobe-shop-confirm-header .ui-icon-button', '.wardrobe-shop-actions button'],
    });
    if (age === 67 && id === 'yellow-check-scarf') await shot('67-purchase-confirm');
    await tap('구매', '.wardrobe-shop-actions');
    await poll(() => chrome.eval(`document.querySelector('${CONFIRM_TITLE}')?.textContent === '구매 완료'`), '구매 완료');
    cash -= price;
    owned.push(id);
    const after = await progress();
    assert.equal(after.living.cash, cash);
    assert.deepEqual(after.ownedWardrobe, owned);
    assert.deepEqual(after.wardrobe, before.wardrobe, '구매 뒤 옷장에서 차림을 직접 선택');
    assert.deepEqual(after.wardrobeCharges.filter(entry => entry.id === id), [{ id, amount: -price }]);
    if (age === 45) await tap('구매 완료 닫기', `${SHOP} .wardrobe-shop-confirm-header`);
    else if (age === 55) await chrome.eval('history.back()');
    else await tap('계속 둘러보기', '.wardrobe-shop-actions');
    await focus(shopItem(id));
    await checkCatalog();
  }
  assert.deepEqual((await progress()).holdings, before.holdings);
  if (age === 67) await shot('67-shop-owned');
  await closeShop();
  await focus(SHOP_ENTRY);

  await openCloset();
  const equipped = { ...original };
  for (const id of owned) {
    const [, , slot, label] = ITEMS.find(item => item[1] === id);
    await selectWardrobeSlot(chrome, tap, slot);
    await scrollTo(closetItem(id));
    await tap(label, `${CLOSET} .character-wardrobe-items`);
    await poll(async () => (await progress()).wardrobe?.[slot] === id, `${age}세 ${label} 착용 즉시 저장`);
    equipped[slot] = id;
  }
  await closeCloset();
  await tap('자산', '.chapter-more-tabs');
  const expenses = '.nb-budget-totals button[id$="-expense-tab"]';
  await scrollTo(expenses);
  await tap('이번 달 지출', '.nb-budget-totals');
  const shownDebits = await chrome.eval(`[...document.querySelectorAll('.nb-budget-details:not([hidden]) .nb-led')].map(row =>
    [...row.querySelectorAll('.kv:first-child span')].map(span => span.textContent))`);
  for (const [, id, , label, price] of ITEMS.filter(item => BUY_AT[age].includes(item[1]))) {
    assert.deepEqual(shownDebits.filter(row => row[0] === label), [[label, won(-price)]], id);
  }
  await tap('내 정보', '.chapter-more-tabs');
  return equipped;
}
