// 설정(기획서 7장 "수첩과 설정", 시안 docs/pixel/settings.src.html)의 탭. 화면은 Settings.tsx.
// 열면 마지막에 본 탭(처음은 게임). 이 브라우저에만 기억한다.
// 정식 출시 전에는 두 판 모두 입구를 보인다. 실제 테스트는 테스트 판에서 한다.

import { preferenceKey, chapterEdition } from '../edition.ts';
import { TEST_TOOLS } from './game.ts';

export type SetTab = 'game' | 'sound' | 'record' | 'test';
export const SET_TABS: SetTab[] = chapterEdition ? ['game', 'sound'] : ['game', 'sound', 'record', 'test'];
export const TEST_PAGE = 'https://stuck-again-today-test.dhplay.workers.dev/?tools=1';
export const toolsRequested = !chapterEdition && TEST_TOOLS && new URLSearchParams(globalThis.location?.search).get('tools') === '1';

const KEY = preferenceKey('settings-tab');

/** 열 때의 탭: 마지막에 본 탭 (없거나 지금은 없는 탭이면 게임) */
export function lastSetTab(): SetTab {
  try {
    const v = localStorage.getItem(KEY) as SetTab | null;
    return v && SET_TABS.includes(v) ? v : 'game';
  } catch {
    return 'game';
  }
}

export function keepSetTab(tab: SetTab): void {
  try {
    localStorage.setItem(KEY, tab);
  } catch {
    // 기억하지 못하면 다음에 게임 탭으로 연다
  }
}
