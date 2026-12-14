import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { access, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const outputDir = fileURLToPath(new URL('.', import.meta.url));
const repoDir = fileURLToPath(new URL('../../', import.meta.url));
const chromePath = process.env.WORK_PREVIEW_CHROME ??
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const assets = {
  '/road': join(repoDir, 'public/assets/designated-driver-night.webp'),
  '/receipt': join(repoDir, 'docs/screens/game-2.0/weekday-designated-driver/receipt-390.png'),
  '/store': join(repoDir, 'src/assets/redesign/scenes/storeCounter.png'),
  '/paid': join(outputDir, 'paid.png'),
  '/font': join(repoDir, 'src/assets/fonts/PretendardVariable.woff2'),
};
const headings = {
  drive: ['시간 경과형', '반복 주행형', '혼합형'],
  shop: ['시간 경과형', '반복 작업형', '혼합형'],
};
const fps = 15;
const workSeconds = 60;
const resultSeconds = 2;
const snapshotSecond = 32;

function mockDraw(ctx, art, t, mode) {
  ctx.drawImage(t < 60 ? art.road : art.receipt, 0, 0, 390, 844);
  ctx.fillStyle = '#171f32';
  ctx.fillRect(16, 24, 160, 46);
  ctx.fillStyle = '#f1e7d4';
  ctx.font = '650 22px Pretendard';
  ctx.fillText(mode + ' · ' + t.toFixed(2), 26, 54);
}

function browserRender(draw, config) {
  const width = 1280;
  const height = 968;
  const panelWidth = 390;
  const panelHeight = 844;
  const top = 66;
  const left = [37, 445, 853];
  const frameCount = (config.workSeconds + config.resultSeconds) * config.fps;
  const snapshotIndex = config.snapshotSecond * config.fps;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  const panels = ['A', 'B', 'C'].map((mode) => {
    const panel = document.createElement('canvas');
    panel.width = panelWidth;
    panel.height = panelHeight;
    return { mode, panel, context: panel.getContext('2d') };
  });

  function roundRect(x, y, w, h, radius) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
  }

  function compose(time, art) {
    ctx.fillStyle = '#101827';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#f1e7d4';
    ctx.font = '650 26px Pretendard';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [index, { mode, panel, context }] of panels.entries()) {
      const x = left[index];
      context.clearRect(0, 0, panelWidth, panelHeight);
      context.save();
      try {
        draw(context, art, time, mode);
      } finally {
        context.restore();
      }
      ctx.fillText(config.titles[index], x + panelWidth / 2, 34);
      ctx.strokeStyle = '#41506a';
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 0.5, top - 0.5, panelWidth + 1, panelHeight + 1);
      ctx.drawImage(panel, x, top);
    }
    const barY = 936;
    const barWidth = 1068;
    ctx.fillStyle = '#344157';
    roundRect(left[0], barY, barWidth, 5, 2.5);
    const progress = Math.min(1, time / config.workSeconds);
    if (progress > 0) {
      ctx.fillStyle = '#f3d295';
      roundRect(left[0], barY, barWidth * progress, 5, 2.5);
    }
    ctx.fillStyle = '#f1e7d4';
    ctx.font = '600 19px Pretendard';
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.floor(time)}초 / ${config.workSeconds}초`, width - left[0], 939);
  }

  async function post(path, body) {
    let response;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        response = await fetch(path, { method: 'POST', body, cache: 'no-store' });
        break;
      } catch (error) {
        if (attempt === 2) throw new Error(path + ': ' + error.message, { cause: error });
      }
    }
    if (!response.ok) throw new Error(await response.text());
  }

  async function run() {
    const art = {};
    await Promise.all([
      document.fonts.load('650 26px Pretendard', '시간 경과형 반복 작업형'),
      ...['road', 'receipt', 'store', 'paid'].map(async (key) => {
        const img = new Image();
        img.src = '/' + key;
        await img.decode();
        art[key] = img;
      }),
    ]);
    const indexes = config.smoke
      ? [0, snapshotIndex, config.workSeconds * config.fps]
      : Array.from({ length: frameCount }, (_, index) => index);
    const encode = (type, quality) => new Promise((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Could not create ' + type)), type, quality);
    });
    const batchSize = 12;
    let resultFrame;
    for (let start = 0; start < indexes.length; start += batchSize) {
      const batch = [];
      for (const index of indexes.slice(start, start + batchSize)) {
        const time = Math.min(config.workSeconds, index / config.fps);
        if (time !== config.workSeconds || !resultFrame) {
          compose(time, art);
          if (index === snapshotIndex) {
            const snapshot = await encode('image/png');
            await post('/snapshot', await snapshot.arrayBuffer());
          }
          const jpeg = await encode('image/jpeg', 0.97);
          const bytes = await jpeg.arrayBuffer();
          if (time === config.workSeconds) resultFrame = bytes;
          batch.push(bytes);
        } else {
          batch.push(resultFrame);
        }
      }
      const frames = await new Blob(batch).arrayBuffer();
      await post('/batch/' + start + '/' + batch.length, frames);
    }
    await post('/done');
  }

  run().catch((error) => fetch('/error', { method: 'POST', body: String(error.stack ?? error) }));
}

function launch(command, args, options = {}) {
  const child = spawn(command, args, options);
  let stderr = '';
  child.stderr?.on('data', (chunk) => { stderr = (stderr + chunk).slice(-8192); });
  const exited = new Promise((resolve) => {
    child.once('error', (error) => resolve({ error, stderr }));
    child.once('close', (code, signal) => resolve({ code, signal, stderr }));
  });
  return { child, exited };
}

async function stop(processInfo, group = false) {
  const pid = processInfo.child.pid;
  if (pid == null) return;
  const send = (signal) => {
    try {
      if (group) process.kill(-pid, signal);
      else if (processInfo.child.exitCode === null) processInfo.child.kill(signal);
    } catch (error) {
      if (error.code !== 'ESRCH') throw error;
    }
  };
  send('SIGTERM');
  const killTimer = setTimeout(() => send('SIGKILL'), 2000);
  await processInfo.exited;
  clearTimeout(killTimer);
}

function formatFailure(name, info) {
  const detail = info.error?.message ?? (info.signal ? 'signal ' + info.signal : 'exit code ' + info.code);
  return new Error(`${name} stopped with ${detail}${info.stderr ? '\n' + info.stderr : ''}`);
}

async function render(kind, smoke) {
  const drawName = kind === 'drive' ? 'drawDrive' : 'drawShop';
  const script = smoke ? mockDraw.toString() : await readFile(join(outputDir, kind + '.js'), 'utf8');
  const config = { titles: headings[kind], fps, workSeconds, resultSeconds, snapshotSecond, smoke };
  const temporaryDir = await mkdtemp(join(outputDir, '.render-'));
  const mp4 = join(temporaryDir, kind + '.mp4');
  const png = join(temporaryDir, kind + '-32.png');
  const encoder = launch('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', 'pipe:0',
    '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17',
    '-vf', 'scale=in_range=full:out_range=limited,format=yuv420p', '-color_range', 'tv',
    '-g', String(2 * fps), '-movflags', '+faststart', mp4,
  ], { stdio: ['pipe', 'ignore', 'pipe'] });
  encoder.child.stdin.on('error', () => {});
  const done = Promise.withResolvers();
  const totalFrames = smoke ? 3 : (workSeconds + resultSeconds) * fps;
  let frames = 0;
  const preview = `<!doctype html><meta charset="utf-8">
    <style>@font-face { font-family: Pretendard; src: url(/font); font-weight: 100 900; }</style>
    <script src="/prototype.js"></script><script src="/render.js"></script>`;
  const resources = {
    '/': ['text/html; charset=utf-8', preview],
    '/prototype.js': ['text/javascript', script],
    '/render.js': ['text/javascript', `try {
      (${browserRender.toString()})(${smoke ? 'mockDraw' : drawName}, ${JSON.stringify(config)});
    } catch (error) {
      fetch('/error', {method:'POST', body:String(error.stack ?? error)});
    }`],
  };
  const assetTypes = {
    '/road': 'image/webp',
    '/font': 'font/woff2',
  };
  const assetBodies = new Map();
  let browser;
  let timeout;
  async function readBody(request) {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    return Buffer.concat(chunks);
  }
  const server = createServer(async (request, response) => {
    try {
      const path = request.url;
      response.setHeader('Connection', 'close');
      if (request.method === 'GET' && resources[path]) {
        const [mimeType, body] = resources[path];
        response.writeHead(200, { 'Content-Type': mimeType }).end(body);
      } else if (request.method === 'GET' && assetBodies.has(path)) {
        response.writeHead(200, { 'Content-Type': assetTypes[path] ?? 'image/png' }).end(assetBodies.get(path));
      } else if (request.method === 'POST' && path === '/snapshot') {
        await writeFile(png, await readBody(request));
        response.writeHead(204).end();
      } else if (request.method === 'POST' && path.startsWith('/batch/')) {
        const [, , offset, count] = path.split('/');
        const start = Number(offset);
        const size = Number(count);
        const batch = await readBody(request);
        if (start + size === frames) {
          response.writeHead(204).end();
          return;
        }
        if (start !== frames) throw new Error(`Expected frame ${frames}, got ${start}`);
        await new Promise((resolve, reject) => {
          encoder.child.stdin.write(batch, (error) => error ? reject(error) : resolve());
        });
        frames += size;
        response.writeHead(204).end();
      } else if (request.method === 'POST' && path === '/done') {
        if (frames !== totalFrames) throw new Error(`Encoded ${frames} of ${totalFrames} frames`);
        response.writeHead(204).end();
        done.resolve();
      } else if (request.method === 'POST' && path === '/error') {
        request.setEncoding('utf8');
        let message = '';
        for await (const chunk of request) message += chunk;
        throw new Error(message);
      } else {
        response.writeHead(404).end();
      }
    } catch (error) {
      response.writeHead(500).end(error.message);
      done.reject(error);
    }
  });
  const interrupt = () => done.reject(new Error('Rendering interrupted'));
  process.once('SIGINT', interrupt);
  process.once('SIGTERM', interrupt);
  try {
    await Promise.all(Object.entries(assets).map(async ([path, file]) => {
      assetBodies.set(path, await readFile(file));
    }));
    await access(chromePath);
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const { port } = server.address();
    browser = launch(chromePath, [
      '--headless=new', '--disable-background-networking', '--disable-extensions',
      '--no-first-run', '--no-default-browser-check', '--mute-audio',
      '--user-data-dir=' + join(temporaryDir, 'chrome'), 'http://127.0.0.1:' + port,
    ], { detached: true, stdio: ['ignore', 'ignore', 'pipe'] });
    timeout = setTimeout(() => done.reject(new Error(`Timed out after frame ${frames}`)), 240_000);
    await Promise.race([
      done.promise,
      encoder.exited.then((info) => { if (frames < totalFrames) throw formatFailure('FFmpeg', info); }),
      browser.exited.then((info) => { throw formatFailure('Chrome', info); }),
    ]);
    encoder.child.stdin.end();
    const result = await encoder.exited;
    if (result.code !== 0) throw formatFailure('FFmpeg', result);
    if (!smoke) {
      await rename(mp4, join(outputDir, kind + '.mp4'));
      await rename(png, join(outputDir, kind + '-32.png'));
    }
    console.log(`${smoke ? 'smoke' : kind}: ${frames} frames at ${fps} fps`);
  } catch (error) {
    throw new Error(`${kind}: ${frames}/${totalFrames} frames completed. ${error.message}`, { cause: error });
  } finally {
    process.off('SIGINT', interrupt);
    process.off('SIGTERM', interrupt);
    clearTimeout(timeout);
    server.close();
    server.closeAllConnections();
    encoder.child.stdin.destroy();
    await Promise.all([
      ...(browser ? [stop(browser, true)] : []),
      stop(encoder),
    ]);
    await rm(temporaryDir, { recursive: true, force: true });
  }
}

const [target = 'both'] = process.argv.slice(2);
if (!['drive', 'shop', 'both', '--smoke'].includes(target) || process.argv.length > 3) {
  throw new Error('Usage: node out/work-preview/render.mjs [drive|shop|both|--smoke]');
}
if (target === '--smoke') await render('drive', true);
else for (const kind of target === 'both' ? ['drive', 'shop'] : [target]) await render(kind, false);
