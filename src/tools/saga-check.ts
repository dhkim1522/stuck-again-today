// 검증 도구: 대박 연재(group 'saga')와 세력 소식이 실제 주가와 맞는지 본다.
//   npx tsx src/tools/saga-check.ts [시드] [거래일 수]
// 연재마다 단계별 날짜·종가와 시작 대비 배수, 결말 뒤 열흘의 최고·최저. 세력 소식은 그날 등락.
import { EVENTS, PUMP_EVENT } from '../data/events.ts';
import { STOCKS } from '../data/stocks.ts';
import { createEventSource, type NewsItem } from '../engine/events.ts';
import { World } from '../engine/world.ts';

const seed = process.argv[2] ?? '가';
const days = Number(process.argv[3] ?? 250);
const w = new World({ seed, events: createEventSource() });
const saga = new Set(EVENTS.filter((e) => e.group === 'saga').map((e) => e.id));
const name = new Map(STOCKS.map((s) => [s.id, s.name]));
const news: (NewsItem & { day: number })[] = [];
for (let d = 0; d < days; d++) for (const n of w.day(d).news) news.push({ ...n, day: d });

const close = (stock: string, d: number) => w.day(Math.min(d, days - 1)).stocks[stock]?.close ?? NaN;
const stories = new Map<string, (NewsItem & { day: number })[]>();
for (const n of news) if (saga.has(n.template)) stories.set(n.story, [...(stories.get(n.story) ?? []), n]);
console.log(`시드 "${seed}" ${days}거래일, 대박 연재 ${stories.size}개`);
for (const list of stories.values()) {
  const s = list[0]!.stock!;
  const base = close(s, list[0]!.day - 1);
  const parts = list.map((n) => `${n.stage} ${n.date} ${(close(s, n.day) / base).toFixed(2)}배`);
  const last = list[list.length - 1]!.day;
  let hi = 0;
  let lo = Infinity;
  for (let d = list[0]!.day; d <= Math.min(days - 1, last + 10); d++) {
    hi = Math.max(hi, close(s, d) / base);
    if (d >= last) lo = Math.min(lo, close(s, d) / base);
  }
  console.log(`${list[0]!.template} ${name.get(s)} (${list.length}단계, ${last - list[0]!.day}거래일): ${parts.join(' → ')} | 최고 ${hi.toFixed(2)}배, 결말 뒤 최저 ${lo.toFixed(2)}배`);
}

const pumps = news.filter((n) => n.template === PUMP_EVENT.id);
console.log(`\n세력 소식 ${pumps.length}건`);
for (const n of pumps.slice(0, 12)) {
  const d = w.day(n.day).stocks[n.stock!]!;
  console.log(`${n.date} ${String(Math.floor(n.minute / 60)).padStart(2, '0')}:${String(n.minute % 60).padStart(2, '0')} ${n.stage.padEnd(7)} ${name.get(n.stock!)} 고가 ${((d.high / d.base - 1) * 100).toFixed(1)}% 종가 ${((d.close / d.base - 1) * 100).toFixed(1)}%  ${n.title}`);
}
