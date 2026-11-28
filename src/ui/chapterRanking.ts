import { getToken, NetError, TOKEN_KEY } from '../net/client.ts';
import { lifeRankSession, lifeRankStatus, lifeServerUrl, rankLifeRun } from '../net/lifeVerification.ts';
import { bindGuestLifeRank, closeLifeRank, flushLifeInputs, loadCompletedLives, loadLifeClaimProof, loadPendingLifeRanks,
  type LifeRankIntent } from './chapterStore.ts';

const RANK_CHANGE = 'life-rank-change';
const RETRY_MS = 5000;

function channel() {
  return typeof BroadcastChannel === 'function' ? new BroadcastChannel(RANK_CHANGE) : undefined;
}

function notifyRankChange() {
  window.dispatchEvent(new Event(RANK_CHANGE));
  const signal = channel();
  signal?.postMessage(null);
  signal?.close();
}

export function watchLifeRanks(refresh: () => void) {
  const signal = channel();
  const storage = (event: StorageEvent) => {
    if (event.key === TOKEN_KEY || event.key === null) refresh();
  };
  window.addEventListener('storage', storage);
  window.addEventListener('online', refresh);
  window.addEventListener(RANK_CHANGE, refresh);
  signal?.addEventListener('message', refresh);
  return () => {
    window.removeEventListener('storage', storage);
    window.removeEventListener('online', refresh);
    window.removeEventListener(RANK_CHANGE, refresh);
    signal?.close();
  };
}

const invalidProof = (error: unknown) => error instanceof NetError &&
  (error.code === 'not-found' || error.code === 'bad-request');

/** A guest may choose a verified local finish that has never been assigned to an account. */
export async function findGuestLifeRank(base: string, runId?: string) {
  const runs = runId ? [runId] : (await loadCompletedLives()).map(record => record.runId);
  let waiting = false;
  for (const run of runs) {
    const proof = await loadLifeClaimProof(run);
    if (!proof || proof.rankBound || proof.claimedBy !== undefined) continue;
    try {
      const status = await lifeRankStatus(base, run, proof.token);
      if (status.claimed || status.ranked) continue;
      if (status.completed) return { runId: run, waiting: false };
      waiting = true;
    } catch (error) {
      if (!invalidProof(error)) throw error;
    }
  }
  return { waiting };
}

export async function hasPendingLifeRank(token: string) {
  return (await loadPendingLifeRanks(await lifeRankSession(token))).length > 0;
}

export async function queueGuestLifeRank(runId: string, token: string) {
  const session = await lifeRankSession(token);
  if (getToken() !== token) return;
  if (await bindGuestLifeRank(runId, session)) notifyRankChange();
  flushLifeRanks();
}

let draining = false;
let scheduled = false;
let retryTimer: ReturnType<typeof setTimeout> | undefined;

async function publish(base: string, token: string, intent: LifeRankIntent) {
  const proof = await loadLifeClaimProof(intent.runId);
  try {
    if (proof && proof.claimedBy === undefined) {
      const status = await lifeRankStatus(base, intent.runId, proof.token);
      if (!status.completed) return false;
      if (!status.claimed && !status.ranked) {
        // Awaited work may give a different tab time to replace the current session.
        if (token !== getToken()) return false;
        const result = await rankLifeRun(intent.runId, proof.token, { base, token });
        if (result?.runId !== intent.runId || !Number.isSafeInteger(result.finalNetWorth)) throw new Error('Invalid rank response');
      }
    }
  } catch (error) {
    if (error instanceof NetError) {
      if ((error.code === 'need-login' || error.code === 'need-signup') && intent.source === 'finish') {
        await closeLifeRank(intent, true);
        notifyRankChange();
        return true;
      }
      if (error.code === 'conflict' || invalidProof(error)) {
        await closeLifeRank(intent);
        notifyRankChange();
        return true;
      }
    }
    return false;
  }
  await closeLifeRank(intent);
  notifyRankChange();
  return true;
}

async function drainRanks(base: string) {
  const token = getToken();
  if (!token) return false;
  const intents = await loadPendingLifeRanks(await lifeRankSession(token));
  if (intents.length) flushLifeInputs();
  let retry = false;
  for (const intent of intents) {
    if (token !== getToken()) return false;
    if (!await publish(base, token, intent)) retry = true;
  }
  return retry && token === getToken();
}

/** Resumes only intents recorded by local settlement or a completed guest sign-in. */
export function flushLifeRanks() {
  const base = lifeServerUrl();
  if (!base) return;
  if (draining) { scheduled = true; return; }
  clearTimeout(retryTimer);
  draining = true;
  const drain = () => drainRanks(base);
  // Serialize publication across tabs where Web Locks are available. Server writes are idempotent.
  const work = navigator.locks ? navigator.locks.request(RANK_CHANGE, drain) : drain();
  void work.catch(() => true).then(retry => {
    draining = false;
    if (scheduled) {
      scheduled = false;
      flushLifeRanks();
    } else if (retry) retryTimer = setTimeout(flushLifeRanks, RETRY_MS);
  });
}
