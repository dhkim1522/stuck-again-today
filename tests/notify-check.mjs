// 켜 둔 동안의 알림 검수 (기획서 7장 "알림"): 하루 합쳐 4개, 소문·공식 발표 하루 2개, 현실 23~07시에는 모아서 아침에 하나.
//
//   export PATH="/c/Program Files/nodejs:$PATH"; npm run build
//   node tests/notify-check.mjs
//
// 브라우저의 Notification·document.hidden·현실 시각(getHours)을 바꿔치기해서 창이 숨은 척한다.
// 시험 주소 #1955-d1-hold: 19:55, 종목 셋 보유, 60배(현실 1초 = 게임 1분)로 20시 결산을 넘긴다. 시험 도구 +10분은 이 고정 주소에서 안 움직인다.

import { join } from 'node:path';
import { gallery, launch, sleep, startPreview } from './lib/chrome.mjs';

const OUT = join(import.meta.dirname, 'out', 'notify');
const srv = await startPreview(4180);
const c = await launch();
const items = [];
let bad = 0;
const check = (ok, what, extra = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '통과' : '실패'}  ${what}${extra ? `  [${extra}]` : ''}`);
};
const stub = `
window.__notes=[];window.__hour=12;window.__hidden=true;
class N{constructor(t,o){window.__notes.push({title:t,body:o&&o.body})} static get permission(){return 'granted'} static requestPermission(){return Promise.resolve('granted')}}
window.Notification=N;
Object.defineProperty(document,'hidden',{get:()=>window.__hidden,configurable:true});
Date.prototype.getHours=function(){return window.__hour};
`;
const notes = () => c.eval('window.__notes');

async function run(label, hour, hash, seconds) {
  console.log(`\n[${label}] 현실 시각 ${hour}시, 주소 ${hash}`);
  await c.goto(`${srv.base}${hash}`);
  await c.eval(`window.__hour=${hour}`);
  await c.clickExact('받을래요'); // "알림 받을까요?" 카드
  await sleep(500);
  const n0 = (await c.text()).includes('알림');
  console.log('  알림 켜기 화면 지나감');
  await sleep(seconds * 1000); // 60배: 현실 1초 = 게임 1분
  return notes();
}

try {
  await c.send('Page.addScriptToEvaluateOnNewDocument', { source: stub });

  // 낮: 켜기 → 20시까지
  const day = await run('낮', 12, '#1955-d1-hold-notify-x60-still', 15);
  await c.shot(join(OUT, '01-day.png'));
  items.push({ file: join(OUT, '01-day.png'), title: '낮에 창이 숨은 채 20시까지', note: day.map((n) => n.body).join('<br>') });
  console.log(day.map((n) => `  - ${n.body}`).join('\n'));
  check(day.length > 0, '창이 숨어 있으면 알림이 온다(20시 결산)');
  check(day.length <= 4, '하루 합쳐 4개까지', `${day.length}개`);
  check(day.every((n) => n.body.startsWith('[개미증권]')), '글이 "[개미증권] …"으로 시작');
  check(day.filter((n) => /소문|공식 발표/.test(n.body)).length <= 2, '소문·공식 발표는 하루 2개까지');
  check(day.some((n) => n.body.includes('20:00 결산')), '20:00 결산 도착 알림이 온다');

  // 창이 보이면 안 온다
  await c.goto(`${srv.base}#1955-d1-hold-notify-x60-still`);
  await c.eval(`window.__hidden=false;window.__hour=12`);
  await c.clickExact('받을래요');
  await sleep(15_000);
  check((await notes()).length === 0, '창을 보고 있을 때는 알림이 오지 않는다', `${(await notes()).length}개`);

  // 밤: 23~07시에는 보내지 않는다
  const night = await run('밤', 2, '#1955-d1-hold-notify-x60-still', 15);
  console.log(night.map((n) => `  - ${n.body}`).join('\n'));
  check(night.length === 0, '현실 23~07시에는 알림이 오지 않는다(모아 둔다)', `${night.length}개`);
  await c.eval(`window.__hour=9`);
  await sleep(4000);
  const morning = await notes();
  console.log(morning.map((n) => `  - ${n.body}`).join('\n'));
  check(morning.some((n) => n.body.includes('밤사이 소식')), '아침이 되면 "밤사이 소식 N개" 하나로 온다', `${morning.length}개`);
  await c.shot(join(OUT, '02-night.png'));
  items.push({ file: join(OUT, '02-night.png'), title: '밤→아침', note: morning.map((n) => n.body).join('<br>') });
} catch (e) {
  bad++;
  console.log('검수 도중 오류:', e.message);
} finally {
  const errs = c.logs.filter((l) => /^(error|EXCEPTION)/.test(l));
  if (errs.length) console.log('\n콘솔 오류:\n' + errs.slice(0, 8).join('\n'));
  gallery(items, join(OUT, 'index.html'), '알림 검수 캡처');
  c.close();
  srv.stop();
  console.log(`\n실패 ${bad}건`);
  process.exit(bad ? 1 : 0);
}
