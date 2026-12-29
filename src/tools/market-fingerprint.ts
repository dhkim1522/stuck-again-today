// 생애 시장의 가격과 기사 전체를 장마다 하나의 지문으로 줄인다.
// 이미 진행 중인 판(life-v1·life-v2·life-v3)이 바뀌지 않았는지 확인할 때 쓴다.
//   npx tsx src/tools/market-fingerprint.ts v1 0 4   (판 0~3의 지문 출력)
//   npx tsx src/tools/market-fingerprint.ts check     (저장된 기준값 전체 대조)
import { createHash } from 'node:crypto';
import { chapterDeadline } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import type { ChapterMarket } from '../engine/chapterProgress.ts';
import type { EventTemplate } from '../data/events.ts';
import type { EventState, NewsItem } from '../engine/events.ts';
import { seededLifeMarkets, seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';

export const FINGERPRINT_GENERATORS = { v1: seededLifeMarkets, v2: seededLifeMarketsV2, v3: seededLifeMarketsV3 } as const;
export type FingerprintVersion = keyof typeof FINGERPRINT_GENERATORS;

export const fingerprintRunSeed = (index: number) => (index * 2654435761 >>> 0).toString(16).padStart(8, '0').repeat(4);

// 시장 분위기와 종목의 내부 값(심리·기대·가치)은 V8 버전과 CPU(ARM·x64)에 따라 13번째 자리쯤이 다르다. 가격과 기사는 그대로 재고 이 값만 여섯 자리에서 자른다.
const sixDigits = (value: number) => Math.round(value * 1e6) + 0;
const rounded = (_key: string, value: unknown) => typeof value === 'number' && !Number.isInteger(value) ? sixDigits(value) : value;

/**
 * 입장 전날부터 장 마감일까지 분봉 가격, 시장 분위기, 기사와 그날의 이야기 상태를 모두 담는다.
 * withoutText는 기사 제목·본문과 글 기억을 빼고 잰다. templates로 사건 목록을 바꿔 넣으면 글만 고친 목록과 비교할 수 있다.
 */
export function chapterFingerprint(market: ChapterMarket, opts: { templates?: readonly EventTemplate[]; withoutText?: boolean } = {}) {
  const { world, entryDay } = openChapterMarket(market, undefined, undefined, opts.templates);
  const news = (items: readonly NewsItem[]) => opts.withoutText ? items.map(({ title: _t, body: _b, ...rest }) => rest) : items;
  // life-v3가 기사 글을 고르려고 기억해 둔 글(engine/lifeV3News.ts)도 글이라 뺀다
  const story = (state: EventState) => opts.withoutText ? { ...state, v3News: undefined } : state;
  const end = chapterDeadline(world.calendar, entryDay).day;
  const hash = createHash('sha256').update(market.dataVersion);
  for (let n = Math.max(0, entryDay - 1); n <= end; n++) {
    const day = world.day(n);
    hash.update(JSON.stringify(news(day.news))).update(JSON.stringify(story(world.storyAt(n))));
    hash.update(JSON.stringify(Array.from(day.marketMood, sixDigits)));
    for (const id of Object.keys(day.stocks).sort()) {
      const { prices, ...rest } = day.stocks[id]!;
      hash.update(id).update(JSON.stringify(rest, rounded)).update(new Uint8Array(prices.buffer, prices.byteOffset, prices.byteLength));
    }
  }
  return hash.digest('hex').slice(0, 24);
}

/** v1·v2는 기사 글까지, v3는 글을 뺀 시세·기사 순서만 본다. v3 글은 고쳐도 진행 중인 판이 깨지지 않는다 */
export function runFingerprints(version: FingerprintVersion, index: number) {
  return FINGERPRINT_GENERATORS[version](fingerprintRunSeed(index)).map(market => chapterFingerprint(market, { withoutText: version === 'v3' }));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [version = 'v2', from = '0', to = '1'] = process.argv.slice(2);
  if (version === 'check') {
    const { default: saved } = await import('../engine/lifeMarketFingerprints.json', { with: { type: 'json' } });
    const wrong = Object.entries(saved as Record<string, unknown>).filter(([key]) => key.includes(':')).filter(([key, expected]) => {
      const [v, i] = key.split(':');
      return JSON.stringify(runFingerprints(v as FingerprintVersion, Number(i))) !== JSON.stringify(expected);
    }).map(([key]) => key);
    console.log(wrong.length ? `바뀐 판: ${wrong.join(', ')}` : '저장된 life-v1·life-v2·life-v3 지문이 모두 같다');
    process.exit(wrong.length ? 1 : 0);
  }
  const out: Record<string, string[]> = {};
  for (let i = Number(from); i < Number(to); i++) out[`${version}:${i}`] = runFingerprints(version as FingerprintVersion, i);
  console.log(JSON.stringify(out));
}
