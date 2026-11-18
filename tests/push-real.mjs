// 닫아 둔 동안의 알림 (V3-5)을 배포한 주소에서 진짜 크롬으로 본다: 진짜 푸시 서비스(FCM)와 서버의 1분마다 일(Cron)까지.
//   가입(qa…) → 알림 허락·설정에서 켬 → 이 기기 구독이 서버에 붙음 → 테스트 탭으로 19:59 → 알림 계획에 1분 뒤 결산
//   → 게임 탭을 닫는다(크롬은 켜 둔 채, 다른 빈 탭만) → 서버가 보낸 "20:00 결산 도착"이 서비스 워커로 와서 알림으로 뜨는지
//   → 알림을 누르면 게임이 다시 열리는지.
//
//   PLAY_BASE=https://stuck-again-today-test.dhplay.workers.dev/ node tests/push-real.mjs
//   (설정의 테스트 탭이 있는 판에서만. 크롬 창을 보려면 HEADFUL=1)
//   한국 시각 밤(23~07시)에는 서버가 모았다가 아침 7시에 "밤사이 소식 N개"로 보내므로 아침까지 기다린다.
//   바로 하나 보내 보려면 VAPID_FILE=<열쇠 파일> npx tsx tests/push-real.mjs (서버와 같은 보내기 코드로)
// 끝나면 그 서버 D1에서 qa 계정을 지운다(server 폴더에서):
//   npx wrangler d1 execute stuck-again-today-test --remote --env test --command "DELETE FROM users WHERE login_id LIKE 'qa%'"
// 결과: 콘솔, tests/out/push-real/*.png와 index.html. 실패가 있으면 종료 코드 1.

import { spawn, execSync } from 'node:child_process';
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { CHROME, gallery, sleep } from './lib/chrome.mjs';

const BASE = process.env.PLAY_BASE;
if (!BASE) throw new Error('PLAY_BASE=<게임 주소>/ 를 주세요');
const ORIGIN = new URL(BASE).origin;
const OUT = join(import.meta.dirname, 'out', 'push-real');
rmSync(OUT, { recursive: true, force: true });
const PORT = 9361 + Math.floor(Math.random() * 30);
const ID = `qa${Date.now().toString(36).slice(-6)}p`;

const items = [];
let bad = 0;
const check = (ok, what, extra = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '통과' : '실패'}  ${what}${extra ? `  [${extra}]` : ''}`);
  return ok;
};

// ── 크롬 (브라우저 전체를 다루는 연결 하나에 탭·서비스 워커를 붙인다) ──
const dir = mkdtempSync(join(tmpdir(), 'sat-push-'));
const proc = spawn(CHROME, [
  ...(process.env.HEADFUL ? ['--window-position=40,40'] : ['--headless=new']),
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, '--window-size=500,900', '--no-first-run', '--no-default-browser-check', '--mute-audio', 'about:blank',
], { stdio: 'ignore' });
let ver;
for (let i = 0; i < 60 && !ver; i++) {
  await sleep(250);
  try { ver = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); } catch {}
}
const ws = new WebSocket(ver.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0;
const waiting = new Map();
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && waiting.has(d.id)) {
    const { res, rej } = waiting.get(d.id);
    waiting.delete(d.id);
    d.error ? rej(new Error(d.error.message)) : res(d.result);
  }
};
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++seq; waiting.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const close = () => {
  try { ws.close(); } catch {}
  try { if (process.platform === 'win32') execSync(`taskkill /pid ${proc.pid} /T /F`, { stdio: 'ignore' }); else proc.kill(); } catch {}
  try { rmSync(dir, { recursive: true, force: true }); } catch {}
};

/** 탭 하나 */
async function tab(url) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride', { width: 500, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);
  const t = {
    targetId,
    async eval(expr) {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, sessionId);
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    },
    async until(expr, ms = 10_000) {
      for (let n = 0; n < ms; n += 500) {
        if (await t.eval(expr).catch(() => false)) return true;
        await sleep(500);
      }
      return false;
    },
    async type(sel, text) {
      await t.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.focus();e.select();})()`);
      await send('Input.insertText', { text }, sessionId);
      await sleep(400);
    },
    async click(text, sel = 'button, [role=button], .tab, a') {
      const ok = await t.eval(`(()=>{const els=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>e.offsetParent!==null&&e.textContent.trim()===${JSON.stringify(text)});if(!els.length)return false;els[els.length-1].click();return true})()`);
      await sleep(600);
      return ok;
    },
    async snap(name, title, note = '') {
      const r = await send('Page.captureScreenshot', { format: 'png' }, sessionId);
      const file = join(OUT, `${name}.png`);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, Buffer.from(r.data, 'base64'));
      items.push({ file, title, note });
    },
  };
  if (url) await send('Page.navigate', { url }, sessionId);
  return t;
}

/** 이 주소의 서비스 워커에서 지금 떠 있는 알림 (서비스 워커가 자고 있으면 null) */
async function shownNotifications() {
  const { targetInfos } = await send('Target.getTargets');
  const sw = targetInfos.find((x) => x.type === 'service_worker' && x.url.startsWith(ORIGIN));
  if (!sw) return null;
  const { sessionId } = await send('Target.attachToTarget', { targetId: sw.targetId, flatten: true });
  try {
    await send('Runtime.runIfWaitingForDebugger', {}, sessionId).catch(() => {});
    const ask = send('Runtime.evaluate', { expression: 'self.registration.getNotifications().then(n=>n.map(x=>({title:x.title,body:x.body,tag:x.tag})))', awaitPromise: true, returnByValue: true }, sessionId);
    const r = await Promise.race([ask, sleep(5000).then(() => null)]);
    return r ? r.result.value : null;
  } finally {
    await send('Target.detachFromTarget', { sessionId }).catch(() => {});
  }
}

try {
  await send('Browser.grantPermissions', { origin: ORIGIN, permissions: ['notifications'] });
  const g = await tab(BASE);
  await g.until(`!!document.querySelector('.lobby-start')`, 30_000);
  await g.click('게임 시작');
  check(await g.until(`!!document.querySelector('input[aria-label="이름"]')`, 30_000), '시작 화면');
  await g.type('input[aria-label="이름"]', '알림');
  await g.click('시작하기');
  await g.until(`!!document.querySelector('button.hbtn[aria-label^="수첩"]')`, 20_000);
  await sleep(1500);
  check(await g.until(`navigator.serviceWorker.controller!==null||navigator.serviceWorker.ready.then(()=>true)`, 15_000), '서비스 워커가 섰다');

  // 가입 (수첩 친구 칸 → 간단 가입)
  await g.eval(`document.querySelector('button.hbtn[aria-label^="수첩"]').click()`);
  await sleep(1000);
  await g.click('친구', '.nb-tab');
  await sleep(1500);
  await g.type('input[aria-label="아이디"]', ID);
  await g.type('input[aria-label="닉네임"]', '알림');
  await g.type('input[aria-label="비밀번호"]', 'mulyeotda1');
  await g.type('input[aria-label="비밀번호 확인"]', 'mulyeotda1');
  await g.until(`!document.querySelector('.ac-go').disabled`, 6000);
  await g.click('가입');
  check(await g.until(`document.body.innerText.includes('저장했어요')`, 10_000), `가입 (${ID})`);
  await g.click('저장했어요');
  await sleep(800);
  if (await g.eval(`document.body.innerText.includes('나중에')`)) await g.click('나중에');
  await sleep(800);
  await g.eval(`document.querySelector('.nb-close')?.click()`);
  await sleep(900);

  // 설정 → 게임 → 알림 켬
  await g.eval(`document.querySelector('button.hbtn[aria-label="설정"]').click()`);
  await sleep(900);
  await g.click('게임', '.stab');
  await g.eval(`[...document.querySelectorAll('[role=group][aria-label="알림"] button')].find(b=>b.textContent==='켬').click()`);
  const subbed = await g.until(`(JSON.parse(localStorage.getItem('stuck-again-today:push')||'{}').endpoint||'').startsWith('https://')`, 20_000);
  const endpoint = await g.eval(`JSON.parse(localStorage.getItem('stuck-again-today:push')||'{}').endpoint||''`);
  check(subbed, '알림 켬 → 이 기기 웹 푸시 구독이 서버에 붙음', new URL(endpoint || 'about:blank').host);
  await g.snap('settings', '설정: 알림 켬 (웹 푸시 구독)');

  // 테스트 탭 → 19:59 (1분 뒤 20:00 결산)
  await g.click('테스트 도구', '.stab');
  await g.click('19:59', '.tb');
  await sleep(500);
  await g.eval(`document.querySelector('.wclose')?.click()`);
  const planned = await g.until(`JSON.parse(JSON.parse(localStorage.getItem('stuck-again-today:push')||'{}').plan||'[]').some(([k,,m])=>k.startsWith('s:')&&m*60000-Date.now()<5*60000)`, 20_000);
  const plan = await g.eval(`JSON.parse(localStorage.getItem('stuck-again-today:push')||'{}').plan||''`);
  check(planned, '알림 계획을 서버에 올림 (1분 뒤 결산 포함)', plan.slice(0, 120));
  await g.snap('before-close', '19:59에 게임 탭을 닫기 직전');

  const subJson = await g.eval(`navigator.serviceWorker.ready.then(r=>r.pushManager.getSubscription()).then(s=>s&&s.toJSON())`);
  // 게임 탭을 닫는다 (크롬은 빈 탭 하나로 켜 둔다)
  await tab();
  await send('Target.closeTarget', { targetId: g.targetId });
  const closedAt = Date.now();
  const kstHour = new Date(Date.now() + 9 * 3_600_000).getUTCHours();
  const night = kstHour >= 23 || kstHour < 7;
  const waitFor = async (match, minutes) => {
    for (let n = 0; n < minutes * 6; n++) {
      await sleep(10_000);
      const list = await shownNotifications().catch(() => null);
      if (list?.some(match)) return list;
    }
    return (await shownNotifications().catch(() => null)) ?? null;
  };

  // VAPID_FILE(scripts/vapid.ts가 만든 열쇠 파일)이 있으면: 이 컴퓨터에서 서버와 같은 코드(server/src/push.ts)로 바로 하나 보내 본다
  // (진짜 푸시 서비스 → 창을 닫은 크롬의 서비스 워커 → 알림). npx tsx로 돌릴 때만
  if (process.env.VAPID_FILE) {
    const { readFileSync } = await import('node:fs');
    const { sendPush } = await import('../server/src/push.ts');
    const k = JSON.parse(readFileSync(process.env.VAPID_FILE, 'utf8'));
    const status = await sendPush({ endpoint: subJson.endpoint, p256dh: subJson.keys.p256dh, auth: subJson.keys.auth }, { title: '오늘도 물렸다', body: '[개미증권] 바로 보낸 시험 알림', tag: 'direct' }, { publicKey: k.public, privateKey: k.private, subject: ORIGIN }, Date.now());
    check(status === 201, '푸시 서비스가 받았다 (암호·VAPID 서명)', String(status));
    const list = await waitFor((x) => x.tag === 'direct', 3);
    check(!!list?.some((x) => x.tag === 'direct'), '창을 닫은 채 바로 보낸 알림이 떴다', JSON.stringify(list));
  }

  // 서버의 1분마다 일(Cron)이 보낸 것: 낮이면 "20:00 결산 도착", 밤(23~07시)이면 모았다가 아침 7시에 "밤사이 소식 N개"
  const want = night ? '밤사이 소식' : '20:00 결산 도착';
  console.log(`게임 탭을 닫았다. 서버가 "${want}"를 보낼 때까지 기다린다${night ? ' (아침 7시까지)' : ''}…`);
  const minutes = night ? ((7 - kstHour + 24) % 24) * 60 + 20 : Number(process.env.WAIT_MIN ?? 7);
  const got = await waitFor((x) => x.body.includes(want), minutes);
  const mine = got?.filter((x) => x.tag !== 'direct') ?? [];
  check(mine.some((x) => x.body.includes(want)), `창을 닫은 채 서버 알림이 왔다 (${Math.round((Date.now() - closedAt) / 1000)}초 뒤)`, JSON.stringify(got));
  check(mine.length > 0 && mine.every((x) => x.body.startsWith('[개미증권] ') && x.title === '오늘도 물렸다'), '알림 글: "[개미증권] …", 제목 "오늘도 물렸다"');

  // 알림을 누른 것처럼: 서비스 워커의 notificationclick → 게임 창이 열린다
  const { targetInfos } = await send('Target.getTargets');
  const sw = targetInfos.find((x) => x.type === 'service_worker' && x.url.startsWith(ORIGIN));
  if (sw) {
    const { sessionId } = await send('Target.attachToTarget', { targetId: sw.targetId, flatten: true });
    await send('Runtime.evaluate', {
      expression: `self.registration.getNotifications().then(n=>{const e=new NotificationEvent('notificationclick',{notification:n[0]});self.dispatchEvent(e);return true})`,
      awaitPromise: true,
      returnByValue: true,
    }, sessionId).catch((e) => console.log('click', e.message));
    await sleep(4000);
    const pages = (await send('Target.getTargets')).targetInfos.filter((x) => x.type === 'page' && x.url.startsWith(ORIGIN));
    check(pages.length > 0, '알림을 누르면 게임이 다시 열린다');
  }
} catch (e) {
  bad++;
  console.log('멈춤', e);
} finally {
  close();
  gallery(items, join(OUT, 'index.html'), '닫아 둔 동안의 알림 (진짜 크롬)');
  console.log(bad ? `실패 ${bad}` : '모두 통과');
  process.exit(bad ? 1 : 0);
}
