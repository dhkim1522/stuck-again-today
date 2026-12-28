import {
  BLIND_DATE_APRIL_OCCASIONAL_ART, BLIND_DATE_CARDS, BLIND_DATE_CLOSING_V3, BLIND_DATE_CLOSING_VISITS, BLIND_DATE_REUNION_V3, BLIND_DATE_RELATIONSHIP_LATE_TEXT, BLIND_DATE_RELATIONSHIP_RECALL,
  BLIND_DATE_RETIREMENT_COPY, BLIND_DATE_RETIREMENT_MEMORIES, BLIND_DATE_PERSONAL_COPY,
  BLIND_DATE_HOUSING_FOLLOW_UP_V3, BLIND_DATE_RETIREMENT_MEMORIES_V3, BLIND_DATE_RETIREMENT_WALK_EVENING, BLIND_DATE_RETIREMENT_WALK_EVENING_TEXT, BLIND_DATE_SOLO_HOUSING, BLIND_DATE_WEEKENDS,
  type BlindDateCardId,
} from '../data/blindDateCards.ts';
import { blindDateChoiceResultPlace } from '../data/resultPlaces.ts';
import { walkArtFor, walkDayArt } from './walkArt.ts';
import { EARLY_RETIREMENT_BLIND_DATE as RETIRE_OFFER_DATE } from '../data/stories/earlyRetirement.ts';
import { APRIL_END_KEY_FACT } from '../data/stories/returned.ts';
import { BLIND_DATE_STORY_PLACES } from '../data/storyPlaces.ts';
import { WEEKEND_PLACES, type WeekendPlace } from '../data/weekend.ts';
import { compareTime, type GameTime } from '../engine/clock.ts';
import { seasonOf } from '../engine/conditions.ts';
import type { LifeFact } from '../engine/chapterLife.ts';
import {
  blindDateFactId, blindDateMissedWindows, blindDateWindows, daysSinceReceived, RELATIONSHIP_REPLY_DAYS, resolveBlindDateChoice,
  type BlindDateChoice, type BlindDateDecision, type BlindDateStep, type BlindDateWindow,
} from '../engine/blindDateWindows.ts';
import { sync } from '../engine/player.ts';
import { isNewStoryMarket } from '../engine/storyConditions.ts';
import { blindDateReconnectKey, blindDateReconnectMemory } from './blindDatePresentation.ts';
import { appointmentSkipLabel } from './format.ts';
import { goToSleep, now, type ChoiceReceipt, type Game } from './game.ts';

export const BLIND_DATE_ID = 'blind-date';
const PERSON_ID = 'blind-date-match';

export type BlindDateCard = BlindDateCardId;
type WeekendStep = keyof typeof BLIND_DATE_WEEKENDS;
type Fact = Omit<LifeFact, 'chapter' | 'age'>;

function isWeekend(step: BlindDateStep): step is WeekendStep {
  return Object.hasOwn(BLIND_DATE_WEEKENDS, step);
}

function fact(id: string, kind: Fact['kind'], date: string, text: string): Fact {
  const reflection = id === blindDateFactId('retirement-reflection', 'yes') || id === blindDateFactId('retirement-reflection', 'missed');
  return { id, storyId: BLIND_DATE_ID, ...(reflection ? {} : { personId: PERSON_ID }), date, kind, text };
}

function openWindows(game: Game, at?: GameTime) {
  const life = game.life;
  return life ? blindDateWindows(life.age, game.account.startDay, life.deadline,
    life.facts.map(f => f.id), game.world.calendar, game.account, at ?? game.account.at) : [];
}

function active(window: BlindDateWindow, t: GameTime) {
  return compareTime(t, window.from) >= 0 && compareTime(t, window.until) < 0;
}

function cardWindow(game: Game, t: GameTime): (BlindDateWindow & { step: BlindDateCard }) | undefined {
  return openWindows(game, t).find((window): window is BlindDateWindow & { step: BlindDateCard } =>
    !isWeekend(window.step) && active(window, t));
}

export function blindDateCard(game: Game, t: GameTime): BlindDateCard | undefined {
  return cardWindow(game, t)?.step;
}

/** 45세 집 갈래의 55세 회상. life-v3 판은 각자 집을 갱신한 글(대본 9 나1) */
function housingMemories(game: Game) {
  return isNewStoryMarket(game.world.calendar) ? BLIND_DATE_RETIREMENT_MEMORIES_V3 : BLIND_DATE_RETIREMENT_MEMORIES;
}

function cardCopy(game: Game, step: BlindDateCard, window: BlindDateWindow) {
  const copy = BLIND_DATE_CARDS[step];
  if (step === 'closing-visit' && window.plan && window.plan !== 'together') {
    return BLIND_DATE_CLOSING_VISITS[window.plan];
  }
  if (step === 'closing-visit' && isNewStoryMarket(game.world.calendar)) return { ...copy, text: BLIND_DATE_CLOSING_V3.together };
  // life-v3 판의 29세 안부와 다시 만난 뒤의 연락(재주행 검수 3차 12·16)
  if (step === 'connection' && isNewStoryMarket(game.world.calendar)) return { ...copy, text: BLIND_DATE_REUNION_V3.connection };
  if (step === 'reunion-follow-up' && isNewStoryMarket(game.world.calendar)) return { ...copy, text: BLIND_DATE_REUNION_V3.reunionFollowUp };
  if ((step === 'tea' || step === 'reunion') && window.plan === 'walk') {
    return {
      ...copy, title: '같이 동네 한 바퀴', text: '차 대신 밖에서 만나기로 한 저녁이다. 함께 동네를 걸을까.',
      art: walkDayArt, actions: copy.actions.filter(action => action.choice !== true).map(action => action.choice === 'walk'
        ? { ...action, label: '같이 걷는다', confirmWalk: false } : action),
    };
  }
  if (step === 'closing') {
    const text = window.options.includes('together')
      ? isNewStoryMarket(game.world.calendar) ? BLIND_DATE_CLOSING_V3.invite : '처음 만났던 카페의 폐점 안내 사진이 왔다. 문을 닫기 전에 함께 들를까.'
      : '동네를 지나다가 처음 소개팅했던 카페의 폐점 안내를 봤다.';
    return { ...copy, text };
  }
  if (step === 'retirement') {
    if (window.exited || window.personal) {
      // 희망퇴직하고 나간 판(이야기 7)은 다음 날 아침의 문장, 그 밖에 회사를 떠난 판은 개인판 문장
      const { title, text, messageText, choices } = window.exited ? RETIRE_OFFER_DATE.retirement : BLIND_DATE_PERSONAL_COPY.retirement;
      return { ...copy, title, text: window.options.includes('walk') ? text : messageText,
        actions: copy.actions.map(action => {
          const replacement = choices[action.choice === 'walk' ? 'walk' : action.choice === 'message' ? 'message' : 'no'];
          return { ...action, ...replacement, after: replacement.fact };
        }) };
    }
    const walks = window.options.includes('walk');
    const retirementCopy = BLIND_DATE_RETIREMENT_COPY;
    const memory = window.housingMemory && housingMemories(game)[window.housingMemory].contact;
    return {
      ...copy, title: walks ? copy.title : retirementCopy.messageTitle,
      text: memory ? `${memory} ${walks ? retirementCopy.walkAfterMemory : retirementCopy.messageAfterMemory}`
        : walks ? copy.text : retirementCopy.messageText,
    };
  }
  if (step === 'retirement-walk') {
    // 새 판에서 회사에 다니는 판은 같은 날 저녁에 걷는다(#50). 회사를 떠난 판은 오전의 글 그대로다
    const evening = BLIND_DATE_RETIREMENT_WALK_EVENING;
    const text = window.evening ? BLIND_DATE_RETIREMENT_WALK_EVENING_TEXT : copy.text;
    const walked = window.exited ? RETIRE_OFFER_DATE.walk : window.personal
      ? window.evening ? evening.personalWalked : BLIND_DATE_PERSONAL_COPY.walk
      : window.evening ? evening.walked : undefined;
    if (!walked) return { ...copy, text };
    return { ...copy, text, actions: copy.actions.map(action => action.choice === 'walk'
      ? { ...action, fact: walked, after: walked } : action) };
  }
  if (step === 'retirement-reflection') {
    if (window.personal) {
      const { text, fact } = BLIND_DATE_PERSONAL_COPY.reflection;
      return { ...copy, text, actions: [{ ...copy.actions[0]!, fact, after: fact }] };
    }
    const memory = window.housingMemory && housingMemories(game)[window.housingMemory];
    const action = copy.actions[0]!;
    const text = memory ? `${BLIND_DATE_RETIREMENT_COPY.reflectionOpening} ${memory.reflection}` : copy.text;
    const fact = memory?.fact ?? action.fact;
    return { ...copy, text, actions: [{ ...action, fact, after: fact }] };
  }
  if (step === 'april' && !window.options.includes(true)) {
    return { ...copy, text: '예전에 만났던 사람에게 안부가 왔다. 앞으로도 어떻게 지내고 싶은지 서로 묻는다.', art: BLIND_DATE_APRIL_OCCASIONAL_ART };
  }
  if (step === 'housing' && !window.options.includes('view')) return BLIND_DATE_SOLO_HOUSING;
  if (step === 'housing-follow-up' && isNewStoryMarket(game.world.calendar)) {
    const v3 = BLIND_DATE_HOUSING_FOLLOW_UP_V3;
    return { ...copy, text: v3.text, actions: copy.actions.map(action =>
      action.choice === 'quote' || action.choice === 'defer' ? { ...action, ...v3.actions[action.choice] } : action) };
  }
  if (step === 'relationship') {
    // 카드는 주말 다음 날부터 남는다(새 판은 받은 지 42일까지, 15일째부터 답장을 미룬 문장). 눈 내린 산책길은 보는 날이 겨울일 때만 쓴다
    const recall = BLIND_DATE_RELATIONSHIP_RECALL;
    const today = now(game).day;
    const winter = seasonOf(game.world.calendar.dateOf(today)) === recall.season;
    const late = isNewStoryMarket(game.world.calendar) &&
      daysSinceReceived(game.world.calendar, window.from.day, today) >= RELATIONSHIP_REPLY_DAYS.late;
    return { ...copy, ...(winter ? { art: recall.art } : {}), ...(late ? { text: BLIND_DATE_RELATIONSHIP_LATE_TEXT } : {}) };
  }
  // 교제 중이던 판이 4월에 관계를 마치면 3편 「돌아온 사람」의 열쇠를 남긴다(life-v3 판만).
  if (step === 'april' && window.options.includes(true) && isNewStoryMarket(game.world.calendar)) {
    return { ...copy, actions: copy.actions.map(action => action.choice === 'end' ? { ...action, fact: APRIL_END_KEY_FACT } : action) };
  }
  return copy;
}

/** 35세 안부는 29세 기록을 앞에 붙인다. life-v3 판은 그 기록을 보낸 사람의 소개 한 문장으로 바꾼다(재주행 검수 3차 13) */
function reconnectText(game: Game, step: BlindDateCard, text: string) {
  if (step !== 'reconnect' || !game.life) return text;
  if (isNewStoryMarket(game.world.calendar)) {
    const key = blindDateReconnectKey(game.life.facts);
    return key ? `${BLIND_DATE_REUNION_V3.reconnectFrom[key]} ${BLIND_DATE_REUNION_V3.reconnectMessage}` : text;
  }
  const memory = blindDateReconnectMemory(game.life.facts);
  return memory ? `${memory} ${text}` : text;
}

export function blindDateCardDetails(game: Game, t: GameTime) {
  const window = cardWindow(game, t);
  if (!window || !game.life) return;
  const copy = cardCopy(game, window.step, window);
  const deadline = game.life.deadline;
  const actions = copy.actions.flatMap(action => {
    const decision = resolveBlindDateChoice(window, action.choice, t, deadline, Infinity);
    const picked = window.plan === 'walk' && action.choice === true ? 'walk' : action.choice;
    const resultPlace = isNewStoryMarket(game.world.calendar) && blindDateChoiceResultPlace(window.step, picked);
    return decision ? [{ ...action, cost: decision.cost, requiredCash: decision.requiredCash, minutes: decision.minutes,
      ...(resultPlace && { resultPlace }) }] : [];
  });
  const place = isNewStoryMarket(game.world.calendar) ? BLIND_DATE_STORY_PLACES[window.step] : undefined;
  return { ...copy, text: reconnectText(game, window.step, copy.text), id: window.step, from: window.from, actions, ...(place && { place }) };
}

export function blindDateUrgent(game: Game, t: GameTime): boolean {
  const window = cardWindow(game, t);
  return window !== undefined && window.until.day === t.day && window.until.minute - t.minute <= 60;
}

function weekendWindow(game: Game, t: GameTime): (BlindDateWindow & { step: WeekendStep }) | undefined {
  return openWindows(game).find((window): window is BlindDateWindow & { step: WeekendStep } =>
    isWeekend(window.step) && active(window, t));
}

export function blindDateWeekend(game: Game, t: GameTime) {
  const window = weekendWindow(game, t);
  if (!window || !game.life) return;
  const choice = window.step === 'weekend' ? true : 'walk';
  const decision = resolveBlindDateChoice(window, choice, t, game.life.deadline, Infinity);
  if (!decision) return;
  const { art, place } = BLIND_DATE_WEEKENDS[window.step];
  return {
    art: walkArtFor(art, t.minute, seasonOf(game.world.calendar.dateOf(t.day)), isNewStoryMarket(game.world.calendar)), place, cost: decision.cost, minutes: decision.minutes,
    affordable: !decision.requiredCash || game.account.cash >= decision.requiredCash,
    canReschedule: window.options.includes('reschedule'),
  };
}

function blindDateAppointment(game: Game, window: BlindDateWindow) {
  const { step, from, weekendDate } = window;
  const date = game.world.calendar.dateOf(from.day);
  if (isWeekend(step)) return {
    id: step, date: weekendDate ?? date,
    title: WEEKEND_PLACES[BLIND_DATE_WEEKENDS[step].place].title,
  };
  const card = cardCopy(game, step, window);
  const title = step === 'closing-visit' ? card.actions[0]!.label : card.title;
  return { id: step, date, title, minute: from.minute };
}

/** 확정된 만남만 실제 활동을 열 수 있는 기간 동안 일정에 올린다. */
export function blindDateAppointments(game: Game, t: GameTime) {
  return openWindows(game)
    .filter(window => window.promised && compareTime(t, window.until) < 0)
    .map(window => blindDateAppointment(game, window))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.minute ?? 0) - (b.minute ?? 0));
}

/** 감기가 같은 날의 예정된 이야기 시각을 지나치지 않게 한다. */
export function nextBlindDateMinute(game: Game, from: GameTime): number | undefined {
  const minutes = openWindows(game).filter(w => !isWeekend(w.step) && w.from.day === from.day && w.from.minute > from.minute)
    .map(w => w.from.minute);
  if (minutes.length) return Math.min(...minutes);
}

/** 오늘 열리거나 도착 시각까지 닫히는 선택. 남은 날에도 고를 수 있는 제안은 반복해서 알리지 않는다. */
export function blindDateSkipWarning(game: Game, from: GameTime, to: GameTime): string | undefined {
  const windows = openWindows(game).filter(w => compareTime(from, w.until) < 0 &&
    (compareTime(w.from, to) < 0 && w.from.day === from.day || compareTime(w.until, to) <= 0));
  const appointment = windows.find(w => w.step === 'weekend') ?? windows.find(w => isWeekend(w.step)) ?? windows.find(w => w.promised);
  if (appointment) return appointmentSkipLabel(blindDateAppointment(game, appointment), game.world.calendar.dateOf(from.day));
  const reflection = windows.find(w => w.step === 'retirement-reflection');
  if (reflection) return reflection.personal ? BLIND_DATE_PERSONAL_COPY.warning : BLIND_DATE_RETIREMENT_COPY.reflectionWarning;
  if (windows.length) return '소개팅 이야기에서 고를 수 있는 선택이 있어요.';
}

/** 장을 떠날 때 기회가 지나갔다는 결과만 남긴다. */
export function blindDateFinalFacts(game: Game, t: GameTime): LifeFact[] {
  const life = game.life;
  if (!life) return [];
  return blindDateMissedWindows(openWindows(game), t).map(w => ({
    ...fact(blindDateFactId(w.step, 'missed'), 'result',
      w.weekendDate ?? game.world.calendar.dateOf(Math.min(t.day, w.until.day)), w.missed),
    chapter: life.chapter, age: life.age,
  }));
}

function pay(game: Game, { cost, payAt }: BlindDateDecision, label: string) {
  game.account.cash -= cost;
  game.account.flow -= cost;
  game.account.ledger.push({ ...payAt, kind: 'card', amount: -cost, card: BLIND_DATE_ID, note: label });
}

function storyInput(step: BlindDateStep, at: GameTime, choice: BlindDateChoice) {
  return typeof choice === 'boolean' ? { kind: 'story' as const, at, step, accept: choice }
    : { kind: 'story' as const, at, step, option: choice };
}

export async function chooseBlindDateCard(game: Game, id: BlindDateCard, choice: BlindDateChoice):
Promise<(ChoiceReceipt & { after?: string }) | undefined> {
  const from = now(game);
  const life = game.life;
  const window = cardWindow(game, from);
  if (!life || window?.step !== id) return;
  const copy = cardCopy(game, id, window);
  const legacyChoice = choice === true && id === 'offer' ? 'first'
    : choice === true && (id === 'contact' || id === 'reconnect') ? 'tea' : choice;
  const action = copy.actions.find(item => item.choice === legacyChoice);
  const legacyContinue = id === 'continue' && choice === true;
  if (!action && !legacyContinue) return;
  const decision = resolveBlindDateChoice(window, choice, from, life.deadline, game.account.cash);
  if (!decision) return;

  const text = action?.fact ?? '차를 마신 뒤에도 다시 만나기로 했다.';
  const accepted = await life.commit(fact(decision.id, decision.kind, game.world.calendar.dateOf(from.day), text), draft => {
    sync(draft.account, draft.world, from);
    if (decision.requiredCash && draft.account.cash < decision.requiredCash) return false;
    if (decision.cost) pay(draft, decision, action?.label ?? copy.title);
    if (decision.minutes) {
      draft.clock = { ...draft.clock, game: decision.to, real: Date.now() };
      sync(draft.account, draft.world, decision.to);
    }
  }, storyInput(id, from, choice));
  if (accepted) return { from, to: decision.to, minutes: decision.minutes, cash: decision.cost ? -decision.cost : 0, after: action?.after };
}

export function declinedWeekendFact(game: Game, at: GameTime, id?: string) {
  const window = weekendWindow(game, at);
  if (window) return fact(id ?? blindDateFactId(window.step, 'no'), 'choice', game.world.calendar.dateOf(at.day), BLIND_DATE_WEEKENDS[window.step].declined);
}

export async function chooseBlindDateWeekend(game: Game, place?: WeekendPlace): Promise<GameTime | undefined> {
  const life = game.life;
  const from = now(game);
  const window = weekendWindow(game, from);
  if (!life || !window) return;
  const copy = BLIND_DATE_WEEKENDS[window.step];
  const meet = place === copy.place;
  if (!meet && (place === 'blind-date' || place === 'blind-date-walk')) return;
  const choice = meet ? window.step === 'weekend' ? true : 'walk' : false;
  const decision = resolveBlindDateChoice(window, choice, from, life.deadline, game.account.cash);
  if (!decision?.weekend) return;
  const date = meet && decision.date ? decision.date : game.world.calendar.dateOf(from.day);
  const record = !meet && (place === 'home' || place === 'park')
    ? { kind: 'story' as const, step: window.step, at: from, accept: false as const, weekendAlternative: true as const }
    : storyInput(window.step, from, choice);
  let slept: GameTime | undefined;
  const accepted = await life.commit(fact(decision.id, decision.kind, date, meet ? copy.done : copy.declined), draft => {
    sync(draft.account, draft.world, from);
    if (decision.requiredCash && draft.account.cash < decision.requiredCash) return false;
    slept = goToSleep(draft, { day: from.day, weekendPlace: place, weekendAppointment: true });
    if (!slept) return false;
    if (decision.cost) pay(draft, decision, '소개팅');
  }, record);
  if (accepted) return slept;
}

export async function rescheduleBlindDateWeekend(game: Game): Promise<boolean> {
  const life = game.life;
  const from = now(game);
  const window = weekendWindow(game, from);
  if (!life || !window) return false;
  const decision = resolveBlindDateChoice(window, 'reschedule', from, life.deadline, game.account.cash);
  return !!decision && life.commit(fact(decision.id, decision.kind, game.world.calendar.dateOf(from.day),
    '다음 주말에 걷기로 일정을 다시 잡았다.'), undefined, storyInput(window.step, from, 'reschedule'));
}
