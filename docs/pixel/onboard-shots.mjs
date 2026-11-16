// 첫날 따라 하기 시안(onboard.src.html)의 바탕: 게임을 진짜로 열어 단계마다 화면을 찍고, 빛낼 곳의 자리(px)를 적는다.
// 시안은 이 그림 위에 어둡게 덮기·빛나는 테·말풍선을 얹는다. 게임 화면이 바뀌면 다시 찍는다.
//
//   export PATH="/c/Program Files/nodejs:$PATH"; npm run build   # 게임 빌드
//   node docs/pixel/onboard-shots.mjs                            # → docs/pixel/onboard/*.png, targets.json
//   node docs/pixel/build.cjs                                    # → out/mock-onboard.html
//
// 처음 안내 한 줄(.guide)과 가짜 친구의 새 메시지 점은 숨기고 찍는다(따라 하기가 그 자리를 대신한다).

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep, startPreview } from '../../tests/lib/chrome.mjs';

const OUT = join(import.meta.dirname, 'onboard');
mkdirSync(OUT, { recursive: true });
process.chdir(join(import.meta.dirname, '..', '..'));
const srv = await startPreview();
const c = await launch({ width: 390, height: 844, port: 9351 });
const targets = {};

const HIDE = '.guide{display:none!important}.hbtn .new{display:none!important}';
const go = async (hash, wait = 2400) => {
  await c.goto(`${srv.base}#${hash}`, wait);
  await c.eval(`(()=>{const s=document.createElement('style');s.textContent=${JSON.stringify(HIDE)};document.head.appendChild(s)})()`);
  await sleep(300);
};
const js = (s) => c.eval(s);
/** 고른 요소들을 감싸는 네모(화면 안으로 자름) */
const rectOf = (expr) => js(`(()=>{const els=[].concat(${expr}).filter(Boolean);if(!els.length)return null;let l=1e9,t=1e9,r=-1e9,b=-1e9;for(const e of els){const q=e.getBoundingClientRect();l=Math.min(l,q.left);t=Math.min(t,q.top);r=Math.max(r,q.right);b=Math.max(b,q.bottom)}l=Math.max(0,l);t=Math.max(0,t);r=Math.min(innerWidth,r);b=Math.min(innerHeight,b);return {x:Math.round(l),y:Math.round(t),w:Math.round(r-l),h:Math.round(b-t)}})()`);
const shot = async (name, expr) => {
  await c.shot(join(OUT, `${name}.png`));
  const r = expr ? await rectOf(expr) : null;
  targets[name] = r;
  console.log(name, JSON.stringify(r));
};
const last = (sel) => `[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>e.offsetParent!==null).pop()`;
const byText = (sel, text) => `[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>e.offsetParent!==null&&e.innerText.trim()===${JSON.stringify(text)}).pop()`;

// 0. 처음 시작 화면(이름을 넣은 채)
await go('start');
await js(`(()=>{const e=document.querySelector('input.name');const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(e,'동현');e.dispatchEvent(new Event('input',{bubbles:true}))})()`);
await sleep(400);
await shot('start', `document.querySelector('button.go')`);

// 1. 이불 속 07:10: 출근하기
await go('0710-still');
await shot('work', `document.querySelector('.sleep.work')`);

// 2. 회사 08:05, 폰 닫힘: 아래 띠
await go('0805-still');
await shot('phone', `document.querySelector('.sheet')`);

// 3. 폰을 연 첫 화면(내 주식, 보유 없음): 발견 탭
await go('0805-open-still');
await shot('discover', `document.querySelectorAll('.tabs button')[1]`);

// 4. 발견: 위 세 줄
await go('0805-open-discover-still');
await shot('pick', `[...document.querySelectorAll('button.row')].slice(0,3)`);

// 5. 종목 화면: 매수
await js(`document.querySelectorAll('button.row')[0].click()`);
await sleep(900);
await shot('buy', last('button.act.buy'));

// 6. 주문: 수량 고르기(10%·25%·50%·최대)
await js(`${last('button.act.buy')}.click()`);
await sleep(900);
await shot('qty', `[...document.querySelectorAll('button')].filter(e=>e.offsetParent!==null&&/^(10%|25%|50%|최대)$/.test(e.innerText.trim()))`);

// 7. 수량을 넣은 뒤: "80주 매수"
await js(`${byText('button', '10%')}.click()`);
await sleep(700);
await shot('confirm', last('button.act.buy'));

// 8. 체결 뒤 종목 화면: 내 보유 / 9. 같은 화면의 시계
await js(`${last('button.act.buy')}.click()`);
await sleep(1200);
await shot('done', `document.querySelector('button.act.ok')`);
await js(`document.querySelector('button.act.ok').click()`);
await sleep(1400);
await shot('wait', `document.querySelector('.hold')`);
targets.clock = await rectOf(`document.querySelector('.hud .clock')`);
console.log('clock', JSON.stringify(targets.clock));

// 10. 20:05 결산(생활 카드는 닫고): 오늘의 한 줄
await go('2005-hold-still', 2600);
for (let i = 0; i < 3; i++) {
  await js(`document.querySelector('.card-modal button.main')?.click()`);
  await sleep(1200);
}
await shot('settle', `document.querySelector('.settle-modal .say')`);

// 11. 결산을 닫고(알림 받을까요는 안 받음): 잠자기
await js(`${byText('button', '닫기')}.click()`);
await sleep(1500);
await js(`${byText('button', '안 받을래요')}?.click()`);
await sleep(1200);
await shot('sleep', `document.querySelector('.sleep:not(.work)')`);

writeFileSync(join(OUT, 'targets.json'), JSON.stringify(targets, null, 1) + '\n');
c.close();
srv.stop();
process.exit(0);
