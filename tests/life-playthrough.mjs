// node tests/life-playthrough.mjs --run <각본> [--from <저장 파일>] [--width 320|390] [--until <나이>] [--seed <32자리>] [--out <기록 폴더>] [--build <빌드 폴더>]
// node tests/life-playthrough.mjs --run <각본> --selftest
//
// 2.1 최종 검수용 연속 플레이 도구(먼저 `npm run build:chapters`).
// 실제 빌드(out/chapters)를 헤드리스 Chrome으로 열어, 한 저장을 29세 첫날부터 67세 끝까지 실제 플레이어가 사는 하루로 이어 간다.
// - 시간: Date.now에 작은 폭만 더해 민다(한 번에 20분 이하, 다음 이야기 창·07:00·장 마감·20:00·21:00 앞에서는 그 경계까지만).
//   창·카드·확인 창·결산·속보·주말·전환 화면이 떠 있으면 밀지 않는다. 저장의 시계 값이나 계좌는 고치지 않는다.
// - 건너뜀 감시(tests/lib/playthrough-monitor.mjs): 화면 시계가 행동 없이 30분 넘게 뛰거나 거래일이 빠지면 바로 멈춘다.
// - 조작: 보이고 눌리는 단추만 CDP 마우스 입력으로 누른다. 같은 화면에서 멈추면 캡처를 남기고 멈춘다.
// - 각본: tests/playthrough/runs/<각본>.mjs. 장마다 각본이 노린 갈래에 들어갔는지 저장의 사실(facts)로 확인한다.
// - 기록: out/playthrough/<각본>/ 의 events.jsonl, story-<나이>.md, shots/, console.txt, findings.md, monitor.json, saves/<나이>.json
// - 이어 하기: 장이 시작될 때 저장(IndexedDB 전체)을 saves/<나이>.json으로 내보낸다. --from 으로 그 장 첫날부터 다시 시작한다.
// 판마다 포트·캐시·출력 폴더가 달라 네 판을 동시에 돌릴 수 있다. 끝나거나 멈추면 직접 띄운 서버와 Chrome을 닫는다.
import assert from 'node:assert/strict';
import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer as createPortProbe } from 'node:net';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { createServer, preview } from 'vite';
import { launch, sleep } from './lib/chrome.mjs';
import { installHarness, scanScreen, readState, readHud, nextStops, exportSave, importSave, reachButton } from './lib/playthrough-page.mjs';
import { SkipMonitor, SkipError, hudMinute } from './lib/playthrough-monitor.mjs';
import { Recorder, wordMismatch, amountsIn, hhmm } from './lib/playthrough-record.mjs';

// ───────────────────────── 인자 ─────────────────────────
const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = argv.indexOf('--' + name);
  return i < 0 ? fallback : argv[i + 1];
};
const flag = name => argv.includes('--' + name);
const runName = arg('run');
assert.ok(runName, '--run <각본 이름>이 필요하다 (tests/playthrough/runs/)');
const runFile = resolve('tests/playthrough/runs', runName + '.mjs');
const run = (await import(pathToFileURL(runFile).href)).default;
const width = Number(arg('width', 390));
assert.ok(width === 320 || width === 390, '--width는 320 또는 390');
const height = width === 320 ? 568 : 844;
const seed = arg('seed', run.seed);
assert.match(seed, /^[0-9a-f]{32}$/, '씨앗은 32자리 16진수');
const until = Number(arg('until', 67));
const fromFile = arg('from');
const selftest = flag('selftest');
// --out: 이미 있는 out/playthrough 기록을 덮지 않고 다른 폴더에 쓴다(재검수용)
// --build: out/chapters 대신 다른 폴더의 빌드로 돈다. 다른 재생이 out/chapters를 쓰는 동안 시험 빌드를 따로 돌릴 때 쓴다
const outDir = resolve(arg('out', 'out/playthrough'), selftest ? runName + '-selftest' : runName + (width === 320 ? '-320' : ''));
const TICK_MS = 16;
const UI_SPEED = Number(arg('ui-speed', 10)); // 화면 연출만 빠르게(게임 시계와 무관)
const CARD_WAIT_MS = Math.ceil(2000 / UI_SPEED) + 400;
const STEP = 20; // 조용한 때 한 번에 미는 최대 게임 분
const STUCK_LIMIT = 40; // 같은 화면에서 이만큼 시도해도 바뀌지 않으면 멈춘다
const WEATHER_NAME = { clear: '맑음', cloudy: '흐림', rain: '비', snow: '눈' };
const BOUNDARIES = [7 * 60, 8 * 60, 9 * 60, 15 * 60 + 30, 20 * 60, 21 * 60, 23 * 60, 26 * 60];
// 정해진 날마다 되풀이되는 이야기(점심 내기). 같은 카드가 다시 나오는 것이 정상이다
const RECURRING_STORY = /^lunch-bet-/;
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

await mkdir(join(outDir, 'saves'), { recursive: true });
const rec = new Recorder(outDir);
const monitor = new SkipMonitor();
const monitorSummaries = [];
const t0 = Date.now();
const chapterTimes = {};
let chrome, source, built;
let exitCode = 0;
let lastShot = null;
let logCursor = 0;
const perf = { stops: 0, wait: 0, pushes: 0, scan: 0, scans: 0, by: {} };
async function timed(name, promise) {
  const t = Date.now();
  try { return await promise; } finally { perf.by[name] = (perf.by[name] ?? 0) + Date.now() - t; }
}
const ORDER = ['confirm', 'result', 'weekend', 'card', 'news', 'settle', 'other'];

// 판 등록: 고정한 씨앗으로 life-v3 시장을 받는다
const runId = uuidFrom(runName + seed);
const enrollment = { ruleset: 'life-cash-annual-v1', marketGenerator: 'seeded-v3', runSeed: seed, runId, token: 'a'.repeat(43) };

for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => {
  console.error(`[${runName}] ${signal}: 직접 띄운 Chrome과 서버를 닫는다`);
  // 중간에 멈춰도 그때까지의 이야기와 자동 후보를 남긴다
  try {
    for (const age of rec.byAge.keys()) rec.writeStory(age);
    rec.writeFindings({ monitor: monitorSummaries });
  } catch (error) { console.error('기록 마무리 실패', error); }
  chrome?.close();
  await built?.close().catch(() => {});
  await source?.close().catch(() => {});
  process.exit(130);
});

try {
  const build = resolve(arg('build', 'out/chapters'));
  await access(resolve(build, 'index.html'));
  const address = { host: '127.0.0.1', port: 0 };
  source = await createServer({
    mode: 'chapters', logLevel: 'error', cacheDir: resolve(`out/vite-playthrough-${runName}${width === 320 ? '-320' : ''}-cache`), // 같은 판의 390·320을 함께 돌려도 캐시가 겹치지 않게
    server: { ...address, middlewareMode: true, hmr: false, watch: null, ws: false },
  });
  built = await preview({
    mode: 'chapters', logLevel: 'error', build: { outDir: build }, preview: address,
    plugins: [{ name: 'playthrough-source-modules', configurePreviewServer(vite) {
      // 게임 페이지와 번들은 preview가, 저장을 읽는 엔진 모듈만 Vite가 응답한다(three-days-play.mjs와 같은 방식).
      vite.middlewares.use((req, res, next) => {
        if (/^\/(?:src\/|node_modules\/|@)/.test(req.url)) source.middlewares(req, res, next);
        else next();
      });
    } }],
  });
  const url = built.resolvedUrls.local[0];
  const browserPort = await openPort(Number(arg('port', 0)));
  console.log(`[${runName}] ${url} Chrome ${browserPort} ${width}×${height} 씨앗 ${seed}${fromFile ? ' 이어서 ' + fromFile : ''}`);
  chrome = await launch({ width, height, port: browserPort });
  await chrome.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await chrome.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(${installHarness.toString()})(${JSON.stringify({ tickMs: TICK_MS, enrollment, uiSpeed: UI_SPEED })})`,
  });

  if (fromFile) {
    const dump = JSON.parse(await readFile(resolve(fromFile), 'utf8'));
    await chrome.goto(url, 400);
    await chrome.eval(`(${importSave.toString()})(${JSON.stringify(dump)})`);
    await chrome.send('Page.reload', { ignoreCache: true });
    await sleep(600);
    rec.truncateFrom(dump.age ?? 0);
  } else {
    await chrome.goto(url, 400);
  }
  // 지난 실행이 남긴 실패 기록은 지운다(이번 실행이 실패하면 다시 쓴다)
  await rm(join(outDir, 'failure.json'), { force: true });
  await play();
} catch (error) {
  if (error.done) {
    console.log(`[${runName}] ${until}세 장까지 마쳤다`);
  } else {
  exitCode = 1;
  const shot = chrome ? await capture('failure').catch(() => null) : null;
  console.error(`[${runName}] 실패:`, error instanceof SkipError ? error.message : error);
  if (error.detail) console.error(JSON.stringify(error.detail).slice(0, 800));
  await writeFile(join(outDir, 'failure.json'), JSON.stringify({ message: error.message, detail: error.detail ?? null,
    stack: error.stack, shot, skip: error instanceof SkipError, selftest }, null, 1));
  if (selftest && error instanceof SkipError) {
    exitCode = 0;
    console.log(`[${runName}] 자가 시험 통과: 건너뜀 감시가 멈췄다 — ${error.message}`);
  }
  }
} finally {
  try { if (chrome) rec.consoleLines(drainLogs()); } catch {}
  try {
    for (const age of rec.byAge.keys()) rec.writeStory(age);
    rec.writeFindings({ monitor: monitorSummaries });
    await writeFile(join(outDir, 'monitor.json'), JSON.stringify({ summaries: monitorSummaries, chapterTimes,
      jumps: monitor.chapters.map(c => ({ age: c.age, jumps: c.jumps })) }, null, 1));
  } catch (error) { console.error('기록 마무리 실패', error); }
  chrome?.close();
  await built?.close();
  await source?.close();
  console.log(`[${runName}] 끝 (${Math.round((Date.now() - t0) / 1000)}초) → ${outDir}`);
  process.exit(exitCode);
}

// ───────────────────────── 플레이 ─────────────────────────
async function play() {
  const ctx = {
    age: null, state: null, day: null, dayPlan: null, stuck: 0, lastSig: '', seenCards: new Map(), lastStoryAt: [],
    quietDays: 0, lastNewDay: null, seenAlerts: new Set(), done: new Set(), chapterStart: Date.now(), verified: new Set(),
  };
  for (;;) {
    const s = await scan();
    rec.consoleLines(drainLogs());
    const sig = signature(s);
    ctx.stuck = sig === ctx.lastSig ? ctx.stuck + 1 : 0;
    ctx.lastSig = sig;
    if (ctx.stuck > STUCK_LIMIT) throw new Error(`같은 화면에서 멈췄다: ${sig.slice(0, 300)}`);

    if (s.screen === 'lobby') { await lobby(s); continue; }
    if (s.screen === 'opening') { await tapSel('.opening .skip'); continue; }
    if (s.screen === 'setup') { await tapSel('.character-setup-start'); continue; }
    if (s.screen === 'ending') { if (await ending(ctx, s)) return; continue; }

    const interlude = s.overlays.find(o => o.type === 'interlude' || o.type === 'arrival');
    if (s.screen === 'interlude' || interlude) {
      if (await transition(ctx, s)) return;
      continue;
    }
    // 경마장은 게임 화면을 갈아 끼운다(HUD 없음). 주말 안의 일이라 시계 감시 대상이 아니다
    if (s.race) { await race(ctx, s, null); continue; }
    if (s.screen !== 'playing') { await sleep(60); continue; }

    // 장이 바뀌었거나 처음이면 저장을 읽고 감시를 새로 시작한다
    if (ctx.age === null) { await beginChapter(ctx); continue; }
    if (s.animating && !s.overlays.length && !s.race) { await timed('anim', sleep(120)); continue; }
    const at = monitor.sample(s.hud, 'scan');
    if (at && at.day !== ctx.day) await timed('newDay', newDay(ctx, at));

    const top = topOverlay(s.overlays);
    if (top) { await timed('overlay:' + top.type, overlay(ctx, s, top, at)); continue; }
    if (s.guide?.close?.ok && s.guide.text) { await timed('guide', guideNote(ctx, s, at)); continue; }
    if (s.sheetOpen) { await tapLabel('주식 닫기'); continue; }
    noteAlerts(ctx, s, at);
    if (s.heldTitle) {
      const title = s.heldTitle;
      const alert = await poll(async () => (await scan()).alerts.find(a =>
        a.button?.ok && a.button.label === `생활 · ${title} 보기`), `마감 알림 「${title}」`);
      monitor.action('reopen-held:' + title);
      await press(alert.button.point);
      await poll(async () => (await scan()).overlays.some(o => o.type === 'card' && o.title === title), `마감 카드 「${title}」 재진입`);
      ctx.heldReopen = title;
      await settleAction();
      continue;
    }

    if (selftest && at && ctx.selftestArmed) {
      // 일부러 세 시간을 한 번에 민다. 건너뜀 감시가 멈춰야 한다
      console.log(`[${runName}] 자가 시험: 180분을 한 번에 민다`);
      await pushMinutes(ctx, 180);
      await waitHud(at.minute + 180, at.day, 8000);
      const after = await scan();
      monitor.sample(after.hud, 'selftest');
      throw new Error('자가 시험 실패: 180분을 밀었는데 건너뜀 감시가 멈추지 않았다');
    }
    if (await timed('task', scripted(ctx, s, at))) continue;
    if (await timed('main', mainAction(ctx, s, at))) continue;
    if (selftest && at && at.minute >= 9 * 60) { ctx.selftestArmed = true; continue; }
    await timed('advance', advance(ctx, s, at));
  }
}

async function lobby(s) {
  const cont = s.main.find(b => b.cls.includes('lobby-continue') || b.label === '이어하기');
  if (cont) { await press(cont.point); await sleep(300); return; }
  if (await exists('#player-name')) {
    await tapSel('#player-name');
    await chrome.send('Input.insertText', { text: run.player ?? '검수' });
    await tapSel('.lobby-name [type="submit"]');
    await sleep(400);
    return;
  }
  await tapSel('.lobby-start');
  await sleep(300);
}

async function beginChapter(ctx) {
  const st = await state();
  assert.ok(st.ok, '저장을 읽지 못했다: ' + st.reason);
  assert.ok(st.clock?.game, '저장에 시계가 없다');
  ctx.age = st.age;
  ctx.state = st;
  ctx.chapterStart = Date.now();
  ctx.day = null;
  monitor.beginChapter({ age: st.age, dates: st.dates, startDay: st.startDay, lastDay: st.deadline.day });
  // 불러온 직후 화면 시계는 한두 번 예전 값을 보일 수 있다. 저장의 시계와 같은 날을 보일 때부터 감시한다
  await poll(async () => {
    const loc = monitor.locate((await scan()).hud);
    return loc && !loc.unknown && loc.day === st.clock.game.day;
  }, `화면 시계가 저장의 ${st.dates[st.clock.game.day]}을 보임`);
  console.log(`[${runName}] ${st.age}세 장 시작: 거래일 ${st.startDay}~${st.deadline.day} (${st.deadline.day - st.startDay + 1}일), 시장 ${st.marketSeed ?? ''}`);
  // 장 첫날 저장을 내보낸다(--from으로 이 장부터 다시 시작)
  const dump = await chrome.eval(`(${exportSave.toString()})()`);
  dump.age = st.age;
  await writeFile(join(outDir, 'saves', `${st.age}.json`), JSON.stringify(dump));
  rec.event({ age: st.age, type: 'action', important: true, title: `${st.age}세 장 시작`, date: st.dates[st.startDay],
    note: `거래일 ${st.deadline.day - st.startDay + 1}일 · 저장 saves/${st.age}.json` });
  if (st.age < 29 || !/^life-v3:/.test(st.marketSeed ?? 'life-v3:')) throw new Error('life-v3 판이 아니다: ' + st.marketSeed);
  if (ctx.stopAtNextChapter) throw Object.assign(new Error('until'), { done: true });
}

async function newDay(ctx, at) {
  const prevDay = ctx.day;
  ctx.day = at.day;
  ctx.state = await state();
  const date = ctx.state.dates[at.day];
  const rng = rngOf(runName, date);
  const weekday = new Date(date + 'T00:00:00Z').getUTCDay();
  const late = run.night?.(ctx, date, weekday, rng) ?? (rng() < (run.lateShare ?? 0.45));
  // 출근은 07:10~07:50 사이. 08:00 전에 열리는 이야기 창이 있으면 그 창을 본 뒤로 미룬다
  const early = ctx.state.windows.filter(w => w.from?.day === at.day && w.from.minute < 8 * 60).map(w => w.from.minute);
  let work = 7 * 60 + 10 + Math.floor(rng() * 41);
  if (early.length) work = Math.max(work, Math.max(...early) + 5);
  ctx.dayPlan = { date, weekday, late, work, worked: false, bed: late ? 23 * 60 : 20 * 60, newEvents: 0 };
  if (prevDay !== null) {
    const quiet = ctx.lastDayEvents === 0;
    ctx.quietDays = quiet ? ctx.quietDays + 1 : 0;
    if (ctx.quietDays === 11) rec.finding('새 일이 없는 날이 10거래일 넘게 이어짐', ctx.age, date, `${ctx.quietDays}거래일째 새 카드·속보·주말 없음`);
  }
  ctx.lastDayEvents = 0;
  verifyBranches(ctx, false);
  const mins = Math.round((Date.now() - ctx.chapterStart) / 1000);
  if ((at.day - ctx.state.startDay) % 5 === 0) console.log(`[${runName}] ${ctx.age}세 ${date} (${at.day - ctx.state.startDay + 1}/${ctx.state.deadline.day - ctx.state.startDay + 1}) ${mins}초 · 밀기 ${perf.pushes}번 기다림 ${Math.round(perf.wait / 1000)}초 · 멈출 자리 ${Math.round(perf.stops / 1000)}초 · 읽기 ${perf.scans}번 ${Math.round(perf.scan / 1000)}초 · ${Object.entries(perf.by).map(([k, v]) => `${k} ${Math.round(v / 1000)}`).join(' ')}`);
}

/** 각본이 노린 갈래를 사실로 확인한다. final이면 장 끝의 확인이다 */
function verifyBranches(ctx, final) {
  const expect = run.expect?.[ctx.age];
  if (!expect || !ctx.state) return [];
  const ids = new Set(ctx.state.facts.map(f => f.id));
  const has = want => want instanceof RegExp ? [...ids].some(id => want.test(id)) : ids.has(want);
  const results = [];
  for (const e of expect) {
    // 사실(facts)로 못 보는 것(반대매매 등)은 `state`로 저장 상태를 직접 본다. 장부는 뒤에 정리될 수 있어 장 중에 한 번 맞았으면 맞은 것으로 친다
    const key = `${ctx.age}:${e.label}`;
    const ok = e.state ? !!e.state(ctx.state) || ctx.verified.has(key) : e.any ? e.any.some(has) : has(e.id);
    const not = e.not && e.not.some(has);
    if (ok && !not && !ctx.verified.has(key)) {
      ctx.verified.add(key);
      rec.event({ age: ctx.age, type: 'action', important: true, title: `갈래 확인: ${e.label}`, date: ctx.dayPlan?.date });
    }
    if (final) results.push({ label: e.label, ok: ok && !not, id: e.state ? 'state' : String(e.id ?? e.any), not: not ? String(e.not) : undefined });
    else if (not && !ctx.verified.has(key + ':not')) {
      ctx.verified.add(key + ':not');
      rec.finding('각본 갈래 이탈', ctx.age, ctx.dayPlan?.date ?? '', `「${e.label}」에서 벗어난 사실이 생겼다: ${[...ids].filter(id => e.not.some(w => w instanceof RegExp ? w.test(id) : w === id)).join(', ')}`);
    }
  }
  return results;
}

// ───────────────────────── 창 처리 ─────────────────────────
function topOverlay(list) {
  for (const type of ORDER) {
    const hit = list.find(o => o.type === type);
    if (hit) return hit;
  }
  return null;
}

async function overlay(ctx, s, o, at) {
  const where = whereNow(ctx, s, at);
  if (o.overflow?.length) {
    const key = o.type + o.title + o.overflow.join();
    if (!ctx.done.has(key)) {
      ctx.done.add(key);
      const shot = await capture(`overflow-${o.type}`);
      rec.finding('단추·글자 넘침', ctx.age, `${where.date} ${where.time} ${o.type} 「${o.title}」`, o.overflow.join(' / '), { shot });
    }
  }
  if (o.type === 'confirm') return confirmDialog(ctx, s, o, where);
  if (o.type === 'result') {
    const close = o.closes.find(b => b.ok);
    if (!close) { await sleep(60); return; }
    const last = rec.byAge.get(ctx.age)?.at(-1);
    if (last?.type === 'card' && !last.result) last.result = o.text;
    await capture(`result-${where.date}`);
    monitor.action('close-result');
    await press(close.point);
    await poll(async () => !(await scan()).overlays.some(x => x.type === 'result'), '장소 결과 닫기');
    await settleAction();
    return;
  }
  if (o.type === 'weekend') return weekend(ctx, s, o, where);
  if (o.type === 'card') return card(ctx, s, o, where, at);
  if (o.type === 'news') return news(ctx, s, o, where);
  if (o.type === 'settle') return settle(ctx, s, o, where);
  return other(ctx, s, o, where);
}

async function card(ctx, s, o, where, at) {
  await settleArt();
  const fresh = await scan();
  const c = fresh.overlays.find(x => x.type === 'card' && x.title === o.title) ?? o;
  // 카드가 뜨는 순간에는 장면(퇴근길 → 집)이 아직 바뀌는 중일 수 있다. 캡처와 같은 때의 HUD 장소를 적는다
  if (fresh.hud?.place) where = { ...where, place: fresh.hud.place };
  const key = c.title + '|' + c.body;
  const repeated = ctx.seenCards.get(key);
  const options = c.opts.map(b => b.label);
  const rule = pickRule(ctx, c, where);
  const shot = await capture(`${c.story ? 'story' : 'life'}-${where.date}-${slug(c.title)}`);
  const before = await state();
  const event = { age: ctx.age, type: 'card', kind: c.source?.kind ?? (c.story ? 'story' : 'life'), id: c.source?.id, date: where.date, time: where.time,
    minute: where.minute, place: where.place, weather: where.weather, title: c.title, body: c.body, content: c.content,
    options, art: c.art.map(a => a.file), shot };
  if (!c.art.every(a => a.ready)) rec.finding('그림이 다 뜨지 않은 채 카드가 보임', ctx.age, `${where.date} ${where.time}`, `「${c.title}」 ${c.art.filter(a => !a.ready).map(a => a.file).join(', ')}`, { shot });
  if (repeated && !rule?.repeatOk && !RECURRING_STORY.test(c.source?.id ?? '')) rec.finding('같은 카드·글이 다시 나옴', ctx.age, `${where.date} ${where.time}`, `「${c.title}」 처음 ${repeated}`, { shot });
  else if (!repeated) ctx.seenCards.set(key, `${ctx.age}세 ${where.date} ${where.time}`);
  for (const w of wordMismatch(c.title + '\n' + c.body, where.minute, where.weatherKind)) rec.finding('시간·날씨 말과 실제가 어긋남', ctx.age, `${where.date} ${where.time} 「${c.title}」`, w, { shot });

  const choice = decide(ctx, c, rule);
  if (ctx.heldReopen === c.title) {
    ctx.heldReopen = null;
    if (choice.close) throw new Error(`${where.date} ${where.time} 「${c.title}」 마감으로 시계가 멈춰 다시 닫아도 진행할 수 없다 (${choice.reason ?? '선택 불가'})`);
  }
  if (choice.close) {
    const close = c.closes.find(b => b.ok);
    if (!close) throw new Error(`「${c.title}」를 닫을 단추가 없다`);
    event.pick = '(닫음)' + (choice.reason ? ` ${choice.reason}` : '');
    rec.event(event);
    countEvent(ctx, event, where);
    monitor.action('close-card');
    await press(close.point);
    await quiet();
    await settleAction();
    if (choice.reopen) ctx.reopen = { title: c.title, day: at?.day, when: choice.reopenWhen, age: ctx.age };
    return;
  }
  if (ctx.reopen?.title === c.title) ctx.reopen = null;
  choice.then?.(ctx);
  event.pick = choice.button.label;
  const point = await pointOf(choice.button);
  monitor.action('pick:' + choice.button.label);
  await press(point);
  const result = await afterPick(ctx, c);
  await settleAction();
  const after = await state();
  event.result = result.text;
  event.factIds = after.facts.filter(f => !before.facts.some(b => b.id === f.id)).map(f => f.id);
  event.cash = { before: before.cash, after: after.cash };
  checkAmount(ctx, event, choice.button.text, before, after, where);
  rec.event(event);
  countEvent(ctx, event, where);
  ctx.state = after;
  if (result.confirm) await confirmDialog(ctx, await scan(), result.confirm, where);
}

/** 고른 뒤: 확인 창, 같은 카드의 결과 글, 결과 한 줄(guide) 가운데 무엇이 떴는지 본다 */
async function afterPick(ctx, c) {
  for (let i = 0; i < 150; i++) {
    await sleep(40);
    const s = await scan();
    const confirm = s.overlays.find(o => o.type === 'confirm');
    if (confirm) return { text: '', confirm };
    const same = s.overlays.find(o => o.type === 'card' && o.title === c.title);
    if (same && same.body !== c.body && same.opts.length === 0) {
      // 결과 글을 보여 주는 같은 카드(닫기·확인으로 끝)
      await settleArt();
      const done = same.btns.find(b => b.ok) ?? same.closes.find(b => b.ok);
      const text = same.body;
      if (done) { await press(done.point); await quiet(); }
      return { text };
    }
    if (!same) {
      await quiet();
      const after = await scan();
      return { text: after.overlays.find(o => o.type === 'result')?.text ?? after.guide?.text ?? '' };
    }
  }
  return { text: '(고른 뒤 화면이 바뀌지 않음)' };
}

function pickRule(ctx, c, where) {
  for (const rule of run.picks ?? []) {
    if (rule.age && rule.age !== ctx.age) continue;
    if (rule.title && !(rule.title instanceof RegExp ? rule.title.test(c.title) : c.title.includes(rule.title))) continue;
    if (rule.text && !(rule.text instanceof RegExp ? rule.text.test(c.body) : c.body.includes(rule.text))) continue;
    if (rule.has && !c.opts.some(b => b.label === rule.has)) continue;
    if (rule.from && where.date < rule.from) continue;
    if (rule.when && !rule.when(ctx)) continue;
    return rule;
  }
  return null;
}

function decide(ctx, c, rule) {
  const enabled = c.opts.filter(b => b.ok || b.usable);
  if (rule) {
    for (const label of [].concat(rule.pick ?? [])) {
      const hit = enabled.find(b => b.label === label || b.label.startsWith(label));
      if (hit) return { button: hit, then: rule.then };
    }
    if (rule.otherwise === 'close') return { close: true, reopen: !!rule.reopen, reopenWhen: rule.reopenWhen, reason: '각본: 원하는 줄이 아직 없음' };
  }
  if (!enabled.length) {
    const btn = c.btns.find(b => b.ok);
    if (btn) return { button: btn };
    return { close: true };
  }
  if (c.story && c.closes.some(b => b.ok) && run.miss?.(ctx, c)) return { close: true, reason: '각본: 놓치기' };
  // 각본이 좋아하는 줄(이름이 같은 것)을 먼저 고른다. 이야기 카드와 갈림길 카드에만 쓴다
  if (c.story || c.source?.kind === 'fork') {
    for (const label of run.prefer ?? []) {
      const hit = enabled.find(b => b.label === label);
      if (hit) return { button: hit };
    }
  }
  if (!c.story) {
    // 생활 카드는 날짜로 정한 무작위 줄 하나(각본에 없으면)
    const rng = rngOf(runName, ctx.dayPlan?.date + c.title);
    return { button: enabled[Math.floor(rng() * enabled.length)] };
  }
  const avoid = run.avoid ?? [];
  return { button: enabled.find(b => !avoid.some(a => b.label.startsWith(a))) ?? enabled[0] };
}

function checkAmount(ctx, event, text, before, after, where) {
  const amounts = amountsIn(text);
  if (!amounts.length) return;
  const delta = (after.cash ?? 0) - (before.cash ?? 0);
  const sign = /^[+]/.test(text.split('\n').find(l => /원/.test(l)) ?? '') || text.includes('+') ? 1 : -1;
  const shown = amounts[0] * sign;
  if (Math.abs(delta - shown) > 1 && !(delta === 0 && /예정/.test(text))) {
    rec.finding('보인 금액과 현금 변화가 다름', ctx.age, `${where.date} ${where.time} 「${event.title}」`,
      `고른 줄 「${text.replace(/\n/g, ' ')}」 ${shown}원 / 현금 변화 ${delta}원`, { shot: event.shot });
  }
}

async function confirmDialog(ctx, s, o, where) {
  const want = [].concat(run.confirm ?? []).concat(['신청하기', '확인', '계속하기']);
  const avoid = ['로비로 나가기'];
  const opts = o.opts.filter(b => b.ok && !avoid.includes(b.label));
  const button = want.map(l => opts.find(b => b.label === l)).find(Boolean) ?? opts.at(-1);
  if (!button) throw new Error('확인 창에 누를 단추가 없다: ' + o.text);
  const shot = await capture(`confirm-${where.date}-${slug(o.title)}`);
  rec.event({ age: ctx.age, type: 'confirm', kind: 'confirm', date: where.date, time: where.time, place: where.place, weather: where.weather,
    title: o.title, body: o.text, options: o.opts.map(b => b.label), pick: button.label, shot });
  monitor.action('confirm:' + button.label);
  await press(button.point);
  await quiet();
  await settleAction();
}

async function weekend(ctx, s, o, where) {
  await settleArt();
  const shot = await capture(`weekend-${where.date}`);
  const options = o.opts.map(b => b.label);
  const enabled = o.opts.filter(b => b.ok || b.usable);
  const preferred = [].concat(run.weekend?.(ctx, options, where) ?? []);
  let button = preferred.map(t => enabled.find(b => b.label === t || b.label.startsWith(t))).find(Boolean);
  if (!button) {
    const rng = rngOf(runName, 'weekend' + where.date);
    const plain = enabled.filter(b => ['집에서 쉬기', '공원 가기', '경마장 가기'].some(t => b.label.startsWith(t)));
    button = plain[Math.floor(rng() * plain.length)] ?? enabled[0];
  }
  if (!button) throw new Error('주말 화면에 고를 곳이 없다');
  const event = { age: ctx.age, type: 'weekend', kind: 'weekend', date: where.date, time: where.time, place: where.place, weather: where.weather,
    title: o.title || '주말', body: o.text, options, pick: button.label, shot, art: o.art.map(a => a.file) };
  const point = await pointOf(button);
  monitor.action('weekend:' + button.label);
  await press(point);
  await quiet(1200);
  const after = await scan();
  event.result = after.guide?.text ?? '';
  rec.event(event);
  countEvent(ctx, event, where);
  if (!after.race && !after.overlays.some(x => x.type === 'weekend')) await settleAction();
}

/** 경주를 시작하고 결과 그림을 캡처한다. 결과 그림은 1.8초 뒤 저절로 넘어가므로 그동안만 연출을 제 속도로 돌린다 */
async function raceOutcome(ctx, where, start) {
  const look = () => chrome.eval(`(() => {
    const race = document.querySelector('main.weekend-race');
    if (!race) return 'gone';
    if (race.dataset.outcome) return race.dataset.outcome;
    const skip = [...race.querySelectorAll('button')].find(b => b.textContent.trim() === '결과 바로 보기' && b.getClientRects().length && !b.disabled);
    if (skip) { const r = skip.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }
    return '';
  })()`);
  await chrome.eval('window.__pt.uiSpeed(1)');
  try {
    await start();
    let shown = await poll(look, '경주 시작', 6000).catch(() => null);
    if (shown && typeof shown === 'object') {
      await press(shown);
      shown = await poll(async () => { const v = await look(); return typeof v === 'string' ? v : ''; }, '경마 결과', 6000).catch(() => null);
    }
    if (shown === 'win' || shown === 'lose') {
      const now = await scan();
      await settleArt();
      const shot = await capture(`race-${where.date}-${shown}`);
      rec.event({ age: ctx.age, type: 'weekend', kind: 'race', date: where.date, time: where.time, place: '경마장', weather: where.weather,
        title: '경마 결과', body: now.race?.text ?? '', pick: shown, shot, art: now.race?.art.map(a => a.file) ?? [] });
      await poll(async () => (await look()) === 'gone', '경마 결과 넘김', 6000).catch(() => {});
      await settleAction();
    } else if (shown !== 'gone') rec.finding('경마 결과', ctx.age, `${where.date}`, `경마 결과 그림이 나오지 않았다 (${shown ?? '시간 초과'})`);
  } finally {
    await chrome.eval(`window.__pt.uiSpeed(${UI_SPEED})`);
  }
}

async function race(ctx, s, at) {
  const where = whereNow(ctx, s, at);
  const r = s.race;
  const can = b => b.ok || b.usable;
  const ok = label => r.buttons.find(b => can(b) && (b.label === label || b.label.startsWith(label)));
  const tap = async b => press(await pointOf(b));
  if (r.phase === 'outcome' || r.outcome) {
    await settleArt();
    const shot = await capture(`race-${where.date}-${r.outcome ?? 'outcome'}`);
    rec.event({ age: ctx.age, type: 'weekend', kind: 'weekend', date: where.date, time: where.time, place: '경마장', weather: where.weather,
      title: '경마 결과', body: r.text, shot, art: r.art.map(a => a.file) });
    await sleep(350);
    await press(r.point);
    await quiet(800);
    if (!(await scan()).race) await settleAction();
    return;
  }
  if (ok('결과 바로 보기')) { await tap(ok('결과 바로 보기')); await sleep(300); return; }
  const bet = r.buttons.find(b => can(b) && /원 베팅하기$/.test(b.label));
  if (bet) { await raceOutcome(ctx, where, () => tap(bet)); return; }
  const stake = r.buttons.find(b => can(b) && /^[\d,]+원$/.test(b.label));
  const choose = ok('금액 정하기');
  if (stake && !choose) {
    await capture(`race-${where.date}-stake`);
    await tap(stake); await sleep(200); return;
  }
  const entries = r.buttons.filter(b => can(b) && /^\d+번 /.test(b.label));
  const watch = ok('관전만 하기');
  // 말을 골랐는데도 금액 정하기가 잠겨 있으면(쓸 현금이 없음) 관전만 한다
  if (entries.length && choose === undefined && ctx.racePicked === where.date && watch) {
    await capture(`race-${where.date}-no-cash`);
    await raceOutcome(ctx, where, () => tap(watch)); return;
  }
  if (entries.length && choose === undefined) {
    ctx.racePicked = where.date;
    const rng = rngOf(runName, 'race' + where.date);
    await capture(`race-${where.date}-form`);
    await tap(entries[Math.floor(rng() * entries.length)]); await sleep(200); return;
  }
  if (choose) { await tap(choose); await sleep(250); return; }
  if (watch) { await raceOutcome(ctx, where, () => tap(watch)); return; }
  await sleep(80);
}

async function news(ctx, s, o, where) {
  await settleArt();
  const key = 'news|' + o.title;
  const first = !ctx.seenCards.has(key);
  ctx.seenCards.set(key, where.date);
  const shot = /상한가|하한가|파산|강제 매도|상장 폐지/.test(o.text) || first ? await capture(`news-${where.date}-${slug(o.title)}`) : null;
  const event = { age: ctx.age, type: 'news', kind: 'news', date: where.date, time: where.time, place: where.place, weather: where.weather,
    title: o.title, body: o.text, art: o.art.map(a => a.file), shot };
  rec.event(event);
  countEvent(ctx, event, where);
  const close = o.closes.find(b => b.ok);
  if (!close) throw new Error('속보를 닫을 단추가 없다: ' + o.title);
  monitor.action('close-news');
  await press(close.point);
  await quiet();
  await settleAction();
}

async function settle(ctx, s, o, where) {
  const text = o.text;
  const forced = /강제 매도|파산|유예/.test(text);
  const shot = forced || !ctx.firstSettleShot ? await capture(`settle-${where.date}`) : null;
  ctx.firstSettleShot = true;
  const line = /오늘의 한 줄\s*\n?(.+)/.exec(text)?.[1] ?? '';
  const pnl = /투자 손익\s*\n?([^\n]+)/.exec(text)?.[1] ?? '';
  const event = { age: ctx.age, type: 'settle', kind: 'settle', date: where.date, time: where.time, place: where.place, weather: where.weather,
    title: o.title, body: text, summary: `손익 ${pnl}${line ? ` · 「${line}」` : ''}${forced ? ' · 강제 매도·유예 있음' : ''}`, shot };
  const button = o.closes.find(b => b.ok) ?? o.buttons?.find(b => b.ok && /닫기|확인|정리 내역/.test(b.label));
  if (!button) throw new Error('결산을 닫을 단추가 없다');
  event.pick = button.label;
  rec.event(event);
  if (line) {
    const k = 'line|' + line;
    // 오늘의 한 줄은 몇십 개를 돌려 쓴다. 열흘 안에 같은 줄이 다시 나올 때만 후보로 남긴다
    const last = ctx.seenCards.get(k);
    if (last && daysBetween(last, where.date) <= 10) rec.finding('같은 카드·글이 다시 나옴', ctx.age, `${where.date} 결산`, `오늘의 한 줄 「${line}」 ${last}에도 나왔다`);
    ctx.seenCards.set(k, where.date);
  }
  monitor.action('close-settle');
  await press(button.point);
  await quiet();
  await settleAction();
}

async function other(ctx, s, o, where) {
  const close = o.closes.find(b => b.ok);
  const key = 'other|' + o.title + '|' + o.text.slice(0, 80);
  if (!ctx.seenCards.has(key)) {
    ctx.seenCards.set(key, where.date);
    const shot = await capture(`other-${where.date}-${slug(o.title || o.cls || 'popup')}`);
    // 돌아왔을 때·주말·휴장 요약은 주말 기록으로 남긴다
    const kind = /^(주말 요약|휴장 요약|그동안)/.test(o.title) ? 'summary' : 'other';
    const event = { age: ctx.age, type: kind === 'summary' ? 'weekend' : 'other', kind, date: where.date, time: where.time, place: where.place, weather: where.weather,
      title: o.title, body: o.text, pick: close?.label, shot };
    rec.event(event);
    countEvent(ctx, event, where);
  }
  if (!close) { await sleep(100); return; }
  monitor.action('close:' + close.label);
  await press(close.point);
  await quiet();
  await settleAction();
}

async function guideNote(ctx, s, at) {
  const where = whereNow(ctx, s, at);
  // 고른 직후의 결과 한 줄은 card()가 이미 읽었다. 남은 것은 닫는다
  const last = rec.byAge.get(ctx.age)?.at(-1);
  if (last && !last.result && last.type === 'card') last.result = s.guide.text;
  monitor.action('close-guide');
  await press(s.guide.close.point);
  await quiet();
  await settleAction();
  void where;
}

function noteAlerts(ctx, s, at) {
  for (const a of s.alerts ?? []) {
    if (!a.text || ctx.seenAlerts.has(a.text)) continue;
    ctx.seenAlerts.add(a.text);
    const where = whereNow(ctx, s, at);
    rec.event({ age: ctx.age, type: 'other', kind: 'other', date: where.date, time: where.time, place: where.place, weather: where.weather,
      title: '알림', body: a.text });
  }
}

// ───────────────────────── 장 전환 ─────────────────────────
async function transition(ctx, s) {
  const arrival = s.overlays.find(o => o.type === 'arrival');
  const shotCopy = s.overlays.find(o => o.type === 'interlude');
  if (ctx.age !== null && !ctx.chapterClosed) await closeChapter(ctx);
  if (arrival) {
    await settleArt();
    const shot = await capture(`arrival-${arrival.title}`);
    rec.event({ age: ctx.nextAge ?? ctx.age, type: 'arrival', kind: 'arrival', title: arrival.title, body: arrival.text, shot });
    const button = arrival.closes.find(b => b.ok);
    if (!button) { await sleep(100); return false; }
    await press(button.point);
    await quiet(800);
    ctx.age = null;
    ctx.chapterClosed = false;
    return false;
  }
  if (shotCopy) {
    const key = shotCopy.text;
    if (!ctx.seenCards.has('cut|' + key)) {
      ctx.seenCards.set('cut|' + key, true);
      await settleArt();
      const shot = await capture(`cut-${ctx.cutIndex = (ctx.cutIndex ?? 0) + 1}`);
      const fresh = (await scan()).overlays.find(o => o.type === 'interlude') ?? shotCopy;
      rec.event({ age: ctx.closedAge, type: 'interlude', kind: 'interlude', title: '전환 컷', body: fresh.text, art: fresh.art.map(a => a.file), shot });
    }
    const next = shotCopy.controls.find(b => b.ok && /^다음/.test(b.label));
    if (next) { await press(next.point); await sleep(250); return false; }
    const save = shotCopy.controls.find(b => b.ok && /다시 저장/.test(b.label));
    if (save) { await press(save.point); await sleep(500); return false; }
  }
  await sleep(150);
  return false;
}

async function closeChapter(ctx) {
  const st = await state().catch(() => ctx.state);
  ctx.state = st?.ok ? st : ctx.state;
  const summary = monitor.endChapter({ throughDay: ctx.state.deadline.day });
  monitorSummaries.push(summary);
  const branches = verifyBranches(ctx, true);
  const secs = Math.round((Date.now() - ctx.chapterStart) / 1000);
  chapterTimes[ctx.age] = secs;
  rec.event({ age: ctx.age, type: 'action', important: true, title: `${ctx.age}세 장 끝`, date: ctx.state.dates[ctx.state.deadline.day],
    note: `거래일 ${summary.played}/${summary.expected}, 최대 조용한 뜀 ${summary.maxQuiet}분, ${secs}초` });
  for (const b of branches) {
    rec.event({ age: ctx.age, type: 'action', important: true, title: `갈래 ${b.ok ? '들어감' : '못 들어감'}: ${b.label}`, note: [].concat(b.id).join(' 또는 ') });
    if (!b.ok) rec.finding('각본 갈래 실패', ctx.age, '장 끝', `「${b.label}」(${[].concat(b.id).join(' 또는 ')})에 들어가지 못했다`);
  }
  await writeFile(join(outDir, `facts-${ctx.age}.json`), JSON.stringify(ctx.state.facts, null, 1));
  rec.writeStory(ctx.age);
  rec.writeFindings({ monitor: monitorSummaries });
  console.log(`[${runName}] ${ctx.age}세 장 끝: 거래일 ${summary.played}/${summary.expected}, 최대 조용한 뜀 ${summary.maxQuiet}분, ${secs}초, 갈래 ${branches.filter(b => b.ok).length}/${branches.length}`);
  ctx.closedAge = ctx.age;
  ctx.chapterClosed = true;
  // 멈출 장이면 다음 장 첫날 저장까지 내보낸 뒤 멈춘다(전환 컷과 집 고르기까지 플레이한다)
  if (ctx.age >= until) ctx.stopAtNextChapter = true;
}

async function captureEndingBody(name) {
  const shots = [];
  for (let i = 1; i <= 20; i++) {
    const moved = await chrome.eval(`(() => { const el = document.querySelector('.life-ending-body'); if (!el) return false;
      const before = el.scrollTop; el.scrollTop = before + Math.max(1, Math.floor(el.clientHeight * 0.85)); return el.scrollTop > before; })()`);
    if (!moved) break;
    await sleep(200);
    shots.push(await capture(`${name}-scroll-${i}`));
  }
  return shots;
}

async function ending(ctx, s) {
  if (ctx.age !== null && !ctx.chapterClosed) {
    try { await closeChapter(ctx); } catch (error) { if (!error.done) throw error; }
  }
  const e = s.overlays.find(o => o.type === 'ending');
  if (e && !ctx.seenCards.has('ending|' + e.text)) {
    ctx.seenCards.set('ending|' + e.text, true);
    await settleArt();
    const name = `ending-${(ctx.endIndex = (ctx.endIndex ?? 0) + 1)}`;
    const shot = await capture(name);
    // 일대기와 투자 성적은 칸 안에서 내려 읽는다. 끝까지 내려가며 더 찍는다
    const more = e.controls.some(b => /^일대기 보기$/.test(b.label)) ? [] : await captureEndingBody(name);
    rec.event({ age: 67, type: 'ending', kind: 'ending', title: e.title || '마지막 화면', body: e.text, art: e.art.map(a => a.file), shot, more });
  }
  // 마지막 하루 → 일대기 → 투자 성적까지 본다. 「완료」는 누르지 않는다(2회차 전에는 마지막 하루에서 멈춰 일대기를 못 봤다)
  const control = re => e?.controls.find(b => b.ok && re.test(b.label));
  const toStory = control(/^일대기 보기$/);
  if (toStory && !ctx.endStory) { ctx.endStory = true; await press(toStory.point); await sleep(600); return false; }
  const toResult = control(/^투자 성적 보기$/);
  if (toResult && !ctx.endResult) { ctx.endResult = true; await press(toResult.point); await sleep(600); return false; }
  const next = e?.controls.find(b => b.ok && /다음|›/.test(b.label));
  if (next && (ctx.endIndex ?? 0) < 30) { await press(next.point); await sleep(400); return false; }
  console.log(`[${runName}] 마지막 화면까지 왔다`);
  return true;
}

// ───────────────────────── 행동 ─────────────────────────
async function scripted(ctx, s, at) {
  if (!at || !ctx.dayPlan) return false;
  // 닫아 둔 이야기 카드를 원하는 줄이 생겼을 때 알림에서 다시 연다
  // 알림은 한 번 다시 열면 사라지므로, 그 뒤에는 메뉴 → 일정의 생활 줄에서 연다. `reopenWhen`이 있으면 그때가 되어야 연다
  if (ctx.reopen && ctx.reopen.age !== ctx.age) ctx.reopen = null;
  if (ctx.reopen && ctx.reopen.day !== at.day && (!ctx.reopen.when || ctx.reopen.when(ctx))) {
    const alert = (s.alerts ?? []).find(a => a.button?.ok && a.text.includes(ctx.reopen.title));
    ctx.reopen.day = at.day;
    if (alert) {
      monitor.action('reopen');
      await press(alert.button.point);
      await quiet();
      await settleAction();
      return true;
    }
    if (await reopenFromSchedule(ctx.reopen.title)) return true;
  }
  for (const [i, task] of (run.tasks ?? []).entries()) {
    const key = `task:${i}`;
    if (ctx.done.has(key) || (task.age && task.age !== ctx.age)) continue;
    if (task.date && ctx.dayPlan.date < task.date) continue;
    if (task.when && !task.when(ctx)) continue;
    if (task.minute && at.minute < task.minute) continue;
    if (task.until && at.minute >= task.until) continue;
    ctx.done.add(key);
    const where = whereNow(ctx, s, at);
    const before = await state();
    const out = await doTask(ctx, task, where);
    const after = await state();
    ctx.state = after;
    rec.event({ age: ctx.age, type: 'trade', kind: task.do, date: where.date, time: where.time, place: where.place, weather: where.weather,
      title: out.title, result: out.result, shot: out.shot, cash: { before: before.cash, after: after.cash } });
    console.log(`[${runName}] ${where.date} ${where.time} ${out.title} — ${out.result}`);
    return true;
  }
  return false;
}

async function doTask(ctx, task, where) {
  monitor.action('task:' + task.do);
  try {
    if (task.do === 'buy' || task.do === 'sell') return await trade(task, where);
    if (task.do === 'shop') return await shop(task, where);
    if (task.do === 'resign') return await resign(task, where);
    if (task.do === 'apply') return await apply(task, where);
    throw new Error('모르는 할 일 ' + task.do);
  } finally {
    await quiet();
    await settleAction();
  }
}

async function openSheet() {
  if (!(await exists('.sheet.open'))) await tapSel('.sheet .peek-row');
  await poll(() => chrome.eval(`(() => { const s = document.querySelector('.sheet.open'); return s && new DOMMatrix(getComputedStyle(s).transform).m42 === 0; })()`), '주식창 열림');
}

async function trade(task, where) {
  const { STOCKS } = { STOCKS: await chrome.eval(`import('/src/data/stocks.ts').then(m => m.STOCKS.map(s => ({ id: s.id, name: s.name })))`) };
  const name = STOCKS.find(x => x.id === task.stock)?.name ?? task.stock;
  await openSheet();
  if (!(await exists('.stock-detail'))) {
    await tapIn('종목', '.sheet.open .tabs');
    const row = await poll(() => chrome.eval(`(() => {
      const row = [...document.querySelectorAll('.sheet.open button.stock-row')].find(r => r.querySelector('.stock-row-name .t11')?.textContent.trim() === ${JSON.stringify(name)});
      if (!row) return null; row.scrollIntoView({ block: 'center' }); return true; })()`), '종목 ' + name);
    void row;
    await sleep(200);
    await tapSel(`.sheet.open button.stock-row`, name);
  }
  const side = task.do;
  await tapSel(`.stock-detail .act.${side}`);
  await poll(() => exists('.trade-order'), '주문 화면');
  if (task.pay === 'credit') await tapIn('신용', '.trade-order .order-pay');
  if (task.qty === 'max' || !task.qty) await tapIn(side === 'sell' ? '전량' : '최대', '.trade-order', ['최대', '전량', '전부']);
  else {
    await tapSel('.trade-quantity input');
    await chrome.send('Input.insertText', { text: String(task.qty) });
  }
  await sleep(250);
  const risk = await chrome.eval(`document.querySelector('.trade-order .trade-risk')?.innerText ?? ''`);
  const shot = await capture(`trade-${where.date}-${side}-${task.stock}`);
  await tapSel(`.trade-order > .acts .act.${side}`); // 단추 글은 「3주 매수」처럼 수량이 붙는다
  const done = await poll(() => chrome.eval(`document.querySelector('.trade-done')?.innerText`), '체결');
  await capture(`trade-${where.date}-${side}-${task.stock}-done`);
  await tapIn('확인', '.trade-done');
  await sleep(250);
  await tapLabel('주식 닫기').catch(() => {});
  return { title: `${name} ${side === 'buy' ? '매수' : '매도'}${task.pay === 'credit' ? '(신용)' : ''}`, result: `${done.replace(/\n/g, ' ')}${risk ? ` · ${risk}` : ''}`, shot };
}

async function openMenu() {
  await tapLabel('메뉴');
  await poll(() => exists('.chapter-more[role=dialog]'), '메뉴');
  await tapIn('내 정보', '.chapter-more', ['내 정보']).catch(() => {});
  await sleep(200);
}

async function closeMenu() {
  for (let i = 0; i < 4 && await exists('.chapter-more[role=dialog]'); i++) {
    await chrome.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await chrome.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await sleep(300);
  }
}

async function shop(task, where) {
  await openMenu();
  await tapSel('.wardrobe-shop-entry');
  await poll(() => exists('.wardrobe-shop-grid'), '상점');
  await chrome.eval(`(() => { const it = [...document.querySelectorAll('.wardrobe-shop-item')].find(b => b.querySelector('.wardrobe-shop-item-name')?.textContent.trim() === ${JSON.stringify(task.item)}); it?.scrollIntoView({ block: 'center' }); return !!it; })()`);
  await sleep(250);
  await tapSel('.wardrobe-shop-item', task.item);
  await poll(() => exists('.wardrobe-shop-confirm'), '상품 창');
  await settleArt();
  const shot = await capture(`shop-${where.date}-${slug(task.item)}`);
  const text = await chrome.eval(`document.querySelector('.wardrobe-shop-confirm')?.innerText ?? ''`);
  let result = text.replace(/\n/g, ' ');
  if (await exists('.wardrobe-shop-actions button:not([disabled])')) {
    const bought = await tapIn('구매', '.wardrobe-shop-actions').then(() => true, () => false);
    if (bought) {
      await sleep(500);
      result = (await chrome.eval(`document.querySelector('.wardrobe-shop-confirm')?.innerText ?? ''`)).replace(/\n/g, ' ');
    }
  }
  await closeMenu();
  return { title: `옷 사기: ${task.item}`, result, shot };
}

async function resign(task, where) {
  await openMenu();
  await tapIn('직업', '.chapter-more');
  await sleep(300);
  await tapIn('퇴사', '.chapter-more', ['퇴사']);
  await sleep(300);
  const shot = await capture(`resign-${where.date}`);
  await tapIn('퇴사하기', 'body');
  await sleep(500);
  const text = await chrome.eval(`document.querySelector('.chapter-more')?.innerText ?? ''`);
  await closeMenu();
  return { title: '퇴사', result: /회사를 그만두었다/.test(text) ? '회사를 그만두었다' : text.slice(0, 120).replace(/\n/g, ' '), shot };
}

/** 메뉴 → 직업 → 채용 공고에서 눌리는 「지원하기」를 위에서부터 `task.count`(기본 3)개 누른다. 면접·합격 연락은 카드로 온다 */
async function apply(task, where) {
  await openMenu();
  await tapIn('직업', '.chapter-more');
  await sleep(300);
  const sent = [];
  for (let i = 0; i < (task.count ?? 3); i++) {
    await tapIn('채용 공고', '.chapter-more').catch(() => {});
    await sleep(300);
    const name = await chrome.eval(`(() => {
      const b = [...document.querySelectorAll('.chapter-more .employment-section button')].find(x => !x.disabled && x.textContent.trim() === '지원하기');
      if (!b) return null; b.scrollIntoView({ block: 'center' }); return b.closest('.employment-section')?.querySelector('h2')?.textContent.trim() ?? '';
    })()`);
    if (name === null) break;
    await sleep(250);
    await tapIn('지원하기', '.chapter-more .employment-section');
    await sleep(500);
    sent.push(name);
  }
  const shot = await capture(`apply-${where.date}`);
  await closeMenu();
  return { title: '구직', result: sent.length ? `지원: ${sent.join(', ')}` : '지원할 수 있는 공고가 없다', shot };
}

/** 메뉴의 「일정」 탭에서 제목이 맞는 생활 줄을 눌러 닫아 둔 카드를 연다. 없으면 메뉴를 닫고 false */
async function reopenFromSchedule(title) {
  await openMenu();
  await tapIn('일정', '.chapter-more .chapter-more-tabs').catch(() => {});
  await sleep(300);
  const found = await chrome.eval(`(() => {
    const b = [...document.querySelectorAll('.chapter-more .chapter-schedule-life')].find(x => !x.disabled && x.textContent.includes(${JSON.stringify(title)}));
    if (!b) return false; b.scrollIntoView({ block: 'center' }); return true; })()`);
  if (!found) { await closeMenu(); return false; }
  await sleep(250);
  monitor.action('reopen');
  await tapSel('.chapter-more .chapter-schedule-life', title);
  await quiet();
  await settleAction();
  return true;
}

async function mainAction(ctx, s, at) {
  if (!at || !ctx.dayPlan) return false;
  const plan = ctx.dayPlan;
  const work = s.main.find(b => ['출근하기', '하루 시작하기', '마지막 출근'].includes(b.label) || b.cls.includes('daily-work'));
  if (work && !plan.worked && at.minute >= plan.work && at.minute < 8 * 60 && !(run.skipWork?.(ctx, plan))) {
    plan.worked = true;
    monitor.action('work');
    await press(work.point);
    await quiet(250);
    await settleAction();
    rec.event({ age: ctx.age, type: 'action', title: work.label, date: plan.date, time: s.hud.time });
    return true;
  }
  const bed = s.main.find(b => b.label === '잠자기');
  if (bed && at.minute >= plan.bed) {
    monitor.action('sleep');
    rec.event({ age: ctx.age, type: 'action', important: plan.late, title: '잠자기', date: plan.date, time: s.hud.time,
      note: plan.late ? '23:00까지 깨어 있음' : '결산 뒤 바로' });
    await press(bed.point);
    await quiet(300);
    const after = await scan();
    if (!after.overlays.some(o => o.type === 'weekend') && !after.race) await settleAction(true);
    return true;
  }
  return false;
}

/** 다음 경계까지(최대 20분) 밀고 화면 시계가 따라올 때까지 기다린다 */
async function advance(ctx, s, at) {
  if (!at) { await sleep(60); return; }
  const windows = (ctx.state?.windows ?? []).filter(w => w.from?.day === at.day).map(w => w.from.minute);
  // 생활 카드·이야기 카드·속보가 열릴 분(화면이 쓰는 엔진 함수로 계산)에서 멈춘다
  // 멈출 자리는 행동·창이 있을 때만 바뀐다. 그 사이에는 계산한 것을 다시 쓴다
  const key = `${at.day}|${rec.seq}|${monitor.chapter?.actions}`;
  if (ctx.stopsKey !== key) {
    const t = Date.now();
    ctx.stops = await chrome.eval(`(${nextStops.toString()})()`);
    ctx.stopsKey = key;
    perf.stops += Date.now() - t;
  }
  const next = ctx.stops;
  if (!next.ok) throw new Error('게임 상태를 찾지 못해 멈출 자리를 계산할 수 없다');
  for (const e of next.stops.filter(x => x.error)) if (!ctx.done.has('stop-error' + e.error)) { ctx.done.add('stop-error' + e.error); console.warn('멈출 자리 계산 오류', e.error); }
  const stops = next.stops.filter(x => x.minute != null).map(x => Math.ceil(x.minute));
  const plan = ctx.dayPlan;
  const marks = [...BOUNDARIES, ...windows, ...stops, plan?.work, plan?.bed].filter(m => m != null && m > at.minute);
  const target = Math.min(at.minute + STEP, ...marks);
  const minutes = Math.max(1, target - at.minute);
  await pushMinutes(ctx, minutes);
  const t = Date.now();
  const hud = await waitHud(target, at.day, 15000);
  // 카드가 열릴 분에 닿으면 바로 더 밀지 않는다. 화면은 장면 그림이 그려진 뒤에(느린 망이면 SCENE_WAIT_MS 뒤에) 카드를 연다
  if (stops.includes(target) && hud && !hud.blocking && !hud.animating) await waitCard(CARD_WAIT_MS);
  perf.wait += Date.now() - t;
  perf.pushes++;
}

// 카드가 열리거나 한도가 지날 때까지 화면을 본다. 한도는 게임의 그림 기다림 상한(2초)을 화면 배속으로 나눈 것보다 넉넉하다
async function waitCard(limit) {
  const start = Date.now();
  while (Date.now() - start < limit) {
    await sleep(TICK_MS);
    const hud = await chrome.eval(`(${readHud.toString()})()`);
    if (!hud || hud.blocking || hud.animating) return;
  }
}

async function pushMinutes(ctx, minutes) {
  const speed = ctx.state?.speed || 1;
  const msPerMinute = ctx.state?.msPerMinute || 1000;
  await chrome.eval(`window.__pt.push(${Math.round(minutes * msPerMinute / speed)})`);
}

async function waitHud(target, day, limit) {
  const start = Date.now();
  while (Date.now() - start < limit) {
    await sleep(TICK_MS);
    const hud = await chrome.eval(`(${readHud.toString()})()`);
    if (!hud || hud.blocking || hud.animating) return hud;
    const m = hudMinute(hud.time);
    if (m == null) continue;
    const loc = monitor.locate(hud);
    if (loc && !loc.unknown && loc.day !== day) return hud;
    if (m >= target) return hud;
  }
  throw new Error(`화면 시계가 ${hhmm(target)}까지 따라오지 않았다 (${limit}ms)`);
}

// ───────────────────────── 도우미 ─────────────────────────
function whereNow(ctx, s, at) {
  const date = at && ctx.state?.dates?.[at.day] ? ctx.state.dates[at.day] : ctx.dayPlan?.date ?? '';
  const realDate = at && at.minute >= 24 * 60 ? ctx.state?.dates?.[at.day + 1] ?? date : date;
  const w = ctx.state?.weather?.[realDate] ?? null;
  return { date, time: s.hud.time, minute: at?.minute ?? 0, place: s.hud.place, weather: w ? WEATHER_NAME[w] ?? w : null, weatherKind: w };
}

/** 이야기 카드 id의 묶음. 'lunch-bet-offer'→'lunch-bet', 소개팅처럼 한 단어 id는 소개팅 묶음 */
function storyChain(id) {
  const parts = String(id ?? '').split('-');
  return parts.length < 2 ? 'blind-date' : parts.slice(0, 2).join('-');
}

function countEvent(ctx, event, where) {
  ctx.lastDayEvents = (ctx.lastDayEvents ?? 0) + 1;
  const list = ctx.lastStoryAt;
  // 같은 이야기의 다음 단계(점심 내기의 네 장처럼 한 날에 이어지는 카드)는 새 이야기로 세지 않는다
  const chain = event.kind === 'story' ? storyChain(event.id) : null;
  if (event.kind === 'story') {
    const same = list.filter(e => e.date === where.date && e.kind === 'story' && e.chain !== chain);
    if (same.length) rec.finding('하루에 새 이야기 카드 두 장 이상', ctx.age, where.date, `「${same.map(e => e.title).join('」「')}」 다음에 「${event.title}」 (${where.time})`, { shot: event.shot });
  }
  if (event.kind === 'story' || event.kind === 'life') {
    const near = list.filter(e => e.date === where.date && e.kind !== event.kind && Math.abs(e.minute - where.minute) <= 60);
    for (const e of near) rec.finding('생활 카드와 이야기 카드가 60분 안에 붙음', ctx.age, where.date, `${e.time} ${e.kind === 'story' ? '이야기' : '생활'} 「${e.title}」 ↔ ${where.time} 「${event.title}」`);
    list.push({ date: where.date, minute: where.minute, time: where.time, kind: event.kind, title: event.title, chain });
    if (list.length > 40) list.shift();
  }
}

/** 행동 뒤 화면 시계를 한 번 읽어 그 뜀을 행동 몫으로 넘긴다 */
async function settleAction(expectDayChange = false) {
  // 시계 연출(취침, 시간이 드는 활동)이 끝나 화면 시계가 평소처럼(현실 1초에 1분 안팎) 흐를 때까지 본다
  let prev = null, s = null;
  for (let i = 0; i < 120; i++) {
    s = await scan();
    if (s.screen !== 'playing' || s.overlays.length || s.race) break;
    if (s.animating) { prev = null; await sleep(150); continue; }
    const loc = monitor.locate(s.hud);
    const moved = loc && !loc.unknown && monitor.chapter?.last && (loc.day !== monitor.chapter.last.day || loc.minute !== monitor.chapter.last.minute);
    if (loc && !loc.unknown && prev && prev.day === loc.day && Math.abs(loc.minute - prev.minute) <= 1 && (!expectDayChange || moved && loc.day !== monitor.chapter.last.day)) break;
    prev = loc && !loc.unknown ? loc : null;
    await sleep(150);
  }
  if (s?.screen === 'playing' && s.hud.time && !s.animating) monitor.sample(s.hud, 'after-action');
  return monitor.settle();
}

async function scan() {
  const t = Date.now();
  const s = await chrome.eval(`(${scanScreen.toString()})()`);
  perf.scan += Date.now() - t;
  perf.scans++;
  return s;
}
async function state() {
  return chrome.eval(`(${readState.toString()})()`);
}

/** 보이면 그 자리, 목록 아래에 있으면 사람처럼 내려서 보이게 한 뒤의 자리 */
async function pointOf(button) {
  if (button.ok) return button.point;
  const reach = () => chrome.eval(`(${reachButton})(${button.index}, ${JSON.stringify(button.label)})`);
  await reach();
  await sleep(150); // 부드러운 스크롤이 멈춘 뒤 자리를 다시 잰다
  const point = await reach();
  if (!point) throw new Error(`「${button.label}」 단추를 화면에 꺼내지 못했다`);
  return point;
}

async function press(point) {
  for (const type of ['mousePressed', 'mouseReleased']) {
    await chrome.send('Input.dispatchMouseEvent', { type, x: point.x, y: point.y, button: 'left', clickCount: 1 });
  }
}

async function exists(selector) {
  return chrome.eval(`!!document.querySelector(${JSON.stringify(selector)})`);
}

/** 선택자에 맞고 보이며 눌리는 첫 요소(글자 조건이 있으면 그 글자를 품은 것)를 누른다 */
async function tapSel(selector, text) {
  const point = await poll(() => chrome.eval(`(() => {
    for (const el of document.querySelectorAll(${JSON.stringify(selector)})) {
      if (!el.getClientRects().length || el.disabled || el.closest('[inert]')) continue;
      if (${JSON.stringify(text ?? '')} && !el.textContent.includes(${JSON.stringify(text ?? '')})) continue;
      const r = el.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2;
      if (el.contains(document.elementFromPoint(x, y))) return { x, y };
    }
    return null; })()`), selector + (text ? ' ' + text : ''));
  await press(point);
  await sleep(120);
}

/** scope 안 단추 가운데 글자(또는 aria-label)가 label과 같거나 그것으로 시작하는 것을 누른다 */
async function tapIn(label, scope, alternatives) {
  const labels = alternatives ?? [label];
  const point = await poll(() => chrome.eval(`(() => {
    const labels = ${JSON.stringify(labels)};
    for (const want of labels) for (const el of document.querySelectorAll(${JSON.stringify(scope + ' button')})) {
      if (!el.getClientRects().length || el.disabled || el.closest('[inert]')) continue;
      const t = el.textContent.trim(), a = el.getAttribute('aria-label') ?? '';
      if (t !== want && a !== want && !t.startsWith(want)) continue;
      const r = el.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2;
      if (el.contains(document.elementFromPoint(x, y))) return { x, y };
    }
    return null; })()`), scope + ' > ' + label, 4000);
  await press(point);
  await sleep(150);
}

async function tapLabel(label) {
  return tapSel(`button[aria-label="${label}"]`);
}

async function poll(fn, label, limit = 6000) {
  const start = Date.now();
  while (Date.now() - start < limit) {
    const value = await fn();
    if (value) return value;
    await sleep(50);
  }
  throw new Error('기다려도 나오지 않음: ' + label);
}

/** 누른 뒤 화면이 가라앉을 때까지(창 열고 닫힘 애니메이션) 기다린다 */
async function quiet(min = 200) {
  await sleep(min);
  let last = '';
  for (let i = 0; i < 30; i++) {
    const s = await scan();
    const sig = signature(s);
    if (sig === last) return s;
    last = sig;
    await sleep(80);
  }
}

/** 보이는 그림이 모두 디코딩될 때까지 기다린다(최대 5초) */
async function settleArt() {
  await chrome.eval(`Promise.race([Promise.all([...document.images].filter(i => i.getClientRects().length).map(i => i.decode().catch(() => {}))), new Promise(r => setTimeout(r, 5000))])`);
  await sleep(120);
}

async function capture(name) {
  const file = join(outDir, 'shots', `${String(rec.seq + 1).padStart(5, '0')}-${slug(name)}.png`);
  await chrome.shot(file);
  lastShot = file;
  return file.split('/').pop();
}

function signature(s) {
  return JSON.stringify([s.screen, s.hud.time, s.hud.date, s.overlays.map(o => [o.type, o.title, o.text?.length]), s.main.map(b => b.label), !!s.race && s.race.phase, s.guide?.text]);
}

function drainLogs() {
  const logs = chrome?.logs ?? [];
  const out = logs.slice(logCursor).filter(l => /^(error|warning|assert)|EXCEPTION/.test(l));
  logCursor = logs.length;
  return out.map(l => `${new Date().toISOString()} ${l}`);
}

function slug(text) {
  return String(text ?? '').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40);
}

function rngOf(...parts) {
  let h = createHash('sha256').update(parts.join('|')).digest();
  let i = 0;
  return () => {
    if (i + 4 > h.length) { h = createHash('sha256').update(h).digest(); i = 0; }
    const v = h.readUInt32BE(i); i += 4;
    return v / 2 ** 32;
  };
}

function uuidFrom(text) {
  const h = createHash('sha256').update(text).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${'89ab'[parseInt(h[16], 16) % 4]}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

function openPort(port) {
  return new Promise((resolvePort, reject) => {
    const server = createPortProbe();
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => {
      const { port: open } = server.address();
      server.close(() => resolvePort(open));
    });
  });
}

