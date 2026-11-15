// 어느 거래일에 어느 사건(템플릿·단계) 소식이 나오는지 센다(시작일 기준 며칠째). npx tsx tests/news-find.ts [날수=400]
import { createEventSource } from '../src/engine/events.ts';
import { World } from '../src/engine/world.ts';
import { TIME } from '../src/data/time.ts';
import { newAccount } from '../src/engine/player.ts';

const days = Number(process.argv[2] ?? 400);
const world = new World({ seed: TIME.worldSeed, events: createEventSource() });
const start = newAccount(world as never, '2026-11-16').startDay;
const hits = new Map<string, number[]>();
for (let d = start; d < start + days; d++) {
  for (const n of world.day(d).news) {
    const k = `${n.template}.${n.stage ?? ''}`;
    hits.set(k, [...(hits.get(k) ?? []), d - start]);
  }
}
const want = ['earnings', 'political-theme', 'rights-offering', 'youtuber-pick', 'embezzle', 'ceo-gaffe', 'ma-target', 'celeb-buy', 'factory-fire'];
for (const [k, v] of [...hits.entries()].sort()) if (want.some((w) => k.startsWith(w + '.'))) console.log(k, v.slice(0, 10).join(','), `(${v.length})`);
