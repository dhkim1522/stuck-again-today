// 처음 시작(오프닝 컷 → 처음 아침 → 첫날 따라 하기)과 배속 단추, 세상이 새로 열린 알림 (2026-11-17 사용자 결정).
// 화면 확인 주소가 아니라 진짜 처음 들어온 사람처럼 이름을 넣고 시작해, 진짜 마우스 누름(CDP)으로 단계마다 빛나는 곳을 눌러 본다.
//
//   export PATH="/c/Program Files/nodejs:$PATH"; npm run build   # 먼저 빌드 (테스트 탭이 있는 판)
//   node tests/onboard-check.mjs
//
// 결과: 콘솔에 통과/실패 한 줄씩, tests/out/onboard/*.png, tests/out/onboard/index.html. 실패가 있으면 종료 코드 1.

import { join } from 'node:path';
import { gallery, launch, sleep, startPreview } from './lib/chrome.mjs';

const OUT = join(import.meta.dirname, 'out', 'onboard');
const srv = process.env.ONBOARD_BASE ? { base: process.env.ONBOARD_BASE, stop() {} } : await startPreview(4180);
const c = await launch();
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
const tap = async (x, y, wait = 600) => {
  for (const type of ['mousePressed', 'mouseReleased']) await c.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  await sleep(wait);
};
/** 고른 요소(보이는 것 중 n째)의 가운데를 누른다 */
const tapEl = async (sel, n = 0, wait = 600) => {
  const r = await c.eval(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(x=>x.offsetParent!==null)[${n}];if(!e)return null;const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`);
  if (!r) throw new Error(`없음: ${sel}`);
  await tap(r[0], r[1], wait);
};
/** 지금 떠 있는 따라 하기 말풍선의 글 (없으면 '') */
const bubble = () => c.eval(`(()=>{const b=document.querySelector('.bubble.on .btxt');return b?b.textContent:''})()`);
/** 말풍선이 그 글을 품을 때까지 기다린다. 그사이 사건 창·생활 카드가 뜨면 닫는다 */
const waitBubble = async (part, ms = 12000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if ((await bubble()).includes(part)) return true;
    await closePopups();
    await sleep(300);
  }
  return false;
};
/** 따라 하기와 상관없이 뜨는 것들(속보·사건 창, 생활 카드, 알림 받을까요)을 닫는다 */
const closePopups = () =>
  c.eval(`(()=>{
    const pick=(sel,txt)=>[...document.querySelectorAll(sel)].filter(e=>e.offsetParent!==null&&(!txt||txt.includes(e.textContent.trim())))[0];
    const b=pick('.event-layer:not(:has(.settle-modal)) button',['지켜볼래요','닫기','확인'])||pick('.notify-ask button, .card-modal button',['안 받을래요','나중에','확인']);
    if(b){b.click();return true}
    const fx=document.querySelector('.breaking, .bk-layer');if(fx){fx.click();return true}
    return false})()`);
const save = () => c.eval(`JSON.parse(localStorage.getItem('stuck-again-today'))`);

try {
  // ── 처음 시작 → 오프닝 컷 ──
  await c.goto(`${srv.base}`);
  await c.eval(`localStorage.clear()`);
  await c.goto(`${srv.base}`);
  await tapEl('.lobby-start', 0, 300);
  await c.eval(`(()=>{const e=document.querySelector('input.name');const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(e,'동현');e.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await sleep(300);
  await tapEl('button.go', 0, 1500);
  check(await c.eval(`!!document.querySelector('.opening') && document.querySelectorAll('.opening .pips i').length === 5`), '시작하기를 누르면 오프닝 컷(점 다섯)');
  await sleep(1500);
  const cap1 = await c.eval(`document.querySelector('.opening .cap').textContent`);
  check(cap1.includes('동현, 입사 1년 차.'), '첫 컷 글에 이름', cap1);
  check((await save())?.guide?.firstDay?.done?.length === 0, '시작하자마자 저장(따라 하기 켬)');
  await snap('cut1', '오프닝 1컷', cap1);
  // 첫 컷은 키보드로, 나머지는 장면을 눌러 넘긴다.
  await c.eval(`document.querySelector('.opening .cut-next').focus()`);
  const secondCut = () => c.eval(`document.querySelector('.opening .pips i:nth-child(2)').classList.contains('now')`);
  // 글이 아직 나오고 있으면 첫 Enter로 전체 글을 표시한다.
  for (let press = 0; press < 2 && !(await secondCut()); press++) {
    for (const type of ['keyDown', 'keyUp']) {
      await c.send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: type === 'keyDown' ? '\r' : undefined });
    }
    await sleep(1200);
  }
  check(await secondCut(), '계속 버튼에서 Enter로 2컷으로 넘어감');
  for (let i = 2; i < 5; i++) {
    await tap(250, 450, 300);
    await tap(250, 450, 1200);
    const n = await c.eval(`[...document.querySelectorAll('.opening .pips i')].findIndex(x=>x.classList.contains('now'))`);
    check(n === i, `${i + 1}컷으로 넘어감`, String(n));
  }
  await tap(250, 450, 300);
  await snap('cut5', '오프닝 5컷 (제목)');
  await tap(250, 450, 1200);
  check(!(await c.eval(`!!document.querySelector('.opening')`)), '마지막 컷 뒤 처음 아침으로');

  // ── 첫날 따라 하기 ──
  check(await waitBubble('오전 8시로 넘어가요.'), '처음 아침 연출이 끝나면 출근하기 단계');
  check(await c.eval(`document.querySelector('.bubble.on .btag')?.textContent === '도움말'`), '따라 하기 말풍선에 도움말 표시');
  check(await c.eval(`!!document.querySelector('.hud .speed') && !document.querySelector('.guide')`), '배속 단추가 보이고, 따라 하기 동안 처음 안내 한 줄은 기다림');
  await snap('work', '1 출근하기');
  await tapEl('.sleep.work', 0, 4500);
  check(await waitBubble('화면 아래 총 자산을 누르면 주식이 열려요.'), '출근하면 총 자산에서 주식 열기 단계');
  await snap('phone', '2 총 자산에서 주식 열기');
  await tapEl('.sheet .peek-row', 0, 900);
  check(await waitBubble('발견에'), '주식을 열면 발견 단계');
  await tapEl('.sheet .tabs button', 1, 900);
  check(await waitBubble('끌리는 종목'), '발견을 열면 종목 고르기 단계');
  await snap('pick', '3 종목 고르기');
  await tapEl('.sheet button.stock-row', 0, 900);
  check(await waitBubble('매수를 눌러요'), '종목 화면이면 매수 단계');
  // 뒤로 가면 종목 고르기로 돌아간다
  await tapEl('.sheet .bar .ic', 0, 900);
  check(await waitBubble('끌리는 종목'), '종목 화면에서 뒤로 가면 다시 종목 고르기');
  await tapEl('.sheet button.stock-row', 0, 900);
  await waitBubble('매수를 눌러요');
  await tapEl('.sheet .act.buy', 0, 900);
  check(await waitBubble('매수할 수량'), '주문 화면이면 수량 단계');
  await snap('qty', '4 수량');
  check(await c.eval(`!document.querySelector('.sheet .over .pay')`), '따라 하기 동안 주문 화면에 신용 고르기 없음');
  await c.eval(`[...document.querySelectorAll('.sheet .over .pct button')][0].click()`);
  await sleep(700);
  check(await waitBubble('바로 체결'), '수량을 고르면 체결 단계');
  await tapEl('.sheet .over .acts .act.buy', 0, 900);
  check((await bubble()) === '', '체결 화면에는 따라 하기 없음');
  check((await save())?.account?.everBought === true, '샀다');
  await tapEl('.sheet button.act.ok', 0, 900);
  check(await waitBubble('기다리면 돼요'), '체결 화면을 닫으면 기다리기 단계');
  await snap('wait', '5 기다리기');
  await tapEl('.bubble .bnext', 0, 900);
  check(await waitBubble('결산해 줘요'), '다음을 누르면 시계 단계');
  await tapEl('.bubble .bnext', 0, 900);
  // 폰이 열려 있으면 배속 단추가 안 보이니 말없이 기다리지 않고 폰 닫기를 안내한다
  check(await waitBubble('주식을 닫으면 배속'), '폰이 열려 있으면 폰 닫기 안내');
  await snap('close', '5 폰 닫기');
  await tapEl('.sheet.open button[aria-label="주식 닫기"]', 0, 900); // 강조된 닫기 버튼을 누른다
  check(await waitBubble('x1 → x2 → x4'), '폰을 닫으면 배속 단계');
  await snap('speed', '5 배속');
  await tapEl('.hud .speed-toggle', 0, 400);
  check((await save())?.clock?.speed === 2, '한 번 누르면 2배속으로 저장', String((await save())?.clock?.speed));
  await tapEl('.hud .speed-toggle', 0, 900);
  check((await save())?.clock?.speed === 4, '한 번 더 누르면 4배속으로 저장', String((await save())?.clock?.speed));
  check((await bubble()).includes('x1 → x2 → x4'), '배속을 눌러도 설명은 그대로');
  check(await c.eval(`document.querySelector('.hud .speed-toggle')?.textContent.trim() === 'x4'`), '현재 배속 4배가 버튼에 표시됨');
  await tapEl('.bubble .bnext', 0, 900);
  check((await bubble()) === '', '다음을 누르면 배속 단계 완료');

  // 테스트 탭으로 19:59 → 20:00 결산
  await tapEl('.hbtn[aria-label="설정"]', 0, 900);
  await c.clickExact('테스트 도구');
  await c.clickExact('19:59');
  await tapEl('.hbtn[aria-label="설정"]', 0, 900);
  check(await waitBubble('다 봤으면 ‘닫기’를 눌러요.', 40000), '산 뒤 첫 결산이면 결산 단계');
  await snap('settle', '6 결산');
  await c.clickExact('닫기');
  await sleep(800);
  check(await waitBubble('자고 싶을 때', 8000), '결산을 닫으면 잠자기 단계');
  // 결산 뒤 폰을 열면 잠자기 단추가 숨으니 폰 닫기 안내
  await tap(250, 830, 900);
  check(await waitBubble('잠자기 버튼이 보여요'), '결산 뒤 폰이 열려 있으면 폰 닫기 안내');
  await snap('closeSleep', '7 폰 닫기');
  await tapEl('.sheet.open button[aria-label="주식 닫기"]', 0, 900);
  check(await waitBubble('자고 싶을 때', 8000), '폰을 닫으면 다시 잠자기 단계');
  await snap('sleep', '7 잠자기');
  await tapEl('.sleep:not(.work)', 0, 1000);
  const fd = (await save())?.guide?.firstDay;
  check(fd?.end != null && fd.done.includes('settle'), '잠자기를 누르면 따라 하기 끝', JSON.stringify(fd));

  // ── 세상이 새로 열림 (예전 세상의 저장) ──
  // 열린 게임이 떠날 때 저장하지 않게, 저장하지 않는 처음 시작 확인 주소로 옮긴 뒤 저장을 예전 세상 것으로 바꾼다
  await c.goto(`${srv.base}#start`);
  await c.eval(`(()=>{const s=JSON.parse(localStorage.getItem('stuck-again-today'));delete s.world;s.account.cash=123456789;s.clock={game:{day:180,minute:600},real:Date.now(),speed:2};delete s.guide.firstDay;localStorage.setItem('stuck-again-today',JSON.stringify(s))})()`);
  // 한 번만 연다 (알림 한 줄은 처음 보일 때 본 것으로 남는다)
  await c.send('Page.navigate', { url: `${srv.base}` });
  await sleep(2500);
  await tapEl('.lobby-continue', 0, 900);
  const g = await c.eval(`document.querySelector('.guide')?.textContent ?? ''`);
  check(g.includes('세상이 새로 열렸다'), '예전 세상의 저장이면 새 세상 알림 한 줄', g);
  const s2 = await save();
  check(s2.world === '2026-01-02' && s2.account.cash !== 123456789 && s2.clock.game.day === 0 && s2.clock.speed === 2 && s2.name === '동현', '돈·날짜는 새로, 이름·배속은 그대로', JSON.stringify({ w: s2.world, day: s2.clock.game.day, speed: s2.clock.speed }));
  check(!(await c.eval(`!!document.querySelector('.bubble')`)), '새로 열린 사람에게 따라 하기는 없음');
  await snap('newworld', '세상이 새로 열림');
} catch (e) {
  bad++;
  console.log('실패  ' + (e?.stack ?? e));
  await snap('error', '멈춘 화면').catch(() => {});
} finally {
  gallery(items, join(OUT, 'index.html'), '처음 시작 확인');
  if (c.logs.some((l) => l.startsWith('EXCEPTION'))) console.log(c.logs.filter((l) => l.startsWith('EXCEPTION')).join('\n'));
  c.close();
  srv.stop();
}
console.log(bad ? `실패 ${bad}개` : '모두 통과');
process.exit(bad ? 1 : 0);
