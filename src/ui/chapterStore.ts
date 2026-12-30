import { compareTime, type GameTime } from '../engine/clock.ts';
import { THREE_DAYS_OUTFIT_CARD } from '../engine/threeDays.ts';
import { completedLife, LIFE_AGES, type CompletedLife } from '../engine/chapterLife.ts';
import { isChapterProgress, restoreChapterProgress, sameChapterCursor, type ChapterCursor, type ChapterProgress } from '../engine/chapterProgress.ts';
import { chapterTestMode } from '../edition.ts';

import type { LifeInput } from '../engine/lifeVerification.ts';
import { lifeRankSession, lifeServerUrl } from '../net/lifeVerification.ts';

const DATABASE = chapterTestMode ? 'stuck-again-today-chapters-test' : 'stuck-again-today-chapters';
const STORE = 'progress';
const SLOT = 'current';

export type StoreFailure = { ok: false; reason: 'unavailable' | 'storageFailure' | 'unsupportedVersion' | 'corrupt' | 'conflict' | 'invalidProgress' };
type StoreResult = { ok: true; progress: ChapterProgress | null } | StoreFailure;
type Write = { expected: ChapterCursor | null; next: ChapterProgress; restart?: boolean; input?: LifeInput; rankSession?: string };

export type LifeRankIntent = { runId: string; session: string; source: 'finish' | 'guest'; closed?: true };
const rankIntentKey = (runId: string) => ['rank-intent', runId];

function completedProof(progress: ChapterProgress | null): string | undefined {
  const token = progress?.verification?.token;
  if (progress?.phase === 'choice' && progress.chapter === LIFE_AGES.length && progress.facts &&
      typeof token === 'string' && token) return token;
}

function keepCompletedProof(store: IDBObjectStore, progress: ChapterProgress, rankSession?: string) {
  const proof = completedProof(progress);
  if (!proof) return;
  const rejected = store.get(['unverified', progress.runId]);
  rejected.onsuccess = () => {
    if (rejected.result) return;
    store.put(proof, ['claim-proof', progress.runId]);
    if (rankSession) {
      const intent: LifeRankIntent = { runId: progress.runId, session: rankSession, source: 'finish' };
      store.add(intent, rankIntentKey(progress.runId));
    }
  };
}

/**
 * 사흘의 옷 길: 판 옷 하나가 옷장에서 빠지거나(판매) 끝에 하나 돌아온다(되사기).
 * 같은 시각의 옷 줄이 금액 방향까지 맞아야 한다. 나머지 옷의 순서는 그대로다
 */
function outfitTrade(before: readonly string[], after: readonly string[], next: ChapterProgress, at: GameTime) {
  const sold = after.length === before.length - 1;
  const item = sold ? before.find(id => !after.includes(id)) : after.at(-1);
  if (!item || (sold ? before.filter(id => id !== item) : [...before, item]).some((id, index) => after[index] !== id) ||
    (!sold && after.length !== before.length + 1)) return false;
  return next.account.ledger.some(entry => entry.kind === 'card' && entry.card === THREE_DAYS_OUTFIT_CARD &&
    entry.wardrobeItem === item && compareTime(entry, at) === 0 && (sold ? entry.amount > 0 : entry.amount < 0));
}

function allowedWrite(current: ChapterProgress | null, { expected, next, restart, input }: Write): boolean {
  const owned = next.ownedWardrobe ?? [];
  const startsRun = owned.length === 0 && input?.kind !== 'wardrobePurchase' && next.revision === 0 && next.chapter === 1 &&
    (next.phase === 'prologue' || next.phase === 'playing');
  if (!current || !expected) {
    return current === null && expected === null && startsRun;
  }
  if (restart) return next.runId !== current.runId && startsRun;
  if (next.runId !== current.runId || next.revision !== current.revision + 1) return false;
  const previouslyOwned = current.ownedWardrobe ?? [];
  if (input?.kind === 'bundle' && owned.length !== previouslyOwned.length) {
    return current.phase === 'playing' && next.phase === 'playing' && next.chapter === current.chapter &&
      outfitTrade(previouslyOwned, owned, next, input.at);
  }
  if (!previouslyOwned.every((id, index) => owned[index] === id)) return false;
  if (input?.kind === 'wardrobePurchase') {
    const age = current.facts === undefined && next.facts !== undefined
      ? LIFE_AGES[current.chapter - 1] : current.age;
    return current.phase === 'playing' && next.phase === 'playing' && next.chapter === current.chapter && next.age === age &&
      compareTime(input.at, current.account.at) >= 0 && compareTime(input.at, next.account.at) <= 0 &&
      owned.length === previouslyOwned.length + 1 && owned.at(-1) === input.item &&
      next.account.ledger.some(entry => entry.kind === 'wardrobePurchase' &&
        entry.wardrobeItem === input.item && compareTime(entry, input.at) === 0);
  }
  if (owned.length !== previouslyOwned.length) return false;
  if (current.phase === 'prologue') return next.phase === 'appearance';
  if (current.phase === 'appearance') return next.chapter === 1 && next.phase === 'playing' &&
    (next.wardrobe !== undefined || next.appearance !== undefined);
  if (current.phase === 'choice') return next.chapter === current.chapter + 1 && next.phase === 'arrival';
  return next.chapter === current.chapter && (next.phase === 'playing' || (current.phase === 'playing' && next.phase === 'choice'));
}

function readSlot(db: IDBDatabase, write?: Write): Promise<StoreResult> {
  if (!db.objectStoreNames.contains(STORE)) return Promise.resolve({ ok: false, reason: 'corrupt' });
  return new Promise(resolve => {
    const tx = db.transaction(STORE, write ? 'readwrite' : 'readonly');
    const store = tx.objectStore(STORE);
    // 커서로 슬롯이 비었는지와 값이 손상됐는지(예: undefined)를 구별한다.
    const get = store.openCursor(SLOT);
    let result: StoreResult = { ok: false, reason: 'storageFailure' };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => resolve({ ok: false, reason: 'storageFailure' });
    get.onsuccess = () => {
      const cursor = get.result;
      let current: ChapterProgress | null = null;
      if (cursor) {
        const value: unknown = cursor.value;
        if (value && typeof value === 'object' && 'version' in value && Number.isSafeInteger(value.version) && value.version !== 1) {
          result = { ok: false, reason: 'unsupportedVersion' };
          return;
        }
        const progress = restoreChapterProgress(value);
        if (!progress) {
          result = { ok: false, reason: 'corrupt' };
          return;
        }
        current = progress;
      }
      if (!write) {
        result = { ok: true, progress: current };
        return;
      }
      const matches = current && write.expected ? sameChapterCursor(current, write.expected) : current === write.expected;
      if (!matches) {
        result = { ok: false, reason: 'conflict' };
        return;
      }
      if (!allowedWrite(current, write)) {
        result = { ok: false, reason: 'invalidProgress' };
        return;
      }
      try {
        const play = (write.next as ChapterProgress & { play?: { name: string } }).play;
        const record = play && completedLife(write.next, play.name);
        if (record) {
          store.put(record, ['completed', record.runId]);
          keepCompletedProof(store, write.next, write.rankSession);
        }
        // 이전 버전에서 끝낸 판은 현재 기록이 바뀌기 전에 확인 자료를 보존한다.
        if (write.restart && current) keepCompletedProof(store, current);
        if (write.input && current?.verification && write.next.verification) {
          const seq = current.verification.seq + 1;
          write.next.verification.seq = seq;
          const entry = { runId: current.runId, seq, chapter: current.chapter, input: write.input, token: current.verification.token };
          // 서버를 끈 판에서는 보낼 곳이 없는 입력을 쌓지 않는다.
          const disabled = lifeServerUrl() ? store.get(['unverified', current.runId]) : undefined;
          if (disabled) disabled.onsuccess = () => {
            if (!disabled.result) store.put(entry, ['input', current.runId, seq]);
          };
        }
        store.put(write.next, SLOT);
        result = { ok: true, progress: write.next };
      } catch {
        tx.abort();
      }
    };
  });
}

async function withStore<T>(read: (db: IDBDatabase) => Promise<T>): Promise<T | StoreFailure> {
  let open: IDBOpenDBRequest;
  try {
    if (!globalThis.indexedDB) return { ok: false, reason: 'unavailable' };
    open = globalThis.indexedDB.open(DATABASE, 1);
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
  return new Promise(resolve => {
    let blocked = false;
    open.onblocked = () => {
      blocked = true;
      resolve({ ok: false, reason: 'storageFailure' });
    };
    open.onupgradeneeded = () => {
      if (blocked) open.transaction!.abort();
      else open.result.createObjectStore(STORE);
    };
    open.onerror = () => resolve({ ok: false, reason: open.error?.name === 'VersionError' ? 'unsupportedVersion' : 'storageFailure' });
    open.onsuccess = async () => {
      const db = open.result;
      try {
        if (!blocked) resolve(await read(db));
      } catch {
        resolve({ ok: false, reason: 'storageFailure' });
      } finally {
        db.close();
      }
    };
  });
}

export function loadChapter(): Promise<StoreResult> {
  return withStore(db => readSlot(db));
}

/** 첫 생성에는 null, 그 뒤에는 화면이 마지막으로 읽은 커서를 넘긴다. 충돌하면 loadChapter로 다시 읽는다. */
export async function saveChapter(expected: ChapterCursor | null, next: ChapterProgress, restart = false, input?: LifeInput,
  finishToken?: string): Promise<StoreResult> {
  try {
    const write = structuredClone({ expected, next, restart, input });
    if (!isChapterProgress(write.next)) return { ok: false, reason: 'invalidProgress' };
    const rankSession = finishToken && completedProof(write.next)
      ? await lifeRankSession(finishToken).catch(() => undefined) : undefined;
    const result = await withStore(db => readSlot(db, { ...write, rankSession }));
    if (result.ok && result.progress?.verification && next.verification) {
      next.verification.seq = result.progress.verification.seq;
      if (input) flushLifeInputs();
    }
    return result;
  } catch {
    return { ok: false, reason: 'invalidProgress' };
  }
}

export async function loadCompletedLives(): Promise<CompletedLife[]> {
  const result = await withStore(db => new Promise<CompletedLife[]>((resolve, reject) => {
    const tx = db.transaction(STORE);
    const request = tx.objectStore(STORE).getAll(IDBKeyRange.bound(['completed'], ['completed', []]));
    tx.oncomplete = () => resolve(request.result as CompletedLife[]);
    tx.onabort = () => reject(tx.error);
  }));
  if (!Array.isArray(result)) throw new Error(result.reason);
  return result.sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
}

export type LifeClaimProof = { token: string; claimedBy?: number; rankBound?: true };

/** 완주 화면에 쓰는 기록과 확인 자료를 별도 키에 보관한다. */
export async function loadLifeClaimProof(runId: string): Promise<LifeClaimProof | undefined> {
  const result = await withStore(db => new Promise<LifeClaimProof | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const completed = store.get(['completed', runId]);
    const rejected = store.get(['unverified', runId]);
    const claimed = store.get(['claimed', runId]);
    const rankIntent = store.get(rankIntentKey(runId));
    const proof = store.get(['claim-proof', runId]);
    let token: string | undefined;
    const backfill = (value: unknown) => {
      if (typeof value === 'string' && value) {
        token = value;
        store.put(value, ['claim-proof', runId]);
      }
    };
    proof.onsuccess = () => {
      if (!completed.result || rejected.result) return;
      if (typeof proof.result === 'string' && proof.result) {
        token = proof.result;
        return;
      }
      const current = store.get(SLOT);
      current.onsuccess = () => {
        const progress = restoreChapterProgress(current.result);
        if (progress?.runId === runId) backfill(completedProof(progress));
        if (token) return;
        // 이전 판이 이미 교체됐어도 아직 보내지 못한 입력에 확인 자료가 남아 있을 수 있다.
        const queued = store.openCursor(IDBKeyRange.bound(['input', runId], ['input', runId, []]));
        queued.onsuccess = () => backfill(queued.result?.value?.token);
      };
    };
    tx.oncomplete = () => resolve(token ? { token, claimedBy: claimed.result, ...(rankIntent.result && { rankBound: true }) } : undefined);
    tx.onabort = () => reject(tx.error);
  }));
  if (result && 'reason' in result) throw new Error(result.reason);
  return result;
}

/** 서버에서 성공을 확인한 계정만 이후 다시 열 때 보관 상태를 복원한다. */
export async function rememberLifeClaim(runId: string, accountId: number): Promise<void> {
  await withStore(db => new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(accountId, ['claimed', runId]);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  }));
}

/** Only the first explicit guest sign-in can bind a locally owned, unpublished run. */
export async function bindGuestLifeRank(runId: string, session: string): Promise<boolean> {
  const result = await withStore(db => new Promise<boolean>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const completed = store.get(['completed', runId]);
    const rejected = store.get(['unverified', runId]);
    const claimed = store.get(['claimed', runId]);
    const proof = store.get(['claim-proof', runId]);
    const pending = store.get(rankIntentKey(runId));
    let bound = false;
    pending.onsuccess = () => {
      if (!completed.result || !proof.result || rejected.result || claimed.result !== undefined || pending.result) return;
      const intent: LifeRankIntent = { runId, session, source: 'guest' };
      store.add(intent, rankIntentKey(runId));
      bound = true;
    };
    tx.oncomplete = () => resolve(bound);
    tx.onabort = () => reject(tx.error);
  }));
  if (typeof result !== 'boolean') throw new Error(result.reason);
  return result;
}

export async function loadPendingLifeRanks(session: string): Promise<LifeRankIntent[]> {
  const result = await withStore(db => new Promise<LifeRankIntent[]>((resolve, reject) => {
    const tx = db.transaction(STORE);
    const request = tx.objectStore(STORE).getAll(IDBKeyRange.bound(['rank-intent'], ['rank-intent', []]));
    tx.oncomplete = () => resolve((request.result as LifeRankIntent[]).filter(intent => intent.session === session && !intent.closed));
    tx.onabort = () => reject(tx.error);
  }));
  if (!Array.isArray(result)) throw new Error(result.reason);
  return result;
}

export async function closeLifeRank(intent: LifeRankIntent, releaseToGuest = false): Promise<void> {
  const result = await withStore(db => new Promise<true>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const key = rankIntentKey(intent.runId);
    const request = store.get(key);
    request.onsuccess = () => {
      const current = request.result as LifeRankIntent | undefined;
      if (current?.session !== intent.session || current.closed) return;
      if (releaseToGuest) store.delete(key);
      else store.put({ ...current, closed: true }, key);
    };
    tx.oncomplete = () => resolve(true);
    tx.onabort = () => reject(tx.error);
  }));
  if (result !== true) throw new Error(result.reason);
}

interface QueuedInput {
  runId: string; seq: number; chapter: number; token: string; input: LifeInput;
}
let draining = false;
let scheduled = false;
let retry: ReturnType<typeof setTimeout> | undefined;

async function nextInput(): Promise<QueuedInput | undefined> {
  const result = await withStore(db => new Promise<QueuedInput | undefined>((resolve, reject) => {
    const request = db.transaction(STORE).objectStore(STORE).openCursor(IDBKeyRange.bound(['input'], ['input', []]));
    request.onsuccess = () => resolve(request.result?.value);
    request.onerror = () => reject(request.error);
  }));
  return result && 'runId' in result ? result : undefined;
}

async function acknowledge(entry: QueuedInput, rejected: boolean) {
  const result = await withStore(db => new Promise<boolean>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    if (rejected) {
      store.put(true, ['unverified', entry.runId]);
      store.delete(['claim-proof', entry.runId]);
      store.delete(IDBKeyRange.bound(['input', entry.runId], ['input', entry.runId, []]));
    } else {
      store.delete(['input', entry.runId, entry.seq]);
      const completed = store.get(['completed', entry.runId]);
      const unverified = store.get(['unverified', entry.runId]);
      unverified.onsuccess = () => {
        if (completed.result && !unverified.result) store.put(entry.token, ['claim-proof', entry.runId]);
      };
    }
    tx.oncomplete = () => resolve(true);
    tx.onabort = () => reject(tx.error);
  }));
  if (result !== true) throw new Error('Verification queue unavailable');
}

/** Local progress and its input enter IndexedDB atomically. Lost responses are
 * retried with the same sequence, including a final input after a restart. */
export function flushLifeInputs() {
  const base = lifeServerUrl();
  if (!base) return;
  scheduled = true;
  if (draining) return;
  draining = true;
  clearTimeout(retry);
  void (async () => {
    do {
      scheduled = false;
      let entry: QueuedInput | undefined;
      while ((entry = await nextInput())) {
        const { runId, token, seq, chapter, input } = entry;
        const res = await fetch(base + '/api/life-runs/' + runId + '/inputs', { method: 'POST',
          headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
          body: JSON.stringify({ seq, chapter, input }), signal: AbortSignal.timeout(12000) });
        if (res.status === 202) {
          await res.arrayBuffer();
          continue;
        }
        if (res.status >= 500 || res.status === 429) throw new Error('Temporary verification failure');
        if (res.ok && (await res.json()).seq !== seq) throw new Error('Invalid verification response');
        await acknowledge(entry, !res.ok);
      }
    } while (scheduled);
  })().catch(() => { retry = setTimeout(flushLifeInputs, 5000); }).finally(() => { draining = false; });
}
