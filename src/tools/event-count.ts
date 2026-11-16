// 검증 도구: 이벤트마다 1년에 몇 번 일어나고, 어느 갈래로 끝나는지 센다. 같은 글이 몇 번 되풀이되는지도 본다.
//   npx tsx src/tools/event-count.ts [시드] [거래일 수]
import { EVENTS } from '../data/events.ts';
import { STOCKS } from '../data/stocks.ts';
import { createEventSource, type NewsItem } from '../engine/events.ts';
import { World } from '../engine/world.ts';

const seed = process.argv[2] ?? '가';
const days = Number(process.argv[3] ?? 250);
const w = new World({ seed, events: createEventSource() });
const news: NewsItem[] = [];
for (let d = 0; d < days; d++) news.push(...w.day(d).news);

const stories = new Map<string, NewsItem[]>();
for (const n of news) stories.set(n.story, [...(stories.get(n.story) ?? []), n]);

const layerName = { macro: '시장 전체', industry: '업종', company: '개별 기업' };
console.log(`시드 "${seed}" ${days}거래일, 뉴스 ${news.length}건, 이야기 ${stories.size}개`);
for (const layer of ['macro', 'industry', 'company'] as const) {
  const list = EVENTS.filter((e) => e.layer === layer);
  const all = [...stories.values()].filter((l) => l[0]!.layer === layer);
  console.log(`\n── ${layerName[layer]} ${list.length}가지, 이야기 ${all.length}개 ──`);
  for (const e of list) {
    const mine = all.filter((l) => l[0]!.template === e.id);
    const ends = new Map<string, number>();
    for (const l of mine) {
      const last = l[l.length - 1]!.stage;
      ends.set(last, (ends.get(last) ?? 0) + 1);
    }
    const endText = [...ends].map(([k, v]) => `${k} ${v}`).join(', ');
    console.log(`${e.id.padEnd(18)} ${String(mine.length).padStart(3)}번  ${endText}`);
  }
}

// 같은 글 되풀이: 종목 이름을 ○○로 바꿔 같은 제목·본문을 센다
const names = [...STOCKS].sort((a, b) => b.name.length - a.name.length).map((s) => s.name);
const plain = (t: string) => names.reduce((x, n) => x.replaceAll(n, '○○'), t);
const count = (pick: (n: NewsItem) => string) => {
  const m = new Map<string, number>();
  for (const n of news) m.set(pick(n), (m.get(pick(n)) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]);
};
const titles = count((n) => plain(n.title));
const bodies = count((n) => plain(n.body));
console.log(`\n── 같은 글 되풀이 (종목 이름 뺌) ──`);
console.log(`다른 제목 ${titles.length}가지, 다른 본문 ${bodies.length}가지 (뉴스 ${news.length}건)`);
console.log('가장 많이 나온 본문:');
for (const [t, c] of bodies.slice(0, 12)) console.log(`${String(c).padStart(4)}번  ${t}`);
