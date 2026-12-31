import { afterEach, expect, it, vi } from 'vitest';
import type { CompletedLife } from '../engine/chapterLife.ts';
import { clearEndingOpen, markEndingOpen, reopenableEnding } from './endingReopen.ts';

function memoryStorage() {
  const items = new Map<string, string>();
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => { items.set(key, value); },
    removeItem: (key: string) => { items.delete(key); },
  };
}

const life = (runId: string) => ({ runId, name: '검수', chapters: [], facts: [], finalCash: 0 }) as unknown as CompletedLife;

afterEach(() => { vi.unstubAllGlobals(); });

it('「완료」 전에 닫은 엔딩은 다시 열었을 때 그 판의 기록으로 이어 본다', () => {
  vi.stubGlobal('localStorage', memoryStorage());
  markEndingOpen('run-a');
  expect(reopenableEnding(life('run-a'))?.runId).toBe('run-a');
});

it('「완료」한 엔딩은 다시 열어도 이어 보지 않는다', () => {
  vi.stubGlobal('localStorage', memoryStorage());
  markEndingOpen('run-a');
  clearEndingOpen('run-a');
  expect(reopenableEnding(life('run-a'))).toBeUndefined();
});

it('이 기능 전에 완주한 판(표시 없음)은 예전처럼 이어 보지 않는다', () => {
  vi.stubGlobal('localStorage', memoryStorage());
  expect(reopenableEnding(life('old-run'))).toBeUndefined();
  expect(reopenableEnding(undefined)).toBeUndefined();
});

it('표시가 다른 판이면 이 판의 엔딩을 이어 보지 않는다', () => {
  vi.stubGlobal('localStorage', memoryStorage());
  markEndingOpen('run-b');
  expect(reopenableEnding(life('run-a'))).toBeUndefined();
});

it('표시 저장·읽기·지우기가 실패해도 멈추지 않고 예전 동작으로 돌아간다', () => {
  const broken = () => { throw new Error('blocked'); };
  vi.stubGlobal('localStorage', { getItem: broken, setItem: broken, removeItem: broken });
  expect(() => markEndingOpen('run-a')).not.toThrow();
  expect(() => clearEndingOpen('run-a')).not.toThrow();
  expect(reopenableEnding(life('run-a'))).toBeUndefined();
});

it('새로 시작은 이 판의 표시만 지우고 다른 탭이 연 새 판의 표시는 남긴다', () => {
  const storage = memoryStorage();
  vi.stubGlobal('localStorage', storage);
  markEndingOpen('run-a');
  clearEndingOpen('run-a');
  expect(storage.items.size).toBe(0);

  markEndingOpen('run-b');
  clearEndingOpen('run-a');
  expect(reopenableEnding(life('run-b'))?.runId).toBe('run-b');
});
