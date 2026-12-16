import { lifeMarkets } from '../../../src/data/lifeMarkets.ts';
import { COWORKER_DINNER_ID } from '../../../src/data/lifeCards.ts';
import { COWORKER_DINNER_ATTENDED } from '../../../src/data/lifeStoryBundle.ts';
import { TIME } from '../../../src/data/time.ts';
import { openChapterMarket } from '../../../src/engine/chapterMarket.ts';
import { compareTime } from '../../../src/engine/clock.ts';
import type { ChapterMarket } from '../../../src/engine/chapterProgress.ts';
import { CURRENT_LIFE_MARKET_GENERATOR, LIFE_RULESET, type LifeInput } from '../../../src/engine/lifeVerification.ts';
import { sync } from '../../../src/engine/player.ts';
import { requireMember, userOf } from '../auth.ts';
import { hex, randomBytes, newToken, tokenHash } from '../crypto.ts';
import { bearer, fail, HttpError, json, readJson, type Ctx, type RegisterRoute } from '../http.ts';
import { currentMarketManifest, decodeDay, isSeededMarketGenerator, marketPath, RecordedWorld, verifiedLifeMarkets,
  verifiedMarketManifests, type RecordedDay } from '../lifeMarket.ts';
import { applyLifeInput, checkClock, freshLife, validInput, verifiedLifeDeadline, type VerifiedLife } from '../verifiedLife.ts';

const enrollableMarketVersions = new Map(Array.from(verifiedMarketManifests, ([manifest, markets]) => [
  JSON.stringify(markets.map(market => market.dataVersion)), manifest,
] as const));
interface Row {
  state: string; ruleset: string; markets: string; seq: number; revision: number;
  pending: string | null; pending_at: number | null; final_net_worth: number | null;
}

interface CompletionRow {
  completed_at: number | null;
  final_net_worth: number | null;
  claimed_user_id: number | null;
  claimed_at: number | null;
  ranked_at: number | null;
}

interface RankingEntry {
  rank: number;
  nickname: string;
  finalNetWorth: number;
}

function enabled(c: Ctx) {
  if (c.env.VERIFY_LIVES !== '1' || !c.env.LIFE_MARKETS) fail(404, 'not-found');
  const origin = c.req.headers.get('Origin');
  if (origin && !(origin === 'https://' + c.env.RP_ID || (c.env.DEV_CLOCK === '1' &&
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)))) fail(403, 'bad-request');
}

const dayCache = new Map<string, RecordedDay>();
const worlds = new Map<string, RecordedWorld>();
// The account and market checkpoints always come from D1. Retain only a short
// window of deterministic quotes, so repeated orders can share the same bars.
let lastGenerated: { version: string; first: number; world: ReturnType<typeof openChapterMarket>['world'] } | undefined;
function generatedWorld(market: ChapterMarket, day: number) {
  if (!lastGenerated || lastGenerated.version !== market.dataVersion ||
      day < lastGenerated.first || day > lastGenerated.first + 2) {
    lastGenerated = { version: market.dataVersion, first: day, world: openChapterMarket(market).world };
  }
  return lastGenerated.world;
}
async function loadDays(c: Ctx, market: ChapterMarket, from: number, to: number) {
  let world = worlds.get(market.dataVersion);
  if (!world) {
    world = new RecordedWorld(market);
    worlds.set(market.dataVersion, world);
  }
  const records = await Promise.all(Array.from({ length: to - from + 1 }, async (_, i) => {
    const path = marketPath(market, from + i);
    const cached = dayCache.get(path);
    if (cached) return cached;
    const res = await c.env.LIFE_MARKETS!.fetch('https://private.invalid' + path);
    if (!res.ok || !res.body) throw new Error('Missing generated market ' + path);
    const bytes = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const record = decodeDay(bytes);
    dayCache.set(path, record);
    if (dayCache.size > 8) dayCache.delete(dayCache.keys().next().value!);
    return record;
  }));
  return { world, records };
}

const sameKeys = (value: Record<string, unknown>, names: string[]) =>
  Object.keys(value).length === names.length && names.every(k => Object.hasOwn(value, k));

function canonical(chapter: number, input: LifeInput) {
  const sorted = Object.fromEntries(Object.entries(input).sort(([a], [b]) => a.localeCompare(b)));
  if ('at' in input) sorted.at = { day: input.at.day, minute: input.at.minute };
  return JSON.stringify({ chapter, input: sorted });
}

async function runProof(c: Ctx, id: string | undefined) {
  const body = await readJson(c.req, 512);
  const { token } = body;
  if (!id || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) ||
    !sameKeys(body, ['token']) || typeof token !== 'string' || !/^[A-Za-z0-9_-]{20,100}$/.test(token))
    return fail(400, 'bad-request');
  return tokenHash(token);
}

function provedCompletion(c: Ctx, id: string | undefined, proof: string) {
  return c.db.prepare(`SELECT completed_at,final_net_worth,claimed_user_id,claimed_at,ranked_at
    FROM verified_lives WHERE id=? AND token_hash=?`).bind(id, proof);
}

function completed(row: CompletionRow) {
  return row.completed_at !== null && row.final_net_worth !== null;
}

async function linkCompletion(c: Ctx, id: string | undefined, rank: boolean) {
  enabled(c);
  const user = await requireMember(c);
  const proof = await runProof(c, id);
  const update = rank
    ? `UPDATE verified_lives SET claimed_user_id=?3, claimed_at=COALESCE(claimed_at,?4), ranked_at=?4
      WHERE ranked_at IS NULL AND (claimed_at IS NULL OR claimed_user_id=?3)`
    : `UPDATE verified_lives SET claimed_user_id=?3, claimed_at=?4 WHERE claimed_at IS NULL`;
  // The ranking trigger and the result read share the same D1 transaction as the ownership update.
  const [, result] = await c.db.batch<CompletionRow>([
    c.db.prepare(`${update} AND id=?1 AND token_hash=?2 AND completed_at IS NOT NULL AND final_net_worth IS NOT NULL`)
      .bind(id, proof, user.id, c.now),
    provedCompletion(c, id, proof),
  ]);
  const row = result?.results[0];
  if (!row) return fail(404, 'not-found');
  if (!completed(row)) return fail(409, 'not-completed');
  if (row.claimed_user_id !== user.id) return fail(409, 'conflict');
  return json({ runId: id, finalNetWorth: row.final_net_worth });
}

async function loadRankings(c: Ctx) {
  enabled(c);
  const user = await userOf(c);
  const userId = user?.login_id != null ? user.id : null;
  const [counts, leaders, own] = await c.db.batch<{ total: number } | RankingEntry>([
    c.db.prepare('SELECT COUNT(*) AS total FROM verified_life_rankings WHERE ruleset=? AND markets=?')
      .bind(LIFE_RULESET, currentMarketManifest),
    c.db.prepare(`SELECT RANK() OVER (ORDER BY top.final_net_worth DESC) AS rank,
        u.nickname, top.final_net_worth AS finalNetWorth
      FROM (
        SELECT user_id,final_net_worth,ranked_at,run_id FROM verified_life_rankings
        WHERE ruleset=? AND markets=?
        ORDER BY final_net_worth DESC, ranked_at, run_id LIMIT 50
      ) AS top
      JOIN users AS u ON u.id=top.user_id
      ORDER BY top.final_net_worth DESC, top.ranked_at, top.run_id`)
      .bind(LIFE_RULESET, currentMarketManifest),
    c.db.prepare(`SELECT 1 + (
        SELECT COUNT(*) FROM verified_life_rankings
        WHERE ruleset=?1 AND markets=?2 AND final_net_worth>mine.final_net_worth
      ) AS rank, u.nickname, mine.final_net_worth AS finalNetWorth
      FROM verified_life_rankings AS mine JOIN users AS u ON u.id=mine.user_id
      WHERE mine.ruleset=?1 AND mine.markets=?2 AND mine.user_id=?3`)
      .bind(LIFE_RULESET, currentMarketManifest, userId),
  ]);
  const count = counts?.results[0];
  return json({
    total: count && 'total' in count ? count.total : 0,
    entries: leaders?.results ?? [],
    me: own?.results[0] ?? null,
  });
}

export function registerVerifiedLives(on: RegisterRoute) {
  on('POST', '/api/life-runs', async c => {
    enabled(c);
    const body = await readJson(c.req, 512);
    if (body.ruleset !== LIFE_RULESET) return fail(400, 'bad-request');
    const marketGenerator = sameKeys(body, ['ruleset', 'marketGenerator']) && isSeededMarketGenerator(body.marketGenerator)
      ? body.marketGenerator : undefined;
    const runSeed = marketGenerator ? hex(randomBytes(16)) : undefined;
    const manifest = runSeed ? currentMarketManifest : sameKeys(body, ['ruleset', 'marketVersions'])
      ? enrollableMarketVersions.get(JSON.stringify(body.marketVersions)) : undefined;
    const markets = manifest && verifiedLifeMarkets(manifest, runSeed, marketGenerator);
    if (!markets) return fail(400, 'bad-request');
    const runId = crypto.randomUUID();
    const token = newToken();
    const state = freshLife(1, undefined, markets[0]!);
    state.runSeed = runSeed;
    // Seeded v1 runs were issued without a generator field. Keep their format.
    if (marketGenerator === CURRENT_LIFE_MARKET_GENERATOR) state.marketGenerator = marketGenerator;
    await c.db.prepare('INSERT INTO verified_lives(id,token_hash,ruleset,markets,state,created_at) VALUES(?,?,?,?,?,?)')
      .bind(runId, await tokenHash(token), LIFE_RULESET, manifest, JSON.stringify(state), c.now).run();
    return json({ runId, token, ruleset: LIFE_RULESET, runSeed, marketGenerator: state.marketGenerator }, 201);
  });

  on('POST', '/api/life-runs/:run/inputs', async (c, [id]) => {
    enabled(c);
    const token = bearer(c.req);
    if (!token || !id || id.length !== 36) return fail(404, 'not-found');
    const body = await readJson(c.req, 2048);
    const { seq, chapter, input } = body;
    if (!sameKeys(body, ['seq', 'chapter', 'input']) || typeof seq !== 'number' || !Number.isSafeInteger(seq) || seq < 1 ||
      typeof chapter !== 'number' || !Number.isInteger(chapter) || chapter < 1 || chapter > lifeMarkets.length || !validInput(input))
      return fail(400, 'bad-request');
    const row = await c.db.prepare('SELECT state,ruleset,markets,seq,revision,pending,pending_at,final_net_worth FROM verified_lives WHERE id=? AND token_hash=?')
      .bind(id, await tokenHash(token)).first<Row>();
    if (!row) return fail(404, 'not-found');
    const encoded = canonical(chapter, input);
    if (seq <= row.seq) {
      const prior = await c.db.prepare('SELECT input FROM verified_life_inputs WHERE run_id=? AND seq=?').bind(id, seq).first<string>('input');
      if (prior !== encoded) return fail(409, 'conflict');
      return json({ seq, finalNetWorth: row.final_net_worth });
    }
    let run: VerifiedLife = JSON.parse(row.state);
    const markets = verifiedLifeMarkets(row.markets, run.runSeed, run.marketGenerator);
    const market = markets?.[chapter - 1];
    if (seq !== row.seq + 1 || row.final_net_worth !== null || row.ruleset !== LIFE_RULESET ||
      !markets || !market || (row.pending !== null && row.pending !== encoded)) return fail(409, 'conflict');
    if (run.chapter !== chapter) return fail(409, 'conflict');
    if (chapter > 1 && !run.dinnerEvidenceChecked) {
      if (!run.stories.includes(COWORKER_DINNER_ATTENDED)) {
        // The accepted first dinner input remains available in old runs even
        // when the player never opened the next message about the meal.
        const attendance = await c.db.prepare(`SELECT 1 AS attended FROM verified_life_inputs
          WHERE run_id=? AND json_extract(input,'$.chapter')=1 AND json_extract(input,'$.input.kind')='card'
            AND json_extract(input,'$.input.key')=? AND json_extract(input,'$.input.pick')=0 LIMIT 1`)
          .bind(id, `${markets[0]!.entryDate}:${COWORKER_DINNER_ID}`).first<number>('attended');
        if (attendance === 1) run.stories.push(COWORKER_DINNER_ATTENDED);
      }
      run.dinnerEvidenceChecked = true;
    }
    const received = row.pending_at ?? c.now;
    // The two requests can have different transit times. The existing outbox retries
    // temporary responses. Never credit the shift before server-observed time permits it.
    if (input.kind === 'finishSideJob' && run.activeSideJob &&
      compareTime(run.activeSideJob.at, input.at) === 0 && received < run.activeSideJob.started + input.elapsedMs) {
      return json({ retry: true }, 429);
    }
    checkClock(run, input, received);
    const at = 'at' in input ? input.at : run.clock;
    // Long real absences settle one day per request. Lock this exact input/time
    // throughout the retry loop; a competing action cannot replace the catch-up.
    const from = run.account.at;
    const partial = input.kind !== 'clockUpgrade' && at.day > from.day;
    const last = partial ? from.day + 1 : at.day;
    // Natural catch-up stops at next day's 07:00. Its holdings use today's
    // closing quote. No tomorrow minute bars are consulted by sleep/skip.
    const preOpenTrade = !partial && (input.kind === 'buy' || input.kind === 'sell') && at.minute < TIME.preOpen + 1;
    // Newly issued accounts have no credit. Before 08:01 only a direct order reads yesterday’s quote.
    const crossesMidnight = !partial && (input.kind === 'card' || input.kind === 'fork') && at.minute >= TIME.afterClose;
    const endDay = verifiedLifeDeadline(run).day;
    const preOpenStop = !partial && input.kind === 'dailyStop' && at.minute < TIME.preOpen + 1;
    const firstFile = Math.max(0, from.day - Number(preOpenTrade || preOpenStop));
    const lastFile = input.kind === 'start' || input.kind === 'clockUpgrade' ? firstFile - 1 : Math.min(endDay, from.day + Number(crossesMidnight));
    const generated = run.runSeed ? generatedWorld(market, from.day) : undefined;
    if (generated) {
      generated.addCheckpoints(run.marketCheckpoints ?? []);
      const cursor = run.marketCheckpoints?.at(-1)?.day ?? 0;
      // Warm the entry history one trading day per retry. Persist server state only
      // and pin the original input timestamp while other requests race or disconnect.
      if (cursor < from.day && lastFile >= firstFile) {
        run.marketCheckpoints = [generated.checkpoint(cursor), generated.checkpoint(cursor + 1)];
        await c.db.prepare('UPDATE verified_lives SET state=?,pending=?,pending_at=?,revision=revision+1 WHERE id=? AND revision=?')
          .bind(JSON.stringify(run), encoded, received, id, row.revision).run();
        return json({ retry: true }, 202);
      }
    }
    const loaded = generated ? undefined : await loadDays(c, market, firstFile, lastFile);
    // No awaits while using the shared view of a recorded market.
    const world = generated ?? loaded!.world.use(loaded!.records);
    try {
      if (partial) sync(run.account, world, { day: last, minute: TIME.wakeMinute });
      else run = applyLifeInput(run, input, world, received, markets);
    } catch (error) {
      if (error instanceof HttpError && row.pending !== null) {
        await c.db.prepare('UPDATE verified_lives SET pending=NULL,pending_at=NULL,revision=revision+1 WHERE id=? AND revision=?')
          .bind(id, row.revision).run();
      }
      throw error;
    }
    if (generated && run.chapter === chapter && lastFile >= firstFile &&
        run.marketCheckpoints?.at(-1)?.day !== run.account.at.day) {
      const day = run.account.at.day;
      const days = day === 0 ? [0] : [day - 1, day];
      run.marketCheckpoints = days.map(d => generated.checkpoint(d));
    }
    const complete = run.phase === 'complete';
    const commit = await c.db.prepare(`UPDATE verified_lives SET state=?,seq=?,revision=revision+1,
      pending=?,pending_at=?,last_input=?,completed_at=?,final_net_worth=? WHERE id=? AND revision=?`)
      .bind(JSON.stringify(run), partial ? row.seq : seq, partial ? encoded : null, partial ? received : null,
        partial ? null : encoded, complete ? c.now : null, complete ? run.account.cash : null, id, row.revision).run();
    // Retry after concurrent commit. The next read identifies a matching duplicate or conflict.
    if (!commit.meta.changes || partial) return json({ retry: true }, 202);
    return json({ seq, finalNetWorth: complete ? run.account.cash : null });
  });

  on('POST', '/api/life-runs/:run/claim', (c, [id]) => linkCompletion(c, id, false));
  on('POST', '/api/life-runs/:run/rank', (c, [id]) => linkCompletion(c, id, true));
  on('POST', '/api/life-runs/:run/rank-status', async (c, [id]) => {
    enabled(c);
    const proof = await runProof(c, id);
    const row = await provedCompletion(c, id, proof).first<CompletionRow>();
    if (!row) return fail(404, 'not-found');
    return json({ completed: completed(row), claimed: row.claimed_at !== null, ranked: row.ranked_at !== null });
  });
  on('GET', '/api/life-rankings', loadRankings);
}
