// 이어 하기: 간단 가입을 한 사람의 게임 저장을 서버에 올리고 받는다 (V3-2, 기획서 7장 "계정": PC와 폰을 오가며 이어 하기).
// 서버가 있을 때만(social.server). 저장은 브라우저의 글 그대로(game.ts saveText) 올린다.
//
// - 이 기기가 마지막으로 맞춘 판(rev)을 기억한다. 서버의 판이 그대로면 할 일이 없고, 올릴 때는 그 판 위에만 덮는다(baseRev).
// - 서버에 더 새 판이 있으면(다른 기기에서 했다): 이 기기에서 그사이 고른 것(매매·받은 선물·복권·갈림길)이 없으면
//   조용히 그 판으로 다시 연다. 있으면 둘 중 고르게 한다(CloudChoice.tsx "어느 기록으로 할까요?", 시안 lottery.src.html #conflict).
// - 처음 로그인한 기기에 이미 다른 기기의 기록이 있으면 같은 창으로 고른다.

import * as net from '../net/index.ts';
import { hashKey } from '../engine/rng.ts';
import type { GameTime } from '../engine/clock.ts';
import { investProfit, portfolio, loadAccount, type CardShown } from '../engine/player.ts';
import { WORLD, devMode, replaceSave, saveText, world } from './game.ts';
import { social } from './social.ts';
import { memberId } from './socialServer.ts';

const KEY = 'stuck-again-today:cloud';
export const CLOUD_RESUME = 'resumeCloudSave';

interface CloudState {
  /** 이 계정의 판 (다른 사람으로 로그인하면 처음부터) */
  user: number;
  /** 이 기기가 마지막으로 서버와 맞춘 판 */
  rev: number;
  /** 그때 올리거나 받은 저장 글의 꼬리표 (그대로면 다시 올리지 않는다) */
  sent: number;
  /** 그때 이 기기에서 고른 것들의 꼬리표 (markOf) */
  mark: number;
}

/** 다른 기기의 기록과 이 기기의 기록 중 고를 때 */
export interface CloudConflict {
  theirs: net.SaveBlob;
  /** 같은 계정으로 이 기기도 맞춘 적이 있다 (그사이 다른 기기에서 더 했다). 아니면 이 기기에서는 처음 로그인 */
  newer: boolean;
}

/** 고르는 판 하나 (시안 lottery.src.html #conflict): 그 기록의 게임 날짜·시각, 내 투자(총자산), 누적 수익률 */
export interface SaveSummary {
  /** 그 기록에서 마지막으로 본 게임 시각 */
  at: GameTime;
  total: number;
  /** 누적 수익률 (투자로 번 돈 ÷ 처음 현금) */
  invest: number;
}

function state(): CloudState | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') as CloudState | null;
  } catch {
    return null;
  }
}

function keep(s: CloudState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // 저장 공간이 없으면 다음에 다시 맞춘다
  }
}

const tag = (data: string) => hashKey('save', data);

/**
 * 이 저장에서 플레이어가 고른 것들의 꼬리표: 보유 종목·판 손익·갈림길·복권과 선물·새 게임의 생활 선택.
 * 옛 저장과 기존 꼬리표를 계속 비교할 수 있게 resets 값도 포함한다.
 * 생활비·월급·결산처럼 시간이 흐르면 저절로 생기는 것은 넣지 않는다(두 기기에서 똑같이 생긴다)
 */
export function markOf(data: string): number {
  try {
    const s = JSON.parse(data) as {
      name?: string;
      account?: {
        holdings?: unknown;
        realized?: number;
        resets?: number;
        forks?: { id: string; choice?: string }[];
        ledger?: { kind: string; day: number; minute: number }[];
        firstWeekStories?: boolean;
        cards?: Pick<CardShown, 'key' | 'choice' | 'pending' | 'missed'>[];
      };
    };
    const a = s.account ?? {};
    const picks = (a.ledger ?? []).filter((e) => e.kind === 'lottery' || e.kind === 'gift').map((e) => `${e.kind}${e.day}.${e.minute}`);
    const mark = [s.name, a.holdings, Math.round(a.realized ?? 0), a.resets, (a.forks ?? []).map((f) => `${f.id}:${f.choice ?? ''}`), picks];
    if (a.firstWeekStories) {
      const choices = (a.cards ?? []).filter((c) => !c.pending && !c.missed && c.choice != null).map((c) => `${c.key}:${c.choice}`);
      if (choices.length) mark.push(choices);
    }
    return hashKey('mark', JSON.stringify(mark));
  } catch {
    return 0;
  }
}

/** 저장 글의 요약: 마지막으로 본 게임 시각(없으면 정산한 때)과 그때 내 투자·누적 수익률 */
export function summaryOf(data: string): SaveSummary | null {
  try {
    const s = JSON.parse(data) as { account: unknown; lastSeen?: { at: GameTime } };
    const a = loadAccount(JSON.stringify(s.account));
    const at = s.lastSeen?.at ?? a.at;
    return { at, total: portfolio(a, world, at).total, invest: investProfit(a, world, at).rate };
  } catch {
    return null;
  }
}

/** 둘 중 처음 골라 둘 쪽: 게임 날짜·시각이 늦은 쪽 (시안) */
export function laterSide(theirs: string, mine: string | null): 'theirs' | 'mine' {
  const x = summaryOf(theirs)?.at;
  const y = mine ? summaryOf(mine)?.at : undefined;
  if (!x) return 'mine';
  if (!y) return 'theirs';
  return y.day > x.day || (y.day === x.day && y.minute > x.minute) ? 'mine' : 'theirs';
}

/** 지금 세상의 저장인가 (세상이 새로 열리기 전의 저장은 받지 않고 이 기기 것으로 덮는다, game.ts WORLD) */
export function sameWorld(data: string): boolean {
  try {
    return (JSON.parse(data) as { world?: string }).world === WORLD;
  } catch {
    return false;
  }
}

/** 이어 하기를 쓰나: 서버가 있고, 간단 가입한 계정으로 로그인했고, 화면 확인 주소가 아니다 */
export function cloudOn(): boolean {
  return social.server && !devMode && memberId() != null;
}

let busy = false;
/** 고르는 창이 떠 있는 동안은 올리지 않는다 */
let waiting = false;

async function upload(id: number, data: string, baseRev: number): Promise<CloudConflict | null> {
  try {
    const r = await net.uploadSave(data, baseRev);
    keep({ user: id, rev: r.rev, sent: tag(data), mark: markOf(data) });
    return null;
  } catch (e) {
    // 그사이 다른 기기가 올렸다: 다시 맞춰 본다
    if (e instanceof net.NetError && e.code === 'conflict') return compare(id);
    return null;
  }
}

/** 서버의 판과 견주어 할 일을 한다. 고를 것이 있으면 돌려준다 */
async function compare(id: number): Promise<CloudConflict | null> {
  let theirs: net.SaveBlob | null;
  try {
    theirs = await net.downloadSave();
  } catch {
    return null;
  }
  const mine = saveText();
  const st = state();
  const same = st?.user === id;
  if (!theirs) return mine ? upload(id, mine, 0) : null;
  // 서버에 남은 것이 예전 세상의 기록이면 이 기기의 새 기록으로 덮는다
  if (!sameWorld(theirs.data)) return mine ? upload(id, mine, theirs.rev) : null;
  if (same && st.rev === theirs.rev) return null;
  // 이 기기에는 아직 기록이 없거나, 그사이 고른 것이 없다: 다른 기기의 판으로
  if (!mine || (same && markOf(mine) === st.mark)) {
    takeTheirs(id, theirs);
    return null;
  }
  // 같은 기록(다른 기기에서 받은 그대로)이면 판 번호만 맞춘다
  if (tag(mine) === tag(theirs.data)) {
    keep({ user: id, rev: theirs.rev, sent: tag(mine), mark: markOf(mine) });
    return null;
  }
  waiting = true;
  return { theirs, newer: same };
}

/** 열 때·로그인했을 때·다시 보일 때: 서버의 판과 맞춘다 */
export async function cloudCheck(): Promise<CloudConflict | null> {
  const id = memberId();
  if (!cloudOn() || id == null || busy || waiting) return null;
  busy = true;
  try {
    return await compare(id);
  } finally {
    busy = false;
  }
}

/** 가끔(몇 분마다, 창을 숨길 때): 바뀌었으면 올린다. 부르기 전에 game.ts save로 브라우저에 먼저 저장해 둔다 */
export async function cloudPush(): Promise<CloudConflict | null> {
  const id = memberId();
  const st = state();
  const mine = saveText();
  if (!cloudOn() || id == null || busy || waiting || !mine) return null;
  // 이 계정으로 처음이면 먼저 견주어 본다 (서버에 다른 기기의 기록이 있을 수 있다)
  if (st?.user !== id) return cloudCheck();
  if (tag(mine) === st.sent) return null;
  busy = true;
  try {
    return await upload(id, mine, st.rev);
  } finally {
    busy = false;
  }
}

/** 다른 기기의 판으로 바꿔 다시 연다 */
function takeTheirs(id: number, theirs: net.SaveBlob): void {
  keep({ user: id, rev: theirs.rev, sent: tag(theirs.data), mark: markOf(theirs.data) });
  replaceSave(theirs.data);
  // 플레이 중 다른 기기 기록을 골랐으므로 새로 불러온 판에 바로 들어간다.
  globalThis.history?.replaceState({ ...(history.state ?? {}), [CLOUD_RESUME]: true }, '');
  location.reload();
}

/** 고르는 창: [그걸로 이어 하기] */
export function pickTheirs(c: CloudConflict): void {
  const id = memberId();
  if (id == null) return;
  waiting = false;
  takeTheirs(id, c.theirs);
}

/** 고르는 창: [이 기기 것 올리기] (그 판 위에 덮는다. 그사이 또 바뀌었으면 다시 고른다) */
export async function pickMine(c: CloudConflict): Promise<CloudConflict | null> {
  const id = memberId();
  const mine = saveText();
  waiting = false;
  if (id == null || !mine) return null;
  return upload(id, mine, c.theirs.rev);
}
