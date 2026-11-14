// 폰 모드를 이 브라우저에 기억한다 (마지막에 쓴 모드로 다시 열린다, 기획서 7장 "입구 둘")

const KEY = 'stuck-again-today:full';

export function loadFull(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function saveFull(v: boolean): void {
  try {
    localStorage.setItem(KEY, v ? '1' : '0');
  } catch {
    // 기억하지 못해도 이번 판에는 적용된다
  }
}
