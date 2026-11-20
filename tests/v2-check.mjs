// V2 검수: 갈림길, 알림, 설치, 도감 기록, 특별 장면. 기획서 6장·7장 "V2 세부 기획"과 견준다.
//
//   export PATH="/c/Program Files/nodejs:$PATH"; npm run build   # 먼저 빌드
//   node tests/v2-check.mjs
//
// 결과: 콘솔에 통과/실패 한 줄씩, tests/out/v2/*.png, tests/out/v2/index.html. 실패가 있으면 종료 코드 1.
// 게임 코드는 고치지 않고 화면만 눌러 본다. 진짜 저장(localStorage)을 쓰는 시나리오는 이름 입력부터 시작한다.

import { join } from 'node:path';
import { gallery, launch, sleep, startPreview } from './lib/chrome.mjs';

const OUT = join(import.meta.dirname, 'out', 'v2');
const srv = await startPreview(4180);
const c = await launch();
const items = [];
let bad = 0;

const check = (ok, what, extra = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '통과' : '실패'}  ${what}${extra ? `  [${extra}]` : ''}`);
  return ok;
};
const snap = async (name, title, note = '', status = '') => {
  const file = join(OUT, `${name}.png`);
  await c.shot(file);
  items.push({ file, title, note, status });
};
const has = async (s) => (await c.text()).includes(s);
const save = () => c.eval(`JSON.parse(localStorage.getItem('stuck-again-today')||'null')`);
const putSave = (fn) => c.eval(`(()=>{const s=JSON.parse(localStorage.getItem('stuck-again-today'));(${fn.toString()})(s);localStorage.setItem('stuck-again-today',JSON.stringify(s));})()`);

try {
  // ───────── 1. 갈림길 (시험 주소: 저장 안 함) ─────────
  console.log('\n[1] 천만 원 갈림길');
  await c.goto(`${srv.base}#0805-d1-rich-still`);
  const t1 = await c.text();
  check(t1.includes('갈림길') && t1.includes('투룸으로 이사'), '천만 원을 넘긴 아침에 "투룸으로 이사" 갈림길 카드가 뜬다');
  check(t1.includes('1,500,000'), '이사비 150만 원 표시');
  check(t1.includes('매월 추가 주거비') && t1.includes('-200,000'), '매월 추가 주거비 20만 원 표시');
  check(t1.includes('2시간'), '이사하는 데 걸리는 시간 표시');
  check(t1.includes('아직은 원룸'), '"아직" 선택지가 있다');
  await snap('01-fork-card', '갈림길 카드', '이사비 150만·월세 +20만, 버튼 둘');
  await c.clickText('투룸으로 이사한다');
  const forkDialog = () => c.eval("!!document.querySelector('.fork-modal')");
  check(!(await forkDialog()) && await c.eval("!!document.querySelector('.choice-clock') && !document.querySelector('.choice-amount')"), '카드가 닫히고 이사 시간이 먼저 흐른다');
  const arrivalPayment = () => c.eval("document.querySelector('.choice-amount')?.textContent === '−1,500,000원' && document.querySelector('.clock .crow > span')?.textContent === '10:05'");
  let paidOnArrival = false;
  for (let i = 0; i < 25 && !paidOnArrival; i++) {
    paidOnArrival = await arrivalPayment();
    if (!paidOnArrival) await sleep(80);
  }
  check(paidOnArrival, '이사 후 두 시간 지난 10:05에 지출이 뜬다');
  await snap('02-fork-yes', '이사를 고른 뒤', '도착 후 이사비 150만 원');
  await sleep(1400);
  await snap('03-after-move', '이사 직후 장면', '이사가 끝난 오전');

  await c.goto(`${srv.base}#0805-d1-rich-still`);
  await c.clickText('아직은 원룸');
  check(!(await forkDialog()) && await c.eval("!document.querySelector('.choice-feedback') && document.querySelector('.clock .crow > span')?.textContent === '08:05'"), '이사를 미루면 지출과 시간 진행 없이 카드가 닫힌다');
  await snap('04-fork-no', '"아직"을 고른 뒤', '');

  await c.goto(`${srv.base}#2130-d1-moved-still`);
  await c.clickText('닫기'); // 21:30이라 결산 창이 먼저 뜬다
  await c.clickExact('안 받을래요');
  await sleep(800);
  await snap('05-tworoom-night', '투룸 밤의 집(-moved)', '투룸 판 장면이 나와야 한다');
  await c.goto(`${srv.base}#0705-d1-moved-still`);
  await snap('06-tworoom-wake', '투룸 아침 기상(-moved)', '');
  await c.goto(`${srv.base}#2130-d1-still`);
  await c.clickText('닫기');
  await c.clickExact('안 받을래요');
  await sleep(800);
  await snap('07-oneroom-night', '원룸 밤의 집(비교용)', '');

  // ───────── 1b. 두 번째 갈림길(차), 특별 장면, 겨울, 알림 묻기, 설치 ─────────
  console.log('[1b] 차 갈림길 · 특별 장면 · 겨울 · 설치');
  await c.goto(`${srv.base}#0805-d1-car-still`);
  const tc = await c.text();
  check(tc.includes('차를 산다') && tc.includes('20,000,000') && tc.includes('5,000'), '오천만 원 갈림길 "차를 살까?": 2,000만 원·하루 생활비 +5,000원');
  await snap('08-car-fork', '차 갈림길(-car)', '');
  await c.goto(`${srv.base}#0745-d1-drive-still`);
  await snap('09-drive', '차를 산 뒤 출근길(-drive)', '그림이 없으면 지하철 그대로(지금 어떤지 확인)');
  await c.goto(`${srv.base}#1830-d7-still`);
  await c.clickText('집에 있는다');
  await sleep(1500);
  await snap('20-payday', '월급날(11/25) 퇴근길 특별 장면', '생활 카드가 먼저 떠 있을 수 있어 닫은 뒤');
  check((await c.text()).includes('11월 25일'), '월급날 11월 25일에 특별 장면 주소가 열린다');
  await c.goto(`${srv.base}#1830-d12-still`);
  await c.clickText('집에 있는다');
  await sleep(1000);
  await snap('21-winter-eve', '12월 2일 퇴근길(겨울)', '');
  await c.goto(`${srv.base}#0745-d12-still`);
  await snap('22-winter-subway', '12월 2일 출근길(겨울)', '');
  await c.goto(`${srv.base}#2030-d1-hold-still`);
  await c.clickText('닫기');
  await sleep(1200);
  const askShown = (await c.text()).includes('알림 받을까요');
  check(!askShown && (await c.text()).includes('잠자기'), '결산을 닫으면 알림 창 없이 잠자기로 이어진다');
  await snap('23-settle-closed', '결산 닫은 뒤 잠자기', '');
  // 홈 화면 설치: 설치 파일과 연결
  await c.goto(`${srv.base}`);
  const inst = await c.eval(`(async()=>{const m=await (await fetch('./manifest.webmanifest')).json();const ic=await Promise.all(m.icons.map(i=>fetch(i.src).then(r=>r.ok)));const sw=await fetch('./sw.js').then(r=>r.ok);const link=!!document.querySelector('link[rel=manifest]');const reg=(await navigator.serviceWorker.getRegistrations()).length;return {name:m.name,display:m.display,start:m.start_url,icons:ic,sw,link,reg}})()`);
  console.log('  설치 정보', JSON.stringify(inst));
  check(inst.link && inst.display === 'standalone' && inst.icons.every(Boolean) && inst.sw, '홈 화면 설치: 매니페스트·아이콘·서비스 워커가 있다');
  check(inst.reg > 0, '배포판(빌드)에서는 서비스 워커가 등록된다', `등록 ${inst.reg}`);

  // ───────── 2. 진짜 저장으로 이어서: 처음 시작 → 갈림길 → 월세·생활비 ─────────
  console.log('\n[2] 진짜 저장으로 갈림길 이어서');
  await c.goto(`${srv.base}`);
  await c.eval(`localStorage.clear()`);
  await c.goto(`${srv.base}`);
  await c.clickExact('게임 시작');
  await snap('10-real-start', '처음 시작 화면(진짜 저장)', '');
  const filled = await c.eval(`(()=>{const i=document.querySelector('input');if(!i)return false;const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(i,'검수');i.dispatchEvent(new Event('input',{bubbles:true}));return true})()`);
  check(filled, '이름 칸이 있다');
  await sleep(300);
  const btn = (await c.clickText('시작')) || (await c.clickText('출근'));
  check(btn, '시작 단추가 눌린다');
  await sleep(6000);
  const s0 = await save();
  check(!!s0, '시작하면 저장이 생긴다', s0 ? `cash=${s0.account.cash}` : '');
  if (s0) {
    const cash0 = s0.account.cash;
    // 창을 떠날 때 게임이 현재 상태를 다시 저장하므로, 게임이 없는 같은 주소의 파일 쪽으로 옮겨 놓고 저장을 고친다
    await c.send('Page.navigate', { url: `${srv.base}manifest.webmanifest` });
    await sleep(800);
    await putSave((s) => { s.account.cash += 10_000_000; });
    await c.goto(`${srv.base}`);
    await c.clickExact('이어하기');
    await sleep(750);
    await snap('11-real-rich', '천만 원 더 얹고 다시 열기', '');
    // 설정의 테스트 탭으로 다음 날 아침
    await c.eval(`document.querySelector('button[aria-label="설정"]').click()`);
    await sleep(400);
    await c.clickExact('테스트 도구');
    await c.clickText('다음 날 아침');
    await c.eval(`document.querySelector('button[aria-label="설정 닫기"]')?.click()`);
    await sleep(2500);
    await c.eval(`void 0`);
    const t2 = await c.text();
    check(t2.includes('투룸으로 이사'), '다음 날 아침에 갈림길 카드가 뜬다', t2.replace(/\s+/g, ' ').slice(0, 60));
    await snap('12-real-fork', '다음 날 아침 갈림길(진짜 저장)', '');
    const before = (await save()).account.cash;
    await c.clickText('투룸으로 이사한다');
    await sleep(500);
    const a1 = (await save()).account;
    check(a1.cash === before - 1_500_000, '이사비 150만 원이 현금에서 빠진다', `전 ${before} 후 ${a1.cash}`);
    check((a1.forks ?? []).some((f) => f.id === 'move-tworoom' && f.choice === 'yes'), '고른 것이 저장된다');
    check(!(await forkDialog()), '추가 확인 없이 갈림길 카드가 닫힌다');
    await sleep(2200);
    await snap('13-real-moved', '이사 뒤 장면(진짜 저장)', '');
    // 새로고침해도 투룸 유지
    await c.goto(`${srv.base}`);
    await c.clickExact('이어하기');
    const a2 = (await save()).account;
    check((a2.forks ?? []).some((f) => f.choice === 'yes'), '새로고침해도 고른 것이 남는다');
    await c.eval(`void 0`);
  }
} catch (e) {
  bad++;
  console.log('검수 도중 오류:', e.message);
} finally {
  const errs = c.logs.filter((l) => /^(error|EXCEPTION)/.test(l));
  if (errs.length) console.log('\n콘솔 오류:\n' + errs.slice(0, 8).join('\n'));
  gallery(items, join(OUT, 'index.html'), 'V2 검수 캡처');
  c.close();
  srv.stop();
  console.log(`\n실패 ${bad}건. 캡처 ${items.length}장 → ${OUT}`);
  process.exit(bad ? 1 : 0);
}
