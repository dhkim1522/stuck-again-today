import { it, vi } from 'vitest';
vi.stubGlobal('location', { hash: '', search: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} });
// 화면 3 · 속보를 오전과 오후로 나누기. 자동 속보가 뜨는 시각과 하루 중 가장 긴 빈 시간을 잰다.
// 1배속으로 출근(08:00, WATCH=wake면 07:00)부터 20:00 결산까지 화면을 지켜본 플레이어를 흉내 낸다.
// 다섯 시드 판의 다섯 장마다 시작일부터 DAYS 거래일(기본 10)을 본다. App.tsx의 대기열 처리를 1분 단위로 따라 한다.
// npx vitest run --config docs/game-2.0/revamp/measure/vitest.config.mts   (DAYS=10 WATCH=wake WHY=1)
// 오후 몫 시각을 비교할 때는 src/ui/chapterBreaking.ts의 AFTERNOON_MINUTE만 바꿔 가며 돌린다.
const { HOLIDAYS } = await import('../../../../src/data/holidays.ts');
const { seededLifeMarketsV2 } = await import('../../../../src/data/lifeMarkets.ts');
const { TIME } = await import('../../../../src/data/time.ts');
const { openChapterMarket } = await import('../../../../src/engine/chapterMarket.ts');
const { newGame } = await import('../../../../src/ui/game.ts');
const { newsBetween } = await import('../../../../src/ui/news.ts');
const { strongest } = await import('../../../../src/ui/breaking.ts');
const { canOpenChapterBreaking, inChapterBreakingQueue, nextChapterBreakingAt, recordChapterBreaking } =
  await import('../../../../src/ui/chapterBreaking.ts');

it('속보 시각과 가장 긴 빈 시간', () => {
const DAYS = Number(process.env.DAYS ?? 10);
const SEEDS = ['0'.repeat(32), '1'.repeat(32), 'a'.repeat(32), '0123456789abcdef'.repeat(2), 'fedcba9876543210'.repeat(2)];
const START = process.env.WATCH === 'wake' ? TIME.wakeMinute : TIME.preOpen;
const END = TIME.afterClose;
// 「오후 속보」는 오후 몫 시각(AFTERNOON_MINUTE)과 상관없이 점심(12:00) 뒤에 뜬 속보로 센다. 시각을 바꿔 가며 같은 잣대로 비교한다.
const NOON = 12 * 60;
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

const gaps: number[] = [];
let firstDays: string[] = [];
let afternoonDays = 0, oneDays = 0, zeroDays = 0;
let days = 0, shown = 0, afternoonShown = 0, afternoonCandidates = 0, bigMorning = 0;
const samples: string[] = [];
for (const seed of SEEDS) {
  const markets = seededLifeMarketsV2(seed);
  for (const [chapter, market] of markets.entries()) {
    const { world } = openChapterMarket(market, HOLIDAYS);
    const game = newGame('측정', market.entryDate, world);
    const start = game.account.startDay;
    game.life = { age: 29, chapter: chapter + 1, startCash: game.account.cash,
      deadline: { day: start + 400, minute: TIME.afterClose }, facts: [], commit: async () => false } as any;
    for (let d = start; d < start + DAYS; d++) {
      let queue: ReturnType<typeof newsBetween> = [];
      const times: number[] = [];
      for (let m = START + 1; m <= END; m++) {
        const p = { day: d, minute: m - 1 }, t = { day: d, minute: m };
        if (nextChapterBreakingAt(game, d) === undefined) queue = [];
        else for (const e of newsBetween(p, t, world)) if (!game.seen.includes(e.item.id) && !queue.some(q => q.item.id === e.item.id)) queue.push(e);
        if (!canOpenChapterBreaking(game, t)) continue;
        const due = queue.filter(e => inChapterBreakingQueue(game, e, t));
        if (!due.length) continue;
        const entry = due[strongest(due, game.account, t, world)]!;
        if (!recordChapterBreaking(game, entry, t)) continue;
        game.seen.push(entry.item.id);
        queue = queue.filter(e => e.item.id !== entry.item.id);
        times.push(m);
        if (m >= NOON) afternoonShown++;
        if (m < NOON && times.length === 2) bigMorning++;
      }
      const date = world.calendar.dateOf(d);
      afternoonCandidates += world.day(d).news.some(n => n.date === date && n.minute >= NOON && n.minute < END) ? 1 : 0;
      const marks = [START, ...times, END];
      const longest = Math.max(...marks.slice(1).map((m, i) => m - marks[i]!));
      gaps.push(longest);
      if (times.some(m => m >= NOON)) afternoonDays++;
      if (times.length === 1) { oneDays++; const n = world.day(d).news.filter(x => x.date === date); if (process.env.WHY) console.log('one', seed.slice(0,4), chapter+1, date, times.map(hm), 'all', n.map(x => hm(x.minute)).join(' '), 'pm', n.filter(x => x.minute >= NOON && x.minute < END).map(x => hm(x.minute)).join(' '), 'headline', n.filter(x => x.headline).map(x => hm(x.minute) + (game.seen.includes(x.id) ? 's' : '')).join(' ')); }
      if (!times.length) zeroDays++;
      days++; shown += times.length;
      if (d === start) firstDays.push(`${seed.slice(0, 4)} ${chapter + 1}장 ${times.map(hm).join(', ')} · ${hm(longest)}`);
      if (samples.length < 12) samples.push(`${seed.slice(0, 4)} ${chapter + 1}장 ${date} 속보 ${times.map(hm).join(', ') || '없음'} · 가장 긴 빈 시간 ${hm(longest)}`);
    }
  }
}
gaps.sort((a, b) => a - b);
const mean = gaps.reduce((s, g) => s + g, 0) / gaps.length;
console.log(samples.join('\n'));
console.log('첫날', firstDays.filter(l => l.includes(' 1장 ')).join(' / '));
console.log(JSON.stringify({ watch: hm(START), days, shownPerDay: +(shown / days).toFixed(2),
  afternoonShown: afternoonShown, afternoonDays, oneDays, zeroDays, afternoonCandidateDays: afternoonCandidates, morningSecond: bigMorning,
  longestGap: { mean: hm(Math.round(mean)), median: hm(gaps[Math.floor(gaps.length / 2)]!), max: hm(gaps.at(-1)!) } }, null, 1));

});
