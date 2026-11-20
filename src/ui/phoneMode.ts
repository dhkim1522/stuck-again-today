// 폰을 열어 둔 채로 나갔는지 이 브라우저에 기억한다 (다음에도 열린 채로 시작, 사용자 결정 2026-11-14)
// 예전의 폰 모드(크게/작게) 버튼은 열린 폰과 차이가 작아 없앴다.

import { preferenceKey } from '../edition.ts';
const KEY = preferenceKey('open');

export function loadOpen(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function saveOpen(v: boolean): void {
  try {
    localStorage.setItem(KEY, v ? '1' : '0');
  } catch {
    // 기억하지 못해도 이번 판에는 적용된다
  }
}
