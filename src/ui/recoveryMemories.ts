import { recoveryStoryCopy as copy } from '../data/recoveryStoryCopy.ts';
import { LIFE_AGES, type LifeFact } from '../engine/chapterLife.ts';
import type { RecoveryEvent, RecoveryEventKind, RecoveryState } from '../engine/recovery.ts';
import { won } from './format.ts';

export const RECOVERY_STORY = 'life-recovery';
type Entry = { event: RecoveryEvent; index: number };
type RecoveryHistory = Pick<RecoveryState, 'events' | 'phase'>;
const amount = (value: number) => `${won(value)}원`;
const chapterAtAge = (age: number) => LIFE_AGES.findIndex(value => value === age) + 1;

function factFor({ event, index }: Entry, text: string, kind: LifeFact['kind']): LifeFact {
  return { id: `${RECOVERY_STORY}-${event.kind}-${index}`, storyId: RECOVERY_STORY, age: event.age,
    chapter: chapterAtAge(event.age), date: event.date, kind, text };
}

const interludePriority: Partial<Record<RecoveryEventKind, number>> = {
  bankrupt: 5,
  rebuy: 5,
  recovered: 5,
  cleared: 4,
  grace: 4,
  designatedDrive: 3,
  saving: 2,
  budgetWeek: 1,
};

export function recoveryInterludeFact(age: number, state?: RecoveryHistory) {
  const selected = state?.events.map((event, index) => ({ event, index }))
    .filter(({ event }) => event.age === age && event.kind !== 'shopShift')
    .sort((a, b) => (interludePriority[b.event.kind] ?? 0) - (interludePriority[a.event.kind] ?? 0) || b.index - a.index)[0];
  if (selected && selected.event.kind !== 'shopShift') return factFor(selected, copy.interlude[selected.event.kind], 'result');
}

export function recoveryTimeline(state?: RecoveryHistory) {
  if (!state) return [];
  const facts: { fact: LifeFact; index: number }[] = [];
  const groups = new Map<string, { last: Entry; count: number; total: number }>();
  let unappliedPlan: Entry | undefined;
  const record = (entry: Entry, text: string, kind: LifeFact['kind']) => {
    facts.push({ fact: factFor(entry, text, kind), index: entry.index });
  };
  state.events.forEach((event, index) => {
    const entry = { event, index };
    const { kind, age, amount: value } = event;
    if (unappliedPlan && (kind === 'budgetWeek' || age !== unappliedPlan.event.age)) {
      record(unappliedPlan, copy.timeline.budgetWeek, 'choice');
      unappliedPlan = undefined;
    }
    if (kind === 'budgetWeek') {
      unappliedPlan = entry;
      return;
    }
    if (kind === 'saving') unappliedPlan = undefined;
    if (kind === 'designatedDrive' || kind === 'shopShift' || kind === 'saving') {
      const key = `${age}-${kind}`;
      const prior = groups.get(key);
      groups.set(key, { last: entry, count: (prior?.count ?? 0) + 1, total: (prior?.total ?? 0) + value });
      return;
    }
    const text = kind === 'bankrupt' ? [copy.timeline.bankrupt,
      event.adjusted ? copy.timeline.adjustment(amount(event.adjusted)) : '', value > 0 ? copy.timeline.outstanding(amount(value)) : '',
    ].filter(Boolean).join(' ') : kind === 'cleared' && value < 0 ? copy.timeline.assetsCleared : copy.timeline[kind];
    record(entry, text, 'result');
  });
  if (unappliedPlan) record(unappliedPlan, copy.timeline.budgetWeek, 'choice');
  for (const { last, count, total } of groups.values()) {
    const kind = last.event.kind;
    if (kind === 'designatedDrive' || kind === 'shopShift') record(last, copy.timeline[kind](count, total > 0 ? amount(total) : undefined), 'activity');
    else record(last, copy.timeline.saving(amount(total)), 'result');
  }
  return facts.sort((a, b) => a.fact.date.localeCompare(b.fact.date) || a.index - b.index).map(({ fact }) => fact);
}

/** 마지막 파산 때 남은 빚. 파산하지 않았으면 undefined */
export function lastBankruptDebt(state: RecoveryHistory): number | undefined {
  for (let i = state.events.length - 1; i >= 0; i--) {
    const event = state.events[i]!;
    if (event.kind === 'bankrupt') return event.amount;
  }
}

/** 새 판(life-v3)에서 갚는 중인 빚의 문장. 파산 때보다 늘었으면 늘었다고, 그대로면 아직 다 못 갚았다고 쓴다 */
export function repayingEnding(atBankrupt: number | undefined, debt: number, reduced: boolean) {
  if (atBankrupt !== undefined && debt > atBankrupt) return copy.ending.debtGrew;
  return reduced ? copy.ending.repaying : copy.ending.repayingStalled;
}

export function recoveryEnding(state: RecoveryHistory, finalCash: number, newStory = false) {
  const { ending } = copy;
  if (state.phase === 'grace') return finalCash < 0 ? ending.grace : ending.graceCleared;
  if (state.phase === 'repaying' && finalCash < 0 && newStory) {
    // 마지막 장부에는 지난 결산이 없어, 파산 때 금액보다 줄었는지로 본다
    const atBankrupt = lastBankruptDebt(state);
    return repayingEnding(atBankrupt, -finalCash, atBankrupt !== undefined && -finalCash < atBankrupt);
  }
  if (state.phase === 'repaying') return finalCash < 0 ? ending.repaying : ending.repaidPending;
  if (finalCash < 0) return ending.shortfall;
  if (state.phase === 'recovered') {
    for (let i = state.events.length - 1; i >= 0; i--) {
      const kind = state.events[i]?.kind;
      if (kind === 'rebuy') return ending.rebuy;
      if (kind === 'recovered') break;
    }
    return ending.recovered;
  }
  return ending.normal;
}
