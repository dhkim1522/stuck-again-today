// 미리 계산해 두는 아침 상태(checkpoint)의 꼬리표. 시드와 세계를 정하는 자료(종목, 이벤트, 주가 수치, 성격, 휴장일, 시작일)가
// 하나라도 바뀌면 꼬리표가 달라져, 옛 자료로 만든 아침 상태를 쓰지 않는다(그러면 주가가 어긋난다).

import { CHARACTERS } from '../data/characters.ts';
import { EVENTS, EVENT_RATES, EVENT_STRENGTH } from '../data/events.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { MARKET } from '../data/market.ts';
import { SECTORS } from '../data/sectors.ts';
import { STOCKS } from '../data/stocks.ts';
import { TIME } from '../data/time.ts';
import { hashKey } from './rng.ts';

/** 미리 계산해 둔 아침 상태끼리의 간격 (거래일) */
export const CHECKPOINT_EVERY = 20;

export function dataFingerprint(seed: string): string {
  const all = JSON.stringify([seed, TIME.startDate, STOCKS, SECTORS, CHARACTERS, MARKET, EVENTS, EVENT_RATES, EVENT_STRENGTH, HOLIDAYS]);
  // 긴 글을 몇 토막으로 나눠 해시를 이어 붙인다 (충돌을 줄이려고)
  const parts: string[] = [];
  for (let i = 0; i < 4; i++) parts.push((hashKey('fp', i, all) >>> 0).toString(16).padStart(8, '0'));
  return `${all.length.toString(16)}-${parts.join('')}`;
}
