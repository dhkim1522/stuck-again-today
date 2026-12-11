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

function inspectLayout({ root, targets, touch, scroll }) {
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
      const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      if (!el.contains(hit)) issues.push(`${label}: 중앙을 ${hit?.tagName ?? '화면 밖'} ${hit?.getAttribute('class') ?? ''}에서 받음`);
    }
  }
  return issues;
}

// 논리 검사와 별개로 실제 렌더링 좌표에서 화면 경계를 검사한다.
export async function checkLayout(page, label, { root, targets = [], touch = [], scroll = [] }) {
  const options = JSON.stringify({ root, targets, touch, scroll });
  const issues = await page.eval(`(${inspectLayout})(${options})`);
  assert.ok(!issues.length, `${label}\n${issues.map(issue => `- ${issue}`).join('\n')}`);
}
