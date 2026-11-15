// 소리 검사: 귀로 듣지 않고 효과음을 숫자로 잰다. 재는 방법과 기준은 soundcheck.html 맨 위.
//
//   npx tsx src/tools/soundcheck.ts
//
// vite를 잠깐 띄우고, 크롬을 화면 없이 열어 soundcheck.html이 만든 결과 표를 받아 찍는다.
// 크롬이 다른 곳에 있으면 CHROME=크롬경로 로 알려 준다. 하나라도 나쁘면 끝 코드가 1이다.
// (크롬 --dump-dom 으로는 결과를 못 받는다: 소리를 다 만들기 전에 페이지를 찍어 버린다.)

import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const root = fileURLToPath(new URL('../..', import.meta.url));

const server = await createServer({ root, logLevel: 'silent', server: { port: 4190 } });
await server.listen();
const base = server.resolvedUrls?.local[0] ?? 'http://localhost:4190/';

const profile = mkdtempSync(join(tmpdir(), 'soundcheck-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank']);

let code = 1;
try {
  // 크롬이 알려 주는 조종 주소
  const wsUrl = await new Promise<string>((resolve, reject) => {
    let err = '';
    chrome.stderr.on('data', (b: Buffer) => {
      err += b.toString();
      const m = /DevTools listening on (ws:\/\/\S+)/.exec(err);
      if (m?.[1]) resolve(m[1]);
    });
    chrome.on('exit', () => reject(new Error(`크롬이 바로 꺼짐\n${err}`)));
  });

  const ws = new WebSocket(wsUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let nextId = 1;
  const waiting = new Map<number, (msg: { result?: unknown; error?: unknown }) => void>();
  const events: ((msg: { method: string; params: Record<string, unknown> }) => void)[] = [];
  ws.addEventListener('message', (e) => {
    const msg = JSON.parse(String(e.data));
    if (msg.id) waiting.get(msg.id)?.(msg);
    else events.forEach((f) => f(msg));
  });
  const send = <T>(method: string, params: object = {}, sessionId?: string): Promise<T> =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      waiting.set(id, (msg) => (msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result as T)));
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });

  // 페이지 오류는 그대로 보여 준다
  events.push((msg) => {
    if (msg.method === 'Runtime.exceptionThrown') console.error('페이지 오류:', JSON.stringify(msg.params));
  });

  const { targetId } = await send<{ targetId: string }>('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send<{ sessionId: string }>('Target.attachToTarget', { targetId, flatten: true });
  await send('Runtime.enable', {}, sessionId);
  await send('Page.enable', {}, sessionId);
  const loaded = new Promise((r) => events.push((msg) => msg.method === 'Page.loadEventFired' && r(null)));
  await send('Page.navigate', { url: new URL('src/tools/soundcheck.html', base).href }, sessionId);
  await loaded;

  // 결과가 나올 때까지 (배경음까지 길어야 3분)
  const res = await send<{ result: { value?: { text: string; results: { ok: boolean }[] } } }>(
    'Runtime.evaluate',
    {
      expression: `new Promise((ok, no) => {
        const t0 = Date.now();
        const t = setInterval(() => {
          if (window.soundcheck) { clearInterval(t); ok(window.soundcheck); }
          else if (Date.now() - t0 > 180000) { clearInterval(t); no(new Error("3분 안에 끝나지 않음")); }
        }, 100);
      })`,
      awaitPromise: true,
      returnByValue: true,
    },
    sessionId,
  );
  const out = res.result.value;
  if (!out) throw new Error(`결과를 받지 못함: ${JSON.stringify(res)}`);
  console.log(out.text);
  code = out.results.every((r) => r.ok) ? 0 : 1;
  ws.close();
} finally {
  chrome.kill();
  await server.close();
  await new Promise((r) => setTimeout(r, 300));
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {
    // 크롬이 아직 쥐고 있으면 임시 폴더는 남겨 둔다
  }
}
process.exit(code);
