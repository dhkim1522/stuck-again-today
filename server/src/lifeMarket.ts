import {
  lifeMarkets, previousAiLifeMarkets, previousBalancedLifeMarkets, previousFundingLifeMarkets,
  previousHeatwaveLifeMarkets, previousPacedLifeMarkets, previousSeriesLifeMarkets, recoveryLifeMarkets,
} from '../../src/data/lifeMarkets.ts';
import { chapterMarketCalendar } from '../../src/engine/chapterMarket.ts';
import type { ChapterMarket } from '../../src/engine/chapterProgress.ts';
import type { EventState, NewsItem } from '../../src/engine/events.ts';
import { MINUTES_PER_DAY } from '../../src/engine/market.ts';
import { World, type WorldDay } from '../../src/engine/world.ts';

export const currentMarketManifest = JSON.stringify(lifeMarkets);
export const recoveryMarketManifest = JSON.stringify(recoveryLifeMarkets);
export const verifiedMarketManifests: ReadonlyMap<string, readonly ChapterMarket[]> = new Map([
  [currentMarketManifest, lifeMarkets],
  [JSON.stringify(previousHeatwaveLifeMarkets), previousHeatwaveLifeMarkets],
  [JSON.stringify(previousFundingLifeMarkets), previousFundingLifeMarkets],
  [JSON.stringify(previousPacedLifeMarkets), previousPacedLifeMarkets],
  [JSON.stringify(previousSeriesLifeMarkets), previousSeriesLifeMarkets],
  [JSON.stringify(previousAiLifeMarkets), previousAiLifeMarkets],
  [JSON.stringify(previousBalancedLifeMarkets), previousBalancedLifeMarkets],
]);

/** 새 경제 입력을 검증에 연결하기 전에 동일한 분봉 자료를 생성할 수 있다. */
export const marketSequencesForRecording = [...verifiedMarketManifests.values(), recoveryLifeMarkets];

export function marketPath(market: ChapterMarket, day: number) {
  return '/' + market.dataVersion + '/' + day + '.bin';
}

export type RecordedDay = { day: WorldDay<NewsItem>; story: EventState };

/** JSON header padded to eight bytes, then exact Float64 columns in header order. */
export function decodeDay(bytes: ArrayBuffer): RecordedDay {
  const headerSize = new DataView(bytes).getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, headerSize))) as RecordedDay;
  let offset = Math.ceil((headerSize + 4) / 8) * 8;
  const column = () => {
    const values = new Float64Array(bytes, offset, MINUTES_PER_DAY);
    offset += values.byteLength;
    return values;
  };
  header.day.marketMood = column();
  for (const stock of Object.values(header.day.stocks)) stock.prices = column();
  return header;
}

export class RecordedWorld extends World<EventState, NewsItem> {
  private readonly records = new Map<number, RecordedDay>();

  constructor(market: ChapterMarket) {
    super({ seed: market.seed, calendar: chapterMarketCalendar(market) });
  }

  use(records: RecordedDay[]) {
    this.records.clear();
    for (const r of records) this.records.set(r.day.day, r);
    return this;
  }

  override day(day: number) { return this.records.get(day)!.day; }
  override storyAt(day: number) { return this.records.get(day)!.story; }
}
