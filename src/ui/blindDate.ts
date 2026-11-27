import offerArt from '../assets/events/lifeBlindDateOffer.jpg';
import meetArt from '../assets/events/lifeBlindDateMeet.jpg';
import messageArt from '../assets/events/lifeMessages.jpg';
import { TIME } from '../data/time.ts';
import { WEEKEND_PLACES, type WeekendPlace } from '../data/weekend.ts';
import { epochDayToDate } from '../engine/calendar.ts';
import { advance, compareTime, type GameTime } from '../engine/clock.ts';
import type { LifeFact } from '../engine/chapterLife.ts';
import { BLIND_DATE_DAYS as D } from '../engine/chapterEvents.ts';
import { sync } from '../engine/player.ts';
import { canChooseWeekend, goToSleep, now, type ChoiceReceipt, type Game } from './game.ts';

export const BLIND_DATE_ID = 'blind-date';
const PERSON_ID = 'blind-date-match';
const FIRST = { cost: 18_000, minutes: 120 };
const TEA = { cost: 12_000, minutes: 60 };

const CARDS = {
  offer: {
    title: '동기가 소개팅을 제안했다',
    text: '점심을 먹고 나오는데 동기가 아는 사람을 소개해 주겠다고 한다. 이번 주말에 시간이 있냐고 묻는다.',
    art: offerArt,
    yes: '나간다', no: '사양한다',
    accepted: '동기의 소개로 주말에 만나기로 했다.', declined: '동기의 소개팅 제안을 사양했다.',
  },
  contact: {
    title: '잘 들어갔냐는 연락이 왔다',
    text: '주말에 만난 사람에게 메시지가 왔다. 다음에는 천천히 차라도 마시자고 한다.',
    art: messageArt,
    yes: '다시 만난다', no: '인사하고 마친다',
    accepted: '소개로 만난 사람과 다시 만나기로 했다.', declined: '첫 만남 뒤 인사를 건네고 연락을 마쳤다.',
  },
  tea: {
    title: '같이 차 마시기',
    text: '주말에 만난 사람과 차를 마시기로 한 저녁이다.',
    art: meetArt,
    yes: '같이 차 마시기', no: '오늘은 못 간다',
    accepted: '소개로 만난 사람과 다시 차를 마셨다.', declined: '다시 만나기로 했지만 그날은 가지 못했다.',
    after: '지난번에 못 다 한 얘기를 이어 갔다. 차가 식은 것도 모르고 한참 앉아 있었다.',
    ...TEA,
  },
  continue: {
    title: '다음 주말에도 볼까',
    text: '지난번에 못 다 한 이야기가 생각나던 참에 메시지가 왔다. 다음에 또 보자고 한다.',
    art: messageArt,
    yes: '다시 약속한다', no: '여기서 마친다',
    accepted: '차를 마신 뒤에도 다시 만나기로 했다.', declined: '두 번째 만남 뒤 연락을 마쳤다.',
  },
  reconnect: {
    title: '오랜만에 안부가 왔다',
    text: '예전에 만난 사람에게 메시지가 왔다. “오늘 그 카페 앞을 지나는데 메뉴판을 세 번 읽었다던 얘기가 생각났어요. 오랜만에 차 한잔할래요?”',
    yes: '시간을 낸다', no: '안부만 전한다',
    accepted: '오랜만에 온 연락에 답하고 다시 만나기로 했다.', declined: '오랜만에 온 연락에 안부를 전했다.',
  },
  reunion: {
    title: '오랜만에 차 한 잔',
    text: '다시 차를 마시기로 한 저녁이다. 약속 장소는 예전에 갔던 카페다.',
    art: meetArt,
    yes: '같이 차 마시기', no: '오늘은 못 간다',
    accepted: '예전에 소개로 만났던 사람과 오랜만에 차를 마셨다.', declined: '다시 잡은 약속에 가지 못했다.',
    after: '오래 지나 다시 마주 앉았다. 메뉴판은 그대로였다.',
    ...TEA,
  },
} as const;

export type BlindDateCard = keyof typeof CARDS;
type Card = { title: string; text: string; art?: string; yes: string; no: string; accepted: string; declined: string; after?: string; cost?: number; minutes?: number };
export function blindDateCardDetails(id: BlindDateCard): Card { return CARDS[id]; }

type Fact = Omit<LifeFact, 'chapter' | 'age'>;
type Result = 'yes' | 'no' | 'missed';
type Step = BlindDateCard | 'weekend';
const factId = (step: Step, result: Result) => `${BLIND_DATE_ID}-${step}-${result}`;

function has(game: Game, step: Step, result: Result): boolean {
  return game.life?.facts.some(f => f.id === factId(step, result)) ?? false;
}

function fact(step: Step, result: Result, kind: Fact['kind'], date: string, text: string): Fact {
  return { id: factId(step, result), storyId: BLIND_DATE_ID, personId: PERSON_ID, date, kind, text };
}

interface Window {
  step: Step;
  from: GameTime;
  until: GameTime;
  missed: string;
  promised?: boolean;
}

function openWindows(game: Game): Window[] {
  const life = game.life;
  if (!life) return [];
  const start = game.account.startDay;
  const at = (offset: number, minute: number): GameTime => ({ day: start + offset, minute });
  const windows: Window[] = [];
  if (life.age === 29) {
    windows.push({ step: 'offer', from: at(D.offer, 12 * 60 + 30), until: at(D.weekend, TIME.afterClose),
      missed: '소개팅 제안은 확인하지 못한 채 지나갔다.' });
    if (has(game, 'offer', 'yes')) windows.push({ step: 'weekend', from: at(D.weekend, TIME.afterClose), until: at(D.contact, TIME.wakeMinute),
      missed: '주말에 만나기로 했지만 약속은 이루어지지 않았다.', promised: true });
    if (has(game, 'weekend', 'yes')) windows.push({ step: 'contact', from: at(D.contact, TIME.preOpen), until: at(D.tea, 18 * 60),
      missed: '첫 만남 뒤에 온 연락은 확인하지 못한 채 지나갔다.' });
    if (has(game, 'contact', 'yes')) windows.push({ step: 'tea', from: at(D.tea, 18 * 60), until: at(D.tea, TIME.afterClose),
      missed: '다시 만나기로 했지만 약속은 이루어지지 않았다.', promised: true });
    if (has(game, 'tea', 'yes')) windows.push({ step: 'continue', from: at(D.followUp, TIME.preOpen), until: life.deadline,
      missed: '두 번째 만남 뒤에 온 연락은 확인하지 못한 채 지나갔다.' });
  }
  if (life.age === 35 && has(game, 'weekend', 'yes') && !has(game, 'contact', 'no') && !has(game, 'continue', 'no')) {
    windows.push({ step: 'reconnect', from: at(D.reconnect, TIME.preOpen), until: at(D.reunion, 18 * 60),
      missed: '오랜만에 온 연락은 확인하지 못한 채 지나갔다.' });
    if (has(game, 'reconnect', 'yes')) windows.push({ step: 'reunion', from: at(D.reunion, 18 * 60), until: at(D.reunion, TIME.afterClose),
      missed: '오랜만에 만나기로 한 약속은 이루어지지 않았다.', promised: true });
  }
  return windows.filter(({ step }) => !has(game, step, 'yes') && !has(game, step, 'no'));
}

function activeWindow(game: Game, t: GameTime) {
  return openWindows(game).find(w => compareTime(t, w.from) >= 0 && compareTime(t, w.until) < 0);
}

export function blindDateCard(game: Game, t: GameTime): BlindDateCard | undefined {
  const step = activeWindow(game, t)?.step;
  if (step !== 'weekend') return step;
}

export function blindDateUrgent(game: Game, t: GameTime): boolean {
  const window = activeWindow(game, t);
  return window !== undefined && window.step !== 'weekend' &&
    window.until.day === t.day && window.until.minute - t.minute <= 60;
}

export function blindDateWeekend(game: Game, t: GameTime) {
  if (activeWindow(game, t)?.step === 'weekend') return { ...FIRST, art: meetArt };
}

function weekendDate(game: Game, day: number): string {
  return epochDayToDate(game.world.calendar.epochDayOf(day) + 1);
}

/** 확정된 만남만 실제 활동을 열 수 있는 기간 동안 일정에 올린다. */
export function blindDateAppointments(game: Game, t: GameTime) {
  const life = game.life;
  if (!life || compareTime(t, life.deadline) >= 0) return [];
  return openWindows(game)
    .filter(window => window.promised && !has(game, window.step, 'missed') &&
      compareTime(t, window.until) < 0 && compareTime(window.from, life.deadline) < 0 &&
      (window.step !== 'weekend' || canChooseWeekend(game, window.from)))
    .map(({ step, from }) => step === 'weekend'
      ? { id: step, date: weekendDate(game, from.day), title: WEEKEND_PLACES[BLIND_DATE_ID].title }
      : { id: step, date: game.world.calendar.dateOf(from.day), title: CARDS[step].title, minute: from.minute })
    .sort((a, b) => a.date.localeCompare(b.date) || (a.minute ?? 0) - (b.minute ?? 0));
}

/** 감기가 같은 날의 예정된 이야기 시각을 지나치지 않게 한다. */
export function nextBlindDateMinute(game: Game, from: GameTime): number | undefined {
  return openWindows(game).find(w => w.step !== 'weekend' && w.from.day === from.day && w.from.minute > from.minute)?.from.minute;
}

/** 오늘 열리거나 도착 시각까지 닫히는 선택. 남은 날에도 고를 수 있는 제안은 반복해서 알리지 않는다. */
export function blindDateSkipWarning(game: Game, from: GameTime, to: GameTime): string | undefined {
  const window = openWindows(game).find(w => compareTime(from, w.until) < 0 &&
    (compareTime(w.from, to) < 0 && w.from.day === from.day || compareTime(w.until, to) <= 0));
  if (window?.step === 'weekend') return '주말에 소개팅 약속이 있어요.';
  if (window?.promised) return '오늘 만나기로 한 약속이 있어요.';
  if (window) return '소개팅 이야기에서 고를 수 있는 선택이 있어요.';
}

/** 장을 떠날 때 기회가 지나갔다는 결과만 남긴다. */
export function blindDateFinalFacts(game: Game, t: GameTime): LifeFact[] {
  const life = game.life;
  if (!life) return [];
  return openWindows(game).filter(w => w.promised || compareTime(t, w.from) >= 0).map(w => ({
    ...fact(w.step, 'missed', 'result', game.world.calendar.dateOf(Math.min(t.day, w.until.day)), w.missed),
    chapter: life.chapter, age: life.age,
  }));
}

function pay(game: Game, t: GameTime, cost: number, label: string) {
  game.account.cash -= cost;
  game.account.flow -= cost;
  game.account.ledger.push({ ...t, kind: 'card', amount: -cost, card: BLIND_DATE_ID, note: label });
}

export async function chooseBlindDateCard(game: Game, id: BlindDateCard, accept: boolean): Promise<ChoiceReceipt | undefined> {
  const from = now(game);
  if (!game.life || blindDateCard(game, from) !== id) return;
  const def = blindDateCardDetails(id);
  const cost = accept ? def.cost ?? 0 : 0;
  const minutes = accept ? def.minutes ?? 0 : 0;
  const to = advance(from, minutes);
  if (cost > 0 && compareTime(to, game.life.deadline) >= 0) return;

  const accepted = await game.life.commit(fact(id, accept ? 'yes' : 'no', minutes ? 'activity' : 'choice',
    game.world.calendar.dateOf(from.day), accept ? def.accepted : def.declined), minutes ? draft => {
    sync(draft.account, draft.world, from);
    if (draft.account.cash < cost) return false;
    pay(draft, from, cost, def.title);
    draft.clock = { ...draft.clock, game: to, real: Date.now() };
    sync(draft.account, draft.world, to);
  } : undefined);
  if (accepted) return { from, to, minutes, cash: cost ? -cost : 0 };
}

export async function chooseBlindDateWeekend(game: Game, place?: WeekendPlace): Promise<GameTime | undefined> {
  const life = game.life;
  const from = now(game);
  if (!life || !blindDateWeekend(game, from)) return;
  const meet = place === BLIND_DATE_ID;
  if (meet && game.account.cash < FIRST.cost) return;
  const saturday = weekendDate(game, from.day);
  const text = meet ? '소개로 한 사람을 만났다.' : '예정된 소개팅에는 나가지 않고 주말을 보냈다.';
  let slept: GameTime | undefined;
  const accepted = await life.commit(fact('weekend', meet ? 'yes' : 'no', meet ? 'activity' : 'choice',
    meet ? saturday : game.world.calendar.dateOf(from.day), text), draft => {
    slept = goToSleep(draft, { day: from.day, weekendPlace: place });
    if (!slept) return false;
    if (meet) pay(draft, draft.clock.game, FIRST.cost, '소개팅');
  });
  if (accepted) return slept;
}
