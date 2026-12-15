// 배포한 테스트 판에서 "처음 해 보는 사람"처럼 한 판 (2026-11-17 검수): 이름 → 오프닝 컷 다섯 → 07:00 → 첫날 따라 하기를
// 빛나는 자리 가운데를 진짜로 눌러 가며(누를 곳을 코드로 고르지 않는다) → 배속 1·2·4 빠르기 재기 → 4배·60배로 흘리며 사건 창 모으기
// (폰 열림에서도 가로채는지, 딱지와 기사) → 관련 종목 → 상세 → 주문 → 신용 매수·갚기 → 20:00 결산(오늘의 판단) → 잠자기.
// 담보 부족·반대매매는 시험 꼬리표로 본다. 공개 판은 첫 흐름만(계정 만들지 않음).
//
//   export PATH="/c/Program Files/nodejs:$PATH"; node tests/live-check.mjs
//   (주소 바꾸기: TEST_BASE=… PUBLIC_BASE=…)
// 결과: 콘솔, tests/out/live/*.png와 index.html. 계정은 만들지 않는다.

import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { gallery, launch, sleep } from './lib/chrome.mjs';

const TEST = process.env.TEST_BASE ?? 'https://stuck-again-today-test.dhplay.workers.dev/';
const PUB = process.env.PUBLIC_BASE ?? 'https://stuck-again-today.dhplay.workers.dev/';
const OUT = join(import.meta.dirname, 'out', 'live');
rmSync(OUT, { recursive: true, force: true });
const items = [];
let bad = 0;
const notes = [];
const check = (ok, what, extra = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '통과' : '실패'}  ${what}${extra ? `  [${extra}]` : ''}`);
  return ok;
};
const note = (s) => {
  notes.push(s);
  console.log(`메모  ${s}`);
};

function kit(c, tag) {
  const k = {
    c,
    has: (sel) => c.eval(`!!document.querySelector(${JSON.stringify(sel)})`),
    vis: (sel) => c.eval(`[...document.querySelectorAll(${JSON.stringify(sel)})].some(e=>e.offsetParent!==null)`),
    txt: (sel) => c.eval(`[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>e.offsetParent!==null).map(e=>e.innerText).join(' / ')`),
    async snap(name, title, n = '') {
      const file = join(OUT, `${tag}-${name}.png`);
      await c.shot(file);
      items.push({ file, title: `${tag}: ${title}`, note: n });
      return file;
    },
    async tap(x, y, wait = 700) {
      for (const type of ['mousePressed', 'mouseReleased']) await c.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
      await sleep(wait);
    },
    async tapEl(sel, n = 0, wait = 700) {
      const r = await c.eval(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(x=>x.offsetParent!==null)[${n}];if(!e)return null;const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`);
      if (!r) throw new Error(`없음: ${sel}`);
      await k.tap(r[0], r[1], wait);
    },
    async until(expr, ms = 10_000, step = 250) {
      for (let t = 0; t < ms; t += step) {
        if (await c.eval(expr).catch(() => false)) return true;
        await sleep(step);
      }
      return false;
    },
    clock: () => c.eval(`(()=>{const e=document.querySelector('.hud .clock');return e?e.innerText.replace(/\\s+/g,' '):''})()`),
    bubble: () => c.eval(`(()=>{const b=document.querySelector('.bubble.on .btxt');return b?b.textContent:''})()`),
    /** 빛나는 테(가장 안쪽)의 화면 칸과, 말풍선 칸 */
    ring: () =>
      c.eval(`(()=>{const s=document.querySelector('svg.tut.on');if(!s)return null;const p=s.querySelector('path.r1');const sb=s.getBoundingClientRect();const k=sb.width/390;const b=p.getBBox();
        const bub=document.querySelector('.bubble.on .bcard')?.getBoundingClientRect();
        return {x:sb.x+b.x*k,y:sb.y+b.y*k,w:b.width*k,h:b.height*k,bub:bub?{x:bub.x,y:bub.y,w:bub.width,h:bub.height}:null}})()`),
    /** 떠 있는 사건 창 읽기 */
    modal: () =>
      c.eval(`(()=>{const m=document.querySelector('.event-layer.brk .modal.nw');if(!m)return null;const q=(s)=>m.querySelector(s)?.textContent?.trim()??'';
        const txt=m.querySelector('.why .txt');let lines=0;if(txt){const lh=parseFloat(getComputedStyle(txt).lineHeight)||1;lines=Math.round(txt.getBoundingClientRect().height/lh)}
        const hd=m.querySelector('.why .hd');let hl=0;if(hd){const lh=parseFloat(getComputedStyle(hd).lineHeight)||1;hl=Math.round(hd.getBoundingClientRect().height/lh)}
        return {stage:q('.band .stg'),verdict:q('.band .vd'),own:q('.band .own'),head:q('.why .hd'),headLines:hl,body:q('.why .txt'),bodyLines:lines,
          buttons:[...m.querySelectorAll('button')].map(b=>b.textContent.trim()+(b.disabled?'(꺼짐)':'')),cls:m.className,phoneOpen:!!document.querySelector('.sheet.open'),fx:document.querySelector('.event-layer.brk').className}})()`),
  };
  return k;
}

// ─────────────────────────── 테스트 판: 처음 해 보는 사람 ───────────────────────────
const c = await launch({ port: 9461 });
const T = kit(c, 'test');
const seen = []; // 사건 창 기록
let shotN = 0;
/** 사건 창·생활 카드·알림 묻기가 떠 있으면 기록하고 닫는다. 처음 몇 개는 찍는다. */
async function handlePopups(where) {
  let any = false;
  for (let i = 0; i < 6; i++) {
    if (await T.has('.event-layer.brk .fx-skip')) {
      // 연출 중: 한 장 찍고 건너뛴다
      if (shotN < 3) await T.snap(`fx-${shotN}`, `속보 연출 중 (${where})`);
      await c.eval(`document.querySelector('.fx-skip').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))`);
      await sleep(400);
    }
    const m = await T.modal();
    if (m) {
      any = true;
      seen.push({ where, clock: await T.clock(), ...m });
      if (shotN < 8) await T.snap(`ev-${shotN++}`, `사건 창 (${where})`, `${m.stage} ${m.verdict} ${m.own} · ${m.head} · 폰 ${m.phoneOpen ? '열림' : '닫힘'}`);
      const ok = await c.clickExact('닫기');
      if (!ok) await c.eval(`document.querySelector('.event-layer.brk .scrim')?.click()`);
      await sleep(700);
      continue;
    }
    const life = await c.eval(`(()=>{const b=document.querySelector('.modal[aria-label^="생활:"] button');if(b&&b.offsetParent){b.click();return true}return false})()`);
    if (life) {
      any = true;
      await sleep(600);
      continue;
    }
    const ask = await c.eval(`(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.offsetParent&&e.textContent.trim()==='안 받을래요');if(b){b.click();return true}return false})()`);
    if (ask) {
      any = true;
      await sleep(500);
      continue;
    }
    break;
  }
  return any;
}
/** 말풍선이 그 글을 품을 때까지 (사건 창 등은 닫으며) */
async function waitBubble(part, ms = 15000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if ((await T.bubble()).includes(part)) return true;
    await handlePopups('따라 하기 중');
    await sleep(300);
  }
  return false;
}
/** 지금 단계: 찍고, 빛나는 테가 진짜 그 요소 둘레인지, 말풍선이 그 요소를 가리지 않는지 보고, 테 가운데를 누른다 */
async function step(id, part, targetSel, { press = true, wait = 900 } = {}) {
  const ok = await waitBubble(part);
  check(ok, `따라 하기 '${id}' 말풍선`, ok ? '' : `지금 말풍선: "${await T.bubble()}"`);
  if (!ok) {
    await T.snap(`tut-${id}-miss`, `따라 하기 ${id}: 말풍선이 안 뜸`);
    return false;
  }
  await sleep(500);
  const r = await T.ring();
  const t = targetSel
    ? await c.eval(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(targetSel)})].filter(x=>x.offsetParent!==null)[0];if(!e)return null;const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height}})()`)
    : null;
  const text = await T.bubble();
  await T.snap(`tut-${id}`, `따라 하기 ${id}`, text);
  if (r && t) {
    const cx = t.x + t.w / 2;
    const cy = t.y + t.h / 2;
    const inside = cx >= r.x && cx <= r.x + r.w && cy >= r.y && cy <= r.y + r.h;
    check(inside, `'${id}' 빛나는 테가 그 요소 둘레`, `테 ${[r.x, r.y, r.w, r.h].map(Math.round)} / 요소 ${[t.x, t.y, t.w, t.h].map(Math.round)}`);
    if (r.bub) {
      const ov = !(r.bub.x + r.bub.w <= t.x || t.x + t.w <= r.bub.x || r.bub.y + r.bub.h <= t.y || t.y + t.h <= r.bub.y);
      check(!ov, `'${id}' 말풍선이 누를 곳을 가리지 않음`);
    }
  } else check(false, `'${id}' 테·요소 재기`, `테 ${!!r} 요소 ${!!t}`);
  if (press && r) await T.tap(r.x + r.w / 2, r.y + r.h / 2, wait);
  return true;
}

try {
  await c.send('Page.navigate', { url: TEST });
  check(await T.until(`!!document.querySelector('.lobby-start')`, 25000), '테스트 판 로비');
  await T.tapEl('.lobby-start');
  check(await T.until(`!!document.querySelector('input[aria-label="이름"]')`, 25000), '테스트 판: 처음 시작 화면(이름 칸)');
  await sleep(1200);
  await T.snap('00-start', '처음 시작 화면', await c.eval(`document.body.innerText.replace(/\\s+/g,' ').slice(0,200)`));
  note(`처음 시작 화면 글: ${await c.eval(`document.body.innerText.replace(/\\s+/g,' ').slice(0,200)`)}`);
  await c.eval(`(()=>{const e=document.querySelector('input[aria-label="이름"]');e.focus()})()`);
  await c.send('Input.insertText', { text: '검수' });
  await sleep(300);
  await T.tapEl('button.go', 0, 1500);
  check(await T.until(`document.querySelectorAll('.opening .pips i').length===5`, 5000), '시작하기 → 오프닝 컷(점 다섯)');
  // 컷마다 글이 다 뜬 뒤 찍고 넘긴다
  const caps = [];
  for (let i = 0; i < 5; i++) {
    await sleep(i === 4 ? 4200 : 3800);
    const cap = await c.eval(`document.querySelector('.opening .cap')?.innerText.replace(/\\n/g,' / ')??''`);
    caps.push(cap);
    await T.snap(`cut${i + 1}`, `오프닝 ${i + 1}컷`, cap);
    await T.tap(250, 450, 1000);
  }
  note(`오프닝 글: ${caps.join(' | ')}`);
  check(caps[0].includes('검수'), '첫 컷에 이름', caps[0]);
  check(await T.until(`!document.querySelector('.opening')`, 4000), '다섯째 컷 뒤 오프닝이 끝남');
  await sleep(2500);
  const clk0 = await T.clock();
  await T.snap('morning', '처음 아침', clk0);
  check(/07:0\d/.test(clk0), '07:00 아침', clk0);
  check(/1월\s*2일|1\/2|01\.02/.test(clk0), '게임 날짜가 2026년 1월 2일', clk0);
  const sv = await c.eval(`JSON.parse(localStorage.getItem('stuck-again-today'))`);
  check(sv?.world === '2026-01-02' && sv?.clock?.game?.day === 0, '저장: 세상 2026-01-02, 첫날', `${sv?.world} day ${sv?.clock?.game?.day}`);

  // ── 첫날 따라 하기: 빛나는 테 가운데를 누른다 ──
  await step('work', '오전 8시로 넘어가요.', '.sleep.work', { wait: 4500 });
  const clk1 = await T.clock();
  check(/08:0\d/.test(clk1), '출근하기 → 08:00', clk1);
  await step('phone', '화면 아래 총 자산을 누르면 주식이 열려요.', '.sheet .peek-row', { wait: 1200 });
  check(await T.has('.sheet.open'), '총 자산을 누르면 주식이 열림');
  await step('discover', '발견에', '.sheet .tabs button:nth-child(2)');
  await step('pick', '끌리는 종목', '.sheet button.stock-row');
  check(await T.vis('.sheet .act.buy'), '테 가운데를 누르면 종목 화면');
  const stockName = await c.eval(`document.querySelector('.sheet .bar .t11b, .sheet .bar')?.textContent?.trim()??''`);
  note(`첫 종목: ${stockName}`);
  await step('buy', '매수를 눌러요', '.sheet .act.buy');
  await step('qty', '매수할 수량', '.sheet .over .pct', { press: false });
  // 테 가운데는 25%·50% 사이일 수 있으니, 첫 사람이 고를 10%를 누른다(말풍선 권유)
  await T.tapEl('.sheet .over .pct button', 0, 900);
  await step('confirm', '바로 체결', '.sheet .over .acts .act.buy', { wait: 1200 });
  check(await T.has('.over.done'), '체결 화면');
  await T.snap('done', '첫 체결 화면', await T.txt('.over.done'));
  check((await T.bubble()) === '', '체결 화면에는 말풍선 없음');
  await T.tapEl('.sheet button.act.ok', 0, 900);
  await step('wait', '기다리면 돼요', '.sheet .hold', { press: false });
  await T.tapEl('.bubble .bnext', 0, 900);
  await step('clock', '결산해 줘요', '.hud .clock', { press: false });
  await T.tapEl('.bubble .bnext', 0, 900);
  const b2 = await T.bubble();
  await T.snap('after-clock', '시계 단계 뒤 (폰 열린 채)', b2 || '말풍선 없음');
  if (!b2) note('시계 단계 뒤 폰이 열린 채면 배속 단계는 기다림 — 처음 하는 사람이 폰을 닫을 이유를 따로 듣지 못함');
  await T.tap(250, 40, 900); // 폰 바깥(위쪽 장면)
  await step('speed', 'x1 → x2 → x4', '.hud .speed', { press: false });

  // ── 배속 1·2·4: 메인에서 바로, 빠르기 재기 ──
  const mins = (s) => {
    const m = s.match(/(\d\d):(\d\d)/);
    return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
  };
  const rate = {};
  for (const x of [1, 2, 4]) {
    if (x !== 1) await T.tapEl('.hud .speed-toggle', 0, 300);
    const pressed = await c.eval(`document.querySelector('.hud .speed-toggle')?.textContent.trim()`);
    check(pressed === `x${x}`, `배속 버튼에 현재 ${x}배 표시`, pressed);
    const a = mins(await T.clock());
    const t0 = Date.now();
    await sleep(30_000);
    await handlePopups(`${x}배 재는 중`);
    const b = mins(await T.clock());
    rate[x] = ((b - a) / ((Date.now() - t0) / 60000)).toFixed(2);
  }
  note(`배속 빠르기(진짜 1분에 게임 몇 분): 1배 ${rate[1]}, 2배 ${rate[2]}, 4배 ${rate[4]}`);
  check(Number(rate[2]) > Number(rate[1]) && Number(rate[4]) > Number(rate[2]), '배속이 빨라질수록 시계가 빨라짐', JSON.stringify(rate));
  const sv2 = await c.eval(`JSON.parse(localStorage.getItem('stuck-again-today'))`);
  check(sv2?.clock?.speed === 4, '4배 저장', String(sv2?.clock?.speed));
  await T.snap('speed4', '4배 고른 모양', await T.clock());

  // ── 4배·60배로 흘리며 사건 창 모으기 (폰을 연 채/닫은 채 번갈아) ──
  const price = () => c.eval(`(()=>{const e=document.querySelector('.foot, .sheet .peek, .bar-total');return document.querySelector('.sheet')?.innerText.replace(/\\s+/g,' ').slice(0,80)??''})()`);
  const p0 = await price();
  await T.tapEl('.hbtn[aria-label="설정"]', 0, 700);
  await c.clickExact('테스트 도구');
  await c.clickExact('x60');
  await T.tapEl('.hbtn[aria-label="설정"]', 0, 700);
  for (let round = 0; round < 8; round++) {
    const wantOpen = round % 2 === 1;
    const isOpen = await T.has('.sheet.open');
    if (wantOpen && !isOpen) await T.tap(250, 830, 900);
    if (!wantOpen && isOpen) await T.tap(250, 40, 900);
    const end = Date.now() + 20_000;
    while (Date.now() < end) {
      if (await T.has('.event-layer.brk')) await handlePopups(wantOpen ? '폰 연 채 60배' : '폰 닫은 채 60배');
      await sleep(400);
    }
  }
  const p1 = await price();
  note(`60배로 흘린 뒤 시계 ${await T.clock()}, 폰 머리 "${p0}" → "${p1}"`);
  check(p0 !== p1, '시간이 흐르며 값(총 자산·오늘)이 움직임');
  check(seen.length > 0, '흘리는 동안 사건 창이 가로챔', `${seen.length}개`);
  const openSeen = seen.filter((s) => s.phoneOpen);
  check(openSeen.length > 0 || seen.length === 0, '폰을 연 채로도 사건 창이 뜸', `${openSeen.length}개`);
  for (const s of seen) {
    console.log(`   사건 ${s.clock} | ${s.stage} ${s.verdict} ${s.own} | 제목 ${s.headLines}줄 "${s.head}" | 본문 ${s.bodyLines}줄 | ${s.buttons.join('/')} | 폰 ${s.phoneOpen ? '열림' : '닫힘'} | ${s.fx}`);
    if (s.bodyLines > 2) check(false, '본문 두 줄 이내', `${s.bodyLines}줄: ${s.body}`);
    if (!s.verdict && s.stage !== '소문') note(`호재/악재 표시 없음: ${s.stage} "${s.head}"`);
  }
  // 60배를 끄고 4배로
  await T.tapEl('.hbtn[aria-label="설정"]', 0, 700);
  await c.clickExact('테스트 도구');
  await c.clickExact('x1로 돌아가기');
  await T.tapEl('.hbtn[aria-label="설정"]', 0, 700);
  for (let i = 0; i < 2 && (await c.eval(`document.querySelector('.hud .speed-toggle')?.textContent.trim()`)) !== 'x4'; i++) {
    await T.tapEl('.hud .speed-toggle', 0, 300);
  }

  // ── 테스트 탭 +1시간을 거듭해 장중 종목 사건을 기다린다 ──
  let bought = false;
  for (let k = 0; k < 10 && !bought; k++) {
    if (await T.has('.sheet.open')) await T.tap(250, 40, 700);
    await T.tapEl('.hbtn[aria-label="설정"]', 0, 600);
    await c.clickExact('테스트 도구');
    await c.clickExact('+1시간');
    await T.tapEl('.hbtn[aria-label="설정"]', 0, 600);
    for (let w = 0; w < 12 && !bought; w++) {
      await sleep(500);
      if (await T.has('.event-layer.brk .fx-skip')) {
        await c.eval(`document.querySelector('.fx-skip').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))`);
        await sleep(400);
      }
      if (await T.has('.modal.nw[data-scope="company"] .news-related')) {
        const m = await T.modal();
        seen.push({ where: '관련 종목 보기', clock: await T.clock(), ...m });
        await T.snap('call-card', '기업 속보', `${m.stage} ${m.verdict} ${m.head} · ${m.buttons.join(' / ')}`);
        await T.tapEl('.news-related', 0, 900);
        if (!await T.has('.stock-detail .act.buy:not([disabled])')) {
          await c.eval(`document.querySelector('[aria-label="주식 닫기"]')?.click()`);
          continue;
        }
        const name = await c.eval(`document.querySelector('.stock-detail .bar .nm .t11b')?.textContent`);
        await T.tapEl('.stock-detail .act.buy', 0, 600);
        const ord = await c.eval(`document.querySelector('.sheet.open .over .bar .t11b')?.textContent ?? null`);
        check(ord === `${name} 매수`, '관련 종목 상세 → 그 종목 매수 주문 화면', ord ?? '없음');
        await T.snap('call-order', '기존 매수 주문 화면', ord ?? '');
        if (ord) {
          // 여기서 신용으로 산다
          const hasCredit = await c.clickExact('신용');
          check(hasCredit, '매수 주문에 현금/신용 고르기');
          await sleep(400);
          await T.snap('credit-order0', '신용 고른 직후', await T.txt('.guide'));
          await c.clickExact('최대');
          const txt = await c.text();
          check(txt.includes('신용으로 빌리는 돈'), '신용이면 빌리는 돈이 보임');
          await T.snap('credit-order', '신용 · 최대');
          await c.clickText('주 매수');
          await sleep(800);
          check((await c.text()).includes('신용으로 빌린 돈'), '체결 화면에 신용으로 빌린 돈');
          await T.snap('credit-done', '신용 체결');
          await c.clickExact('확인');
          await c.eval(`document.querySelector('[aria-label="종목 목록으로"]')?.click()`);
          await sleep(600);
          await c.eval(`[...document.querySelectorAll('.sheet .tabs button')][0]?.click()`);
          await sleep(600);
          const box = await c.text();
          check(box.includes('신용 빌린 돈') && box.includes('담보 비율'), '내 주식에 신용 칸(빌린 돈·담보 비율)');
          await T.snap('credit-box', '내 주식 · 신용 칸');
          check(await c.clickExact('갚기'), '갚기 단추');
          await sleep(500);
          await T.snap('repay', '갚기 화면', await c.eval(`document.querySelector('.sheet')?.innerText.replace(/\\s+/g,' ').slice(0,200)`));
          await c.eval(`document.querySelector('[aria-label="내 주식으로"]')?.click()`);
          await sleep(400);
          bought = true;
        }
      } else if (await T.has('.event-layer.brk')) await handlePopups('기업 속보 기다리는 중');
    }
  }
  check(bought, '장중 기업 속보에서 관련 종목을 열어 매수');

  // ── 20:00 결산 (오늘의 판단, 첫날 결산 단계) ──
  if (await T.has('.sheet.open')) await T.tap(250, 40, 700);
  await T.tapEl('.hbtn[aria-label="설정"]', 0, 700);
  await c.clickExact('테스트 도구');
  await c.clickExact('19:59');
  await T.tapEl('.hbtn[aria-label="설정"]', 0, 700);
  check(await T.until(`!!document.querySelector('.settle-modal')`, 40000, 500), '20:00 결산');
  await sleep(1500);
  const st = await c.eval(`document.querySelector('.settle-modal')?.innerText.replace(/\\s+/g,' ')??''`);
  note(`결산 글: ${st.slice(0, 400)}`);
  check(st.includes('오늘의 판단'), '결산에 오늘의 판단', st.match(/오늘의 판단.{0,60}/)?.[0] ?? '');
  check(st.includes('신용'), '결산에 신용(빌린 돈·담보 비율)');
  check((await T.bubble()).includes('오늘의 한 줄'), '첫날 결산 단계 말풍선', await T.bubble());
  await T.snap('settle', '20:00 결산', st.slice(0, 200));
  await c.eval(`document.querySelector('.settle-modal')?.scrollTo?.(0,9999); document.querySelector('.settle-modal .body, .settle-modal')?.scrollTo?.(0,9999)`);
  await sleep(400);
  await T.snap('settle2', '결산 아래쪽');
  await c.clickExact('닫기');
  await sleep(900);
  await handlePopups('결산 뒤');
  await step('sleep', '자고 싶을 때', '.sleep:not(.work)', { wait: 9000 });
  const fd = (await c.eval(`JSON.parse(localStorage.getItem('stuck-again-today'))`))?.guide?.firstDay;
  check(fd?.end != null, '잠자기로 따라 하기 끝', JSON.stringify(fd));
  await T.until(`/07:0/.test(document.querySelector('.hud .clock')?.innerText??'')`, 20000, 500);
  await sleep(1500);
  await T.snap('day2', '이튿날 아침', await T.clock());
  note(`이튿날: ${await T.clock()} / 안내 한 줄: ${await T.txt('.guide')}`);
  const sv3 = await c.eval(`JSON.parse(localStorage.getItem('stuck-again-today'))`);
  note(`이튿날 신용: ${JSON.stringify(sv3?.account?.credit)}`);
  check((sv3?.account?.credit?.interest ?? 0) > 0 || JSON.stringify(sv3?.account?.ledger ?? []).includes('interest'), '이튿날 아침 신용 이자가 붙음', JSON.stringify(sv3?.account?.credit));
} catch (e) {
  bad++;
  console.log('실패  ' + (e?.stack ?? e));
  await T.snap('error', '멈춘 화면').catch(() => {});
} finally {
  const ex = c.logs.filter((l) => l.startsWith('EXCEPTION') || l.startsWith('error'));
  if (ex.length) note(`콘솔 오류: ${ex.slice(0, 5).join(' || ')}`);
  c.close();
}

// ─────────────────────────── 테스트 판: 시험 꼬리표로 담보 부족·반대매매·사건 창 종류 ───────────────────────────
const d = await launch({ port: 9462 });
const D = kit(d, 'tag');
const openTag = async (hash, sel, ms = 25000) => {
  await d.send('Page.navigate', { url: 'about:blank' });
  await sleep(200);
  await d.send('Page.navigate', { url: `${TEST}#${hash}` });
  return D.until(`!!document.querySelector(${JSON.stringify(sel)})`, ms, 300);
};
try {
  for (const [hash, title] of [
    ['1410-rumor-own-still', '소문 · 보유'],
    ['1410-official-good-still', '공식 발표 · 호재'],
    ['1410-official-bad-own-still', '공식 발표 · 악재 · 보유'],
    ['1410-open-official-lv1-fx400', '폰 연 채 가로채기(연출 중)'],
    ['2100-official-own-still', '장 마감 뒤 기업 속보'],
  ]) {
    const ok = await openTag(hash, '.event-layer.brk');
    await sleep(hash.includes('fx') ? 0 : 1200);
    const m = await D.modal();
    check(ok, `꼬리표 #${hash} 사건 창`, m ? `${m.stage} ${m.verdict} ${m.own} · 제목 ${m.headLines}줄 본문 ${m.bodyLines}줄 · ${m.buttons.join('/')}` : '');
    if (m && m.bodyLines > 2) check(false, '본문 두 줄 이내', `${m.bodyLines}줄`);
    await D.snap(hash, title, m ? `${m.stage} ${m.verdict} ${m.own} · ${m.head} · ${m.body}` : '');
  }
  check(await openTag('2030-short-still', '.settle-modal', 40000), '담보 부족 결산');
  await sleep(1500);
  check((await d.text()).includes('내일 반대매매'), '담보 부족 결산에 "내일 반대매매"');
  await D.snap('short', '담보 부족 결산');
  check(await openTag('0810-margin-alert-nobody-still', '.alert, .guide', 40000), '반대매매 날 아침');
  await sleep(1500);
  check((await d.text()).includes('반대매매됐어요'), '반대매매 알림 한 줄');
  await D.snap('margin-alert', '반대매매 알림');
  check(await openTag('2030-margin-nobody', '.settle-modal', 50000), '반대매매 날 결산');
  await sleep(1500);
  check((await d.text()).includes('반대매매'), '결산에 반대매매');
  await D.snap('margin-settle', '반대매매 날 결산');
  await openTag('1930-margin-still', 'canvas', 30000);
  await sleep(2500);
  await D.snap('margin-scene', '반대매매 날 저녁 장면');
} catch (e) {
  bad++;
  console.log('실패  ' + (e?.stack ?? e));
} finally {
  d.close();
}

// ─────────────────────────── 공개 판: 첫 흐름만 (계정 만들지 않음) ───────────────────────────
const p = await launch({ port: 9463 });
const P = kit(p, 'pub');
try {
  await p.send('Page.navigate', { url: PUB });
  check(await P.until(`!!document.querySelector('.lobby-start')`, 25000), '공개 판 로비');
  await P.tapEl('.lobby-start');
  check(await P.until(`!!document.querySelector('input[aria-label="이름"]')`, 25000), '공개 판: 처음 시작');
  await sleep(1000);
  await P.snap('start', '공개 판 처음 시작');
  await p.eval(`document.querySelector('input[aria-label="이름"]').focus()`);
  await p.send('Input.insertText', { text: '공개' });
  await P.tapEl('button.go', 0, 1500);
  check(await P.until(`document.querySelectorAll('.opening .pips i').length===5`, 5000), '공개 판: 오프닝 컷 다섯');
  await sleep(3500);
  await P.snap('cut1', '공개 판 1컷');
  await P.tapEl('.opening .skip', 0, 3500);
  check(!(await P.has('.opening')), '공개 판: 건너뛰기 → 오프닝 끝');
  await P.until(`!!document.querySelector('.bubble.on')`, 15000);
  const clk = await P.clock();
  check(/07:0\d/.test(clk) && /1월\s*2일/.test(clk), '공개 판: 07:00, 1월 2일', clk);
  check((await P.bubble()).includes('출근하기'), '공개 판: 첫 단계 말풍선', await P.bubble());
  check(await P.vis('.hud .speed'), '공개 판: 배속 단추');
  await P.snap('morning', '공개 판 첫 아침', clk);
  await P.tapEl('.hbtn[aria-label="설정"]', 0, 800);
  await p.clickExact('테스트 도구');
  check(await p.eval(`!!document.querySelector('.set-win a[href^="https://stuck-again-today-test.dhplay.workers.dev/"]') && !document.querySelector('.set-win .tgrid')`), '공개 판: 테스트판 링크만 있음');
} catch (e) {
  bad++;
  console.log('실패  ' + (e?.stack ?? e));
} finally {
  p.close();
}

gallery(items, join(OUT, 'index.html'), '배포 판 처음 해 보기 (2026-11-17)');
console.log('\n── 메모 ──\n' + notes.join('\n'));
console.log(bad ? `실패 ${bad}개` : '모두 통과');
process.exit(bad ? 1 : 0);
