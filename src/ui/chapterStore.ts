import { completedLife, type CompletedLife } from '../engine/chapterLife.ts';
import { isChapterProgress, sameChapterCursor, type ChapterCursor, type ChapterProgress } from '../engine/chapterProgress.ts';
import { chapterTestMode } from '../edition.ts';

import type { LifeInput } from '../engine/lifeVerification.ts';
import { lifeServerUrl } from '../net/lifeVerification.ts';

const DATABASE = chapterTestMode ? 'stuck-again-today-chapters-test' : 'stuck-again-today-chapters';
const STORE = 'progress';
const SLOT = 'current';

export type StoreFailure = { ok: false; reason: 'unavailable' | 'storageFailure' | 'unsupportedVersion' | 'corrupt' | 'conflict' | 'invalidProgress' };
type StoreResult = { ok: true; progress: ChapterProgress | null } | StoreFailure;
type Write = { expected: ChapterCursor | null; next: ChapterProgress; restart?: boolean; input?: LifeInput };

function allowedWrite(current: ChapterProgress | null, { expected, next, restart }: Write): boolean {
  const startsRun = next.revision === 0 && next.chapter === 1 && (next.phase === 'prologue' || next.phase === 'playing');
  if (!current || !expected) {
    return current === null && expected === null && startsRun;
  }
  if (restart) return next.runId !== current.runId && startsRun;
  if (next.runId !== current.runId || next.revision !== current.revision + 1) return false;
  if (current.phase === 'prologue') return next.phase === 'appearance';
  if (current.phase === 'appearance') return next.chapter === 1 && next.phase === 'playing' && next.appearance !== undefined;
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
        if (!isChapterProgress(value)) {
          result = { ok: false, reason: 'corrupt' };
          return;
        }
        current = value;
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
        if (record) store.put(record, ['completed', record.runId]);
        if (write.input && current?.verification && write.next.verification) {
          const seq = current.verification.seq + 1;
          write.next.verification.seq = seq;
          const entry = { runId: current.runId, seq, chapter: current.chapter, input: write.input, token: current.verification.token };
          const disabled = store.get(['unverified', current.runId]);
          disabled.onsuccess = () => {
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
export async function saveChapter(expected: ChapterCursor | null, next: ChapterProgress, restart = false, input?: LifeInput): Promise<StoreResult> {
  try {
    const write = structuredClone({ expected, next, restart, input });
    if (!isChapterProgress(write.next)) return { ok: false, reason: 'invalidProgress' };
    const result = await withStore(db => readSlot(db, write));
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
      store.delete(IDBKeyRange.bound(['input', entry.runId], ['input', entry.runId, []]));
    } else store.delete(['input', entry.runId, entry.seq]);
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
