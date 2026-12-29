// 이야기 3 「돌아온 사람」(life-v3 판). 대본 docs/game-2.0/revamp/stories/3-returned.md의 결말표를 첫 카드부터 따라간다.
import { describe, expect, it } from 'vitest';
import { seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import {
  REUNION_DATING, RUNNING_DATING, RUNNING_ENDED, REUNION_STORY, RUNNING_STORY,
} from '../data/romanceStoryCopy.ts';
import {
  RETURNED_AGAIN, RETURNED_PARTNER_BLIND, RETURNED_PARTNER_HAEWON, RETURNED_PARTNER_NONE,
} from '../data/stories/returned.ts';
import { TIME } from '../data/time.ts';
import { blindDateRelationship } from './blindDateWindows.ts';
import { chapterDeadline, LIFE_AGES } from './chapterLife.ts';
import { openChapterMarket } from './chapterMarket.ts';
import { compareTime, type GameTime } from './clock.ts';
import {
  bundleActive, bundleFactStep, bundleWindows, resolveBundleChoice, storyAutoFacts, type BundleChoice, type BundleWindow,
} from './lifeStoryBundle.ts';
import { newAccount } from './player.ts';
import { canStartRelationship } from './romanceRelationships.ts';

const SEED = '0123456789abcdef0123456789abcdef';
const markets = seededLifeMarketsV3(SEED);

type Age = (typeof LIFE_AGES)[number];
/** 기록 앞부분(`returned-contact`)마다 고를 버튼. `miss`는 답하지 않고 넘긴다. */
type Plan = Record<string, BundleChoice | 'miss'>;
type Shown = { step: string; title: string; text: string; art: string; choices: readonly string[]; date: string };

/** 시각을 앞으로 옮기며 엔진이 보여 주는 「돌아온 사람」 카드를 계획대로 고르거나 넘긴다. */
function play(age: Age, facts: readonly string[], plan: Plan) {
  const { world, entryDay } = openChapterMarket(markets[LIFE_AGES.indexOf(age)]!);
  const { calendar } = world;
  const deadline = chapterDeadline(calendar, entryDay);
  const account = { ...newAccount(world, calendar.dateOf(entryDay)), startDay: entryDay };
  const ids = [...facts];
  const shown: Shown[] = [];
  const results: Record<string, string> = {};
  const overlaps: string[] = [];
  const others: string[] = [];
  let at: GameTime = { day: entryDay, minute: TIME.wakeMinute };
  const all = (time: GameTime) => bundleWindows(age, { ...account, at: time }, deadline, ids, calendar, undefined, time);
  const ours = (windows: readonly BundleWindow[]) => windows.filter(window => window.card.story === 'returned');
  for (let guard = 0; guard < 400; guard++) {
    for (const fact of storyAutoFacts(age, { ...account, at }, deadline, ids, calendar, at)) {
      ids.push(fact.id);
      if (fact.text) results[fact.id] = fact.text;
    }
    const everything = all(at);
    const windows = ours(everything);
    const active = windows.filter(window => bundleActive(window, at));
    if (active.length > 1) overlaps.push(`${calendar.dateOf(at.day)} ${active.map(window => window.step).join(',')}`);
    for (const window of active) {
      if (shown.some(card => card.step === window.step)) continue;
      shown.push({ step: window.step, title: window.card.title, text: window.card.text, art: window.card.art, choices: window.choices,
        date: calendar.dateOf(window.from.day) });
      for (const other of everything) {
        if (other.card.story !== 'returned' && !other.weekendDate && bundleActive(other, window.from)) {
          others.push(`${window.step}~${other.step}`);
        }
      }
    }
    const pick = active.find(window => {
      const choice = plan[bundleFactStep(window.step)];
      if (choice === undefined) throw new Error(`계획에 없는 카드 ${window.step}`);
      return choice !== 'miss';
    });
    if (pick) {
      const choice = plan[bundleFactStep(pick.step)] as BundleChoice;
      expect(pick.choices, pick.step).toContain(choice);
      const decision = resolveBundleChoice(pick, choice, at, deadline)!;
      expect(decision, pick.step).toBeDefined();
      ids.push(decision.id);
      results[decision.id] = decision.action.fact;
      at = decision.to;
      continue;
    }
    const next = windows.flatMap(window => [window.from, window.until])
      .filter(time => compareTime(time, at) > 0 && compareTime(time, deadline) < 0)
      .sort(compareTime)[0];
    if (!next) break;
    at = next;
  }
  const story = ids.filter(id => id.startsWith('returned-'));
  return { ids, story, shown, results, overlaps, others, steps: shown.map(card => card.step) };
}

const JIAN = [RUNNING_DATING, RUNNING_ENDED];
const WITH_HAEWON = [...JIAN, REUNION_DATING];
const WITH_BLIND = [...JIAN, 'blind-date-weekend-yes', 'blind-date-relationship-dating'];

/** 대본 5절 결말표. 지안 판 13결말(아는 둘로 나뉜 줄 포함). */
const endings: { name: string; facts: readonly string[]; plan: Plan; steps: string[]; ended?: boolean; back?: boolean }[] = [
  { name: '가. 말하고 받아 옴', facts: WITH_HAEWON,
    plan: { 'returned-board': 'seen', 'returned-contact': 'reply', 'returned-tell': 'tell', 'returned-second': 'go',
      'returned-rain-ex': 'let', 'returned-after': 'seen' },
    steps: ['returned-board', 'returned-contact', 'returned-tell', 'returned-second', 'returned-rain-ex', 'returned-after'] },
  { name: '나. 들키고 털어놓음', facts: WITH_HAEWON,
    plan: { 'returned-board': 'seen', 'returned-contact': 'reply', 'returned-tell': 'hide', 'returned-seen': 'truth',
      'returned-rain-ex': 'let', 'returned-after': 'seen' },
    steps: ['returned-board', 'returned-contact', 'returned-tell', 'returned-seen', 'returned-rain-ex', 'returned-after'] },
  { name: '다. 헤어지고 돌아감', facts: WITH_HAEWON, ended: true, back: true,
    plan: { 'returned-board': 'seen', 'returned-contact': 'reply', 'returned-tell': 'tell', 'returned-second': 'go',
      'returned-rain-ex': 'hold', 'returned-confess': 'break', 'returned-answer': 'seen', 'returned-again': 'go' },
    steps: ['returned-board', 'returned-contact', 'returned-tell', 'returned-second', 'returned-rain-ex', 'returned-confess',
      'returned-answer', 'returned-again'] },
  { name: '자. 헤어지고 못 나감', facts: WITH_HAEWON, ended: true,
    plan: { 'returned-board': 'seen', 'returned-contact': 'reply', 'returned-tell': 'tell', 'returned-second': 'go',
      'returned-rain-ex': 'hold', 'returned-confess': 'break', 'returned-answer': 'seen', 'returned-again': 'miss' },
    steps: ['returned-board', 'returned-contact', 'returned-tell', 'returned-second', 'returned-rain-ex', 'returned-confess',
      'returned-answer', 'returned-again'] },
  { name: '차. 못 간다고 답함', facts: WITH_HAEWON,
    plan: { 'returned-board': 'seen', 'returned-contact': 'reply', 'returned-tell': 'tell', 'returned-second': 'go',
      'returned-rain-ex': 'hold', 'returned-confess': 'stay', 'returned-answer': 'seen', 'returned-settle': 'take' },
    steps: ['returned-board', 'returned-contact', 'returned-tell', 'returned-second', 'returned-rain-ex', 'returned-confess',
      'returned-answer', 'returned-settle'] },
  { name: '카. 말하러 나가지 못함', facts: WITH_HAEWON,
    plan: { 'returned-board': 'seen', 'returned-contact': 'reply', 'returned-tell': 'tell', 'returned-second': 'go',
      'returned-rain-ex': 'hold', 'returned-confess': 'miss', 'returned-settle': 'take' },
    steps: ['returned-board', 'returned-contact', 'returned-tell', 'returned-second', 'returned-rain-ex', 'returned-confess',
      'returned-settle'] },
  { name: '라. 정류장에서 붙잡음', facts: WITH_HAEWON,
    plan: { 'returned-board': 'seen', 'returned-contact': 'reply', 'returned-tell': 'hide', 'returned-seen': 'lie',
      'returned-rain-partner': 'hold', 'returned-after': 'seen' },
    steps: ['returned-board', 'returned-contact', 'returned-tell', 'returned-seen', 'returned-rain-partner', 'returned-after'] },
  { name: '마. 버스가 떠남', facts: WITH_HAEWON, ended: true,
    plan: { 'returned-board': 'seen', 'returned-contact': 'reply', 'returned-tell': 'hide', 'returned-seen': 'lie',
      'returned-rain-partner': 'let', 'returned-after': 'seen' },
    steps: ['returned-board', 'returned-contact', 'returned-tell', 'returned-seen', 'returned-rain-partner', 'returned-after'] },
  { name: '파. 건너가지 못함', facts: WITH_HAEWON,
    plan: { 'returned-board': 'seen', 'returned-contact': 'reply', 'returned-tell': 'hide', 'returned-seen': 'lie',
      'returned-rain-partner': 'miss', 'returned-after': 'seen' },
    steps: ['returned-board', 'returned-contact', 'returned-tell', 'returned-seen', 'returned-rain-partner', 'returned-after'] },
  { name: '바. 우산을 두고 옴', facts: JIAN, back: true,
    plan: { 'returned-board': 'seen', 'returned-contact': 'reply', 'returned-second': 'go', 'returned-rain-ex': 'hold',
      'returned-after': 'seen', 'returned-again': 'go' },
    steps: ['returned-board', 'returned-contact', 'returned-second', 'returned-rain-ex', 'returned-after', 'returned-again'] },
  { name: '타. 두고 오고 못 나감', facts: JIAN,
    plan: { 'returned-board': 'seen', 'returned-contact': 'reply', 'returned-second': 'go', 'returned-rain-ex': 'hold',
      'returned-after': 'seen', 'returned-again': 'miss' },
    steps: ['returned-board', 'returned-contact', 'returned-second', 'returned-rain-ex', 'returned-after', 'returned-again'] },
  { name: '사. 우산을 받음', facts: JIAN,
    plan: { 'returned-board': 'seen', 'returned-contact': 'reply', 'returned-second': 'go', 'returned-rain-ex': 'let',
      'returned-after': 'seen' },
    steps: ['returned-board', 'returned-contact', 'returned-second', 'returned-rain-ex', 'returned-after'] },
  { name: '아. 경비실', facts: JIAN,
    plan: { 'returned-board': 'seen', 'returned-contact': 'reply', 'returned-second': 'desk', 'returned-left': 'take' },
    steps: ['returned-board', 'returned-contact', 'returned-second', 'returned-left'] },
  { name: '아. 경비실(찾지 않음)', facts: WITH_HAEWON,
    plan: { 'returned-board': 'seen', 'returned-contact': 'reply', 'returned-tell': 'tell', 'returned-second': 'desk',
      'returned-left': 'miss' },
    steps: ['returned-board', 'returned-contact', 'returned-tell', 'returned-second', 'returned-left'] },
];

describe('35세 지안 판', () => {
  it.each(endings)('$name', ({ facts, plan, steps, ended, back }) => {
    const run = play(35, facts, plan);
    expect(run.steps).toEqual(steps);
    expect(run.overlaps).toEqual([]);
    expect(run.others).toEqual([]);
    for (const [step, choice] of Object.entries(plan)) expect(run.story).toContain(`${step}:${choice === 'miss' ? 'missed' : choice}`);
    // 지금 사람과 끝나는 판은 버튼으로 고른 판뿐이고, 지안과 다시 만나는 판은 `returned-again:go`뿐이다.
    expect(canStartRelationship(REUNION_STORY, run.ids)).toBe(!back);
    expect(canStartRelationship('blind-date', run.ids)).toBe(!back && (ended || !facts.includes(REUNION_DATING)));
    expect(run.ids.includes(RETURNED_AGAIN)).toBe(!!back);
    expect(canStartRelationship(RUNNING_STORY, run.ids)).toBe(!facts.includes(REUNION_DATING) || !!ended);
  });

  it('지금 사람은 첫 메시지가 열릴 때 정해지고 소개팅 상대 판의 문장으로 바뀐다', () => {
    const haewon = play(35, WITH_HAEWON, endings[1]!.plan);
    expect(haewon.story).toContain(RETURNED_PARTNER_HAEWON);
    const blind = play(35, WITH_BLIND, endings[1]!.plan);
    expect(blind.story).toContain(RETURNED_PARTNER_BLIND);
    expect(blind.shown.find(card => card.step === 'returned-tell')).toMatchObject({ title: '밤의 통화' });
    expect(blind.shown.find(card => card.step === 'returned-seen')).toMatchObject({ title: '탁자 위의 알림' });
    expect(blind.shown.map(card => card.text).join('\n')).not.toContain('해원');
    const none = play(35, JIAN, endings[11]!.plan);
    expect(none.story).toContain(RETURNED_PARTNER_NONE);
    expect(none.shown.map(card => card.text).join('\n')).not.toContain('해원');
  });

  it('들킨 알림은 식탁·카페 판이 같은 그림이고, 빈 맞은편 자리는 식당 판이 식당 탁자, 카페 판이 찻잔 그림이며, 마주 앉은 장면은 저녁상·메시지 그림을 둔다', () => {
    const art = (run: ReturnType<typeof play>) => Object.fromEntries(run.shown.map(card => [card.step, card.art]));
    expect(art(play(35, WITH_HAEWON, endings[1]!.plan))['returned-seen']).toBe('returned-table-alert');
    expect(art(play(35, WITH_BLIND, endings[1]!.plan))['returned-seen']).toBe('returned-table-alert');
    for (const index of [2, 4]) {
      expect(art(play(35, WITH_HAEWON, endings[index]!.plan))).toMatchObject({ 'returned-confess': 'dinner-story', 'returned-answer': 'returned-empty-seat-diner' });
      expect(art(play(35, WITH_BLIND, endings[index]!.plan))).toMatchObject({ 'returned-confess': 'messages', 'returned-answer': 'returned-empty-seat' });
    }
    const stay = play(35, WITH_HAEWON, endings[4]!.plan).shown.find(card => card.step === 'returned-answer')!;
    expect(stay.title).toBe('내려놓은 젓가락');
  });

  it('소개팅 상대와 사귀던 판이 헤어지면 소개팅 관계가 끝나고, 놓쳐서는 끝나지 않는다', () => {
    const broke = play(35, WITH_BLIND, endings[2]!.plan);
    expect(blindDateRelationship(broke.ids)).toBe('ended');
    const bus = play(35, WITH_BLIND, endings[7]!.plan);
    expect(blindDateRelationship(bus.ids)).toBe('ended');
    for (const index of [4, 5, 6, 8]) expect(blindDateRelationship(play(35, WITH_BLIND, endings[index]!.plan).ids)).toBe('dating');
  });

  it('게시판을 보지 않으면 메시지가 본 일을 말하지 않는다', () => {
    const run = play(35, JIAN, { ...endings[11]!.plan, 'returned-board': 'miss' });
    expect(run.story).toContain('returned-board:missed');
    expect(run.shown.find(card => card.step === 'returned-contact')!.text).not.toContain('게시판 앞에 서 있는 거 봤어');
  });

  it('지금 사람이 있는데 첫 메시지를 놓치면 통화 없이 식탁의 알림으로 간다', () => {
    const run = play(35, WITH_HAEWON, {
      'returned-board': 'seen', 'returned-contact': 'miss', 'returned-seen': 'miss', 'returned-rain-partner': 'miss',
      'returned-after': 'seen',
    });
    expect(run.steps).toEqual(['returned-board', 'returned-contact', 'returned-seen', 'returned-rain-partner', 'returned-after']);
    expect(run.story).toContain('returned-rain-partner:missed');
    expect(blindDateRelationship(run.ids)).toBe('none');
    expect(canStartRelationship('blind-date', run.ids)).toBe(false);
  });

  it('지금 사람이 없을 때 답하지 않으면 한 번 더 연락하고, 그것도 넘기면 경비실로 끝난다', () => {
    const run = play(35, JIAN, {
      'returned-board': 'seen', 'returned-contact': 'leave', 'returned-second': 'miss', 'returned-left': 'take',
    });
    expect(run.steps).toEqual(['returned-board', 'returned-contact', 'returned-second', 'returned-left']);
    expect(run.shown.find(card => card.step === 'returned-second')!.text).not.toBe(play(35, JIAN, endings[11]!.plan)
      .shown.find(card => card.step === 'returned-second')!.text);
  });

  it('금요일 약속을 놓치면 경비실 쪽지가 한 시간 기다렸다고 말한다', () => {
    const run = play(35, JIAN, { 'returned-board': 'seen', 'returned-contact': 'reply', 'returned-second': 'go',
      'returned-rain-ex': 'miss', 'returned-left': 'take' });
    expect(run.steps).toEqual(['returned-board', 'returned-contact', 'returned-second', 'returned-rain-ex', 'returned-left']);
    expect(run.results['returned-rain-ex:missed']).toBe('금요일에 공원 입구로 나가지 못했다.');
    expect(run.shown.at(-1)!.text).toContain('한 시간');
  });

  it('월요일 아침을 놓친 판은 공원 입구 메시지가 정류장에서 받은 일을 말하지 않는다', () => {
    const run = play(35, JIAN, { ...endings[9]!.plan, 'returned-after': 'miss' });
    const again = run.shown.find(card => card.step === 'returned-again')!;
    expect(again.text).not.toContain('정류장에서 우산을 받은 지');
    expect(again.text).toContain('없더라');
  });

  it('지금 사람이 없는 판은 이야기 도중 소개팅 「교제하기」가 숨겨지고 끝나면 다시 보인다', async () => {
    const { storyHidesChoice } = await import('./lifeStoryBundle.ts');
    const { world, entryDay } = openChapterMarket(markets[1]!);
    const deadline = chapterDeadline(world.calendar, entryDay);
    const account = { ...newAccount(world, world.calendar.dateOf(entryDay)), startDay: entryDay };
    const time = (date: string, minute = 20 * 60) => ({ day: world.calendar.indexOf(date), minute });
    const hides = (ids: readonly string[], at: GameTime) => storyHidesChoice('dating', 35, { ...account, at }, deadline, ids, world.calendar, at);
    expect(hides(JIAN, time('2032-11-05'))).toBe(false);
    const ids = [...JIAN, 'returned-board:seen', RETURNED_PARTNER_NONE];
    expect(hides(ids, time('2032-11-08', 22 * 60 + 30))).toBe(true);
    expect(hides([...ids, 'returned-contact:reply', 'returned-second:go', 'returned-rain-ex:hold', 'returned-after:seen'],
      time('2032-11-26', 18 * 60 + 50))).toBe(true);
    const done = play(35, JIAN, endings[10]!.plan).ids;
    expect(hides(done, time('2032-12-01'))).toBe(false);
    expect(hides(play(35, WITH_HAEWON, endings[0]!.plan).ids, time('2032-11-10'))).toBe(false);
  });
});

describe('45세 지안 판의 결혼식과 뒤 나이 카드', () => {
  const wedding = (facts: readonly string[], plan: Plan = { 'returned-wedding-invite': 'go', 'returned-wedding': 'yes' }) => {
    const run = play(45, facts, plan);
    return { ...run, result: run.results['returned-wedding:yes'] };
  };
  const after = (index: number, plan?: Partial<Plan>) => {
    const ending = endings[index]!;
    return play(35, ending.facts, { ...ending.plan, ...plan } as Plan).ids;
  };

  it('지안이 청첩장을 들고 온 판만 결혼식 그림이고, 단체 문자로 받은 판은 메시지 그림이다', () => {
    const card = (ids: readonly string[]) => wedding(ids).shown.find(shown => shown.step === 'returned-wedding-invite')!;
    expect(card(after(0)).art).toBe('messages');
    expect(card(after(2))).toMatchObject({ art: 'wedding', text: expect.stringContaining('청첩장 두 장') });
  });

  it('결말마다 식장에서 지안이 묻는 말이 다르다', () => {
    expect(wedding(after(0)).result).toContain('우산은 잘 쓰느냐');
    expect(wedding(after(2)).result).toContain('우리가 먼저였다');
    expect(wedding(after(3)).result).toContain('그 금요일에는 왜 안 왔느냐');
    expect(wedding(after(4)).result).toContain('못 온다고 한 건');
    expect(wedding(after(5)).result).toContain('쪽지는 읽었느냐');
    expect(wedding(after(6)).result).toContain('잘 있다고 하자');
    expect(wedding(after(7)).result).toContain('버스를 타고 갔다');
    expect(wedding(after(8)).result).toContain('잘 있다고 하자');
    expect(wedding(after(12)).result).toContain('쪽지는 읽었느냐');
    expect(wedding(after(13)).result).toContain('우산은 찾아갔느냐');
  });

  it('월요일 아침을 놓친 「파」는 정류장 안부를 묻지 않는다', () => {
    expect(wedding(after(8, { 'returned-after': 'miss' })).result).not.toContain('정류장');
  });

  it('경비실에서 우산을 찾지 않은 「카」는 쪽지를 말하지 않고, 「차」는 못 간다고 한 답만 말한다', () => {
    expect(wedding(after(5, { 'returned-settle': 'miss' })).result).toContain('우산은 찾아갔느냐');
    expect(wedding(after(4, { 'returned-settle': 'miss' })).result).toContain('못 온다고 한 건');
  });

  it('청첩장은 이야기를 본 판에만 오고, 가지 않으면 주말 장소가 없다', () => {
    const facts = after(0);
    const skip = play(45, facts, { 'returned-wedding-invite': 'skip' });
    expect(skip.steps).toEqual(['returned-wedding-invite']);
    const go = wedding(facts, { 'returned-wedding-invite': 'go', 'returned-wedding': 'miss' });
    expect(go.steps).toEqual(['returned-wedding-invite', 'returned-wedding']);
    expect(go.results['returned-wedding:missed']).toBe('달리기 모임 사람의 결혼식 날을 그냥 지나쳤다.');
    expect(play(45, WITH_HAEWON, {}).steps).toEqual([]);
    expect(wedding(after(2)).shown[0]!.text).toContain('같이 가자');
  });

  it('지안과 다시 만난 판은 지안의 뒤 나이 카드를 다시 열고, 해원이 떠난 판은 해원의 카드를 닫는다', () => {
    const windows = (age: Age, ids: readonly string[]) => {
      const { world, entryDay } = openChapterMarket(markets[LIFE_AGES.indexOf(age)]!);
      const deadline = chapterDeadline(world.calendar, entryDay);
      const account = { ...newAccount(world, world.calendar.dateOf(entryDay)), startDay: entryDay };
      return bundleWindows(age, account, deadline, ids, world.calendar).map(window => window.step);
    };
    const back = after(2);
    expect(windows(45, back)).toContain('running-midlife');
    expect(windows(45, back)).not.toContain('reunion-midlife');
    expect(windows(45, after(9))).toContain('running-midlife');
    for (const index of [3, 7]) {
      expect(windows(45, after(index))).not.toContain('reunion-midlife');
      expect(windows(45, after(index))).not.toContain('running-midlife');
    }
    for (const index of [0, 4, 5, 6, 8]) {
      expect(windows(45, after(index))).toContain('reunion-midlife');
      expect(windows(45, after(index))).not.toContain('running-midlife');
    }
    expect(windows(45, after(10))).not.toContain('running-midlife');
  });
});

describe('45세 소개팅 상대 판', () => {
  const BLIND_APRIL = ['blind-date-weekend-yes', 'blind-date-relationship-dating', 'blind-date-april-end'];
  const base: Plan = { 'returned-cafe': 'seen', 'returned-contact': 'reply', 'returned-second': 'go' };
  const cases: { name: string; plan: Plan; steps: string[]; relation: string }[] = [
    { name: '다시 만남', plan: { ...base, 'returned-rain-ex': 'hold', 'returned-after': 'seen', 'returned-again': 'go' },
      steps: ['returned-cafe', 'returned-contact-45', 'returned-second-45', 'returned-rain-ex-45', 'returned-after-45', 'returned-again-45'],
      relation: 'dating' },
    { name: '붙잡고 못 나감', plan: { ...base, 'returned-rain-ex': 'hold', 'returned-after': 'seen', 'returned-again': 'miss' },
      steps: ['returned-cafe', 'returned-contact-45', 'returned-second-45', 'returned-rain-ex-45', 'returned-after-45', 'returned-again-45'],
      relation: 'ended' },
    { name: '보냄', plan: { ...base, 'returned-rain-ex': 'let', 'returned-after': 'seen' },
      steps: ['returned-cafe', 'returned-contact-45', 'returned-second-45', 'returned-rain-ex-45', 'returned-after-45'],
      relation: 'ended' },
    { name: '우편함', plan: { ...base, 'returned-second': 'desk', 'returned-left': 'take' },
      steps: ['returned-cafe', 'returned-contact-45', 'returned-second-45', 'returned-left-45'], relation: 'ended' },
    { name: '우편함(꺼내지 않음)', plan: { ...base, 'returned-second': 'desk', 'returned-left': 'miss' },
      steps: ['returned-cafe', 'returned-contact-45', 'returned-second-45', 'returned-left-45'], relation: 'ended' },
  ];

  it.each(cases)('$name', ({ plan, steps, relation }) => {
    const run = play(45, BLIND_APRIL, plan);
    expect(run.steps).toEqual(steps);
    expect(run.overlaps).toEqual([]);
    expect(run.others).toEqual([]);
    expect(blindDateRelationship(run.ids)).toBe(relation);
    expect(canStartRelationship(RUNNING_STORY, run.ids, relation === 'dating')).toBe(relation !== 'dating');
    expect(run.shown.map(card => card.text).join('\n')).not.toMatch(/지안|해원|우산을 쓰고/);
  });

  it('4월에 사귀지 않았던 판이나 관계를 마치지 않은 판에는 오지 않는다', () => {
    expect(play(45, ['blind-date-weekend-yes', 'blind-date-relationship-occasional', 'blind-date-april-end'], {}).steps).toEqual([]);
    expect(play(45, ['blind-date-weekend-yes', 'blind-date-relationship-dating', 'blind-date-april-yes'], {}).steps).toEqual([]);
    expect(play(45, [...JIAN, 'returned-board:seen', 'returned-after:seen', ...BLIND_APRIL], {
      'returned-wedding-invite': 'skip',
    }).steps).toEqual(['returned-wedding-invite']);
  });

  it('탁자 위의 열쇠에는 날씨 문장이 없고, 보내는 결과는 우산을 편다', () => {
    const run = play(45, BLIND_APRIL, cases[2]!.plan);
    const card = run.shown.find(shown => shown.step === 'returned-rain-ex-45')!;
    expect(card.title).toBe('탁자 위의 열쇠');
    expect(card.text).not.toMatch(/비가|창밖/);
    expect(run.results['returned-rain-ex:let']).toContain('우산을 펴고');
  });

  it('카페를 지나치지 않은 판의 메시지는 창밖에서 본 일을 말하지 않는다', () => {
    const run = play(45, BLIND_APRIL, { ...cases[2]!.plan, 'returned-cafe': 'miss' });
    expect(run.shown.find(card => card.step === 'returned-contact-45')!.text).not.toContain('창밖에 서 계신 거 봤어요');
  });

  it('55세 초대장과 식장 문장은 45세의 결말을 읽는다', () => {
    const wedding = (index: number, plan?: Partial<Plan>) => {
      const ids = play(45, BLIND_APRIL, { ...cases[index]!.plan, ...plan } as Plan).ids;
      return play(55, ids, { 'returned-wedding-invite': 'go', 'returned-wedding': 'yes' });
    };
    const again = wedding(0);
    expect(again.steps).toEqual(['returned-wedding-invite-55', 'returned-wedding-55']);
    expect(again.shown[0]!.art).toBe('wedding');
    expect(wedding(2).shown[0]!.art).toBe('wedding');
    expect(again.shown[0]!.text).toContain('우리 둘의 이름');
    expect(again.results['returned-wedding:yes']).toContain('소매를 당겼다');
    expect(wedding(1).shown[0]!.text).toContain('스물여섯 해 전에');
    expect(wedding(1).results['returned-wedding:yes']).toContain('그 금요일에는 왜 안 왔느냐');
    expect(wedding(2).results['returned-wedding:yes']).toContain('둘 다 아니라고');
    expect(wedding(3).results['returned-wedding:yes']).toContain('쪽지는 읽었느냐');
    expect(wedding(4).results['returned-wedding:yes']).toContain('열쇠는 찾았느냐');
    expect(play(55, BLIND_APRIL, {}).steps).toEqual([]);
  });
});
