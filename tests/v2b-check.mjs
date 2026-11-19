// V2-3 사건 도감·특별 장면·차 장면 검수 (캡처 + 진짜 클릭).
//   export PATH="/c/Program Files/nodejs:$PATH"; npm run build; node tests/v2b-check.mjs
// 결과 tests/out/v2b/index.html
import { join } from 'node:path';
import { gallery, launch, sleep, startPreview } from './lib/chrome.mjs';

const OUT = join(import.meta.dirname, 'out', 'v2b');
const srv = process.env.DEX_BASE ? { base: process.env.DEX_BASE, stop() {} } : await startPreview(4180);
const c = await launch();
const items = [];
let bad = 0;
const check = (ok, what, extra = '') => { if (!ok) bad++; console.log(`${ok ? '통과' : '실패'}  ${what}${extra ? `  [${extra}]` : ''}`); };
const squash = (s) => s.replace(/\s+/g, ' ').trim();
let n = 0;
async function snap(title, note = '') {
  const f = join(OUT, `${String(++n).padStart(2, '0')}.png`);
  await c.shot(f);
  items.push({ file: f, title, note });
}
const open = async (h) => { await c.goto(`${srv.base}${h}`, 1500); };
const dom = (js) => c.eval(js);

try {
  // 1. 특별 장면·차 장면 (그림만)
  const stills = [
    ['#1830-moment-upper-still', '상한가 날'], ['#1930-moment-bigloss-still', '크게 물린 날'],
    ['#1930-moment-bigwin-still', '대박 날'], ['#1830-moment-payday-still', '월급날'],
    ['#0745-d1-drive-still', '차 출근길'], ['#1830-d1-drive-still', '차 퇴근길'],
    ['#0805-d1-car-still', '차 갈림길'], ['#0745-d12-drive-still', '겨울 차 출근길(d12)'],
    ['#0745-d7-drive-still', '차 출근 d7'],
  ];
  for (const [h, t] of stills) {
    await open(h);
    await snap(`${t} ${h}`, squash(await c.text()).slice(0, 120));
  }

  // 2. 도감: 수첩 가계부 칸 → 도감 칸 → 층 → 칸 → 자세히 → 닫기 → 목표 칸 → 가계부 칸
  await open('#1410-seen-note-home-still');
  await snap('수첩 가계부 칸(-seen-note-home)', squash(await c.text()).slice(0, 200));
  check(await c.clickExact('도감'), '수첩 도감 칸 누르기');
  await snap('도감 열림(클릭)');
  let t = squash(await c.text());
  check(/본 사건/.test(t), '도감 화면이 열림');
  console.log('  도감 글:', t.slice(0, 300));
  const seen = await dom(`({progress:parseInt(document.querySelector('.dex .bign')?.textContent ?? '',10), buttons:document.querySelectorAll('button.dex-cell').length, cells:document.querySelectorAll('.dex-cell').length})`);
  check(seen.progress > 0 && seen.progress === seen.buttons && seen.buttons === seen.cells, '본 사건 수만큼만 열 수 있는 칸이 보임', JSON.stringify(seen));
  for (const L of ['시장 전체', '업종', '개별 기업', '전체']) {
    check(await c.clickExact(L), `층 고르기 "${L}"`);
    const selection = await dom(`({sections:[...document.querySelectorAll('.dex-sec')].map(e=>e.innerText.trim()), empty:document.querySelector('.dex .nb-empty')?.textContent === '아직 본 사건이 없어요'})`);
    check(selection.sections.length ? !selection.empty && (L === '전체' || selection.sections.every((name) => name === L)) : selection.empty, '선택한 층의 본 사건이나 빈 안내를 표시', L);
    if (L === '업종') await snap('층 고르기: 업종');
  }
  await c.clickExact('개별 기업');
  await snap('층 고르기: 개별 기업');
  const clicked = await dom(`(()=>{const b=document.querySelector('button.dex-cell');if(!b)return false;b.click();return true})()`);
  await sleep(600);
  check(clicked, '본 칸 누르기');
  await snap('자세히 보기(칸 클릭)');
  t = squash(await c.text());
  console.log('  자세히:', t.slice(0, 400));
  check(/결말/.test(t) && /처음 본 날/.test(t), '자세히 보기에 결말·처음 본 날');
  check(await dom(`(() => {const b=document.querySelector('.dex-modal button[aria-label="사건 도감 닫기"]');b?.click();return !!b})()`), '도감 상세의 닫기 아이콘 누르기');
  await sleep(500);
  check(!(await dom(`!!document.querySelector('.dex-modal')`)), '닫으면 자세히 보기가 사라짐');
  check(/본 사건/.test(squash(await c.text())), '닫으면 도감으로 돌아옴');
  check(await c.clickExact('목표'), '수첩 목표 칸 누르기');
  await sleep(500);
  await snap('목표 칸으로');
  t = squash(await c.text());
  check(/총자산/.test(t) && /누적 수익/.test(t) && /다음 목표/.test(t) && /지난 목표/.test(t), '목표 칸(총자산·누적 수익·다음 목표·지난 목표)');
  check(await c.clickExact('가계부'), '수첩 가계부 칸 누르기');
  await sleep(500);
  await snap('가계부 칸으로');
  t = squash(await c.text());
  check(/가계부/.test(t) && /수입/.test(t) && /지출/.test(t) && /현금/.test(t) && !/총자산/.test(t), '가계부 칸(현금·수입·지출, 총자산 없음)');

  // 3. 0개
  await open('#1410-dex-empty-still');
  await snap('도감 0개(-dex-empty)');
  t = squash(await c.text());
  check(!/사건 소식을 보면 칸이 열려요/.test(t), '0개: 설명 줄 없음(설명하는 말은 두지 않는다)');
  const empty = await dom(`({progress:document.querySelector('.dex .bign')?.textContent.trim(), total:document.querySelectorAll('.dex-cell').length})`);
  check(empty.total === 0 && /^0\/[1-9]\d*$/.test(empty.progress?.replace(/\s/g, '') ?? '') && t.includes('아직 본 사건이 없어요'), '빈 도감에는 진행과 빈 안내만 보임', JSON.stringify(empty));
  await open('#1410-empty-note-dex-still');
  await snap('0개 수첩 도감 칸(-empty-note-dex)', squash(await c.text()).slice(0, 200));

  // 4. 상세 주소들
  for (const h of ['#1410-dex-still', '#1410-dex-company-still', '#1410-dex-detail-still']) {
    await open(h);
    await snap(h, squash(await c.text()).slice(0, 200));
  }

  const errs = c.logs.filter((l) => /^(error|EXCEPTION)/.test(l));
  check(errs.length === 0, '콘솔 오류 없음', errs.slice(0, 3).join(' | '));
  gallery(items, join(OUT, 'index.html'), 'V2 검수: 도감·특별 장면·차');
} finally { c.close(); srv.stop(); }
console.log(bad ? `\n실패 ${bad}개` : '\n모두 통과');
process.exit(bad ? 1 : 0);
