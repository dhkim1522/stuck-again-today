// 수첩(기획서 7장 "수첩", 시안 docs/pixel/notebook.src.html)의 칸과 일기 빨간 점. 화면은 Notebook.tsx.
// 마지막에 본 칸과 일기에서 본 마지막 결산은 저장(game.note)에 남는다.

import { save, type Game } from './game.ts';

/** 칸 넷: home 가계부 / goal 목표 / diary 일기 / dex 도감 (사용자 결정 2026-11-15. 가계부의 키는 예전 살림 그대로 home) */
export type NoteTab = 'home' | 'goal' | 'diary' | 'dex';
export const NOTE_TABS: NoteTab[] = ['home', 'goal', 'diary', 'dex'];

export interface NoteState {
  /** 마지막에 본 칸 */
  tab: NoteTab;
  /** 일기에서 본 마지막 결산의 거래일 (-1이면 아직) */
  diary: number;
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

/** 수첩을 열 때의 칸: 새 일기가 있으면 일기, 아니면 마지막에 본 칸 */
export function openingTab(g: Game): NoteTab {
  return hasNewDiary(g) ? 'diary' : noteOf(g).tab;
}

/** 칸을 봤다. 일기면 지금까지의 결산을 본 것으로 */
export function seeNoteTab(g: Game, tab: NoteTab): void {
  const n = noteOf(g);
  const last = g.account.days.at(-1)?.day ?? -1;
  const diary = tab === 'diary' ? Math.max(n.diary, last) : n.diary;
  if (n.tab === tab && n.diary === diary) return;
  n.tab = tab;
  n.diary = diary;
  save(g);
}
