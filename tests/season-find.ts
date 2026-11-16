// 사계절 표본: 시작일(오늘)로부터 며칠째(-dN)가 어느 날짜·계절·날씨·특별한 날인지 찾는다. npx tsx tests/season-find.ts [시작일=오늘]
import { World } from '../src/engine/world.ts';
import { TIME } from '../src/data/time.ts';
import { newAccount } from '../src/engine/player.ts';
import { createEventSource } from '../src/engine/events.ts';
import { seasonOf, specialDaysOf, WeatherBook } from '../src/engine/conditions.ts';
import { epochDayToDate } from '../src/engine/calendar.ts';

const startDate = process.argv[2] ?? new Date().toISOString().slice(0, 10);
const world = new World({ seed: TIME.worldSeed, events: createEventSource() });
const start = newAccount(world as never, startDate).startDay;
const book = new WeatherBook(world.seed, world.calendar);
const rows: string[] = [];
for (let d = start; d < start + 420; d++) {
  const date = epochDayToDate(world.calendar.epochDayOf(d));
  const sp = specialDaysOf(world.calendar, d, start);
  rows.push(`${d - start}\t${date}\t${seasonOf(date)}\t${book.on(date)}\t${sp.join(',')}`);
}
console.log(rows.join('\n'));
