/** Smoke test against an explicit API URL, using an anonymous unfinished life. */
import assert from 'node:assert/strict';
import { seededLifeMarkets, seededLifeMarketsV2, seededLifeMarketsV3 } from '../../src/data/lifeMarkets.ts';
import { TIME } from '../../src/data/time.ts';
import { chapterMarketCalendar } from '../../src/engine/chapterMarket.ts';
import { CURRENT_LIFE_MARKET_GENERATOR, LIFE_RULESET, type LifeInput } from '../../src/engine/lifeVerification.ts';

const base = new URL(process.argv[2]!);
const generators: Record<string, typeof seededLifeMarkets> = { 'seeded-v1': seededLifeMarkets, 'seeded-v2': seededLifeMarketsV2, 'seeded-v3': seededLifeMarketsV3 };
const marketGenerator = process.argv[3] ?? CURRENT_LIFE_MARKET_GENERATOR;
assert(Object.hasOwn(generators, marketGenerator));
async function post(path: string, body: unknown, token?: string) {
  const response = await fetch(new URL(path, base), { method: 'POST', redirect: 'error',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) });
  return { status: response.status, body: await response.json() };
}
const enrolled = await post('/api/life-runs', { ruleset: LIFE_RULESET, marketGenerator });
assert.equal(enrolled.status, 201);
const { runId, runSeed, token } = enrolled.body;
assert.match(runSeed, /^[0-9a-f]{32}$/);
// seeded-v1 runs were issued without a generator field.
assert.equal(enrolled.body.marketGenerator, marketGenerator === 'seeded-v1' ? undefined : marketGenerator);
const [market] = generators[marketGenerator]!(runSeed);
const day = chapterMarketCalendar(market!).indexOf(market!.entryDate);
async function submit(seq: number, input: LifeInput, expected: number) {
  const path = '/api/life-runs/' + encodeURIComponent(runId) + '/inputs';
  for (let retry = 0; retry <= day + 1; retry++) {
    const result = await post(path, { seq, chapter: 1, input }, token);
    if (result.status === 202) continue;
    assert.equal(result.status, expected, JSON.stringify(result.body));
    if (expected === 200) assert.deepEqual(result.body, { seq, finalNetWorth: null });
    return;
  }
  assert.fail('First-day market warm-up did not finish');
}
await submit(1, { kind: 'start', speed: 1, msPerMinute: TIME.chapterMsPerGameMinuteAt1x }, 200);
await submit(2, { kind: 'buy', at: { day, minute: TIME.afterClose }, stock: 'mirae-chips', qty: 1 }, 422);
await submit(2, { kind: 'work', at: { day, minute: TIME.wakeMinute } }, 200);
const order = { kind: 'buy', at: { day, minute: TIME.preOpen }, stock: 'mirae-chips', qty: 1 } as const;
await submit(3, order, 200);
await submit(3, order, 200);
const status = await post('/api/life-runs/' + encodeURIComponent(runId) + '/rank-status', { token });
assert.equal(status.status, 200);
assert.deepEqual(status.body, { completed: false, claimed: false, ranked: false });
console.log(marketGenerator + ' first-day clock, order, retry and unranked status verified.');
