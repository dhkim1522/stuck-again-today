// 미리 계산해 두는 아침 상태(checkpoint)의 꼬리표. 시드와 세계를 정하는 자료(종목, 이벤트, 주가 수치, 성격, 휴장일, 시작일)가
// 하나라도 바뀌면 꼬리표가 달라져, 옛 자료로 만든 아침 상태를 쓰지 않는다(그러면 주가가 어긋난다).

import { CHAPTER_VOLATILITY } from '../data/chapterVolatility.ts';
import { CHARACTERS } from '../data/characters.ts';
import { EVENTS, EVENT_RATES, EVENT_STRENGTH, PUMP_EVENT } from '../data/events.ts';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import { FIRST_LIFE_MARKET_EVENTS } from '../data/firstLifeMarketEvents.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import type { LifeMarketSeriesEvents } from '../data/lifeMarketSeriesEvents.ts';
import { MARKET } from '../data/market.ts';
import { PEOPLE } from '../data/people.ts';
import { SECTORS } from '../data/sectors.ts';
import { STOCKS } from '../data/stocks.ts';
import { TIME } from '../data/time.ts';
import { hashKey } from './rng.ts';

/** 미리 계산해 둔 아침 상태끼리의 간격 (거래일) */
export const CHECKPOINT_EVERY = 20;

function fingerprint(seed: string, startDate: string, holidays: typeof HOLIDAYS, extra: unknown[]): string {
  const all = JSON.stringify([seed, startDate, STOCKS, SECTORS, CHARACTERS, MARKET, EVENTS, EVENT_RATES, EVENT_STRENGTH, holidays, ...extra]);
  // 긴 글을 몇 토막으로 나눠 해시를 이어 붙인다 (충돌을 줄이려고)
  const parts: string[] = [];
  for (let i = 0; i < 4; i++) parts.push((hashKey('fp', i, all) >>> 0).toString(16).padStart(8, '0'));
  return `${all.length.toString(16)}-${parts.join('')}`;
}

export function dataFingerprint(seed: string): string {
  return fingerprint(seed, TIME.startDate, HOLIDAYS, []);
}

/** 장 안의 날짜가 달라도 같은 시장은 같은 버전. 시세·뉴스 생성 알고리즘이 바뀌면 규격 번호를 올린다. */
export function chapterMarketVersion(seed: string, startDate: string, holidays: typeof HOLIDAYS, balanced = false, extra: readonly unknown[] = []): string {
  return fingerprint(seed, startDate, holidays, [
    'chapter-world-v1', PUMP_EVENT, PEOPLE, TIME.wakeMinute, TIME.preOpen, TIME.regularOpen, TIME.regularClose, TIME.afterClose,
    ...(balanced ? ['volatility-v1', CHAPTER_VOLATILITY] : []),
    ...extra,
  ]);
}

/** 공개한 AI 투자 시장이 사용하던 체크포인트 꼬리표. */
export function firstLifeMarketVersion(holidays: typeof HOLIDAYS): string {
  return chapterMarketVersion(FIRST_CHAPTER.seed, FIRST_CHAPTER.startDate, holidays, true, [
    'scheduled-events-v1', FIRST_LIFE_MARKET_EVENTS,
  ]);
}

/** 시리즈 규격은 각 장의 전체 예약 사건과 그 장의 실제 달력을 담는다. */
export function lifeMarketSeriesVersion(
  seed: string, startDate: string, holidays: typeof HOLIDAYS,
  { closures, templates, schedule, nextChapterVersion, stockMoodHalfLife }: LifeMarketSeriesEvents,
): string {
  return chapterMarketVersion(seed, startDate, [...holidays, ...closures], true, [
    'scheduled-events-v2', { templates, schedule },
    ...(nextChapterVersion === undefined ? [] : [{ nextChapterVersion }]),
    ...(stockMoodHalfLife === undefined ? [] : ['stock-mood-v2', { stockMoodHalfLife }]),
  ]);
}
