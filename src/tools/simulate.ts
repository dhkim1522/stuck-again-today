// 검증 도구: 몇 달치를 빠르게 돌려 숫자로 요약한다. 그래프 페이지(report.ts)도 이 결과를 쓴다.
//
//   npm run sim -- [시드] [거래일 수]
//   예) npm run sim -- hello 250

import { fileURLToPath } from 'node:url';
import { STOCKS } from '../data/stocks.ts';
import { fearGreedIndex, type ScheduledImpulse } from '../engine/market.ts';
import { World, type EventSource } from '../engine/world.ts';

export interface DailyRow {
  d: string;
  o: number;
  h: number;
  l: number;
  c: number;
  rc: number;
  base: number;
  up: boolean;
  dn: boolean;
  pump: string;
}

export interface Stats {
  dailySd: number;
  total: number;
  max: number;
  min: number;
  big5: number;
  upLimit: number;
  downLimit: number;
  pumpEpisodes: number;
}

function runWorld(world: World<unknown, unknown>, n: number) {
  const t0 = performance.now();
  const daily: Record<string, DailyRow[]> = {};
  const mood: { d: string; v: number }[] = [];
  let fingerprint = 0;
  for (const s of world.stocks) daily[s.id] = [];
  for (let d = 0; d < n; d++) {
    const day = world.day(d);
    for (const s of world.stocks) {
      const x = day.stocks[s.id]!;
      daily[s.id]!.push({ d: day.date, o: x.open, h: x.high, l: x.low, c: x.close, rc: x.regularClose, base: x.base, up: x.hitUpper, dn: x.hitLower, pump: x.pumpPhase });
      for (let i = 0; i < x.prices.length; i++) fingerprint = (Math.imul(fingerprint ^ x.prices[i]!, 0x01000193) + i) >>> 0;
    }
    mood.push({ d: day.date, v: fearGreedIndex(day.marketMood[day.marketMood.length - 1]!) });
  }
  return { daily, mood, fingerprint, ms: performance.now() - t0 };
}

export function stats(rows: DailyRow[], first: number): Stats {
  const rets = rows.map((r) => Math.log(r.rc / r.base));
  const mean = rets.reduce((a, b) => a + b, 0) / rets.length;
  const sd = Math.sqrt(rets.reduce((a, b) => a + (b - mean) ** 2, 0) / rets.length);
  const closes = rows.map((r) => r.rc);
  let episodes = 0;
  for (let i = 0; i < rows.length; i++) if (rows[i]!.pump === 'pump' && rows[i - 1]?.pump !== 'pump') episodes++;
  return {
    dailySd: sd,
    total: closes[closes.length - 1]! / first - 1,
    max: Math.max(...closes) / first - 1,
    min: Math.min(...closes) / first - 1,
    big5: rets.filter((r) => Math.abs(r) > 0.05).length,
    upLimit: rows.filter((r) => r.up).length,
    downLimit: rows.filter((r) => r.dn).length,
    pumpEpisodes: episodes,
  };
}

/** 선반영 실험용: 별빛엔터에 소문 하나 (30일째 아침 소문, 34일째 9시 5분 공식 발표) */
export const DEMO = { stock: 'byeolbit-ent', rumorDay: 30, announceDay: 34 };
const demoEvents: EventSource<null, never> = {
  initial: () => null,
  planDay: (_s, ctx) => {
    const imp: ScheduledImpulse[] = [];
    if (ctx.day === DEMO.rumorDay) {
      imp.push({ kind: 'anticipate', stock: DEMO.stock, key: 'demo', level: 0.22, minute: 7 * 60 });
      imp.push({ kind: 'mood', scope: 'stock', stock: DEMO.stock, size: 0.04, minute: 7 * 60 });
    }
    if (ctx.day === DEMO.announceDay) {
      imp.push({ kind: 'anticipate', stock: DEMO.stock, key: 'demo', level: 0, minute: 9 * 60 + 5 });
      imp.push({ kind: 'value', stock: DEMO.stock, size: 0.1, days: 15, minute: 9 * 60 + 5 });
      imp.push({ kind: 'mood', scope: 'stock', stock: DEMO.stock, size: -0.05, minute: 9 * 60 + 5 });
    }
    return { impulses: imp, news: [] };
  },
};

export function simulateReport(seed: string, days: number) {
  const a = runWorld(new World({ seed }) as World<unknown, unknown>, days);
  const b = runWorld(new World({ seed }) as World<unknown, unknown>, days);

  const withRumor = new World({ seed, events: demoEvents });
  const demoDays = Math.min(days, 70);
  const demoRows = [];
  for (let d = 0; d < demoDays; d++) demoRows.push({ d: withRumor.day(d).date, c: withRumor.day(d).stocks[DEMO.stock]!.close });

  // 하루 안 1분 단위: 보통 날 하나와 세력이 띄운 날 하나
  const world = new World({ seed });
  const intraday: { label: string; stock: string; date: string; prices: number[]; base: number; upper: number; lower: number }[] = [];
  const pick = (d: number, id: string, label: string) => {
    const day = world.day(d);
    const x = day.stocks[id]!;
    intraday.push({ label, stock: id, date: day.date, prices: Array.from(x.prices), base: x.base, upper: x.upper, lower: x.lower });
  };
  pick(10, 'hanbit-semi', '보통 날');
  outer: for (let d = 0; d < days; d++) {
    for (const s of STOCKS) {
      if (world.day(d).stocks[s.id]!.pumpPhase === 'pump') {
        pick(d, s.id, '세력이 띄운 날');
        break outer;
      }
    }
  }

  return {
    seed,
    days,
    from: a.daily[STOCKS[0]!.id]![0]!.d,
    to: a.daily[STOCKS[0]!.id]!.at(-1)!.d,
    fingerprint: a.fingerprint.toString(16),
    fingerprint2: b.fingerprint.toString(16),
    repeatSame: a.fingerprint === b.fingerprint,
    ms: Math.round(a.ms),
    stocks: STOCKS.map((s) => ({ id: s.id, name: s.name, sector: s.sector, character: s.character, note: s.note, price: s.price, stats: stats(a.daily[s.id]!, s.price) })),
    // 종목별 하루치: [시가, 고가, 저가, 종가, 정규장 종가] 묶음과 세력 단계 글자(. 없음, a 모으기, p 띄우기, d 던지기, f 식기)
    dates: a.daily[STOCKS[0]!.id]!.map((r) => r.d),
    ohlc: Object.fromEntries(STOCKS.map((s) => [s.id, a.daily[s.id]!.map((r) => [r.o, r.h, r.l, r.c, r.rc])])),
    pump: Object.fromEntries(STOCKS.map((s) => [s.id, a.daily[s.id]!.map((r) => ({ idle: '.', accumulate: 'a', pump: 'p', dump: 'd', fade: 'f' })[r.pump as 'idle'] ?? '.').join('')])),
    mood: a.mood,
    demo: { ...DEMO, withRumor: demoRows, without: a.daily[DEMO.stock]!.slice(0, demoDays).map((r) => ({ d: r.d, c: r.c })) },
    intraday,
  };
}

// 직접 실행했을 때만 화면에 요약
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const seed = process.argv[2] ?? 'first-look';
  const days = Number(process.argv[3] ?? 250);
  const r = simulateReport(seed, days);
  console.log(`시드 "${seed}", 거래일 ${days}일 (${r.from} ~ ${r.to})`);
  console.log(`계산 시간 ${r.ms}ms. 재현: ${r.repeatSame ? '같음 ✓' : '다름 ✗'} (${r.fingerprint} / ${r.fingerprint2})\n`);
  console.log('종목'.padEnd(10), '성격'.padEnd(6), '하루흔들림', '  전체', '  최고', '  최저', ' ±5%↑일', '상한', '하한', '세력');
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`.padStart(7);
  for (const s of r.stocks) {
    const st = s.stats;
    console.log(s.name.padEnd(8), s.character.padEnd(9), pct(st.dailySd).padStart(9), pct(st.total), pct(st.max), pct(st.min), String(st.big5).padStart(6), String(st.upLimit).padStart(4), String(st.downLimit).padStart(4), String(st.pumpEpisodes).padStart(4));
  }
}
