// 테스트 일꾼용 크롬 조종 도구 (외부 패키지 없이: 크롬 원격 디버깅 + Node 내장 WebSocket).
// 쓰는 법은 tests/baseline.mjs 머리말을 본다.

import { spawn, execSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';

export const CHROME = process.env.CHROME ?? [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((p) => existsSync(p));

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 빈 포트 하나를 찾는다 */
function freePort() {
  return new Promise((res, rej) => {
    const s = createServer();
    s.on('error', rej);
    s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => res(port)); });
  });
}

/** 미리보기 서버(vite preview)를 이 폴더의 dist로 띄운다.
 *  옛 서버가 같은 포트에 남아 옛 빌드를 내주는 일이 없게, 매번 빈 포트를 새로 쓴다(인자는 무시. 호환용).
 *  stop()은 셸과 그 자식(vite)까지 통째로 끝낸다. */
export async function startPreview(_ignored) {
  const port = await freePort();
  const base = `http://localhost:${port}/`;
  const isWin = process.platform === 'win32';
  const p = spawn(isWin ? 'npx.cmd' : 'npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { stdio: 'ignore', shell: isWin, detached: !isWin });
  for (let i = 0; i < 60; i++) {
    await sleep(300);
    try {
      if ((await fetch(base)).ok) break;
    } catch {}
  }
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    try {
      if (isWin) execSync(`taskkill /pid ${p.pid} /T /F`, { stdio: 'ignore' });
      else process.kill(-p.pid);
    } catch {}
  };
  process.on('exit', stop);
  return { base, stop };
}

/** 크롬을 헤드리스로 띄워 첫 탭에 연결한다. 폰 크기 500x900
 *  디버깅 포트는 매번 크롬이 빈 포트를 고른다(port 인자는 무시. 호환용). 정한 포트를 쓰면 함께 도는 다른 검사의
 *  크롬이 이미 그 포트를 쓸 때 새 크롬은 포트를 못 열고, 이 검사가 남의 크롬 탭에 붙어 엉뚱한 화면을 조종했다. */
export async function launch({ width = 500, height = 900 } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'sat-chrome-'));
  const proc = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=0',
    `--user-data-dir=${dir}`, `--window-size=${width},${height}`, '--no-first-run', '--mute-audio', 'about:blank',
  ], { stdio: 'ignore' });
  let targets;
  // 이 크롬이 고른 포트는 자기 프로필 폴더에 적힌다. 그 포트로만 붙는다
  const activePort = join(dir, 'DevToolsActivePort');
  let opened;
  for (let i = 0; i < 60; i++) {
    await sleep(250);
    try {
      opened ??= Number(readFileSync(activePort, 'utf8').split('\n')[0]) || undefined;
      if (!opened) continue;
      targets = await (await fetch(`http://127.0.0.1:${opened}/json`)).json();
      if (targets.some((t) => t.type === 'page')) break;
    } catch {}
  }
  const port = opened;
  const pages = new Set();
  const close = () => {
    for (const page of pages) page.disconnect();
    try { if (process.platform === 'win32') execSync(`taskkill /pid ${proc.pid} /T /F`, { stdio: 'ignore' }); else proc.kill(); } catch {}
    try { rmSync(dir, { recursive: true, force: true }); } catch {}
  };
  try {
    if (!opened) throw new Error('크롬이 디버깅 포트를 열지 못했다');
    const main = await connectPage(targets?.find((t) => t.type === 'page'), width, height);
    pages.add(main);
    return {
      ...main,
      async newWindow() {
        const { targetId } = await main.send('Target.createTarget', { url: 'about:blank', newWindow: true });
        const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
        const page = await connectPage(list.find((t) => t.id === targetId), width, height);
        pages.add(page);
        return page;
      },
      close,
    };
  } catch (error) {
    close();
    throw error;
  }
}

async function connectPage(page, width, height) {
  if (!page) throw new Error('Chrome debugging page not found');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const waiting = new Map();
  const listeners = new Map();
  const logs = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && waiting.has(d.id)) {
      const { res, rej } = waiting.get(d.id);
      waiting.delete(d.id);
      d.error ? rej(new Error(d.error.message)) : res(d.result);
    } else if (d.method === 'Runtime.consoleAPICalled') logs.push(`${d.params.type}: ${d.params.args.map((a) => a.value ?? a.description).join(' ')}`);
    else if (d.method === 'Runtime.exceptionThrown') logs.push(`EXCEPTION: ${d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text}`);
    for (const listener of listeners.get(d.method) ?? []) listener(d.params);
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; waiting.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });

  const api = {
    logs,
    send,
    on(method, listener) {
      const subscribers = listeners.get(method) ?? new Set();
      subscribers.add(listener);
      listeners.set(method, subscribers);
      return () => subscribers.delete(listener);
    },
    /** 주소를 연다. #만 다른 이동도 새로 불러온다 */
    async goto(url, wait = 1800) {
      await send('Page.navigate', { url });
      await sleep(wait);
      await send('Page.reload', { ignoreCache: true });
      await sleep(wait);
    },
    async eval(expr) {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    },
    async shot(file) {
      const r = await send('Page.captureScreenshot', { format: 'png' });
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, Buffer.from(r.data, 'base64'));
      return file;
    },
    /** 보이는 글자가 text를 품은 단추·요소를 누른다 (가장 안쪽 것) */
    async clickText(text, sel = 'button, [role=button], .tab, a') {
      const ok = await api.eval(`(()=>{const els=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>e.offsetParent!==null&&e.textContent.includes(${JSON.stringify(text)}));if(!els.length)return false;els[els.length-1].click();return true})()`);
      await sleep(500);
      return ok;
    },
    /** 글자가 정확히 text인 단추를 누른다 ("받을래요"가 "안 받을래요"에도 들어 있어서) */
    async clickExact(text) {
      const ok = await api.eval(`(()=>{const els=[...document.querySelectorAll('button,[role=button],.tab,a')].filter(e=>e.offsetParent!==null&&e.textContent.trim()===${JSON.stringify(text)});if(!els.length)return false;els[0].click();return true})()`);
      await sleep(500);
      return ok;
    },
    async text() { return api.eval('document.body.innerText'); },
    disconnect() { ws.close(); },
  };
  return api;
}

/** 모음 페이지(캡처 그림과 설명)를 한 장짜리 html로 만든다(그림은 base64로 박아 아티팩트로 올리기 좋다) */
export function gallery(items, file, title = '캡처 모음') {
  const cards = items.map((it) => {
    const img = it.file && existsSync(it.file) ? `<img src="data:image/png;base64,${readFileSync(it.file).toString('base64')}" alt="">` : '';
    return `<figure class="${it.status ?? ''}">${img}<figcaption><b>${it.title}</b><br>${it.note ?? ''}</figcaption></figure>`;
  }).join('\n');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>
:root{--bg:#f4f2ee;--fg:#222;--card:#fff;--line:#d8d3c9;--bad:#c0392b;--ok:#2e7d4f}
@media(prefers-color-scheme:dark){:root{--bg:#16151a;--fg:#eee;--card:#222128;--line:#3a3842;--bad:#ff7b6b;--ok:#6fd49a}}
body{background:var(--bg);color:var(--fg);font:14px/1.5 system-ui,sans-serif;margin:0;padding:16px}
h1{font-size:20px}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
figure{margin:0;background:var(--card);border:1px solid var(--line);border-radius:8px;overflow:hidden}
figure.bad{border-color:var(--bad);border-width:2px}figure.ok{border-color:var(--ok)}
img{width:100%;display:block}figcaption{padding:8px 10px;font-size:13px}</style><h1>${title}</h1><main>${cards}</main></html>`);
}
