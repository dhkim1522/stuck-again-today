// INTERLUDE_GALLERY=/tmp/interlude-gallery node tests/interlude-art-gallery.mjs
// Render the chapter assets through the real component on a loopback-only Vite server.
import assert from 'node:assert/strict';
import { createServer as createPortProbe } from 'node:net';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { checkLayout } from './lib/ui-layout.mjs';

const host = '127.0.0.1';
const output = resolve(process.env.INTERLUDE_GALLERY ?? 'out/interlude-art-gallery');
const galleryPath = '/__interlude_gallery__/';
const scene = '.chapter-interlude';
const controls = '.chapter-interlude-controls';
const artKeys = [
  'cafe', 'coworker', 'demonstrate', 'doors', 'emptyCafe', 'hospital', 'housing', 'invitation',
  'leaseVisit', 'ledger', 'listing', 'message', 'missed', 'photoGroup', 'platform', 'separate',
  'share', 'walk', 'weekend', 'windowSeat',
];

const documentHtml = `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0"><title>나이 전환 그림 검수</title>
</head><body><div id="root"></div><script type="module">
  import { createElement } from 'react';
  import { createRoot } from 'react-dom/client';
  import { Stage } from '/src/ui/App.tsx';
  import { ChapterInterlude } from '/src/ui/ChapterInterlude.tsx';
  import { INTERLUDE_ART, INTERLUDE_CHAPTERS, INTERLUDE_CLIPS } from '/src/data/chapterInterludeClips.ts';
  import '/src/ui/style.css';
  import '/src/ui/console-ui.css';
  import '/src/ui/chapterJourney.css';

  const root = createRoot(document.querySelector('#root'));
  const ordinary = Object.values(INTERLUDE_CHAPTERS).flatMap(chapter => chapter.ordinary);
  const noop = () => {};
  window.showInterludeArt = (key, mode) => {
    const clip = ordinary.find(clip => clip.art === key) ?? INTERLUDE_CLIPS.find(clip => clip.art === key);
    const art = INTERLUDE_ART[key];
    if (!clip?.text || !art?.still) throw new Error('그림이나 제품 자막 없음: ' + key);
    const shot = { ...art, text: clip.text };
    root.render(createElement(Stage, null, createElement(ChapterInterlude, {
      key: key + '-' + mode, shots: [shot, shot, shot], pending: false, failed: false,
      onComplete: noop, onClose: noop,
    })));
    return { text: shot.text, hasMotion: Boolean(shot.motion) };
  };
</script></body></html>`;

function freePort() {
  const probe = createPortProbe();
  return new Promise((done, fail) => {
    probe.once('error', fail);
    probe.listen(0, host, () => {
      const { port } = probe.address();
      probe.close(error => error ? fail(error) : done(port));
    });
  });
}

async function waitFor(page, expression, label) {
  const until = performance.now() + 10_000;
  do {
    const value = await page.eval(expression);
    if (value) return value;
    await sleep(40);
  } while (performance.now() < until);
  throw new Error(`${label}\n${page.logs.slice(-4).join('\n')}`);
}

async function take(page, width, key, mode) {
  const frozen = mode === 'still';
  await page.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: frozen ? 'reduce' : 'no-preference' }],
  });
  const sample = await page.eval(`showInterludeArt(${JSON.stringify(key)}, ${JSON.stringify(mode)})`);
  await waitFor(page, `(() => {
    const root = document.querySelector('${scene}[data-frozen="${frozen}"]');
    const still = root?.querySelector('img[data-kind="still"][data-ready="true"]');
    const motion = root?.querySelector('img[data-kind="motion"]');
    const text = root?.querySelector('.chapter-interlude-copy p')?.textContent;
    return text === ${JSON.stringify(sample.text)} && still?.naturalWidth > 0 &&
      (${frozen} ? !motion : motion?.dataset.ready === 'true' && motion.naturalWidth > 0);
  })()`, `${key} ${mode} 표시`);
  const images = await page.eval(`(async () => {
    const images = [...document.querySelectorAll('${scene} .chapter-interlude-pictures img')];
    await Promise.all([...images.map(img => img.decode()), document.fonts.ready]);
    return images.map(img => ({ kind: img.dataset.kind, width: img.naturalWidth, height: img.naturalHeight }));
  })()`);
  assert.deepEqual(images.map(image => image.kind), frozen ? ['still'] : ['still', 'motion']);
  if (!frozen) await sleep(500);
  await checkLayout(page, `${width}px ${key} ${mode}`, {
    root: scene, targets: ['.chapter-interlude-copy p', controls], touch: [`${controls} button`],
  });
  await page.shot(resolve(output, `${width}-${key}-${mode}.png`));
  return { ...sample, images };
}

async function collect(base, width, height) {
  const page = await launch({ width, height, port: await freePort() });
  try {
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
    await page.send('Page.navigate', { url: base });
    await waitFor(page, `typeof window.showInterludeArt === 'function'`, '나이 전환 갤러리 시작');
    const results = [];
    for (const key of artKeys) {
      const still = await take(page, width, key, 'still');
      const motion = still.hasMotion ? await take(page, width, key, 'motion') : undefined;
      results.push({ key, text: still.text, still: still.images[0], motion: motion?.images[1] });
    }
    console.log(`${width}×${height} 정지화 ${results.length}개, 모션 ${results.filter(result => result.motion).length}개 디코딩 및 캡처`);
    return { viewport: [width, height], results };
  } finally {
    page.close();
  }
}

const server = await createServer({
  mode: 'chapters', logLevel: 'error',
  server: { host, port: await freePort(), strictPort: true, watch: null, ws: false, hmr: false },
  plugins: [{ name: 'interlude-art-gallery', configureServer(vite) {
    vite.middlewares.use((req, res, next) => {
      if (req.url !== galleryPath) return next();
      vite.transformIndexHtml(galleryPath, documentHtml).then(html => {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(html);
      }).catch(next);
    });
  } }],
});
try {
  await server.listen();
  const base = new URL(galleryPath, server.resolvedUrls.local[0]).href;
  await mkdir(output, { recursive: true });
  const checks = [];
  for (const [width, height] of [[320, 568], [390, 844]]) checks.push(await collect(base, width, height));
  await writeFile(resolve(output, 'report.json'), JSON.stringify(checks, null, 2) + '\n');
} finally {
  await server.close();
}
