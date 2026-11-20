import { ARRIVAL_TEST_MARKET } from '../data/chapterMarkets.ts';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import type { ChapterCheckpoints } from '../engine/chapterMarket.ts';
import type { ChapterMarket } from '../engine/chapterProgress.ts';
import { chapterMarketVersion } from '../engine/checkpoints.ts';

// 주소만 번들에 넣고, JSON은 요청할 때 별도 파일로 받는다.
const urls = import.meta.glob<string>('@chapter-market-assets/arrival-test.json', { eager: true, query: '?url', import: 'default' });
const hashes = import.meta.glob<string>('@chapter-market-assets/arrival-test.integrity', { eager: true, query: '?raw', import: 'default' });

function withVersion({ seed, startDate, entryDate }: Omit<ChapterMarket, 'dataVersion'>): ChapterMarket {
  return { seed, startDate, entryDate, dataVersion: chapterMarketVersion(seed, startDate, HOLIDAYS) };
}

function sameMarket(a: ChapterMarket, b: ChapterMarket): boolean {
  return a.seed === b.seed && a.startDate === b.startDate && a.entryDate === b.entryDate && a.dataVersion === b.dataVersion;
}

export const firstMarket = withVersion(FIRST_CHAPTER);
const candidateMarket = withVersion(ARRIVAL_TEST_MARKET);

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
  if (sameMarket(market, firstMarket)) return { holidays: HOLIDAYS };
  if (!sameMarket(market, candidateMarket)) throw new Error('Unsupported market');
  loadingCandidate ??= fetchCandidate().finally(() => { loadingCandidate = undefined; });
  return loadingCandidate;
}
