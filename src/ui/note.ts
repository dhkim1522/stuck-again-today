// 수첩(기획서 7장 "수첩", 시안 docs/pixel/notebook.src.html)의 칸과 빨간 점(새 일기, 친구의 새 모습). 화면은 Notebook.tsx.
// 마지막에 본 칸, 일기에서 본 마지막 결산, 친구 칸에서 본 친구들의 기준 시각은 저장(game.note)에 남는다.

import { save, type Game } from './game.ts';
import { social } from './social.ts';

/** 칸 다섯: home 가계부 / goal 목표 / diary 일기 / friend 친구 / dex 도감 (V3-3. 가계부의 키는 예전 살림 그대로 home) */
export type NoteTab = 'home' | 'goal' | 'diary' | 'friend' | 'dex';
export const NOTE_TABS: NoteTab[] = ['home', 'goal', 'diary', 'friend', 'dex'];

export interface NoteState {
  /** 마지막에 본 칸 */
  tab: NoteTab;
  /** 일기에서 본 마지막 결산의 거래일 (-1이면 아직) */
  diary: number;
  /** 친구 칸에서 본 친구들의 마지막 기준 시각 (현실 ms, 없으면 아직) */
  friend?: number;
}

export function noteOf(g: Game): NoteState {
  g.note ??= { tab: 'home', diary: -1 };
  // 예전 저장의 설정 칸(2026-11-15 설정이 수첩 밖으로 나감)은 가계부로
  if (!NOTE_TABS.includes(g.note.tab)) g.note.tab = 'home';
  return g.note;
}

/** 일기에 아직 보지 않은 결산이 있다 (수첩 버튼과 일기 딱지의 빨간 점) */
export function hasNewDiary(g: Game): boolean {
  const last = g.account.days.at(-1);
  return !!last && last.day > noteOf(g).diary;
}

/** 친구 칸에 아직 보지 않은 모습이 있다: 친구가 있고, 친구 칸을 본 뒤에 친구가 게임을 했다 */
export function hasNewFriend(g: Game): boolean {
  if (!social.me() || social.friends().length === 0) return false;
  return social.friendsUpdatedAt() > (noteOf(g).friend ?? 0);
}

/** 수첩을 열 때의 칸: 새 일기가 있으면 일기, 아니면 마지막에 본 칸 (친구 칸은 계정이 있을 때만) */
export function openingTab(g: Game): NoteTab {
  if (hasNewDiary(g)) return 'diary';
  const tab = noteOf(g).tab;
  return tab === 'friend' && !social.me() ? 'home' : tab;
}

/** 칸을 봤다. 일기면 지금까지의 결산을, 친구면 지금까지의 친구 모습을 본 것으로 */
export function seeNoteTab(g: Game, tab: NoteTab): void {
  const n = noteOf(g);
  const last = g.account.days.at(-1)?.day ?? -1;
  const diary = tab === 'diary' ? Math.max(n.diary, last) : n.diary;
  const friend = tab === 'friend' ? Math.max(n.friend ?? 0, social.friendsUpdatedAt()) : n.friend;
  if (n.tab === tab && n.diary === diary && n.friend === friend) return;
  n.tab = tab;
  n.diary = diary;
  n.friend = friend;
  save(g);
}
