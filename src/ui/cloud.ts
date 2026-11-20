// 플레이는 브라우저 저장으로 이어 가고, 계정에는 마지막으로 맞춘 기록을 백업한다.

import { HOLIDAYS } from '../data/holidays.ts';
import { TIME } from '../data/time.ts';
import { Calendar } from '../engine/calendar.ts';
import type { GameTime } from '../engine/clock.ts';
import { loadAccount, portfolio } from '../engine/player.ts';
import { hashKey } from '../engine/rng.ts';
import * as net from '../net/index.ts';
import { WORLD, devMode, restoreSave, saveText, world } from './game.ts';
import { social } from './social.ts';
import { memberId } from './socialServer.ts';

const KEY = 'stuck-again-today:cloud';

interface CloudState {
  user: number;
  rev: number;
  sent: number;
}

interface Session {
  id: number;
  token: string;
}

interface RecordSave {
  v: number;
  world?: string;
  name: string;
  clock: { game: GameTime; real: number; speed: number };
  account: unknown;
  lastSeen?: { at: GameTime; total: number };
}

function state(): CloudState | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') as CloudState | null;
  } catch {
    return null;
  }
}

const tag = (data: string) => hashKey('save', data);
let saveGeneration = 0;

function keep(user: number, rev: number, data: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ user, rev, sent: tag(data) }));
  } catch {
    // 다음 확인 때 저장 내용이 같으면 판 번호를 다시 맞춘다.
  }
}

/** 새 게임은 이전에 백업한 진행의 연장이 아니다. */
export function resetCloudBase(): void {
  saveGeneration++;
  try {
    localStorage.removeItem(KEY);
  } catch {
    // 저장 공간에 접근할 수 없으면 백업 확인도 할 수 없다.
  }
}

function isTime(t?: GameTime): t is GameTime {
  return !!t && Number.isSafeInteger(t.day) && t.day >= 0 &&
    Number.isFinite(t.minute) && t.minute >= 0 && t.minute <= TIME.forcedSleepMinute;
}

function readSave(data: string) {
  try {
    const s = JSON.parse(data) as RecordSave;
    if (s.v !== 1 || typeof s.name !== 'string' || !isTime(s.clock?.game) ||
      !Number.isFinite(s.clock.real) || !Number.isFinite(s.clock.speed)) return null;
    const account = loadAccount(JSON.stringify(s.account));
    if (!Number.isFinite(account.cash) || !Array.isArray(account.ledger) || !account.holdings) return null;
    return { ...s, account };
  } catch {
    return null;
  }
}

export function summaryOf(data: string): { date: string; minute: number; total: number | null } | null {
  const s = readSave(data);
  if (!s) return null;
  const at = isTime(s.lastSeen?.at) ? s.lastSeen.at : s.clock.game;
  try {
    const calendar = s.world === WORLD ? world.calendar : new Calendar(s.world ?? '2026-11-13', HOLIDAYS);
    const total = s.world === WORLD
      ? portfolio(s.account, world, at).total
      : s.lastSeen?.total ?? (Object.keys(s.account.holdings).length === 0 ? s.account.cash : undefined);
    return { date: calendar.dateOf(at.day), minute: at.minute, total: total != null && Number.isFinite(total) ? total : null };
  } catch {
    return null;
  }
}

function isCurrent(s: Session): boolean {
  return memberId() === s.id && net.getToken() === s.token;
}

let verified: Session | null = null;
async function verify(s: Session): Promise<boolean> {
  // 다른 탭에서 토큰이 바뀌면, 이 탭의 계정 사본과 서버의 계정이 같은지 먼저 확인한다.
  if (verified?.id === s.id && verified.token === s.token) return isCurrent(s);
  const me = await net.me();
  if (!me.member || me.id !== s.id || !isCurrent(s)) return false;
  verified = s;
  return true;
}

let different: { session: Session; theirs: net.SaveBlob } | null = null;
const listeners = new Set<() => void>();

export function cloudRecords(): net.SaveBlob | null {
  return different && isCurrent(different.session) ? different.theirs : null;
}

export function onCloudRecords(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function showRecords(session: Session, theirs: net.SaveBlob | null): void {
  if (!isCurrent(session)) return;
  if (theirs && different?.session.token === session.token && different.session.id === session.id &&
    different.theirs.rev === theirs.rev && different.theirs.data === theirs.data) return;
  if (!theirs && !different) return;
  different = theirs ? { session, theirs } : null;
  for (const listener of listeners) listener();
}

/** 이 기기의 기록으로 덮어쓸 수 있는 판 번호를 돌려준다. */
function compare(session: Session, mine: string, theirs: net.SaveBlob | null): number | null {
  if (!theirs) {
    showRecords(session, null);
    return 0;
  }
  if (mine === theirs.data) {
    keep(session.id, theirs.rev, theirs.data);
    showRecords(session, null);
    return null;
  }
  const st = state();
  const theirSave = readSave(theirs.data);
  if (theirSave?.world === WORLD && st?.user === session.id && st.rev === theirs.rev && st.sent === tag(theirs.data)) {
    showRecords(session, null);
    return theirs.rev;
  }
  showRecords(session, theirs);
  return null;
}

async function check(session: Session, push: boolean, generation: number): Promise<void> {
  const current = () => generation === saveGeneration && isCurrent(session);
  if (!(await verify(session)) || !current()) return;
  const theirs = await net.downloadSave();
  if (!current()) return;
  const mine = saveText();
  if (!mine || readSave(mine)?.world !== WORLD) return;
  const baseRev = compare(session, mine, theirs);
  if (baseRev == null || (!push && baseRev !== 0)) return;
  try {
    const result = await net.uploadSave(mine, baseRev);
    if (current()) keep(session.id, result.rev, mine);
  } catch (e) {
    if (!(e instanceof net.NetError) || e.code !== 'conflict' || !current()) return;
    // 조회 후 서버에서 먼저 바뀌면 다시 조회만 한다. 새 판 위로 바로 올리지는 않는다.
    const latest = await net.downloadSave();
    const local = saveText();
    if (current() && local) compare(session, local, latest);
  }
}

function session(): Session | null {
  const id = memberId();
  const token = net.getToken();
  return social.server && !devMode && id != null && token ? { id, token } : null;
}

let active: { session: Session; generation: number; done: Promise<void> } | null = null;

function sync(push: boolean): Promise<void> {
  if (different && !isCurrent(different.session)) {
    different = null;
    for (const listener of listeners) listener();
  }
  const s = session();
  if (!s) return Promise.resolve();
  const generation = saveGeneration;
  if (active && active.session.id === s.id && active.session.token === s.token) {
    if (active.generation === generation) return active.done;
    // 이전 기록의 요청이 끝난 뒤 계정에 실제로 남은 기록을 확인한다.
    return active.done.then(() => {
      if (generation === saveGeneration && isCurrent(s)) return sync(push);
    });
  }
  const done = check(s, push, generation).catch(() => undefined).finally(() => {
    if (active?.done === done) active = null;
  });
  active = { session: s, generation, done };
  return done;
}

export const cloudCheck = () => sync(false);
export const cloudPush = () => sync(true);

/** 플레이를 시작하기 전, 로그인되어 있고 플레이 가능한 브라우저 저장이 없을 때만 복구한다. */
export async function cloudRestore() {
  const s = session();
  if (!s) return null;
  const generation = saveGeneration;
  try {
    if (!(await verify(s))) return null;
    const theirs = await net.downloadSave();
    const mine = saveText();
    if (generation !== saveGeneration || !isCurrent(s) || (mine && readSave(mine)) || !theirs || readSave(theirs.data)?.world !== WORLD) return null;
    const game = restoreSave(theirs.data);
    if (game) keep(s.id, theirs.rev, theirs.data);
    return game;
  } catch {
    return null;
  }
}
