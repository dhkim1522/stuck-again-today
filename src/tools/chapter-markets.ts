import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { ARRIVAL_TEST_MARKET } from '../data/chapterMarkets.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { openChapterMarket, prepareChapterCheckpoints, type ChapterCheckpoints } from '../engine/chapterMarket.ts';
import { chapterMarketVersion } from '../engine/checkpoints.ts';

const { seed, startDate, entryDate } = ARRIVAL_TEST_MARKET;
const market = { seed, startDate, entryDate, dataVersion: chapterMarketVersion(seed, startDate, HOLIDAYS) };
const json = JSON.stringify(prepareChapterCheckpoints(market, HOLIDAYS));
openChapterMarket(market, HOLIDAYS, JSON.parse(json) as ChapterCheckpoints);
const integrity = `sha256-${createHash('sha256').update(json).digest('base64')}`;

const directory = new URL('../generated/chapter-markets/', import.meta.url);
mkdirSync(directory, { recursive: true });
writeFileSync(new URL('arrival-test.json', directory), json);
writeFileSync(new URL('arrival-test.integrity', directory), integrity);
console.log(`챕터 시장 ${entryDate} (${Buffer.byteLength(json).toLocaleString()} bytes)`);
