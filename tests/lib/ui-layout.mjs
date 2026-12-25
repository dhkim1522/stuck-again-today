import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

function inspectIcon(selector, source) {
  const svg = document.querySelector(selector);
  const path = svg?.querySelector('path');
  if (!path) return null;
  const asset = new DOMParser().parseFromString(source, 'image/svg+xml').querySelector('path');
  const style = getComputedStyle(path);
  const { width, height } = svg.getBoundingClientRect();
  return {
    matchesAsset: asset.getAttributeNames().every(name => path.getAttribute(name) === asset.getAttribute(name)),
    viewBox: svg.getAttribute('viewBox'),
    size: [Number(svg.getAttribute('width')), Number(svg.getAttribute('height'))],
    hidden: svg.getAttribute('aria-hidden'),
    on: svg.getAttribute('data-on'),
    bounds: [width, height],
    color: style.color,
    paint: [style.fill, style.stroke],
    currentPaint: ['fill', 'stroke'].map(name => asset.getAttribute(name) === 'currentColor' ? style.color : 'none'),
  };
}

export async function checkIcon(page, selector, asset, { size, on, color } = {}) {
  const source = await readFile(new URL(`../../src/assets/ui-icons/${asset}.svg`, import.meta.url), 'utf8');
  const icon = await page.eval(`(${inspectIcon})(${JSON.stringify(selector)}, ${JSON.stringify(source)})`);
  assert.ok(icon?.matchesAsset && icon.bounds.every(value => value > 0), `${selector}: 표시한 SVG가 ${asset}.svg와 일치`);
  assert.equal(icon.viewBox, '0 0 24 24');
  assert.equal(icon.hidden, 'true');
  assert.equal(icon.on, String(on));
  assert.deepEqual(icon.size, [size, size]);
  assert.deepEqual(icon.paint, icon.currentPaint, `${asset}.svg: 현재 글자색을 적용`);
  if (color) assert.equal(icon.color, color);
  return icon;
}

function inspectLayout({ root, targets, touch, scroll, actionHeight: windowActionHeight }) {
  const issues = [];
  const tolerance = 1;
  const viewport = window.visualViewport;
  const screen = {
    left: viewport?.offsetLeft ?? 0,
    top: viewport?.offsetTop ?? 0,
    right: (viewport?.offsetLeft ?? 0) + (viewport?.width ?? document.documentElement.clientWidth),
    bottom: (viewport?.offsetTop ?? 0) + (viewport?.height ?? document.documentElement.clientHeight),
  };
  const bounds = el => el.getBoundingClientRect();
  const visible = el => {
    if (el.closest('[hidden], [inert]') || getComputedStyle(el).visibility !== 'visible') return false;
    const { width, height } = bounds(el);
    return width > 0 && height > 0;
  };
  const select = (container, selector) => {
    const found = [...container.querySelectorAll(selector)].filter(visible);
    if (!found.length) issues.push(`${selector}: 표시된 요소 없음`);
    return found;
  };
  const outsideX = (rect, box) => rect.left < box.left - tolerance || rect.right > box.right + tolerance;
  const outsideY = (rect, box) => rect.top < box.top - tolerance || rect.bottom > box.bottom + tolerance;
  const coords = (rect, axis) => (axis === 'x' ? [rect.left, rect.right] : [rect.top, rect.bottom]).map(Math.round).join('…');
  const reportHorizontal = (label, rect, box) => {
    if (outsideX(rect, box)) issues.push(`${label}: 가로 영역 ${coords(rect, 'x')}px, 허용 ${coords(box, 'x')}px`);
  };
  const reportScroll = (label, el) => {
    if (el.clientWidth && el.scrollWidth > el.clientWidth + tolerance) {
      issues.push(`${label}: 가로 내용 ${el.scrollWidth}px, 사용 가능 ${el.clientWidth}px`);
    }
  };

  const clippedByAncestor = (el, rect, label) => {
    for (let ancestor = el.parentElement; ancestor; ancestor = ancestor.parentElement) {
      const { overflowX, overflowY } = getComputedStyle(ancestor);
      if (overflowX === 'visible' && overflowY === 'visible') continue;
      if (!ancestor.offsetWidth || !ancestor.offsetHeight) continue;
      const border = bounds(ancestor);
      const scaleX = border.width / ancestor.offsetWidth;
      const scaleY = border.height / ancestor.offsetHeight;
      const left = border.left + ancestor.clientLeft * scaleX;
      const top = border.top + ancestor.clientTop * scaleY;
      const clip = {
        left, top,
        right: left + ancestor.clientWidth * scaleX,
        bottom: top + ancestor.clientHeight * scaleY,
      };
      const axes = [
        overflowX !== 'visible' && outsideX(rect, clip) && '가로',
        overflowY !== 'visible' && outsideY(rect, clip) && '세로',
      ].filter(Boolean);
      if (axes.length) {
        issues.push(`${label}: ${ancestor.id || ancestor.className || ancestor.tagName}에서 ${axes.join('·')} 잘림`);
        break;
      }
    }
  };

  const windowAction = ':is([role="dialog"], .modal, .sheet) :is(.btn, .act)';
  reportScroll('문서', document.documentElement);
  const [container] = select(document, root);
  if (!container) return issues;
  const containerBox = bounds(container);
  const touchArea = {
    left: Math.max(containerBox.left, screen.left),
    right: Math.min(containerBox.right, screen.right),
    top: Math.max(containerBox.top, screen.top),
    bottom: Math.min(containerBox.bottom, screen.bottom),
  };
  reportHorizontal(root, containerBox, screen);
  reportScroll(root, container);

  for (const selector of targets) {
    for (const el of select(container, selector)) reportHorizontal(selector, bounds(el), containerBox);
  }
  for (const selector of scroll) {
    for (const el of select(container, selector)) {
      reportHorizontal(selector, bounds(el), containerBox);
      reportScroll(selector, el);
    }
  }
  for (const selector of touch) {
    for (const el of select(container, selector)) {
      const rect = bounds(el);
      const label = `${selector} (${el.getAttribute('aria-label') || el.textContent.trim() || el.name || el.id})`;
      reportHorizontal(label, rect, touchArea);
      if (outsideY(rect, touchArea)) {
        issues.push(`${label}: 세로 영역 ${coords(rect, 'y')}px, 화면 ${coords(touchArea, 'y')}px`);
        continue;
      }
      clippedByAncestor(el, rect, label);
      // 창 안의 행동 버튼(.btn·.act)은 공통 높이 52를 화면별로 덮어쓰지 않는다. 배율을 뺀 디자인 높이로 잰다.
      if (windowActionHeight && el.matches(windowAction) && el.offsetHeight < windowActionHeight - 0.5) {
        issues.push(`${label}: 창 주 버튼 디자인 높이 ${el.offsetHeight}px, 기준 ${windowActionHeight}px`);
      }
      const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      if (!el.contains(hit)) issues.push(`${label}: 중앙을 ${hit?.tagName ?? '화면 밖'} ${hit?.getAttribute('class') ?? ''}에서 받음`);
    }
  }
  return issues;
}

// 논리 검사와 별개로 실제 렌더링 좌표에서 화면 경계를 검사한다.
// actionHeight: 0은 시각 비교의 기준 빌드처럼 이 기준이 생기기 전 화면을 재생할 때만 쓴다.
export async function checkLayout(page, label, { root, targets = [], touch = [], scroll = [], actionHeight = 52 }) {
  const options = JSON.stringify({ root, targets, touch, scroll, actionHeight });
  const issues = await page.eval(`(${inspectLayout})(${options})`);
  assert.ok(!issues.length, `${label}\n${issues.map(issue => `- ${issue}`).join('\n')}`);
}

// 창의 주 버튼은 공통 높이(--ui-action-size) 52, 장면 위 버튼은 --ui-scene-action-size 56이다.
// 320처럼 화면을 줄여 보여 주는 폭에서도 배율을 뺀 디자인 높이(offsetHeight)로 잰다.
export const actionHeight = { window: 52, scene: 56 };
const actionStyleKeys = ['height', 'paddingTop', 'paddingBottom', 'paddingInline', 'backgroundColor', 'color',
  'borderTop', 'borderBottom', 'boxShadow', 'outlineStyle', 'outlineWidth', 'outlineColor', 'outlineOffset'];

function readActions({ selector, keys }) {
  const visible = el => !el.closest('[hidden], [inert]') && getComputedStyle(el).visibility === 'visible' &&
    el.getBoundingClientRect().height > 0;
  // 버튼 색과 그림자는 120ms 전환이 있어, 진행 중인 전환을 끝낸 값을 읽는다.
  const read = el => {
    el.getAnimations().forEach(animation => animation.finish());
    return Object.fromEntries(keys.map(key => [key, getComputedStyle(el)[key]]));
  };
  return [...document.querySelectorAll(selector)].filter(visible).map((el, index) => {
    el.dataset.measureAction = String(index);
    const disabled = el.disabled;
    const base = read(el);
    // 초점이 있는 버튼을 잠시라도 끄면 초점을 잃으므로 그 버튼의 반대 상태는 재지 않는다.
    let toggled = null;
    if (el !== document.activeElement) {
      el.disabled = !disabled;
      toggled = read(el);
      el.disabled = disabled;
      el.getAnimations().forEach(animation => animation.finish());
    }
    return {
      index,
      label: el.getAttribute('aria-label') || el.textContent.trim().replace(/\s+/g, ' ').slice(0, 24),
      designHeight: el.offsetHeight,
      screenHeight: Math.round(el.getBoundingClientRect().height * 10) / 10,
      disabled,
      [disabled ? 'disabledStyle' : 'defaultStyle']: base,
      [disabled ? 'defaultStyle' : 'disabledStyle']: toggled,
    };
  });
}

async function forcedFocusStyles(page, count, keys) {
  if (!count) return [];
  await page.send('DOM.enable');
  await page.send('CSS.enable');
  const { root } = await page.send('DOM.getDocument', { depth: -1 });
  const styles = [];
  for (let index = 0; index < count; index++) {
    const { nodeId } = await page.send('DOM.querySelector', { nodeId: root.nodeId, selector: `[data-measure-action="${index}"]` });
    await page.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['focus', 'focus-visible'] });
    styles.push(await page.eval(`(() => { const el = document.querySelector('[data-measure-action="${index}"]');
      el.getAnimations().forEach(animation => animation.finish());
      return Object.fromEntries(${JSON.stringify(keys)}.map(key => [key, getComputedStyle(el)[key]])); })()`));
    await page.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] });
  }
  return styles;
}

// 주 버튼의 디자인 높이를 재고 기본·비활성·초점 상태의 적용 스타일을 돌려준다.
// 결과는 `[주 버튼]` 줄로 남겨 경로별 대조표를 만들 수 있게 한다.
export async function checkActionHeights(page, label, selector, { min = actionHeight.window } = {}) {
  const actions = await page.eval(`(${readActions})(${JSON.stringify({ selector, keys: actionStyleKeys })})`);
  assert.ok(actions.length, `${label}: ${selector} 표시된 버튼 없음`);
  const focus = await forcedFocusStyles(page, actions.length, actionStyleKeys);
  await page.eval(`document.querySelectorAll('[data-measure-action]').forEach(el => el.removeAttribute('data-measure-action'))`);
  actions.forEach((action, index) => { action.focusStyle = focus[index]; });
  const viewport = await page.eval('`${innerWidth}x${innerHeight}`');
  console.log(`[주 버튼] ${JSON.stringify({ label, viewport, selector, actions })}`);
  const short = actions.filter(action => action.designHeight < min - 0.5);
  assert.ok(!short.length, `${label}: 주 버튼 디자인 높이 ${min} 미만 ${short.map(a => `${a.label} ${a.designHeight}`).join(', ')}`);
  return actions;
}
