import { mkdir, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOLIDAYS } from '../../src/data/holidays.ts';
import type { ChapterMarket } from '../../src/engine/chapterProgress.ts';
import { chapterDeadline } from '../../src/engine/chapterLife.ts';
import { openChapterMarket } from '../../src/engine/chapterMarket.ts';
import { marketPath, verifiedMarketManifests } from '../src/lifeMarket.ts';

const directory = fileURLToPath(new URL('../.life-markets/', import.meta.url));
async function generateMarket(market: ChapterMarket, chapter: number) {
  const { world, entryDay } = openChapterMarket(market, HOLIDAYS);
  const end = chapterDeadline(world.calendar, entryDay).day;
  await mkdir(join(directory, market.dataVersion), { recursive: true });
  for (let n = Math.max(0, entryDay - 1); n <= end; n++) {
    const day = world.day(n);
    const stocks = Object.fromEntries(Object.entries(day.stocks).map(([id, { prices: _prices, ...stock }]) => [id, stock]));
    const header = Buffer.from(JSON.stringify({ day: { ...day, stocks, marketMood: undefined }, story: world.storyAt(n) }));
    const prefix = Buffer.alloc(Math.ceil((header.length + 4) / 8) * 8);
    prefix.writeUInt32LE(header.length);
    header.copy(prefix, 4);
    const columns = [day.marketMood, ...Object.values(day.stocks).map(stock => stock.prices)];
    const bytes = Buffer.concat([prefix, ...columns.map(values => Buffer.from(values.buffer, values.byteOffset, values.byteLength))]);
    await writeFile(join(directory, marketPath(market, n)), gzipSync(bytes, { level: 1 }));
  }
  console.log('Generated chapter', chapter, market.dataVersion, end - Math.max(0, entryDay - 1) + 1, 'days');
}

const generated = new Set<string>();
for (const markets of verifiedMarketManifests.values()) {
  for (const [index, market] of markets.entries()) {
    if (generated.has(market.dataVersion)) continue;
    await generateMarket(market, index + 1);
    generated.add(market.dataVersion);
  }
}
