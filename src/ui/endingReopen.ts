// 67세 엔딩을 「완료」하기 전까지는 하던 판으로 본다 (사용자 결정 2026-12-31).
// 진행 저장은 엔딩이 열리는 순간 완주로 바뀌므로, 아직 덮지 않은 엔딩의 판 번호만 이 브라우저에 따로 기억한다.
// 표시가 없으면(이 기능 전에 끝낸 판, 「완료」한 판, 읽기 실패) 예전처럼 「게임 시작」만 보인다.

import type { CompletedLife } from '../engine/chapterLife.ts';
import { preferenceKey } from '../edition.ts';

const KEY = preferenceKey('ending-open');

export function markEndingOpen(runId: string): void {
  try {
    localStorage.setItem(KEY, runId);
  } catch {
    // 기억하지 못해도 이번 엔딩은 그대로 본다. 다시 열면 예전처럼 「게임 시작」이 보인다.
  }
}

/** 판 번호를 주면 그 판의 표시만 지운다. 다른 탭이 새 판의 엔딩을 열었을 때 지우지 않기 위해서다. */
export function clearEndingOpen(runId?: string): void {
  try {
    if (!runId || localStorage.getItem(KEY) === runId) localStorage.removeItem(KEY);
  } catch {
    // 지우지 못하면 다음에 열 때 이 판의 엔딩을 한 번 더 이어 볼 수 있을 뿐이다.
  }
}

function endingStillOpen(runId: string): boolean {
  try {
    return localStorage.getItem(KEY) === runId;
  } catch {
    return false;
  }
}

/** 저장된 완주 판 가운데 아직 「완료」하지 않은 엔딩이면 그 기록을 돌려준다. */
export function reopenableEnding(record: CompletedLife | undefined): CompletedLife | undefined {
  return record && endingStillOpen(record.runId) ? record : undefined;
}
