/**
 * 큰일 뒤의 빈자리를 잇는 장면(다1~다8, `src/data/stories/bridge.ts`)이 열리는 날과 닫히는 판정.
 * 대본은 `docs/game-2.0/revamp/stories/8-bridge-scenes.md`(0절 겹침·조건표, 13절 결정)다.
 *
 * 반대매매·파산·퇴사·재기·희망퇴직 공고처럼 계좌의 사건에서 날을 센다. 카드 묶음 엔진(`windowsFor`)이 부르고,
 * 다른 이야기 카드가 여는 날은 엔진이 넘겨준다(`BridgeEnv`). 클라이언트와 서버 재생이 같은 계좌·기록으로 부르면 같은 답을 낸다.
 *
 * - 열 수 있으면 창과 그 카드에서 쓸 사람(`bridgeAs`), 숨은 기록을 돌려준다.
 * - 사건은 있었는데 겹침이나 조건 때문에 열지 않으면 `closed`(원래 열 시각)를 돌려준다. 엔진이 그 시각 뒤에
 *   `<카드>:closed`를 숨은 기록으로 남겨, 기록이 덜려 나간(70거래일) 뒤나 나중에 조건이 맞아도 지난 장면이 다시 뜨지 않게 한다.
 */
import {
  BRIDGE_AGES, BRIDGE_BANKRUPT, BRIDGE_BROKE, BRIDGE_CARDS, BRIDGE_CLOSED, BRIDGE_MARGIN_AGES, BRIDGE_NOTICE_HEARD, BRIDGE_PAID_OFF_AGES,
  BRIDGE_STORY, BRIDGE_TWO_MONTHS_AGAIN, bridgeAs, bridgeNoticeWith, bridgeTellWith, type BridgePerson, type BridgeStep,
} from '../data/stories/bridge.ts';
import { RETIRE_OFFER, RETIRE_OFFER_APPLY } from '../data/stories/earlyRetirement.ts';
import { RETURNED_CARDS, RETURNED_AGAIN, RETURNED_BREAK, RETURNED_JIAN, RETURNED_LET_PARTNER, RETURNED_PARTNER_HAEWON } from '../data/stories/returned.ts';
import {
  REUNION_DATING_FACTS, REUNION_FOLLOW_UP_ENDED, RUNNING_DATING_FACTS, RUNNING_ENDED, RUNNING_FOLLOW_UP_ENDED,
} from '../data/romanceStoryCopy.ts';
import type { Account } from './account/state.ts';
import { livingCosts } from './account/milestones.ts';
import { blindDateRelationship } from './blindDateWindows.ts';
import { dateToEpochDay, type Calendar } from './calendar.ts';
import { compareTime, playerStart, type GameTime } from './clock.ts';
import type { EmploymentTransition } from './employment.ts';
import { matchesStory, type StoryCond } from './storyConditions.ts';
import { threeDaysActive } from './threeDays.ts';

export type BridgeAccount = Pick<Account, 'startDay' | 'ledger' | 'employment' | 'retired' | 'forks'> &
  Partial<Pick<Account, 'at' | 'recovery' | 'lifeEventAge' | 'lifeEventDays' | 'days'>>;

export interface BridgeOpening { step: string; story: string; day: number; minute: number }

/** 엔진이 넘겨주는, 다 카드가 아닌 카드의 여는 날. 부를 때만 계산한다 */
export interface BridgeEnv {
  /** 그 나이에 열릴 그럴듯한 새 이야기 카드(이미 기록이 있거나 지금 기록으로 조건이 맞는 것) */
  storyOpenings(): readonly BridgeOpening[];
  /** 그 나이에 18시대(18:00~18:59)에 열릴 그럴듯한 기존 카드(새 이야기가 아닌 생활·연애 묶음 카드) */
  eveningOpenings(): readonly BridgeOpening[];
  /** 새 이야기 카드 하나의 창(카드 엔진과 같은 계산). 열지 않으면 없다 */
  storyTiming(step: string): { from: GameTime; until: GameTime } | undefined;
}

export type BridgePlan =
  | { step: BridgeStep; from: GameTime; until: GameTime; person: BridgePerson; context: readonly string[];
    marks: readonly { fact: string }[] }
  | { step: BridgeStep; closed: GameTime };

const minute = (hour: number, min: number) => hour * 60 + min;
const EVENING_FROM = minute(18, 0);
const EVENING_UNTIL = minute(19, 0);
/** 다2는 파산한 날에서 다섯째 거래일에 열고, 밀려도 열다섯째 거래일을 넘기지 않는다 */
const TELL_AFTER_BANKRUPT = 5;
const TELL_LATEST = 15;
/** 다2 뒤는 다2를 연 날에서 열째 거래일 */
const TELL_AFTER_DAYS = 10;
/** 다4는 무직 40거래일째 */
const TWO_MONTHS_DAY = 39;
/** 다4는 한 달 고정비의 세 배 아래일 때 */
const TWO_MONTHS_MONTHS = 3;
/** 다6은 정류장에서 버스를 보낸 날에서 14일 뒤부터 */
const UMBRELLA_GAP = 14;

/**
 * 지금 만나는 사람(대본 0절). 위에서부터 처음 맞는 사람이다.
 * 돌아온 사람에서 지안과 다시 만난 판, 해원과 교제 중인 판(떠나지 않은 판), 소개팅 상대와 교제 중인 판, 지안과 교제 중인 판.
 */
export function bridgePartner(ids: readonly string[]): BridgePerson {
  if (ids.some(id => id.startsWith(RETURNED_JIAN)) && ids.includes(RETURNED_AGAIN)) return 'jian';
  const haewonLeft = ids.includes(RETURNED_PARTNER_HAEWON) && (ids.includes(RETURNED_BREAK) || ids.includes(RETURNED_LET_PARTNER));
  if (REUNION_DATING_FACTS.some(id => ids.includes(id)) && !haewonLeft && !ids.includes(REUNION_FOLLOW_UP_ENDED)) return 'haewon';
  if (blindDateRelationship(ids) === 'dating') return 'blind';
  if (RUNNING_DATING_FACTS.some(id => ids.includes(id)) && !ids.includes(RUNNING_ENDED) && !ids.includes(RUNNING_FOLLOW_UP_ENDED)) {
    return 'jian';
  }
  return 'none';
}

/** 어느 나이든 파산한 적이 있다. 재기 기록(`recovery.events`)은 다음 나이로 넘어간다 */
export function bridgeContext(account: Pick<Account, 'recovery'>): string[] {
  return account.recovery?.events.some(event => event.kind === 'bankrupt') ? [BRIDGE_BANKRUPT] : [];
}

/** 그날 직장에 다니는지. 앞 나이의 전이는 그 장의 날 번호라 나이로 먼저 가른다 */
function workingAt(account: BridgeAccount, transitions: readonly EmploymentTransition[], age: number, day: number): boolean {
  const status = transitions.filter(item => item.age < age || item.age === age && item.at.day <= day).at(-1);
  return status ? status.mode === 'employed' : !account.retired;
}

/**
 * 그 나이의 다 카드 계획. 카드 키마다 하나다(그 나이에 사건이 없는 카드는 없다).
 * `context`는 카드 엔진의 조건 기록(`storyContext`)이다.
 * `pending`을 주면 그날 결산(20:00)을 봐야 정해지는 카드(다4·다5)가 열릴 수 있는 때를 담는다. 점심 내기가 그날을 쉬게 할 때 쓴다.
 */
export function bridgePlan(
  age: number, account: BridgeAccount, deadline: GameTime, context: readonly string[], calendar: Calendar, env: BridgeEnv,
  pending?: GameTime[],
): Map<BridgeStep, BridgePlan> {
  const plans = new Map<BridgeStep, BridgePlan>();
  const start = account.startDay;
  const has = (id: string) => context.includes(id);
  const hasStep = (step: string) => context.some(id => id.startsWith(`${step}:`));
  const year = calendar.dateOf(start).slice(0, 4);
  const dayOf = (date: string) => playerStart(calendar, `${year}-${date}`).day;
  const events = account.recovery?.events.filter(event => event.age === age) ?? [];
  const eventDay = (kind: 'bankrupt' | 'recovered') => {
    const event = events.find(item => item.kind === kind);
    return event ? calendar.indexOf(event.date) : undefined;
  };
  const partner = bridgePartner(context);

  // 다른 카드의 여는 날. 처음 쓸 때 한 번만 센다
  let stories: readonly BridgeOpening[] | undefined;
  let evenings: readonly BridgeOpening[] | undefined;
  const storyList = () => stories ??= env.storyOpenings().filter(open => open.story !== BRIDGE_STORY);
  const eveningList = () => evenings ??= env.eveningOpenings();
  const bridgeDays = new Set<number>();
  const busy = (day: number) => bridgeDays.has(day) || storyList().some(open => open.day === day);
  const evening = (day: number) => eveningList().some(open => open.day === day) ||
    storyList().some(open => open.day === day && open.minute >= EVENING_FROM && open.minute < EVENING_UNTIL);
  const threeDays = (day: number) => threeDaysActive(account, calendar, day);
  const returned = returnedPeriod(age, context, env);
  const inReturned = (day: number) => !!returned && day >= returned.from && day <= returned.until;

  function close(step: BridgeStep, from: GameTime) {
    if (compareTime(from, deadline) < 0) plans.set(step, { step, closed: from });
  }
  function open(step: BridgeStep, day: number, person: BridgePerson, extra: { context?: readonly string[]; marks?: readonly string[] } = {}) {
    const card = BRIDGE_CARDS[step];
    const from = { day, minute: card.minute };
    if (compareTime(from, deadline) >= 0) return false;
    const until = { day: day + card.days, minute: card.untilMinute };
    plans.set(step, {
      step, from, until: compareTime(until, deadline) > 0 ? deadline : until, person,
      context: [...context, bridgeAs(person), ...extra.context ?? []], marks: (extra.marks ?? []).map(fact => ({ fact })),
    });
    bridgeDays.add(day);
    return true;
  }
  /** 하루 한 편과 사흘을 피해 다음 거래일로 민다. `limit`을 넘기면 없다 */
  function pushed(day: number, limit: number, also: (day: number) => boolean = () => false): number | undefined {
    while (busy(day) || threeDays(day) || also(day)) {
      day++;
      if (day > limit) return;
    }
    return day <= limit ? day : undefined;
  }
  const lastDay = deadline.day;

  // 다1. 그 나이의 첫 반대매매가 난 날 밤. 날을 옮기지 않는다
  if ((BRIDGE_MARGIN_AGES as readonly number[]).includes(age)) {
    const step = `bridge-margin-night-${age}` as BridgeStep;
    const sold = account.ledger.find(entry => entry.kind === 'sell' && entry.forced && entry.day >= start);
    if (sold && !hasStep(step)) {
      const day = sold.day;
      const card = BRIDGE_CARDS[step];
      const bankrupt = eventDay('bankrupt');
      const blocked = (bankrupt !== undefined && bankrupt <= day) || threeDays(day) || inReturned(day) ||
        storyList().some(item => item.day === day && (item.minute >= card.minute || item.story === 'passbook'));
      if (blocked || !open(step, day, partner)) close(step, { day, minute: card.minute });
    }
  }

  // 다3. 스스로 퇴사하고 무직으로 맞는 첫 거래일. 희망퇴직으로 나간 판은 05-01 카드가 있어 열지 않는다
  const employment = account.employment;
  const transitions = employment ? [...employment.history, ...employment.pending ? [employment.pending] : []] : [];
  if ((BRIDGE_AGES as readonly number[]).includes(age)) {
    const step = `bridge-first-weekday-${age}` as BridgeStep;
    const index = transitions.findIndex(item => item.age === age && item.mode !== 'employed' && item.mode !== 'retired');
    const quit = transitions[index];
    const before = index > 0 ? transitions[index - 1] : undefined;
    if (quit && !quit.retireOffer && (!before || before.mode === 'employed') && !hasStep(step)) {
      const day = quit.at.day;
      const card = BRIDGE_CARDS[step];
      const blocked = threeDays(day) || inReturned(day) || evening(day) || bridgeDays.has(day) ||
        storyList().some(item => item.day === day && (item.minute >= card.minute || item.story === 'passbook'));
      if (blocked || !open(step, day, partner)) close(step, { day, minute: card.minute });
    }
  }

  // 다6. 35세 12-10. 정류장에서 버스를 보낸 날에서 14일이 지난 판에만. 비 날짜가 하루라 날을 옮기지 않는다
  if (age === 35 && has(RETURNED_LET_PARTNER) && !hasStep('bridge-umbrella')) {
    const card = BRIDGE_CARDS['bridge-umbrella'];
    const day = dayOf('12-10');
    const left = env.storyTiming('returned-rain-partner');
    const early = !left || dateToEpochDay(calendar.dateOf(left.from.day)) + UMBRELLA_GAP > dateToEpochDay(calendar.dateOf(day));
    if (early || busy(day) || threeDays(day) || !open('bridge-umbrella', day, partner)) close('bridge-umbrella', { day, minute: card.minute });
  }

  // 다7. 지안과 교제 중인 판의 평범한 날. 18시대 카드와 겹치면 하루 민다
  for (const step of ['bridge-jian-autumn-1', 'bridge-jian-autumn-2', 'bridge-jian-spring'] as const) {
    const card = BRIDGE_CARDS[step];
    if (card.age !== age || hasStep(step)) continue;
    const first = dayOf(card.start.date);
    const limit = 'latest' in card.start ? dayOf(card.start.latest) : lastDay;
    const day = pushed(first, limit, item => card.minute < EVENING_UNTIL && evening(item));
    if (day === undefined || partner !== 'jian' || !open(step, day, 'jian')) close(step, { day: day ?? first, minute: card.minute });
  }

  // 다8. 55세, 희망퇴직 공고를 본 다음 거래일. 면담 날이면 열지 않는다
  if (age === 55) {
    const notice = env.storyTiming('retire-offer-notice');
    const meeting = env.storyTiming('retire-offer-meeting');
    const step = 'bridge-notice-dinner';
    const card = BRIDGE_CARDS[step];
    if (has(RETIRE_OFFER.eligible) && notice && !hasStep(step)) {
      const first = notice.from.day + 1;
      const locked = (['jian', 'haewon', 'blind'] as const).find(person => has(bridgeNoticeWith(person)));
      const person = locked ?? partner;
      const day = pushed(first, meeting ? meeting.from.day - 1 : lastDay);
      const ok = day !== undefined && person !== 'none' && has('retire-offer-notice:seen') && !has(RETIRE_OFFER.leaving) &&
        workingAt(account, transitions, age, day);
      if (!ok || !open(step, day, person, { marks: [bridgeNoticeWith(person)] })) close(step, { day: day ?? first, minute: card.minute });
    }
    // 다8 뒤. 신청하지 않고 남은 판. 그 사람과 아직 만나는 판에만
    const stay = 'bridge-notice-stay';
    const stayCard = BRIDGE_CARDS[stay];
    const heard = BRIDGE_NOTICE_HEARD.some(id => has(id));
    if (heard && !hasStep(stay)) {
      const first = dayOf(stayCard.start.date);
      const day = pushed(first, dayOf(stayCard.start.latest));
      const person = (['jian', 'haewon', 'blind'] as const).find(item => has(bridgeNoticeWith(item)));
      const ok = day !== undefined && person === partner && has(RETIRE_OFFER.stayed) && !has(RETIRE_OFFER_APPLY) &&
        !has(RETIRE_OFFER.leaving) && workingAt(account, transitions, age, day);
      if (!ok || !open(stay, day, person!)) close(stay, { day: day ?? first, minute: stayCard.minute });
    }
  }

  // 다2. 파산 며칠 뒤, 만나는 사람에게. 같은 사람에게는 생애 한 번(놓친 판 포함)
  const bankrupt = eventDay('bankrupt');
  if ((BRIDGE_AGES as readonly number[]).includes(age) && bankrupt !== undefined) {
    const step = `bridge-tell-${age}` as BridgeStep;
    const card = BRIDGE_CARDS[step];
    const locked = (['jian', 'haewon', 'blind'] as const).find(person => has(bridgeTellWith(person, age)));
    const recorded = recordedDay(context, `bridge-tell-at-${age}`);
    const first = bankrupt + TELL_AFTER_BANKRUPT;
    // 돌아온 사람 기간이면 그 마무리 다음 거래일로 미룬다
    const after = returned && inReturned(first) ? returned.until + 1 : first;
    const day = recorded ?? pushed(after, Math.min(bankrupt + TELL_LATEST, lastDay), inReturned);
    const person = locked ?? partner;
    const told = person !== 'none' && context.some(id => id.startsWith(`bridge-tell-with-${person}:`) && id !== bridgeTellWith(person, age));
    if (!hasStep(step)) {
      const ok = day !== undefined && person !== 'none' && !told;
      if (!ok || !open(step, day, person, { marks: [bridgeTellWith(person, age), `bridge-tell-at-${age}:${day}`] })) {
        close(step, { day: day ?? first, minute: card.minute });
      }
    } else if (day !== undefined) bridgeDays.add(day);

    // 다2 뒤. 다2에서 열째 거래일, 그 말을 기억하는 한 장
    const afterStep = `bridge-tell-after-${age}` as BridgeStep;
    const answered = has(`bridge-tell-${age}:tell`) || has(`bridge-tell-${age}:hide`);
    if (answered && locked && day !== undefined && !hasStep(afterStep)) {
      const afterCard = BRIDGE_CARDS[afterStep];
      const next = pushed(day + TELL_AFTER_DAYS, lastDay);
      if (next === undefined || locked !== partner || !open(afterStep, next, locked)) {
        close(afterStep, { day: next ?? day + TELL_AFTER_DAYS, minute: afterCard.minute });
      }
    }
  }

  // 다5. 밀린 돈을 다 갚고 한 달 치가 남은 첫 저녁. 유예만 풀린 판(`cleared`)은 열지 않는다. 돌아온 사람 기간에도 연다
  // 마지막 파산 뒤의 완납부터 센다. 그 사이 다시 파산하면 그 완납은 버리고 다음 완납을 기다린다
  const settled = events.filter(item => item.kind === 'bankrupt' || item.kind === 'recovered')
    .map(item => ({ kind: item.kind, day: calendar.indexOf(item.date), minute: item.minute }))
    .sort((a, b) => a.day - b.day || a.minute - b.minute);
  const firstPaid = settled.find(item => item.kind === 'recovered');
  if ((BRIDGE_PAID_OFF_AGES as readonly number[]).includes(age) && firstPaid) {
    const step = `bridge-paid-off-${age}` as BridgeStep;
    const card = BRIDGE_CARDS[step];
    if (!hasStep(step)) {
      const costs = livingCosts(account);
      const month = costs.rent + costs.livingPerDay * 30;
      const lastRecord = account.days?.reduce((most, item) => Math.max(most, item.day), -1) ?? -1;
      let paid = false;
      let decided = false;
      let checked = firstPaid.day;
      for (let day = firstPaid.day; day <= lastDay; day++) {
        for (const item of settled) if (item.day === day) paid = item.kind === 'recovered';
        if (!paid || busy(day) || threeDays(day)) continue;
        const record = account.days?.find(item => item.day === day);
        if (record) checked = day;
        if (!record) {
          if (day > lastRecord) {
            pending?.push({ day, minute: card.minute });
            decided = true;
            break;
          }
          continue;
        }
        if (record.cash >= month && open(step, day, 'none')) {
          decided = true;
          break;
        }
      }
      // 장 끝까지 기록이 다 모였을 때만 마지막으로 살핀 저녁에 닫는다(다시 밀린 뒤 또 갚을 수 있다).
      // 그 저녁이 장 끝을 넘으면 장 끝 바로 전으로 당긴다
      const at = { day: checked, minute: card.minute };
      if (!decided && lastRecord >= lastDay) close(step, compareTime(at, deadline) < 0 ? at : { day: deadline.day, minute: deadline.minute - 1 });
    }
  }

  // 다4. 일도 돈도 없이 두 달. 67세(은퇴), 지원 결과를 기다리는 판, 돈이 넉넉한 판은 열지 않는다. 돌아온 사람 기간에도 연다
  if ((BRIDGE_AGES as readonly number[]).includes(age) && !account.retired) {
    const step = `bridge-two-months-${age}` as BridgeStep;
    const card = BRIDGE_CARDS[step];
    const prior = transitions.filter(item => item.age < age).at(-1);
    const idle = prior && prior.mode !== 'employed' ? start
      : transitions.find(item => item.age === age && item.mode !== 'employed')?.at.day;
    if (idle !== undefined && !hasStep(step)) {
      const waiting = (day: number) => employment?.applications.some(item => item.age === age && !item.deferred &&
        item.appliedAt.day <= day && (isActive(item.status) || (item.resultAt !== undefined && item.resultAt.day > day))) ?? false;
      const first = idle + TWO_MONTHS_DAY;
      const day = pushed(first, lastDay, waiting);
      const record = day === undefined ? undefined : account.days?.find(item => item.day === day);
      if (day === undefined) close(step, { day: first, minute: card.minute });
      else if (!record) pending?.push({ day, minute: card.minute });
      else {
        const costs = livingCosts(account);
        const month = costs.rent + costs.livingPerDay * 30;
        const ok = !workingAt(account, transitions, age, day) && record.total < month * TWO_MONTHS_MONTHS;
        // 앞 나이에 이 카드가 열린 적이 있다(답하지 못한 판도 본 것으로 센다)
        const again = context.some(id => {
          const seen = /^bridge-two-months-(\d+):(.+)$/.exec(id);
          return !!seen && Number(seen[1]) < age && seen[2] !== BRIDGE_CLOSED;
        });
        const marks = [...record.total <= 0 ? [BRIDGE_BROKE] : [], ...again ? [BRIDGE_TWO_MONTHS_AGAIN] : []];
        if (!ok || !open(step, day, 'none', { context: marks })) {
          close(step, { day, minute: card.minute });
        }
      }
    }
  }
  return plans;
}

function isActive(status: string): boolean {
  return status === 'applied' || status === 'interview' || status === 'waiting' || status === 'offered';
}

/** 숨은 기록에 남긴 날 번호(`<앞부분>:<날>`) */
function recordedDay(context: readonly string[], prefix: string): number | undefined {
  const id = context.find(item => item.startsWith(`${prefix}:`));
  return id === undefined ? undefined : Number(id.slice(prefix.length + 1));
}

/**
 * 돌아온 사람(35세 11-01 「다시 온 연락」, 45세 11-03 카페)이 진행 중인 날. 첫 카드에서 마무리 카드까지다.
 * 그 이야기가 열리는 판(첫 카드의 조건이 맞거나 이미 기록이 있다)에만 있다. 결혼식 갈래는 넣지 않는다.
 */
function returnedPeriod(age: number, context: readonly string[], env: BridgeEnv): { from: number; until: number } | undefined {
  const trigger = age === 35 ? 'returned-board' : age === 45 ? 'returned-cafe' : undefined;
  if (!trigger) return;
  const card = RETURNED_CARDS[trigger];
  const started = context.some(id => id.startsWith(`${trigger}:`));
  if (!started && !openFor(card, context)) return;
  const from = env.storyTiming(trigger)?.from.day;
  if (from === undefined) return;
  let until = from;
  for (const [step, item] of Object.entries(RETURNED_CARDS)) {
    if (item.age !== age || step.includes('wedding')) continue;
    const timing = env.storyTiming(step);
    if (timing) until = Math.max(until, timing.until.day);
  }
  return { from, until };
}

function openFor(card: { when?: StoryCond }, context: readonly string[]): boolean {
  return card.when === undefined || matchesStory(card.when, context);
}
