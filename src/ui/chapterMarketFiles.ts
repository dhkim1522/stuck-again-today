import { ARRIVAL_TEST_MARKET } from '../data/chapterMarkets.ts';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import type { ChapterCheckpoints } from '../engine/chapterMarket.ts';
import type { ChapterMarket } from '../engine/chapterProgress.ts';
import { chapterMarketVersion } from '../engine/checkpoints.ts';

// 주소만 번들에 넣고, JSON은 요청할 때 별도 파일로 받는다.
const urls = import.meta.glob<string>('@chapter-market-assets/arrival-test.json', { eager: true, query: '?url', import: 'default' });
const hashes = import.meta.glob<string>('@chapter-market-assets/arrival-test.integrity', { eager: true, query: '?raw', import: 'default' });

function withVersion({ seed, startDate, entryDate }: Omit<ChapterMarket, 'dataVersion'>, balanced = false): ChapterMarket {
  return { seed, startDate, entryDate, dataVersion: chapterMarketVersion(seed, startDate, HOLIDAYS, balanced) };
}

function sameMarket(a: ChapterMarket, b: ChapterMarket): boolean {
  return a.seed === b.seed && a.startDate === b.startDate && a.entryDate === b.entryDate && a.dataVersion === b.dataVersion;
}

export const firstMarket = withVersion(FIRST_CHAPTER);
// 각 시대는 해당 해 1월 둘째 월요일에 시작한다. 첫 장 이후의 시장은 같은 시드에서 재현한다.
const lifeMarketDates = [FIRST_CHAPTER, ...[2032, 2042, 2052, 2064].map(year => {
  const jan = new Date(Date.UTC(year, 0, 1));
  const monday = 1 + (8 - jan.getUTCDay()) % 7;
  const date = (day: number) => new Date(Date.UTC(year, 0, day)).toISOString().slice(0, 10);
  return { seed: 'life-' + year, startDate: date(monday), entryDate: date(monday + 7) };
})];
export const lifeMarkets = lifeMarketDates.map(market => withVersion(market, true));
const previousLifeMarkets = lifeMarketDates.map(market => withVersion(market));
const candidateMarket = withVersion(ARRIVAL_TEST_MARKET);

/** 이미 시작한 판은 다음 나이에서도 시작할 때의 시장 규격을 쓴다. */
export function nextLifeMarket(current: ChapterMarket, chapter: number): ChapterMarket | undefined {
  if (lifeMarkets.some(known => sameMarket(current, known))) return lifeMarkets[chapter];
  if (sameMarket(current, candidateMarket) || previousLifeMarkets.some(known => sameMarket(current, known))) {
    return previousLifeMarkets[chapter];
  }
}

type MarketFiles = { holidays: typeof HOLIDAYS; checkpoints?: ChapterCheckpoints };
export type ResolveChapterMarket = (market: ChapterMarket) => MarketFiles | Promise<MarketFiles>;

let loadingCandidate: Promise<MarketFiles> | undefined;

async function fetchCandidate(): Promise<MarketFiles> {
  const [path] = Object.values(urls);
  const [integrity] = Object.values(hashes);
  if (!path || !integrity) throw new Error('Chapter market asset missing');
  const url = new URL(path, location.href);
  if (url.origin !== location.origin) throw new Error('Chapter market asset is cross-origin');
  // 시장 버전이 같아도 응답이 깨졌으면 JSON으로 읽기 전에 브라우저가 거부한다.
  const response = await fetch(url, { mode: 'same-origin', redirect: 'error', cache: 'no-cache', integrity });
  if (!response.ok) throw new Error('Chapter market asset could not be loaded');
  const checkpoints = await response.json() as ChapterCheckpoints | null;
  if (checkpoints?.dataVersion !== candidateMarket.dataVersion || checkpoints.entryDate !== candidateMarket.entryDate ||
      !Array.isArray(checkpoints.list) || !checkpoints.history) throw new Error('Chapter market asset mismatch');
  return { holidays: HOLIDAYS, checkpoints };
}

/** 첫 장은 즉시 연다. 검수용 다음 장의 자료는 그 시장을 요청할 때만 읽는다. */
export function loadChapterMarketFiles(market: ChapterMarket): MarketFiles | Promise<MarketFiles> {
  if (lifeMarkets.some(known => sameMarket(market, known)) ||
      previousLifeMarkets.some(known => sameMarket(market, known))) return { holidays: HOLIDAYS };
  if (!sameMarket(market, candidateMarket)) throw new Error('Unsupported market');
  loadingCandidate ??= fetchCandidate().finally(() => { loadingCandidate = undefined; });
  return loadingCandidate;
}
