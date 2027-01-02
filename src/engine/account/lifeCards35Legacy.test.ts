// 35세 생활 카드 20장(#356)의 표식 검사. 표식 없는 판은 추첨이 한 장도 바뀌지 않고, 표식 판에서만 새 카드가 뜬다.
import { describe, expect, it } from 'vitest';
import { seededLifeMarketsV3 } from '../../data/lifeMarkets.ts';
import { FROM_35_NEW } from '../../data/lifeCardsV3.ts';
import { cardRunDigest, runLifeCards, type CardRunAge, type CardRunOptions } from '../../tools/lifeCardRun.ts';
import { V3_CARD_RUNS_BEFORE_35 as fixture } from './lifeCards35Legacy.fixture.ts';

const PLAIN = '0123456789abcdef0123456789abcdef';
const FORKS = 'fedcba9876543210fedcba9876543210';
const FORK_OPTIONS: CardRunOptions = { forkYes: 0.5, dating: () => true };
const NEW_IDS = new Set(FROM_35_NEW.map(c => c.id));

// 한 인생을 돌리는 데 오래 걸려 한 번만 계산한다. 함께 쓰는 결과이므로 검사에서 고치지 않는다
const runs = new Map<string, CardRunAge[]>();
function run(seed: string, options: CardRunOptions): CardRunAge[] {
  const key = `${seed}|${options.lifeCards35 ?? true}|${options.forkYes ?? '-'}`;
  let r = runs.get(key);
  if (!r) runs.set(key, r = runLifeCards(seededLifeMarketsV3(seed), seed, options));
  return r;
}

/** 35세에 뜬 카드 가운데 29세에 이미 본 카드의 비율 */
function repeatAt35(r: CardRunAge[]): number {
  const young = new Set(r[0]!.cards.map(c => c.card));
  const shown = r[1]!.cards;
  return shown.filter(c => young.has(c.card)).length / shown.length;
}

describe('35세 생활 카드 표식', () => {
  it('표식 없는 판의 다섯 나이가 연결 전과 같다', () => {
    expect(cardRunDigest(run(PLAIN, { lifeCards35: false }))).toEqual(fixture.plain);
  }, 120_000);

  it('표식 없는 판은 갈림길·연애가 있어도 연결 전과 같다', () => {
    expect(cardRunDigest(run(FORKS, { ...FORK_OPTIONS, lifeCards35: false }))).toEqual(fixture.forks);
  }, 120_000);

  it('새 카드는 표식 판에서만, 35세부터 뜬다', () => {
    for (const [seed, options] of [[PLAIN, {}], [FORKS, FORK_OPTIONS]] as const) {
      const off = run(seed, { ...options, lifeCards35: false });
      for (const r of off) expect(r.cards.filter(c => NEW_IDS.has(c.card)).map(c => c.card), `${seed} 표식 없음 ${r.age}세`).toEqual([]);
      const on = run(seed, options);
      expect(on[0]!.account.lifeCards35).toBe(true);
      expect(on.every(r => r.account.lifeCards35 === true), '나이를 넘겨도 표식이 남는다').toBe(true);
      expect(on[0]!.cards.some(c => NEW_IDS.has(c.card)), `${seed} 29세`).toBe(false);
      expect(on[1]!.cards.filter(c => NEW_IDS.has(c.card)).length, `${seed} 35세 새 카드`).toBeGreaterThanOrEqual(4);
    }
  }, 240_000);

  it('표식 판의 35세는 29세에 본 카드가 덜 되풀이된다', () => {
    for (const [seed, options] of [[PLAIN, {}], [FORKS, FORK_OPTIONS]] as const) {
      const before = repeatAt35(run(seed, { ...options, lifeCards35: false }));
      const after = repeatAt35(run(seed, options));
      expect(after, `${seed} ${before.toFixed(2)} → ${after.toFixed(2)}`).toBeLessThan(before);
      expect(after, seed).toBeLessThanOrEqual(0.3);
    }
  }, 240_000);
});
