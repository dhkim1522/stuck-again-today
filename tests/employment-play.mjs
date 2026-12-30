// npm run build:chapters && node tests/employment-play.mjs
// EMPLOYMENT_WIDTH=320 repeats the route at 320×568. EMPLOYMENT_BUILD and
// EMPLOYMENT_SHOTS select the build and screenshot directory.
// EMPLOYMENT_STATUS_ONLY=1 stops after the first acceptance is scheduled.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { preview } from 'vite';
import { tsImport } from 'tsx/esm/api';
import { launch, sleep } from './lib/chrome.mjs';
import { checkActionHeights } from './lib/ui-layout.mjs';

const width = Number(process.env.EMPLOYMENT_WIDTH ?? 390);
assert.ok(width === 320 || width === 390);
const height = width === 320 ? 568 : 844;
const build = resolve(process.env.EMPLOYMENT_BUILD ?? 'out/chapters');
const shots = resolve(process.env.EMPLOYMENT_SHOTS ?? `out/employment-play/${width}`);
const menu = '.chapter-more';
const employment = '.employment-content';
const dialog = '.event-layer.life [role="dialog"]';
const closeLife = `${dialog} [aria-label$="닫기"]`;
const schedule = '.chapter-schedule';
const rows = '.employment-applications .article-row';
const clock = '.hud .clock .crow .t14';
const query = selector => `document.querySelector(${JSON.stringify(selector)})`;
const has = (selector, value) => `${query(selector)}?.textContent.includes(${JSON.stringify(value)})`;
const { TIME } = await tsImport('../src/data/time.ts', import.meta.url);
const { EMPLOYMENT_RULES } = await tsImport('../src/data/employment.ts', import.meta.url);
const { chapterDeadline } = await tsImport('../src/engine/chapterLife.ts', import.meta.url);
const { chapterMarketCalendar } = await tsImport('../src/engine/chapterMarket.ts', import.meta.url);
const { weekendAfter } = await tsImport('../src/engine/blindDateWindows.ts', import.meta.url);

let app, browser;
try {
  const entry = await readFile(resolve(build, 'index.html'), 'utf8');
  const bundle = entry.match(/src="[^\"]*\/(index-[^\"/]+\.js)"/)?.[1];
  assert.ok(bundle, `게임 엔트리 번들 확인: ${build}`);
  console.log(`${bundle} · ${width}×${height} · ${shots}`);
  app = await preview({ mode: 'chapters', logLevel: 'error', build: { outDir: build },
    preview: { host: '127.0.0.1', port: 0, strictPort: true } });
  browser = await launch({ width, height, port: await availablePort() });
  await browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: `(${installClock})()` });
  await browser.goto(app.resolvedUrls.local[0], 250);
  await tap('.lobby-start');
  await tap('#player-name');
  await browser.send('Input.insertText', { text: '직업검수' });
  await tap('.lobby-name [type="submit"]');
  await tap('.opening .skip');
  await tap('.character-setup-start');
  const first = await savedWhere('p?.phase === "playing" && p.age === 29');
  await openTab('내 정보');
  assert.equal(await browser.eval(`[...document.querySelectorAll('${menu} button')].some(button => button.textContent.trim() === '직업')`), false,
    '첫날에는 직업 메뉴가 열리지 않는다');
  await closeMenu();
  await tap('.daily-work');
  await waitFor(has(clock, '08:00'));
  await jump(first.account.startDay, 1210);
  await waitFor(query('.settle-modal'), '첫날 20시 결산');
  await tap('.settle-modal button', '닫기');
  await tap(closeLife);
  await tap('button', '잠자기');
  await waitFor(has(clock, '07:00'), '첫날을 마친 다음 아침');
  await savedWhere(`p?.play.clock.game.day === ${first.account.startDay + 1}`);
  await openCareer();
  await waitFor(has(employment, '월 실수령'));
  await shot('career');
  await tap(`${employment} button`, '채용 공고');
  await shot('jobs');
  await checkActionHeights(browser, '채용 공고 지원하기', `${employment} .btn`);
  const companies = [];
  for (let index = 0; index < 2; index++) companies.push(await applyToNextCompany());
  await tap('[aria-label="직업으로 돌아가기"]');
  await waitFor(`document.activeElement?.textContent === '채용 공고'`, '공고 닫기 후 채용 공고 버튼으로 초점 복귀');
  await openApplications();
  await checkApplications(companies, '지원 완료', /면접|연락|지원/);
  await shot('applications-applied');
  await closeCareer();
  console.log('PASS 첫날 이후 직업 진입, 공고 조건, 복수 지원 및 조회 전용 현황', companies);

  await newsRegression();
  await playCareer(first, companies);
} catch (error) {
  if (browser) await browser.shot(resolve(shots, 'failure.png')).catch(() => {});
  throw error;
} finally {
  browser?.close();
  await app?.close();
}

function installClock() {
  Date.now = () => Number(sessionStorage.employmentClock ?? 1800000000000);
  const getRandomValues = crypto.getRandomValues.bind(crypto);
  crypto.getRandomValues = target => {
    if (!(target instanceof Uint8Array) || target.length !== 16) return getRandomValues(target);
    target.set([1, 35, 69, 103, 137, 171, 205, 239, 1, 35, 69, 103, 137, 171, 205, 239]);
    return target;
  };
}

async function availablePort() {
  const probe = createServer();
  await new Promise((done, fail) => probe.once('error', fail).listen(0, '127.0.0.1', done));
  const { port } = probe.address();
  await new Promise(done => probe.close(done));
  return port;
}

function readSlot() {
  return new Promise((done, fail) => {
    const request = indexedDB.open('stuck-again-today-chapters', 1);
    request.onerror = () => fail(request.error);
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('progress')) {
        db.close();
        done(null);
        return;
      }
      const tx = db.transaction('progress', 'readonly');
      const current = tx.objectStore('progress').get('current');
      tx.onabort = () => { db.close(); fail(tx.error); };
      tx.oncomplete = () => { db.close(); done(current.result); };
    };
  });
}

function readCompleted(runId) {
  return new Promise((done, fail) => {
    const request = indexedDB.open('stuck-again-today-chapters', 1);
    request.onerror = () => fail(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('progress', 'readonly');
      const record = tx.objectStore('progress').get(['completed', runId]);
      tx.onabort = () => { db.close(); fail(tx.error); };
      tx.oncomplete = () => { db.close(); done(record.result); };
    };
  });
}

function savedWhere(condition = 'p') {
  return waitFor(`(${readSlot})().then(p => (${condition}) && JSON.stringify(p))`, `저장 조건 ${condition}`).then(JSON.parse);
}

async function waitFor(expression, label = expression, onWait) {
  const until = Date.now() + 12_000;
  while (Date.now() < until) {
    const result = await browser.eval(`Promise.resolve(${expression}).then(result => result instanceof Node ? true : result)`);
    if (result) return result;
    if (onWait) await onWait();
    await sleep(75);
  }
  throw new Error(`${label}\n${(await browser.text()).slice(0, 1800)}\n${browser.logs.slice(-5).join('\n')}`);
}

function clickable(selector, label) {
  return `(() => {
    for (const node of document.querySelectorAll(${JSON.stringify(selector)})) {
      const label = ${JSON.stringify(label)};
      if (node.disabled || !node.getClientRects().length || (label && node.textContent.trim() !== label)) continue;
      node.scrollIntoView({ block: 'nearest' });
      const { x, y, width, height } = node.getBoundingClientRect();
      const point = { x: x + width / 2, y: y + height / 2 };
      if (node.contains(document.elementFromPoint(point.x, point.y))) return point;
    }
  })()`;
}

async function press(point) {
  for (const type of ['mousePressed', 'mouseReleased']) {
    await browser.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
}

async function tap(selector, label = null, onWait) {
  await press(await waitFor(clickable(selector, label), label ?? selector, onWait));
}

function clockTarget(saved, day, minute) {
  const { game, real, speed, msPerMinute = TIME.realMsPerGameMinuteAt1x } = saved.play.clock;
  const delta = (day - game.day) * (TIME.forcedSleepMinute - TIME.wakeMinute) + minute - game.minute;
  return Math.ceil(real + delta * msPerMinute / speed);
}

// 화면 시계의 날짜가 from부터 count일 안의 어느 날인지 찾는다
async function shownDay(from, count) {
  const calendar = chapterMarketCalendar((await savedWhere()).market);
  const shown = await browser.eval(`document.querySelector('.hud .clock > .sub')?.textContent ?? ''`);
  for (let day = from; day < from + count; day++) {
    const [, month, date] = calendar.dateOf(day).split('-').map(Number);
    if (shown.trim().startsWith(`${month}월 ${date}일 `)) return day;
  }
  assert.fail(`화면 날짜 ${shown}가 ${from}일차부터 ${count}일 안에 없음`);
}

async function isPast(day, minute) {
  return clockTarget(await savedWhere(), day, minute) < await browser.eval('Date.now()');
}

async function jump(day, minute) {
  const saved = await savedWhere();
  const target = clockTarget(saved, day, minute);
  assert.ok(target >= await browser.eval('Date.now()'), `검수 시각이 이전으로 이동함: ${day}일차 ${minute}분`);
  await browser.eval(`sessionStorage.employmentClock = ${target}`);
  return chapterMarketCalendar(saved.market).dateOf(day);
}

async function shot(name) {
  await waitFor(`(() => {
    const canvas = document.querySelector('canvas#scene');
    if (!canvas) return true;
    const context = canvas.getContext('2d');
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    return pixels.some((value, index) => {
      const channel = index % 4;
      const opaque = pixels[index - channel + 3] > 0;
      return channel !== 3 && value !== pixels[channel] && opaque;
    });
  })()`, '도트 장면이 실제로 그려진 뒤 캡처');
  await browser.eval('document.fonts.ready.then(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))))');
  await browser.shot(resolve(shots, name + '.png'));
}

async function openTab(name) {
  if (!await browser.eval(`Boolean(${query(menu + ' [aria-label="메뉴 닫기"]')})`)) {
    await tap('button[aria-label="메뉴"]', null, dismissBlocking);
  }
  await tap(`${menu} [role="tab"]`, name);
}

async function closeMenu() {
  await tap(`${menu} [aria-label="메뉴 닫기"]`);
}

async function openCareer() {
  await openTab('내 정보');
  await tap(`${menu} button`, '직업');
}

async function closeCareer() {
  if (await browser.eval(`Boolean(${query('[aria-label="직업으로 돌아가기"]')})`)) {
    await tap('[aria-label="직업으로 돌아가기"]');
  }
  await tap('[aria-label="내 정보로 돌아가기"]');
  await waitFor(`document.activeElement?.textContent === '직업'`, '내 정보 직업 버튼으로 초점 복귀');
  await closeMenu();
}

async function openApplications() {
  await tap(`${employment} button`, '지원 현황');
}

async function applyToNextCompany() {
  const company = await waitFor(`${query(employment + ' section h2')}?.textContent`, '채용 회사');
  assert.match(await browser.eval(`${query(employment + ' section')}?.textContent`), /월 실수령 \d+~\d+만 원.*선호 경력 \d+년.*면접 60분/);
  await tap(`${employment} section button`, '지원하기');
  await waitFor(has(employment + ' [role=status]', `${company}에 지원서를 보냈다`), '지원 저장 결과');
  await savedWhere(`p?.account.employment?.applications.some(a => a.employer.name === ${JSON.stringify(company)})`);
  return company;
}

async function checkApplications(companies, status, detail) {
  const actual = await waitFor(`(() => {
    const rows = [...document.querySelectorAll(${JSON.stringify(rows)})];
    if (rows.length < ${companies.length}) return;
    return rows.map(row => {
      const title = row.querySelector('.article-head .article-title');
      const badge = row.querySelector('.article-head .ui-status-badge');
      const details = row.querySelector('.article-details');
      const t = title?.getBoundingClientRect();
      const b = badge?.getBoundingClientRect();
      const d = details?.getBoundingClientRect();
      const r = row.getBoundingClientRect();
      return { name: title?.textContent, status: badge?.textContent, detail: details?.textContent,
        readOnly: row.matches('div.article-row-readonly:not([role]):not([tabindex])') &&
          !row.querySelector('button, a, [tabindex], [role="button"], .article-head .icon'),
        upperRight: !!b && b.left >= t.right && Math.abs(b.right - r.right) < 2 && b.bottom <= d.top,
        fullDetail: !!d && d.left >= r.left && d.right <= innerWidth && details.scrollWidth <= details.clientWidth };
    });
  })()`, '지원 현황 제목, 라벨 및 상세');
  for (const company of companies) {
    const row = actual.find(item => item.name === company);
    assert.ok(row?.readOnly && row.upperRight && row.fullDetail, JSON.stringify(actual));
    assert.equal(row.status, status);
    assert.match(row.detail, detail);
  }
}

async function newsRegression() {
  await tap('.chapter-phone button.peek-row');
  await tap('.sheet.open .tabs button', '뉴스');
  const selector = '.sheet.open button.article-row[data-news-id]';
  const article = '.event-layer.brk .modal.nw';
  const title = await waitFor(`${query(selector + ' .article-title')}?.textContent`, '일반 뉴스 제목');
  assert.equal(await browser.eval(`${query(selector)}?.getAttribute('aria-haspopup')`), 'dialog');
  await tap(selector);
  await waitFor(has(article, title), '일반 뉴스 기사 재열기');
  await shot('news');
  await tap(`${article} .news-actions button`, '닫기');
  await waitFor(`document.activeElement?.matches(${JSON.stringify(selector)})`, '뉴스 기사 초점 복귀');
  await tap('.sheet.open [aria-label="주식 닫기"]');
  console.log('PASS 뉴스 기사 행 열기와 초점 복귀');
}

async function readResult() {
  await waitFor(`${query('.place-result .ln')}?.textContent.trim()`, '생활 선택 결과');
  await tap('.place-result');
  await waitFor(`!${query('.place-result')}`, '생활 선택 결과 닫힘');
}

async function dismissBlocking() {
  // 마감 직전까지 남은 생활 카드만 처리한다. 면접·제안·이야기의 선택은 각 경로에서 직접 한다.
  if (await browser.eval(`Boolean(${query(dialog + ' .life-choice-actions:not(.blind-date-options)')})`)) {
    const saved = await savedWhere();
    if (saved.play.clock.paused) {
      const point = await browser.eval(`(() => {
        const buttons = [...document.querySelectorAll(${JSON.stringify(dialog + ' .life-choice-actions:not(.blind-date-options) > button:not(:disabled)')})];
        const btn = buttons.find(b => !b.querySelector('.choice-duration, .down')) ?? buttons.find(b => !b.querySelector('.choice-duration'));
        if (!btn) return;
        const { x, y, width, height } = btn.getBoundingClientRect();
        const point = { x: x + width / 2, y: y + height / 2 };
        if (btn.contains(document.elementFromPoint(point.x, point.y))) return point;
      })()`);
      if (point) {
        await press(point);
        return;
      }
    }
  }
  const controls = [
    ['.place-result'],
    ['.settle-modal [aria-label="결산 닫기"]'], ['.settle-modal button', '닫기'],
    ['.event-layer.brk button[aria-label$="닫기"]'], ['.event-layer.brk .news-actions button', '닫기'],
    ['.sheet.open [aria-label="주식 닫기"]'], ['button[aria-label="복귀 요약 닫기"]'],
    [`${dialog} button`, '확인'], [closeLife], ['button[aria-label="생활 이야기 닫기"]'], ['button.alert[aria-label^="생활 ·"]'],
  ];
  for (const [selector, label = null] of controls) {
    const point = await browser.eval(clickable(selector, label));
    if (point) {
      await press(point);
      return;
    }
  }
}

function employmentRow(kind, id) {
  return `${schedule} button[data-life-id^=${JSON.stringify(`story:employment:${kind}:${id}:`)}]`;
}

async function openEmploymentCard(application, kind) {
  await openTab('일정');
  const row = employmentRow(kind, application.id);
  await tap(row);
  await waitFor(has(dialog + ' .title', application.employer.name), `${application.employer.name} 생활 이벤트`);
  await waitFor(`(async () => {
    const art = ${query(dialog + ' img.life-illustration')};
    if (!art) return false;
    await art.decode().catch(() => {});
    return art.naturalWidth > 0;
  })()`, '생활 카드 일러스트 디코딩');
  return row;
}

async function readEmployment() {
  return (await savedWhere()).account.employment;
}

async function interview(application, recheck) {
  const row = await openEmploymentCard(application, 'interview');
  if (recheck) {
    const before = await readEmployment();
    assert.match(await browser.eval(`${query(dialog)}?.innerText`), /월 실수령[\s\S]*답변 마감[\s\S]*면접 보기[\s\S]*1시간/);
    await shot('interview');
    await tap(closeLife);
    await waitFor(`document.activeElement === ${query(row)}`, '면접 보류 후 같은 일정 행에 초점 복귀');
    const after = await readEmployment();
    assert.deepEqual(after.applications.map(({ id, interviewAt }) => [id, interviewAt]),
      before.applications.map(({ id, interviewAt }) => [id, interviewAt]), '닫기에서 지원 상태를 확정하지 않음');
    await tap(row);
  }
  const before = await browser.eval(`${query(clock)}?.textContent`);
  const [hour, minute] = before.split(':').map(Number);
  await tap(dialog + ' .blind-date-options button:first-child');
  const saved = await savedWhere(`p?.account.employment.applications.some(a => a.id === ${JSON.stringify(application.id)} && a.interviewAt)`);
  const record = saved.account.employment.applications.find(a => a.id === application.id);
  assert.equal(record.interviewAt.day, application.readyAt.day);
  assert.equal(record.interviewAt.minute, hour * 60 + minute + 60, '면접 한 번에 60분');
  assert.deepEqual(saved.play.clock.game, record.interviewAt);
  await readResult();
  await openTab('일정');
  assert.equal(await browser.eval(`!!${query(row)}`), false, `면접을 확정한 뒤 같은 지원 일정 제거: ${application.id}`);
  await closeMenu();
  return record;
}

async function nextOffer(applications, capture) {
  // 지원 결과는 시드에 따른다. 면접을 보고 저장에 정해진 결과 발표일에 이동한다.
  const winner = applications.filter(application => application.offerSalary)
    .sort((a, b) => a.readyAt.day - b.readyAt.day)[0];
  assert.ok(winner, `이번 공고에 합격 결과가 필요함: ${applications.map(a => a.id).join(', ')}`);
  // 면접 연락이 하루 한 곳이라 뒤의 면접을 보는 사이에 앞선 곳의 발표 시각(09:00)이 지나 있을 수 있다. 그때는 답변 기한 안의 지금 수락한다.
  const onResultDay = !await isPast(winner.readyAt.day, 9 * 60);
  if (onResultDay) await move(winner.readyAt.day, 9 * 60);
  // 저장된 시계는 마지막 기준점이라 수락한 날은 화면의 날짜로 읽는다
  const acceptedDay = await shownDay(winner.readyAt.day, EMPLOYMENT_RULES.offerDays);
  if (onResultDay) assert.equal(acceptedDay, winner.readyAt.day, '발표일에 수락');
  else assert.ok(acceptedDay >= winner.readyAt.day, `발표 뒤 답변 기한 안에 수락: ${acceptedDay}`);
  if (capture) {
    await openCareer();
    await openApplications();
    await checkApplications([winner.employer.name], '합격', /월 \d+만 원 · 수락 \d+월\s+\d+일까지/);
    await shot('applications-offer');
    await closeCareer();
  }
  await openEmploymentCard(winner, 'offer');
  assert.match(await browser.eval(`${query(dialog)}?.innerText`), /월 실수령[\s\S]*답변 마감[\s\S]*수락 시 다음 거래일/);
  if (capture) await shot('offer');
  await checkActionHeights(browser, '채용 제안', `${dialog} .btns button`);
  await tap(dialog + ' button', '수락하기');
  await readResult();
  const accepted = await savedWhere(`p?.account.employment.pending?.applicationId === ${JSON.stringify(winner.id)}`);
  assert.equal(accepted.account.employment.pending.employer.salary, winner.offerSalary);
  assert.equal(accepted.account.employment.pending.at.day, acceptedDay + 1);
  assert.ok(!accepted.account.employment.history.some(change => change.applicationId === winner.id),
    '수락한 당일에는 아직 근무하지 않는다');
  return accepted;
}

async function resume() {
  await browser.goto(app.resolvedUrls.local[0], 200);
  await tap('.lobby-continue');
  await waitFor(query(clock), '이어하기 후 게임 시계');
}

async function applyPending(mode) {
  const pending = (await readEmployment()).pending;
  assert.equal(pending.mode, mode);
  await move(pending.at.day, 9 * 60);
  await openCareer();
  await waitFor(has(employment, mode === 'employed' ? pending.employer.name : mode === 'investor' ? '전업 투자 중' : '무직'));
  const current = await savedWhere(`p?.account.employment.history.at(-1)?.mode === ${JSON.stringify(mode)}`);
  assert.deepEqual(current.account.employment.history.at(-1), pending, '예약된 다음 거래일 변경을 한 번 적용');
  return current;
}

async function resignAndInvest() {
  const initial = await readEmployment();
  await tap(employment + ' button', '퇴사');
  await waitFor(has('.exit-confirm', '다음 거래일부터 월급이 중단'), '퇴사 확인');
  await shot('resign');
  await tap('.exit-confirm button', '계속 일하기');
  await waitFor(`document.activeElement?.textContent === '퇴사'`, '퇴사 취소 후 원래 버튼으로 초점 복귀');
  assert.deepEqual(await readEmployment(), initial, '퇴사 취소는 이력과 급여를 바꾸지 않는다');
  await tap(employment + ' button', '퇴사');
  await tap('.exit-confirm button', '퇴사하기');
  await savedWhere('p?.account.employment.pending?.mode === "unemployed"');
  await closeCareer();
  const unemployed = await applyPending('unemployed');
  assert.match(await browser.eval(`${query(employment)}?.innerText`), /월급 없음/);
  assert.equal(unemployed.account.employment.history.filter(change => change.mode === 'unemployed').length, 1);
  await tap(employment + ' button', '전업 투자');
  await savedWhere('p?.account.employment.pending?.mode === "investor"');
  await closeCareer();
  await applyPending('investor');
  assert.match(await browser.eval(`${query(employment)}?.innerText`), /전업 후 실현 손익[\s\S]*생활비·월세/);
  await shot('investor');
}

async function collectApplications(count) {
  await tap(employment + ' button', '채용 공고');
  const existing = new Set((await readEmployment())?.applications.map(application => application.id));
  for (let index = 0; index < count; index++) await applyToNextCompany();
  const applied = (await readEmployment()).applications.filter(application => !existing.has(application.id));
  assert.equal(applied.length, count);
  checkOneContactPerDay(applied);
  await closeCareer();
  return applied;
}

// 새 판(life-v3)은 같은 날 여러 곳에 지원해도 면접 연락이 다음 거래일부터 하루에 한 곳씩 온다(52749e99).
function checkOneContactPerDay(applications) {
  applications.forEach((application, index) => assert.equal(application.readyAt.day, applications[0].readyAt.day + index,
    `면접 연락은 하루에 한 곳: ${applications.map(item => `${item.id}@${item.readyAt.day}`).join(', ')}`));
}

// 저장된 시계는 다음 저장 때까지 지난 값일 수 있어, 도착한 날은 화면의 날짜로 확인한다
async function reachContact(application) {
  const saved = await savedWhere();
  if (saved.play.clock.game.day < application.readyAt.day) await move(application.readyAt.day, 9 * 60);
  const [, month, date] = chapterMarketCalendar(saved.market).dateOf(application.readyAt.day).split('-').map(Number);
  await waitFor(has('.hud .clock > .sub', `${month}월 ${date}일`), `${application.employer.name} 면접 연락일 ${month}월 ${date}일`);
}

async function playCareer(first, companies) {
  const initial = (await readEmployment()).applications;
  assert.deepEqual(initial.map(application => application.employer.name), companies);
  checkOneContactPerDay(initial);
  const [firstContact, secondContact] = initial;
  await move(firstContact.readyAt.day, 9 * 60);
  await openCareer();
  await openApplications();
  await checkApplications([firstContact.employer.name], '면접 요청', /답변 기한 \d+월\s+\d+일 · 면접 60분/);
  const [, month, date] = chapterMarketCalendar((await savedWhere()).market).dateOf(secondContact.readyAt.day).split('-').map(Number);
  await checkApplications([secondContact.employer.name], '지원 완료', new RegExp(`연락 ${month}월\\s+${date}일 예정`));
  await shot('applications-interview');
  await closeCareer();
  const interviewed = [await interview(firstContact, true)];
  await reachContact(secondContact);
  await openCareer();
  await openApplications();
  await checkApplications([secondContact.employer.name], '면접 요청', /답변 기한 \d+월\s+\d+일 · 면접 60분/);
  await closeCareer();
  interviewed.push(await interview(secondContact, false));
  console.log('PASS 두 면접의 일정 재열기, 닫기 보류와 각각 60분 진행');
  const accepted = await nextOffer(interviewed, true);
  console.log('PASS 합격 조건 읽기, 생활 이벤트 수락과 다음 거래일 입사 예약');
  if (process.env.EMPLOYMENT_STATUS_ONLY === '1') return;

  if (await browser.eval(`Boolean(${query(menu + ' [aria-label="메뉴 닫기"]')})`)) await closeMenu();
  await resume();
  assert.deepEqual((await readEmployment()).pending, accepted.account.employment.pending, '이어하기가 입사 예약 보존');
  const switched = await applyPending('employed');
  const newEmployer = switched.account.employment.history.at(-1).employer.name;
  await closeCareer();
  await workUntilScout();
  await transition(29, 35, first.runId);

  await openTab('내 정보');
  await tap(menu + ' button', '상점');
  await waitFor(query('.wardrobe-shop-view'), '35세 상점');
  await shot('35-shop');
  await tap('.wardrobe-shop-view button[aria-label="상점 닫기"]');
  await tap(menu + ' button', '직업');
  await waitFor(has(employment, newEmployer), '같은 내 정보에서 직업도 접근 가능');
  await closeCareer();
  await transition(35, 45, first.runId);

  await openCareer();
  await resignAndInvest();
  const applied = await collectApplications(3);
  const results = [];
  for (const application of applied) {
    await reachContact(application);
    results.push(await interview(application, false));
  }
  await nextOffer(results, false);
  if (await browser.eval(`Boolean(${query(menu + ' [aria-label="메뉴 닫기"]')})`)) await closeMenu();
  const reemployed = await applyPending('employed');
  assert.deepEqual(reemployed.account.employment.history.map(change => change.mode),
    ['employed', 'unemployed', 'investor', 'employed']);
  await closeCareer();
  console.log('PASS 이직, 35세 상점, 45세 퇴사 취소·확정, 전업과 재취업');

  await transition(45, 55, first.runId);
  await transition(55, 67, first.runId);
  await finishLifetime(first.runId);
}

async function move(day, minute) {
  const [, month, date] = (await jump(day, minute)).split('-').map(Number);
  const display = [Math.floor(minute / 60), minute % 60].map(part => String(part).padStart(2, '0')).join(':');
  try {
    await waitFor(`${query(clock)}?.textContent === ${JSON.stringify(display)} && ${has('.hud .clock > .sub', `${month}월 ${date}일`)}`,
      `시각 이동 ${month}월 ${date}일 ${display}`, async () => {
        await dismissBlocking();
        // 고르지 않은 카드에 시계가 섰다가 풀리면 그 시각부터 다시 흐른다. 검사 시계는 멈춰 있으니 목표 시각까지 다시 옮긴다
        const saved = await savedWhere();
        if (!saved.play.clock.paused && clockTarget(saved, day, minute) > await browser.eval('Date.now()')) await jump(day, minute);
      });
  } catch (error) {
    const saved = await savedWhere();
    const buttons = await browser.eval(`[...document.querySelectorAll('button')].map(b => b.getAttribute('aria-label') || b.textContent.trim()).filter(Boolean).slice(0, 40)`);
    console.log('DIAG', JSON.stringify({ clock: saved.play.clock, heldFor: saved.play.heldFor, now: await browser.eval('Date.now()'), buttons }));
    throw error;
  }
}

async function checkHiddenProgress(selector) {
  const seen = await browser.eval(`(() => {
    const root = ${query(selector)};
    return root?.innerText + ' ' + [...(root?.querySelectorAll('[aria-label]') ?? [])].map(node => node.getAttribute('aria-label')).join(' ');
  })()`);
  assert.doesNotMatch(seen, /성과 점수|점수|가산점|도달률|목표 달성|\+[0-9]+점|남은 횟수/);
}

async function workUntilScout() {
  const start = await savedWhere();
  const calendar = chapterMarketCalendar(start.market);
  const firstWorkDay = start.account.employment.history.at(-1).at.day;
  const afternoon = '.evening-life-panel';
  const overtime = afternoon + ' [data-evening-action="overtime"]';
  let workNights = 0, workedWeekends = 0;
  for (let day = firstWorkDay; day < firstWorkDay + 24; day++) {
    await move(day, 20 * 60 + 1);
    const isWeekend = weekendAfter(calendar, day).from.day === day;
    if (isWeekend && workedWeekends < 3) {
      await tap('button', '잠자기', dismissBlocking);
      const place = '.weekend-place-modal';
      const workButton = place + ' .weekend-place';
      await waitFor(has(place, '주말 출근'), '주말 출근과 기존 휴식 경로');
      assert.match(await browser.eval(`${query(place)}?.innerText`), /집에서 쉬기/);
      await checkHiddenProgress(place);
      if (workedWeekends === 0) await shot('weekend-work');
      const point = await waitFor(`(() => {
        const node = [...document.querySelectorAll(${JSON.stringify(workButton)})].find(button => button.innerText.includes('주말 출근'));
        if (!node) return;
        node.scrollIntoView({ block: 'nearest' });
        const { x, y, width, height } = node.getBoundingClientRect();
        const point = { x: x + width / 2, y: y + height / 2 };
        return node.contains(document.elementFromPoint(point.x, point.y)) && point;
      })()`, '주말 출근 선택');
      await press(point);
      await savedWhere(`p?.account.employment.workedWeekend === ${JSON.stringify(weekendAfter(calendar, day).weekendDate)}`);
      await waitFor(has(clock, '07:00'), '주말 출근 후 다음 거래일 아침');
      await waitFor(clickable('.daily-work', '출근하기'), '주말 출근 뒤 취침 연출과 복귀 요약 완료', dismissBlocking);
      workedWeekends++;
      if (workedWeekends === 1) console.log('PASS 주말 출근 선택·저장 및 다음 거래일 복귀');
    } else {
      await tap('button[aria-label="생활하기"]', null, dismissBlocking);
      await waitFor(has(overtime, '1시간'), '오늘의 생활 목록에 야근 시간 표시');
      await checkHiddenProgress(afternoon);
      if (workNights === 0) await shot('overtime');
      await tap(overtime);
      await checkHiddenProgress(afternoon);
      assert.match(await browser.eval(`${query(afternoon)}?.innerText`), /야근[\s\S]*20:01 → 21:01/);
      if (workNights === 0) await shot('overtime-detail');
      await tap(afternoon + ' .evening-life-start', '야근하기');
      const saved = await savedWhere(`p?.account.employment.overtimeDay === ${day}`);
      assert.deepEqual(saved.play.clock.game, { day, minute: 21 * 60 + 1 });
      await readResult();
      if (workNights === 0 && await browser.eval(clickable('button[aria-label="생활하기"]', null))) {
        await tap('button[aria-label="생활하기"]', null, dismissBlocking);
        await waitFor(query(afternoon));
        assert.equal(await browser.eval(`!!${query(overtime)}`), false, '같은 날 두 번째 야근 선택 노출 금지');
        await tap(afternoon + ' [aria-label="닫기"]');
      }
      workNights++;
    }
    const scout = (await readEmployment()).applications.find(application => application.source === 'scout');
    if (!scout) continue;
    assert.ok(workNights > 0 && workedWeekends > 0);
    await openEmploymentCard(scout, 'scout');
    await checkHiddenProgress(dialog);
    const content = await browser.eval(`${query(dialog)}?.innerText`);
    assert.match(content, /면접\s*면제/);
    assert.doesNotMatch(content, /검산표/, '야근과 주말 출근에서 검산표를 만들었다고 회상하지 않는다');
    await shot('scout');
    await tap(dialog + ' button', '거절하기');
    await readResult();
    const declined = await savedWhere(`p?.account.employment.applications.some(a => a.id === ${JSON.stringify(scout.id)} && a.status === "declined")`);
    assert.equal(declined.account.employment.applications.filter(a => a.source === 'scout').length, 1);
    if (await browser.eval(`Boolean(${query(menu + ' [aria-label="메뉴 닫기"]')})`)) await closeMenu();
    console.log('PASS 실제 야근·주말 출근으로 숨은 스카우트 발급 및 거절', { workNights, workedWeekends });
    return;
  }
  throw new Error('실제 업무를 마친 뒤 첫 스카우트 제안이 열리지 않음');
}

async function transition(age, next, runId) {
  const previous = await savedWhere();
  assert.equal(previous.runId, runId);
  assert.equal(previous.age, age);
  const end = chapterDeadline(chapterMarketCalendar(previous.market), previous.account.startDay);
  await jump(end.day, end.minute + 1);
  const controls = '.chapter-interlude-controls';
  const copy = '.chapter-interlude-copy p';
  const first = await waitFor(`${query(copy)}?.textContent`, `${age}세 첫 컷`, dismissBlocking);
  await tap(controls + ' button', '일시정지');
  await waitFor(query('.chapter-interlude img[data-kind="still"][data-ready="true"]'), '첫 컷의 실제 이미지 디코딩');
  await shot(`${age}-${next}-cut1`);
  await tap(controls + ' button', '다음 ›');
  await waitFor(`${query(copy)}?.textContent !== ${JSON.stringify(first)} && ${query(copy)}?.textContent`, '두 번째 컷');
  await waitFor(query('.chapter-interlude img[data-kind="still"][data-ready="true"]'), '두 번째 컷의 실제 이미지 디코딩');
  await shot(`${age}-${next}-cut2`);
  await tap(controls + ' button', '다음 ›');
  await waitFor(has('.chapter-interlude-morning .clock', `${next}세`), `${next}세 아침`);
  const arrived = await savedWhere(`p?.age === ${next} && p.phase === "arrival"`);
  assert.equal(arrived.runId, runId);
  assert.equal(arrived.play.clock.game.minute, TIME.wakeMinute);
  await shot(`${age}-${next}-morning`);
  await tap(controls + ' button', '다음 ›');
  await waitFor(has('.chapter-arrival', `${next}세`), '지난 장 정산');
  await tap('.chapter-arrival button', '닫기');
  const playing = await savedWhere(`p?.age === ${next} && p.phase === "playing"`);
  assert.equal(playing.runId, runId);
  console.log(`PASS ${age}→${next}세 실제 전환과 아침 결산`);
}

async function finishLifetime(runId) {
  const previous = await savedWhere();
  assert.equal(previous.runId, runId);
  assert.equal(previous.age, 67);
  const end = chapterDeadline(chapterMarketCalendar(previous.market), previous.account.startDay);
  await jump(end.day, end.minute + 1);
  await waitFor(query('.life-ending-scene[data-ready="true"]'), '67세 마지막 장면', dismissBlocking);
  await shot('67-ending');
  await tap('.life-ending-scene button', '일대기 보기');
  const memoir = await waitFor(`${query('.life-ending-body')}?.innerText`, '67세 일대기');
  const outcome = [
    /첫 직장에서의 일을 마치고 .*에서 일했다\. 월 실수령 [\d,]+원/,
    /함께 일하자는 연락을 받았다/,
    /스카우트 제안을 거절했다/,
    /에서 퇴사했다/,
    /주식 투자에 전념하기로 했다/,
    /에 입사해 다시 일하기 시작했다\. 월 실수령 [\d,]+원/,
    /에서 마지막 근무를 마치고 은퇴했다/,
  ];
  let index = 0;
  for (const text of outcome) {
    const entry = text.exec(memoir.slice(index));
    assert.ok(entry, `직업 일대기 내용과 순서: ${text}\n${memoir}`);
    index += entry.index + entry[0].length;
  }
  assert.doesNotMatch(memoir, /검산을 인계받은 담당자|월말 표를 맡았던 후배/);
  await checkHiddenProgress('.life-ending-body');
  await browser.eval(`[...document.querySelectorAll('.life-ending-chapter li')].find(row => row.textContent.includes('퇴사했다'))?.scrollIntoView({ block: 'center' })`);
  await shot('67-memoir');
  await tap('.life-ending-nav button', '주식 성적 보기');
  await waitFor(query('.life-ending-totals'), '주식 성적');
  const completed = await waitFor(`(${readCompleted})(${JSON.stringify(runId)}).then(record => record && JSON.stringify(record))`, '이 기기의 완주 기록').then(JSON.parse);
  assert.equal(completed.runId, runId);
  assert.equal(await browser.eval(`!!${query('.life-ending-saved')}`), false, '완주 기록 저장 안내 문장이 없다');
  assert.equal(await browser.eval(`[...document.querySelectorAll('.life-ending button')].some(button => button.textContent.includes('랭킹'))`), false, '엔딩에 랭킹 보기 버튼이 없다');
  await shot('67-stocks');
  console.log('PASS 같은 생애의 67세 회고·직업 이력·완주 기록 저장');
}
