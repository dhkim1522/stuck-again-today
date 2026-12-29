import { MILESTONES, type MilestoneChoice } from '../../data/milestones.ts';
import { MONEY } from '../../data/money.ts';
import type { GameTime } from '../clock.ts';
import { addFlow, type Account, type ForkShown, type GameWorld } from './state.ts';
import { portfolio } from './valuation.ts';

/** 고른 갈림길("예")들 */
function chosen(a: Pick<Account, 'forks'>): MilestoneChoice[] {
  return (a.forks ?? []).filter((f) => f.choice === 'yes').map((f) => MILESTONES.find((m) => m.id === f.id)?.yes).filter((c): c is MilestoneChoice => !!c);
}

/** 지금의 월세·하루 생활비 (고른 갈림길만큼 바뀐다) */
export function livingCosts(a: Pick<Account, 'forks'>): { rent: number; livingPerDay: number } {
  const c = chosen(a);
  return {
    rent: MONEY.rent + c.reduce((s, x) => s + (x.rent ?? 0), 0),
    livingPerDay: MONEY.livingPerDay + c.reduce((s, x) => s + (x.livingPerDay ?? 0), 0),
  };
}

/** 고른 갈림길이 바꾼 장면 판 (집·출퇴근). 화면이 장면을 고를 때 쓴다 */
export function sceneVariants(a: Account): { home?: string; commute?: string } {
  return Object.assign({}, ...chosen(a).map((c) => c.scene ?? {}));
}

/** 지금 단계 이름 (넘어선 가장 큰 단계. 아직 없으면 undefined) */
export function stageName(a: Account, world: GameWorld, t: GameTime): string | undefined {
  const total = portfolio(a, world, t).total;
  return [...MILESTONES].filter((m) => m.on && total >= m.at).sort((x, y) => y.at - x.at)[0]?.name;
}

/** 아침: 총자산이 처음 단계를 넘었으면(또는 "아직" 뒤 다시 물을 때가 되면) 갈림길 카드를 띄운다 */
export function forkStep(a: Account, world: GameWorld, day: number, today: number): void {
  const total = portfolio(a, world, { day, minute: MONEY.morningMinute }).total;
  a.forks ??= [];
  for (const m of MILESTONES) {
    if (!m.on || total < m.at) continue;
    const prev = [...a.forks].reverse().find((f) => f.id === m.id);
    if (prev && (prev.pending || prev.choice === 'yes' || (prev.askAfter ?? Infinity) > today)) continue;
    a.forks.push({ id: m.id, day, pending: true });
  }
}

/** 갈림길에서 고른다 */
export function chooseFork(a: Account, world: GameWorld, id: string, choice: 'yes' | 'no', t: GameTime): boolean {
  const f = a.forks?.find((x) => x.id === id && x.pending);
  const m = MILESTONES.find((x) => x.id === id);
  if (!f || !m) return false;
  f.pending = false;
  f.choice = choice;
  const c = m[choice];
  if (c.cash) addFlow(a, { day: t.day, minute: t.minute, kind: 'fork', amount: c.cash, note: `${m.name} ${c.label}` });
  if (choice === 'no') f.askAfter = world.calendar.epochDayOf(t.day) + m.askAgainDays;
  return true;
}

/** 아직 고르지 않은 갈림길 */
export function pendingFork(a: Account): ForkShown | undefined {
  return a.forks?.find((f) => f.pending);
}
