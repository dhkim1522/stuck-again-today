// 검증 도구: 이벤트마다 1년에 몇 번 일어나고, 어느 갈래로 끝나는지 센다.
//   npx tsx src/tools/event-count.ts [시드] [거래일 수]
import { EVENTS } from '../data/events.ts';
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
