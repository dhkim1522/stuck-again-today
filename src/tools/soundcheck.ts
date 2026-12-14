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
      waiting.set(id, (msg) => {
        waiting.delete(id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result as T);
      });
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
  await send('Page.navigate', { url: new URL('src/tools/soundcheck.html', base).href }, sessionId);

  // 결과가 나올 때까지 (배경음까지 길어야 3분)
  type Report = { text: string; results: { ok: boolean }[] };
  let out: Report | null = null;
  const deadline = Date.now() + 180_000;
  while (!out && Date.now() < deadline) {
    try {
      const res = await send<{ result: { value?: Report | null } }>(
        'Runtime.evaluate',
        { expression: 'window.soundcheck ?? null', returnByValue: true },
        sessionId,
      );
      out = res.result.value ?? null;
    } catch (error) {
      // 첫 주소 이동이 끝나기 전에 평가하면 크롬이 기존 문서를 닫는다.
      if (!String(error).includes('Inspected target navigated or closed')) throw error;
    }
    if (!out) await new Promise(resolve => setTimeout(resolve, 250));
  }
  if (!out) throw new Error('소리 검사가 3분 안에 끝나지 않음');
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
