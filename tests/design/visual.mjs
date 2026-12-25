// Run from the candidate checkout after both 2.0 builds have been made.
// DESIGN_BASE_DIR=/abs/path/to/out/chapters node tests/design/visual.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { createServer as probePort } from 'node:net';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { createServer, preview } from 'vite';
import { CHROME, launch, sleep } from '../lib/chrome.mjs';
import { seedDesignatedDriver } from '../lib/side-job-fixtures.mjs';
import { appearance, configurePage, makeFixtures, renderCheckpoint } from './visual-browser.mjs';
import { checkRenderBounds, compareEntrances, playRoutes } from './visual-routes.mjs';

const host = '127.0.0.1';
const output = resolve('out');
const root = resolve(process.env.DESIGN_REPORT_DIR ?? 'out/design-review');
const conditions = [
  { size: [320, 568], name: 'default', scale: 1 },
  { size: [320, 568], name: 'large', scale: 1.25 },
  { size: [390, 844], name: 'default', scale: 1 },
  { size: [390, 844], name: 'large', scale: 1.25 },
];

const hash = buffer => createHash('sha256').update(buffer).digest('hex');
const json = value => JSON.stringify(value, null, 2) + '\n';
const shotName = (side, id) => join(root, side, `${id}.png`);
const previewOptions = { host, port: 0, strictPort: true };
const conditionId = condition => `${condition.size.join('x')}-${condition.name}`;

function inside(parent, child) {
  const fromParent = relative(parent, child);
  return fromParent !== '' && fromParent !== '..' && !fromParent.startsWith('..' + sep) && !isAbsolute(fromParent);
}

async function verifyReportPath() {
  assert.ok(inside(output, root), '디자인 보고서는 작업 폴더의 out 하위에 있어야 함');
  const worktree = await realpath('.');
  await mkdir(output, { recursive: true });
  const actualOutput = await realpath(output);
  assert.equal(actualOutput, join(worktree, 'out'), '디자인 출력 폴더를 외부로 연결할 수 없음');
  let ancestor = root;
  while (ancestor !== output) {
    const actual = await realpath(ancestor).catch(error => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
    if (actual) {
      assert.equal(actual, ancestor, '디자인 보고서 폴더에 심볼릭 링크를 사용할 수 없음');
      break;
    }
    ancestor = dirname(ancestor);
  }
  await mkdir(root, { recursive: true });
}

async function freePort() {
  const probe = probePort();
  return new Promise((resolve, reject) => {
    probe.once('error', reject);
    probe.listen(0, host, () => {
      const { port } = probe.address();
      probe.close(error => error ? reject(error) : resolve(port));
    });
  });
}

async function approvals(path) {
  if (!path) return [];
  const raw = await readFile(path, 'utf8').catch(error => {
    if (error.code === 'ENOENT') return '{"approvals":[]}';
    throw error;
  });
  const data = JSON.parse(raw).approvals;
  assert.ok(Array.isArray(data), '시각 승인 목록에는 approvals 배열이 필요함');
  for (const entry of data) {
    const sha = /^[a-f0-9]{64}$/;
    assert.ok(entry && /^\d+x\d+-(default|large)\/[a-z0-9-]+$/.test(entry.id) &&
      sha.test(entry.before) && sha.test(entry.after) && typeof entry.reason === 'string' && entry.reason.trim(),
    '시각 승인에는 화면 ID, 기준·후보 PNG의 SHA256, 승인 근거가 필요함');
  }
  return data;
}

async function diffInBrowser(before, after) {
  const image = async value => {
    const bytes = Uint8Array.from(atob(value), character => character.charCodeAt(0));
    return createImageBitmap(new Blob([bytes], { type: 'image/png' }));
  };
  const [reference, candidate] = await Promise.all([image(before), image(after)]);
  const { width, height } = reference;
  if (candidate.width !== width || candidate.height !== height) {
    throw Error(`PNG size mismatch: ${width}×${height}, ${candidate.width}×${candidate.height}`);
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(reference, 0, 0);
  const a = context.getImageData(0, 0, width, height);
  context.drawImage(candidate, 0, 0);
  const b = context.getImageData(0, 0, width, height);
  const diff = new ImageData(new Uint8ClampedArray(a.data), width, height);
  let changed = 0;
  let maxChannelDelta = 0;
  let offEdge = 0;
  const channelDistance = (left, right) => Math.max(
    ...[0, 1, 2].map(channel => Math.abs(a.data[left + channel] - a.data[right + channel])),
  );
  let left = width, top = height, right = -1, bottom = -1;
  for (let offset = 0; offset < a.data.length; offset += 4) {
    let pixelDelta = 0;
    for (let channel = 0; channel < 4; channel++) {
      pixelDelta = Math.max(pixelDelta, Math.abs(a.data[offset + channel] - b.data[offset + channel]));
    }
    if (pixelDelta) {
      changed++;
      maxChannelDelta = Math.max(maxChannelDelta, pixelDelta);
      const pixel = offset / 4;
      const x = pixel % width, y = Math.floor(pixel / width);
      const neighbors = [
        x > 0 ? offset - 4 : offset,
        x < width - 1 ? offset + 4 : offset,
        y > 0 ? offset - 4 * width : offset,
        y < height - 1 ? offset + 4 * width : offset,
      ];
      if (!neighbors.some(neighbor => channelDistance(offset, neighbor) >= 8)) offEdge++;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      diff.data.set([255, 31, 87, 255], offset);
    } else {
      for (let channel = 0; channel < 3; channel++) diff.data[offset + channel] = Math.round(a.data[offset + channel] * .32);
    }
  }
  if (!changed) return { changed };
  context.putImageData(diff, 0, 0);
  return { changed, maxChannelDelta, offEdge, bounds: { left, top, right, bottom }, png: canvas.toDataURL('image/png').split(',')[1] };
}

async function compareImages(page, id, entries) {
  const images = await Promise.all(['before', 'after'].map(side => readFile(shotName(side, id))));
  const [before, after] = images.map(hash);
  if (before === after) return { id, before, after, changed: 0 };
  const encoded = images.map(buffer => buffer.toString('base64'));
  const { png, ...result } = await page.eval(`(${diffInBrowser})(...${JSON.stringify(encoded)})`);
  if (png) {
    const file = shotName('diff', id);
    await mkdir(resolve(file, '..'), { recursive: true });
    await writeFile(file, Buffer.from(png, 'base64'));
  }
  const approved = entries.find(entry => entry.id === id && entry.before === before && entry.after === after);
  // Repeated captures of the same build can differ by a single channel step
  // at clipped edges, with two steps observed on two pixels at an input border.
  // Keep those pixels in the report and compare geometry/computed styles exactly.
  const rasterNoise = result.changed > 0 && result.offEdge === 0 &&
    ((result.changed <= 64 && result.maxChannelDelta <= 1) ||
      (result.changed <= 4 && result.maxChannelDelta <= 2));
  return { id, before, after, ...result, rasterNoise, approval: approved?.reason };
}

async function settledScreenshot(page, path) {
  const initial = await page.send('Page.captureScreenshot', { format: 'png' });
  let previous = initial.data;
  for (let step = 0; step < 4; step++) {
    await sleep(75);
    const frame = await page.send('Page.captureScreenshot', { format: 'png' });
    if (frame.data === previous) {
      await mkdir(resolve(path, '..'), { recursive: true });
      await writeFile(path, Buffer.from(frame.data, 'base64'));
      return;
    }
    previous = frame.data;
  }
  throw Error(`두 연속 화면이 일치하지 않음: ${path}`);
}

async function play(page, site, side, condition, fixtures) {
  const { size: [width, height], scale } = condition;
  const conditionName = conditionId(condition);
  await page.send('Page.bringToFront');
  const id = await configurePage(page, scale);
  const shots = {};
  const styles = {};
  let error;
  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
  try {
    await playRoutes(page, site, fixtures, async (name, selector, parts) => {
      await renderCheckpoint(page);
      await checkRenderBounds(page, name, condition.size, condition.scale, { baseline: side === 'before' });
      const path = shotName(side, `${conditionName}/${name}`);
      await settledScreenshot(page, path);
      shots[name] = path;
      if (selector) styles[name] = await appearance(page, selector, parts);
    });
  } catch (failure) {
    await page.shot(shotName(side, `${conditionName}/route-failure`)).catch(() => {});
    error = failure.stack;
    console.error(`${conditionName} ${side}: ${failure.message.split('\n')[0]}`);
  } finally {
    await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: id });
  }
  return { shots, styles, error, parity: compareEntrances(styles) };
}

function reportPage(report) {
  const escape = value => String(value).replace(/[&<>"']/g, character =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const rows = report.comparisons.map(({ id, changed, rasterNoise, approval }) => {
    const link = (side, label) => `<a href="${side}/${escape(id)}.png">${label}</a>`;
    return `<tr><th scope="row">${escape(id)}</th><td>${link('before', '기준')}</td><td>${link('after', '변경')}</td>
      <td>${changed ? link('diff', changed + (rasterNoise ? '픽셀 · 래스터 편차' : '픽셀')) : '일치'}</td><td>${escape(approval ?? '')}</td></tr>`;
  }).join('');
  const issues = report.issues.map(issue => `<li>${escape(issue.split('\n')[0])}</li>`).join('');
  return `<!doctype html><html lang="ko"><meta charset="utf-8"><title>게임 화면 비교</title>
    <style>body{font:1rem system-ui,sans-serif;max-width:65rem;margin:2rem auto;padding:1rem}table{border-collapse:collapse}
    th,td{padding:.45rem .8rem;border-bottom:1px solid #999;text-align:left}a{color:#315ca8}</style>
    <h1>게임 화면 비교</h1><p><a href="report.json">세부 비교 기록</a></p><ul>${issues}</ul>
    <table><thead><tr><th>화면</th><th>기준판</th><th>후보판</th><th>픽셀 차이</th><th>승인</th></tr></thead>
    <tbody>${rows}</tbody></table></html>`;
}

const report = {
  components: {
    ConfirmationPanel: { source: 'src/ui/UiChrome.tsx', routes: ['게임 메뉴 → 설정 → 게임 나가기', '로비 → 새로 시작'] },
    CharacterWardrobe: { source: 'src/ui/CharacterWardrobe.tsx', routes: ['새 게임 → 오프닝 → 내 모습', '메뉴 → 내 정보 → 내 모습'] },
  },
  conditions: [], comparisons: [], issues: [],
};
let page, decoder, fixturesServer, reference, candidate;
let reportReady = false;
try {
  await verifyReportPath();
  reportReady = true;
  assert.ok(CHROME, 'Chrome 바이너리 경로를 CHROME에 지정하세요.');
  assert.ok(process.env.DESIGN_BASE_DIR, '기준 2.0 빌드 폴더를 DESIGN_BASE_DIR에 지정하세요.');
  const baseDir = resolve(process.env.DESIGN_BASE_DIR);
  const candidateDir = resolve(process.env.DESIGN_CANDIDATE_DIR ?? 'out/chapters');
  const [actualBase, actualCandidate] = await Promise.all([realpath(baseDir), realpath(candidateDir)]);
  assert.notEqual(actualBase, actualCandidate, '기준판과 후보판은 별도 빌드 폴더여야 함');
  await Promise.all([readFile(join(baseDir, 'index.html')), readFile(join(candidateDir, 'index.html'))]);
  const entries = await approvals(process.env.DESIGN_APPROVALS);
  report.builds = { before: baseDir, after: candidateDir };
  await Promise.all(['before', 'after', 'diff'].map(side => rm(join(root, side), { recursive: true, force: true })));
  reference = await preview({ mode: 'chapters', logLevel: 'error', build: { outDir: baseDir }, preview: previewOptions });
  candidate = await preview({ mode: 'chapters', logLevel: 'error', build: { outDir: candidateDir }, preview: previewOptions });
  fixturesServer = await createServer({ mode: 'chapters', logLevel: 'error', server: previewOptions });
  await fixturesServer.listen();
  page = await launch({ port: Number(process.env.CHROME_PORT ?? await freePort()) });
  report.chrome = (await page.send('Browser.getVersion')).product;
  const setupScript = await configurePage(page, 1);
  await page.send('Page.navigate', { url: fixturesServer.resolvedUrls.local[0] });
  const fixtures = await page.eval(`(${makeFixtures})(${seedDesignatedDriver})`);
  await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: setupScript });
  await fixturesServer.close();
  fixturesServer = null;
  decoder = await page.newWindow();
  const selected = process.env.DESIGN_CONDITION
    ? conditions.filter(condition => conditionId(condition) === process.env.DESIGN_CONDITION)
    : conditions;
  assert.ok(selected.length, 'DESIGN_CONDITION은 화면 크기와 배율 조건 ID여야 함');
  for (const condition of selected) {
    const id = conditionId(condition);
    const before = await play(page, reference.resolvedUrls.local[0], 'before', condition, fixtures);
    const after = await play(page, candidate.resolvedUrls.local[0], 'after', condition, fixtures);
    report.conditions.push({ id, before, after });
    for (const [side, result] of [['before', before], ['after', after]]) {
      if (result.parity.length) report.issues.push(`${id} ${side} 공통 UI 경로 ${result.parity.length}개 스타일·상태 불일치`);
      if (result.error) report.issues.push(`${id} ${side} 플레이 실패: ${result.error}`);
    }
    if (!Object.keys(before.shots).length || !Object.keys(after.shots).length) report.issues.push(`${id} 캡처 없음`);
    if (Object.keys(before.shots).join() !== Object.keys(after.shots).join()) report.issues.push(`${id} 캡처 경로 불일치`);
    for (const shot of Object.keys(before.shots)) {
      if (!after.shots[shot]) continue;
      const result = await compareImages(decoder, `${id}/${shot}`, entries);
      report.comparisons.push(result);
      if (result.changed && !result.approval && !result.rasterNoise) report.issues.push(`${result.id}: ${result.changed}픽셀 변경`);
      if (before.styles[shot] && !result.approval) {
        try {
          assert.deepEqual(after.styles[shot], before.styles[shot]);
        } catch (error) {
          report.issues.push(`${result.id}: 적용 스타일·상태·배치가 달라짐\n${error.message}`);
        }
      }
    }
    console.log(`${id} · 기준 ${Object.keys(before.shots).length}장 · 후보 ${Object.keys(after.shots).length}장 · 누적 실패 ${report.issues.length}건`);
  }
} catch (error) {
  report.issues.push(error.stack);
} finally {
  page?.close();
  await Promise.all([reference?.close(), candidate?.close(), fixturesServer?.close()]);
  if (reportReady) {
    await Promise.all([
      writeFile(join(root, 'report.json'), json(report)),
      writeFile(join(root, 'index.html'), reportPage(report)),
    ]);
    console.log(`비교 ${report.comparisons.length}건 · 보고서 ${join(root, 'report.json')}`);
  }
  if (report.issues.length) {
    for (const issue of report.issues) console.error(issue.split('\n')[0]);
    process.exitCode = 1;
  }
}
