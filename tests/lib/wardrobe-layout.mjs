import assert from 'node:assert/strict';

function measureWardrobe(selector) {
  const wardrobe = document.querySelector(selector);
  const element = name => wardrobe.querySelector(`.character-wardrobe-${name}`);
  const bounds = node => {
    const { left, top, right, bottom, width, height } = node.getBoundingClientRect();
    return { left, top, right, bottom, width, height };
  };
  const list = element('items');
  return {
    fixed: {
      preview: bounds(element('preview')),
      tabs: bounds(wardrobe.querySelector('[role="tablist"]')),
      action: bounds(element('action')),
    },
    viewport: bounds(list),
    screen: { width: innerWidth, height: innerHeight },
    scroll: { top: list.scrollTop, left: list.scrollLeft, maximum: list.scrollHeight - list.clientHeight,
      horizontal: list.scrollWidth - list.clientWidth },
    cards: [...list.querySelectorAll('[data-wardrobe-item]')].map(card => ({
      ...bounds(card), id: card.dataset.wardrobeItem, selected: card.ariaPressed === 'true',
    })),
  };
}

export function wardrobeLayout(page, selector) {
  return page.eval(`(${measureWardrobe})(${JSON.stringify(selector)})`);
}

export function checkInitialWardrobeGrid(layout, count) {
  const { cards, fixed, viewport, screen, scroll } = layout;
  assert.equal(cards.length, count);
  assert.ok(scroll.horizontal <= 1 && Math.abs(scroll.top) <= 1, `목록 시작 위치 ${JSON.stringify(scroll)}`);
  const [left, right] = cards;
  assert.ok(right.left >= left.right && left.left >= viewport.left && right.right <= viewport.right + 1,
    '두 열이 목록 화면 안에 표시');
  for (const [index, card] of cards.entries()) {
    const column = index % 2 === 0 ? left : right;
    assert.equal(card.left, column.left, `${card.id} 열 정렬`);
    assert.ok(card.width >= 43.99 && card.height >= 43.99, `${card.id} 실제 터치 크기`);
    if (index % 2) assert.equal(card.top, cards[index - 1].top, `${card.id} 행 정렬`);
    else if (index > 0) assert.ok(card.top >= cards[index - 2].bottom, `${card.id} 세로 행 분리`);
  }
  assert.ok(cards.slice(0, 4).every(card => card.top >= viewport.top - 1 && card.bottom <= viewport.bottom + 1),
    '첫 두 행에서 카드 네 장을 비교');
  if (cards.length > 4) assert.ok(cards[4].top >= viewport.bottom - 1 && scroll.maximum > 0,
    '세 번째 행부터 목록만 세로 스크롤');
  assert.ok(fixed.preview.height > 0 && fixed.preview.width > 0 && fixed.preview.bottom <= fixed.tabs.top + 1 &&
    fixed.tabs.bottom <= viewport.top + 1 && viewport.bottom <= fixed.action.top + 1 && fixed.action.bottom <= screen.height + 1,
  '전신, 탭, 목록, 하단 버튼 순서와 화면 경계');
  assert.ok(Object.values(fixed).every(rect => rect.left >= -1 && rect.right <= screen.width + 1), '가로 잘림 없음');
}
