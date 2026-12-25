// 속보가 처음부터 읽히는지, 기사 배치와 개미증권 연결을 진짜 마우스 누름(CDP)으로 확인한다.
//
//   export PATH="/c/Program Files/nodejs:$PATH"; npm run build   # 먼저 빌드
//   node tests/breaking-check.mjs
//
// 결과: 콘솔에 통과/실패 한 줄씩, tests/out/breaking/*.png, tests/out/breaking/index.html. 실패가 있으면 종료 코드 1.

import { join } from 'node:path';
import { gallery, launch, sleep, startPreview } from './lib/chrome.mjs';
import { checkActionHeights } from './lib/ui-layout.mjs';

const OUT = join(import.meta.dirname, 'out', 'breaking');
const srv = process.env.BREAKING_BASE ? { base: process.env.BREAKING_BASE, stop() {} } : await startPreview(4180);
const c = await launch({ port: 9341 });
const items = [];
let bad = 0;

const check = (ok, what, extra = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '통과' : '실패'}  ${what}${extra ? `  [${extra}]` : ''}`);
  return ok;
};
const snap = async (name, title, note = '') => {
  const file = join(OUT, `${name}.png`);
  await c.shot(file);
  items.push({ file, title, note });
};
const tap = async (x, y) => {
  for (const type of ['mousePressed', 'mouseReleased']) await c.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  await sleep(500);
};
const tapEl = async (sel) => {
  const r = await c.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`);
  if (!r) throw new Error(`없음: ${sel}`);
  await tap(r[0], r[1]);
};
/** 주소를 열고 그 화면이 뜰 때까지 기다린다. */
const open = async (hash, sel, ms = 8000) => {
  await c.send('Page.navigate', { url: 'about:blank' });
  await sleep(200);
  await c.send('Page.navigate', { url: `${srv.base}#${hash}` });
  for (let i = 0; i < ms / 50; i++) {
    if (await c.eval(`!!document.querySelector(${JSON.stringify(sel)})`)) return true;
    await sleep(50);
  }
  return false;
};
const has = (sel) => c.eval(`!!document.querySelector(${JSON.stringify(sel)})`);
const immediate = async (hash, label, expectedText) => {
  const shown = await open(hash, '.modal.nw', 16000);
  const first = await c.eval('window.firstArticle');
  check(shown && first?.readable && first?.canRead && first?.canClose && !first?.prelude && first.title.includes(expectedText),
    label, JSON.stringify(first));
};

try {
  await c.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    const observer = new MutationObserver(() => {
      const layer = document.querySelector('.event-layer.brk');
      const modal = layer?.querySelector('.modal.nw');
      if (!modal) return;
      const style = getComputedStyle(modal);
      const paragraph = modal.querySelector('.why .txt');
      const button = modal.querySelector('.news-actions button:not(.news-related)');
      const rect = button.getBoundingClientRect();
      const target = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
      window.firstArticle = {
        title: modal.querySelector('.hd')?.textContent ?? '',
        readable: style.visibility === 'visible' && style.opacity === '1' && style.animationName === 'none',
        canRead: !!paragraph?.textContent.trim() && paragraph.getBoundingClientRect().height > 0,
        canClose: !button.disabled && !button.closest('[inert]') && button.contains(target),
        prelude: !!layer.querySelector('.rib, .slate, .noise, .fx-skip'),
      };
      observer.disconnect();
    });
    observer.observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  ` });
  // 1. 시장 전체와 기업 기사 모두 처음부터 읽히고 버튼을 바로 쓸 수 있다.
  await immediate('1525-d6-art.tariff.announce-nobody', '시장 전체 큰 속보가 바로 열린다', '관세 25%');
  await snap('01-market', '시장 전체 큰 속보');
  const name = '검은황금에너지';
  await immediate('1410-art.earnings.rumor-own', '보유 종목 속보가 바로 열린다', name);
  await snap('02-owned', '보유 종목 속보');

  // 2. 기업 속보는 종목 상세로, 매수는 기존 주문 화면에서 한다.
  check((await c.text()).includes(name) && !(await has('.modal.nw .who')), '기사에서 기업 이름을 읽을 수 있고 시세 줄이 없다');
  await tapEl('.news-related');
  const stockName = await c.eval(`document.querySelector('.stock-detail .bar .nm .t11b')?.textContent`);
  check(!(await has('.event-layer.brk, .sheet.open .over')) && stockName === name, '관련 종목 보기 → 맞는 종목 상세', stockName ?? '없음');
  await tapEl('.stock-detail .act.buy');
  const ord = await c.eval(`document.querySelector('.sheet.open .over .bar .t11b')?.textContent`);
  check(ord === `${name} 매수`, '종목 상세에서 기존 매수 주문을 연다', ord ?? '없음');
  await snap('03-buy-order', '개미증권 매수', '기존 주문 화면');
  await tapEl('.pct button');
  await tapEl('.over .act.buy');
  await sleep(400);
  check(await has('.over.done'), '수량 10%로 매수 → 체결');

  // 3. 보유 여부와 장 마감은 기존 종목 상세에 표시한다.
  check(await open('1410-official-own-still', '.modal.nw'), '보유 종목 사건 창');
  check((await c.eval(`document.querySelector('.nw .band .own')?.textContent`)) === '보유 종목', '머리띠에 보유 딱지');
  await tapEl('.news-related');
  await tapEl('.stock-detail .act.sell');
  const ord2 = await c.eval(`document.querySelector('.sheet.open .over .bar .t11b')?.textContent ?? null`);
  check(!!ord2 && ord2.endsWith('매도'), '보유 종목 상세 → 매도 주문 화면', ord2 ?? '없음');

  check(await open('1410-official-nobody-still', '.modal.nw'), '미보유 종목 사건 창');
  await tapEl('.news-related');
  check(await has('.stock-detail .act.sell:disabled'), '미보유 종목의 매도 단추는 상세에서 꺼져 있다');
  await open('1410-official-own-still', '.modal.nw');
  await tapEl('.news-actions button:not(.news-related)');
  check(!(await has('.event-layer.brk, .sheet.open')), '닫기 → 속보 창만 닫힌다');

  // 4. 장이 닫힌 뒤에도 관련 종목을 연다.
  await open('2100-official-own-still', '.modal.nw');
  await tapEl('.news-related');
  const closed = await c.eval(`document.querySelector('.stock-detail .act:disabled')?.textContent`);
  check(closed?.includes('장 마감'), '장 마감에도 관련 종목 상세를 연다', closed ?? '없음');
  await snap('04-closed', '장 마감의 종목 상세');

  // 5. 업종·거시 속보는 기존 발견 목록으로 연결한다.
  await open('1410-d10-art.tourist-boom-quiet', '.modal.nw');
  await tapEl('.news-related');
  const activeSector = () => c.eval(`document.querySelector('.discover-list .sectors [aria-pressed="true"]')?.textContent`);
  const inSector = (name) => c.eval(`(() => {
    const rows = [...document.querySelectorAll('.discover-list .stock-row')];
    return rows.length > 1 && rows.every(row => row.querySelector('.nm .sub').textContent.startsWith(${JSON.stringify(name)}));
  })()`);
  check(await activeSector() === '항공·여행' && await inSector('항공·여행'), '업종 속보 → 해당 업종의 전체 종목');
  await tapEl('.discover-list .sectors button:nth-child(3)');
  check(await activeSector() === '엔터' && await inSector('엔터'), '같은 업종 줄에서 다른 관련 업종으로 이동한다');
  await snap('04-discover', '관련 업종 탐색');
  await open('1410-d6-art.tariff-quiet', '.modal.nw');
  await tapEl('.news-related');
  check(await activeSector() === '모든 업종' && !(await has('.stock-detail')), '거시 속보 → 발견의 모든 업종');

  // 6. 보통 소식도 개미증권 위에 바로 열린다.
  await immediate('1410-open-art.earnings.rumor-nobody', '보통 속보가 개미증권 위에 바로 열린다', name);
  check(await has('.sheet.open'), '개미증권은 속보 뒤에 그대로 열린 상태');
  await snap('05-open-broker', '개미증권이 열린 상태에서 바로 뜬 기사');

  // 7. 움직임 줄이기면 연출 없이 창만
  await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await immediate('1410-art.earnings.rumor-nobody', '움직임 줄이기에서도 기사가 바로 열린다', name);
  await c.send('Emulation.setEmulatedMedia', { features: [] });

  // 8. 결산의 오늘의 판단
  await open('2030-hold-calls-still', '.settle-modal');
  const calls = await c.eval(`[...document.querySelectorAll('.settle-modal .r.call')].map(r=>r.innerText.replace(/\\s+/g,' '))`);
  check(calls.length >= 1 && calls.length <= 3, '결산에 오늘의 판단 한 줄씩(많아야 셋)', calls.join(' | '));
  await snap('06-settle', '결산', '오늘의 판단');

  // 9. 모바일 창에서 원래 비율의 그림과 고정 버튼을 확인한다.
  for (const [width, height, largeText] of [[320, 480, false], [320, 568, false], [390, 844, false], [320, 405, true]]) {
    await c.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
    check(await open('1410-art.earnings.rumor-quiet-still-nobody', '.modal.nw'), `${width}×${height} 사건 창`);
    if (largeText) await c.eval(`document.documentElement.style.fontSize = '28px'`);
    await sleep(500);
    const fit = await c.eval(`(() => {
      const modal = document.querySelector('.modal.nw');
      const stage = document.querySelector('#stage').getBoundingClientRect();
      const r = modal.getBoundingClientRect();
      const article = modal.querySelector('.news-article');
      const frame = article.getBoundingClientRect();
      const cut = modal.querySelector('.cut').getBoundingClientRect();
      const image = modal.querySelector('.cut > img');
      const title = modal.querySelector('.why .hd');
      const lineHeight = parseFloat(getComputedStyle(title).lineHeight);
      const buttons = [...modal.querySelectorAll('.news-actions button')].map(b => b.getBoundingClientRect());
      const related = modal.querySelector('.news-related');
      const overflow = article.scrollHeight - article.clientHeight;
      article.scrollTop = article.scrollHeight;
      return {
        inside: r.top >= stage.top - 1 && r.bottom <= stage.bottom + 1,
        ratio: cut.width / cut.height,
        originalRatio: image?.naturalHeight ? image.naturalWidth / image.naturalHeight : 358 / 240,
        insetArtwork: cut.left > frame.left && cut.right < frame.right
          && Math.abs(cut.left - frame.left - (frame.right - cut.right)) < 1,
        titleIncludesCompany: title.textContent.includes('검은황금에너지'),
        titleFits: title.getBoundingClientRect().height <= lineHeight * 2 + 1,
        textFitsWidth: article.scrollWidth <= article.clientWidth + 1,
        artworkVisible: cut.top >= frame.top - 1 && cut.bottom <= frame.bottom + 1,
        overflow,
        scrolled: overflow === 0 || article.scrollTop > 0,
        headerClose: [...modal.querySelectorAll('.ui-header button')].map(b => b.getAttribute('aria-label')).join(','),
        actions: buttons.length,
        // 닫기는 왼쪽, 다음 행동(관련 종목 보기)은 오른쪽에 더 넓게 둔다.
        relatedOnRight: buttons.length === 2 && related === modal.querySelector('.news-actions button:last-child')
          && buttons[0].right < buttons[1].left && buttons[1].width > buttons[0].width,
        // 창의 주 버튼 높이 52를 배율을 뺀 디자인 높이로 잰다(320은 화면에 44로 보인다).
        heights: [...modal.querySelectorAll('.news-actions button')].map(b => b.offsetHeight),
        touch: buttons.every((b, i) => modal.querySelectorAll('.news-actions button')[i].offsetHeight >= 52 && b.bottom <= r.bottom && modal.querySelectorAll('.news-actions button')[i].getBoundingClientRect().top === b.top),
      };
    })()`);
    const expectedScroll = largeText ? fit.overflow > 0 : fit.overflow <= 1;
    check(fit.inside && Math.abs(fit.ratio - fit.originalRatio) < 0.01 && fit.insetArtwork && fit.titleIncludesCompany && fit.textFitsWidth
      && (largeText || (fit.titleFits && fit.artworkVisible)) && fit.headerClose === '속보 닫기' && fit.actions === 2 && fit.relatedOnRight && fit.touch && fit.scrolled && expectedScroll,
    '종목명을 담은 제목, 원래 비율의 그림과 좌우 여백, 하단 고정 버튼', JSON.stringify(fit));
    await c.eval(`document.querySelector('.news-article').scrollTop = 0`);
    await snap(`07-fit-${width}-${height}`, '수채화와 관련 종목 버튼');
    if (!largeText) await checkActionHeights(c, `${width}×${height} 속보`, '.modal.nw .news-actions button');
  }

  await c.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 480, deviceScaleFactor: 1, mobile: true });
  check(await open('1410-art.earnings.rumor-quiet-still-nobody', '.modal.nw'), '높이가 필요한 속보');
  await sleep(500);
  const expanded = await c.eval(`(() => {
    const stage = document.querySelector('#stage').getBoundingClientRect();
    const modal = document.querySelector('.modal.nw');
    const normal = modal.getBoundingClientRect();
    const body = modal.querySelector('.why .txt');
    const line = body.textContent;
    for (let repeat = 0; repeat < 8 && modal.getBoundingClientRect().top - stage.top > 5; repeat++) {
      body.textContent += ' ' + line;
    }
    const tall = modal.getBoundingClientRect();
    const buttons = [...modal.querySelectorAll('.news-actions button')].map(b => b.getBoundingClientRect());
    return {
      growsThroughMargin: normal.top - stage.top > 12 && tall.top - stage.top <= 5,
      inside: tall.top >= stage.top && tall.bottom <= stage.bottom,
      buttons: buttons.length === 2 && buttons.every((b, i) => modal.querySelectorAll('.news-actions button')[i].offsetHeight >= 52 && b.bottom <= tall.bottom),
    };
  })()`);
  check(expanded.growsThroughMargin && expanded.inside && expanded.buttons,
    '긴 속보만 위아래 여백까지 사용하고 버튼은 하단에 유지', JSON.stringify(expanded));
} catch (e) {
  bad++;
  console.log('실패  ', e.message);
} finally {
  gallery(items, join(OUT, 'index.html'), '속보와 개미증권');
  c.close();
  srv.stop();
}
process.exit(bad ? 1 : 0);
