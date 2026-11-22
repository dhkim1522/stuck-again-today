import { Rng } from './rng.ts';

const BLOCK_DAYS = 5;
const CHAPTER_DAYS = 10;

export const BLIND_DATE_DAYS = {
  offer: 1, weekend: 4, contact: 5, tea: 7, followUp: 8,
  reconnect: 1, reunion: 3,
} as const;

export function chapterLifeBlock(offset: number, days = CHAPTER_DAYS) {
  if (offset < 0 || offset >= days) return undefined;
  const first = offset - offset % BLOCK_DAYS;
  return Array.from({ length: Math.min(BLOCK_DAYS, days - first) }, (_, i) => first + i);
}

function storyDays(age: number): readonly number[] {
  const d = BLIND_DATE_DAYS;
  if (age === 29) return [d.offer, d.weekend, d.contact, d.tea, d.followUp];
  if (age === 35) return [d.reconnect, d.reunion];
  return [];
}

interface LifeSlot {
  offset: number;
  fixed: boolean;
  used: boolean;
  special: boolean;
}

/** 정해 둔 카드를 먼저 세고, 나머지 자리를 거래일이 다른 생활 카드로 채운다. */
export function chapterLifeDay(seed: string, age: number, offset: number, slots: LifeSlot[]): boolean {
  const first = slots[0]!.offset;
  const today = slots.find(slot => slot.offset === offset);
  if (!today || today.used) return false;
  if (today.fixed) return true;
  const fixedCount = slots.filter(slot => slot.fixed).length;
  const limit = Math.max(fixedCount, Rng.of(seed, 'chapter-life-count', first).next() < 0.5 ? 2 : 1);
  const upcomingFixed = slots.filter(slot => slot.fixed && slot.offset > offset).length;
  const used = slots.filter(slot => slot.used).length;
  if (used + upcomingFixed >= limit) return false;

  const reserved = storyDays(age);
  const ordinary = slots.filter(slot => !slot.fixed).map(slot => ({
    ...slot,
    priority: slot.special ? 0 : reserved.includes(slot.offset) ? 2 : 1,
    rank: Rng.of(seed, 'chapter-life-day', slot.offset).next(),
  })).sort((a, b) => a.priority - b.priority || a.rank - b.rank);
  const planned = ordinary.slice(0, limit - fixedCount);
  if (planned.some(slot => slot.offset === offset)) return true;

  // 구 저장에서 배정 시각이 이미 지났거나 후보가 없었다면 남은 거래일 중 마지막 기회를 쓴다.
  const future = ordinary.filter(slot => slot.offset > offset);
  return future.length < limit - used - upcomingFixed;
}

export function chapterLifeMinute(seed: string, date: string): number {
  return Rng.of(seed, 'chapter-life-minute', date).int(11 * 60, 17 * 60);
}
