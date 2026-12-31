// Exercise the debug APK on a fresh, dedicated Android emulator through its native WebView.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const [serial, apk, output] = process.argv.slice(2);
assert.match(serial ?? '', /^emulator-\d+$/, 'Use a dedicated Android emulator');
assert.ok(apk && output, 'node tests/android/mobile-smoke.mjs <emulator-serial> <debug-apk> <capture-directory>');
mkdirSync(output, { recursive: true });

const app = 'com.dhplay.stuckagaintoday.debug';
const activity = `${app}/com.dhplay.stuckagaintoday.MainActivity`;
const origin = 'https://stuck-again-today.invalid';
const player = 'AndQA';
const look = '[data-hair="brown"][data-outfit="suit"][data-bottom="light-jeans"][data-accessory="beanie"]';
const work = '.daily-work';
const continueButton = '.lobby-continue';

function adb(...args) {
  return execFileSync('adb', ['-s', serial, ...args], { timeout: 30_000 });
}

function shell(...args) {
  return adb('shell', ...args).toString().trim();
}

async function waitFor(read, label) {
  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline) {
    const value = await read();
    if (value) return value;
    await sleep(250);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

function shot(label) {
  const png = execFileSync('adb', ['-s', serial, 'exec-out', 'screencap', '-p'], {
    timeout: 30_000, maxBuffer: 16 * 1024 * 1024,
  });
  writeFileSync(join(output, `${label}.png`), png);
}

function key(name) {
  shell('input', 'keyevent', name);
}

function start() {
  const response = shell('am', 'start', '-n', activity);
  assert.doesNotMatch(response, /^Error/m);
}

function stop() {
  shell('am', 'force-stop', app);
  assert.equal(shell(`pidof ${app} || true`), '');
}

async function offline() {
  shell('cmd', 'connectivity', 'airplane-mode', 'enable');
  shell('svc', 'wifi', 'disable');
  shell('svc', 'data', 'disable');
  assert.equal(shell('settings', 'get', 'global', 'airplane_mode_on'), '1');
  await waitFor(() => /^Active default network: none$/mi.test(shell('dumpsys', 'connectivity')), 'no Android default network');
}

async function connect() {
  const socket = await waitFor(() => {
    const pid = shell(`pidof ${app} || true`);
    const name = `webview_devtools_remote_${pid}`;
    return /^\d+$/.test(pid) && shell('cat', '/proc/net/unix').includes(`@${name}`) && name;
  }, 'app WebView debugging socket');
  const port = adb('forward', 'tcp:0', `localabstract:${socket}`).toString().trim();
  let ws;
  try {
    const target = await waitFor(async () => {
      try {
        const response = await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(2_000) });
        return (await response.json()).find(({ type, url }) => type === 'page' && url.startsWith(origin));
      } catch {
        return null;
      }
    }, 'bundled game page');
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });
    let lastId = 0;

    function send(method, params) {
      const id = ++lastId;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          ws.removeEventListener('message', receive);
          reject(new Error(`Timed out: ${method}`));
        }, 10_000);
        function receive({ data }) {
          const message = JSON.parse(data);
          if (id !== message.id) return;
          clearTimeout(timer);
          ws.removeEventListener('message', receive);
          if (message.error) reject(new Error(message.error.message));
          else resolve(message.result);
        }
        ws.addEventListener('message', receive);
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    async function evaluate(expression) {
      const response = await send('Runtime.evaluate', { expression, returnByValue: true });
      if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception.description);
      return response.result.value;
    }

    function visible(selector) {
      return `Array.from(document.querySelectorAll(${JSON.stringify(selector)})).some(el => el.getClientRects().length)`;
    }

    return {
      async tap(selector) {
        const point = await waitFor(() => evaluate(`(() => {
          const element = document.querySelector(${JSON.stringify(selector)});
          if (!element?.getClientRects().length || element.disabled) return null;
          element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          const rect = element.getBoundingClientRect();
          const x = rect.left + rect.width / 2;
          const y = rect.top + rect.height / 2;
          return element.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
        })()`), selector);
        await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
        await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      },
      async see(selector) {
        await waitFor(() => evaluate(visible(selector)), selector);
      },
      async gone(selector) {
        await waitFor(() => evaluate(`!${visible(selector)}`), `closed ${selector}`);
      },
      async text(text) {
        await waitFor(() => evaluate(`document.body?.innerText.includes(${JSON.stringify(text)}) ?? false`), text);
      },
      async typeName() {
        await evaluate(`(() => {
          const input = document.querySelector('#player-name');
          const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          setValue.call(input, ${JSON.stringify(player)});
          input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
        })()`);
        await waitFor(() => evaluate(`document.querySelector('.lobby-name button[type="submit"]')?.disabled === false`), 'name form enabled');
      },
      async click(selector, label) {
        await waitFor(() => evaluate(`(() => {
          const button = Array.from(document.querySelectorAll(${JSON.stringify(selector)})).find(el =>
            el.getClientRects().length && !el.disabled && (!${JSON.stringify(label ?? '')} || el.innerText.trim() === ${JSON.stringify(label ?? '')}));
          if (!button) return false;
          button.click();
          return true;
        })()`), label ?? selector);
      },
      close() {
        ws.close();
        adb('forward', '--remove', `tcp:${port}`);
      },
    };
  } catch (error) {
    ws?.close();
    adb('forward', '--remove', `tcp:${port}`);
    throw error;
  }
}

async function verifyMorning(page, label) {
  await page.see(work);
  await page.text('1월 12일');
  shot(label);
  await page.click('.chapter-more-button');
  await page.see(`.character-info-portrait .character-portrait${look}`);
  await page.tap('.character-info-wardrobe');
  await page.see(`.chapter-more[aria-label="내 모습"] .character-wardrobe-preview .character-portrait${look}`);
  shot(`${label}-wardrobe`);
  await page.tap('.character-wardrobe-action');
  await page.see('.character-info-wardrobe');
  await page.click('.chapter-more-tabs button', '자산');
  await page.text('4,975,000');
  shot(`${label}-assets`);
}

async function inApp(run) {
  start();
  const page = await connect();
  try {
    await run(page);
  } finally {
    page.close();
  }
}

adb('install', apk);
shell('wm', 'dismiss-keyguard');
await inApp(async page => {
  await page.see('.lobby-start');
  shot('1-standard-lobby');
});
stop();
await offline();
await inApp(async page => {
  await page.tap('.lobby-start');
  await page.tap('#player-name');
  await page.typeName();
  shot('2-name');
  await page.click('.lobby-name button[type="submit"]');
  await page.click('.opening .skip');
  for (const [slot, value] of [
    ['hair', 'brown'],
    ['outfit', 'suit'],
    ['bottom', 'light-jeans'],
    ['accessory', 'beanie'],
  ]) {
    await page.tap(`.character-setup [data-wardrobe-slot="${slot}"]`);
    await page.tap(`.character-setup [data-wardrobe-item="${value}"]`);
    await page.see(`.character-setup .character-wardrobe-preview .character-portrait[data-${slot}="${value}"]`);
  }
  await page.see(`.character-setup .character-wardrobe-preview .character-portrait${look}`);
  shot('3-appearance');
  await page.tap('.character-setup-start');
  await verifyMorning(page, '4-first-morning');
  // Each back press closes one nested window and keeps the app open.
  await page.click('.chapter-more-tabs button', '내 정보');
  await page.tap('.character-info-wardrobe');
  await page.see('.chapter-more[aria-label="내 모습"]');
  key('BACK');
  await page.see('.character-info-wardrobe');
  key('BACK');
  await sleep(1_000);
  if (!shell('dumpsys', 'window').match(/mCurrentFocus=.*/)?.[0].includes(app)) throw new Error('back press left the app');
  await page.gone('.chapter-more-tabs');
  await page.see(work);
  key('HOME');
  start();
  await page.see(work);
  shot('5-foreground');
});
stop();

async function resume(page, label) {
  await page.text(player);
  await page.text('1월 12일');
  await page.see(`.lobby-wardrobe${look}`);
  shot(`${label}-lobby`);
  await page.click(continueButton);
  await verifyMorning(page, label);
}

await inApp(page => resume(page, '6-restored-morning'));
stop();
adb('install', '-r', apk);
await inApp(page => resume(page, '7-after-reinstall'));
console.log('Android smoke passed: lobby, offline morning, wardrobe and cash, back, foreground, cold resume, reinstall');
