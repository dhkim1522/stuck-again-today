// 새 판(life-v3)의 생활 카드가 서버 재생과 클라이언트 계산에서 다섯 나이 내내 같은지 본다.
// 클라이언트 쪽은 enterNextAge(src/ui/chapterPlay.ts)와 같은 순서로 다음 나이 계좌를 만든다.
import { describe, expect, it } from 'vitest';
import { lifeCardById } from '../../src/data/lifeCardCatalog.ts';
import { HOLIDAYS } from '../../src/data/holidays.ts';
import { seededLifeMarketsV3 } from '../../src/data/lifeMarkets.ts';
import { RUNNING_DATING } from '../../src/data/romanceStoryCopy.ts';
import { carryLifeCardLog, noteBridgeTimes, notePartner } from '../../src/engine/account/lifeCardLog.ts';
import { chapterDeadline, LIFE_AGES } from '../../src/engine/chapterLife.ts';
import { openChapterMarket } from '../../src/engine/chapterMarket.ts';
import { prepareChapterSettlement } from '../../src/engine/chapterSettlement.ts';
import { advance, compareTime, type GameTime } from '../../src/engine/clock.ts';
import { datingNow } from '../../src/engine/datingNow.ts';
import { bridgeCardTimes } from '../../src/engine/lifeStoryBundle.ts';
import { carryEmployment, retireEmployment } from '../../src/engine/employment.ts';
import { chooseCard, newAccount, pendingCards, sellForChapterTransition, sync, type Account } from '../../src/engine/player.ts';
import { initializeRecovery } from '../../src/engine/recovery.ts';
import { Rng } from '../../src/engine/rng.ts';
import { applyLifeInput, freshLife, type VerifiedLife } from '../src/verifiedLife.ts';

const EVENING = 18 * 60;
const cap = (at: GameTime, end: GameTime) => compareTime(at, end) < 0 ? at : end;

describe('새 판 생활 카드 서버 재생', () => {
  it('식사와 방문 선택의 돈과 시간이 서버에서도 한 번만 반영된다', () => {
    const market = seededLifeMarketsV3('7d3a9c1e5b2f48a6907c3e1d5a2b4f68')[0]!;
    const { world } = openChapterMarket(market);
    for (const [card, pick, minutes] of [
      ['gym-pass', 0, 20], ['cafe-regular', 0, 20], ['cafe-regular', 1, 20],
      ['weekday-lunch', 0, 40], ['weekday-lunch', 1, 40], ['kid-wedding', 0, 120], ['kid-wedding', 1, 120],
      ['housewarming-carried', 0, 60], ['housewarming-carried', 1, 60], ['housewarming-sent', 0, 60],
    ] as const) {
      const run = applyLifeInput(freshLife(1, undefined, market), { kind: 'start', speed: 1 }, world, 0);
      const at = run.clock;
      const cash = run.account.cash;
      const key = `${at.day}:${card}`;
      run.account.cards.push({ ...at, key, card, pending: true });
      const input = { kind: 'card', key, pick, at } as const;
      applyLifeInput(run, input, world, 0);
      expect(run.clock, key).toEqual(advance(at, minutes));
      expect(run.account.at, key).toEqual(run.clock);
      expect(() => applyLifeInput(run, { ...input, at: run.clock }, world, 0)).toThrow();
      expect(run.account.cash, key).toBe(cash + lifeCardById(card, true)!.choices![pick].cash);
    }
  });

  it('다섯 나이를 이어도 서버와 클라이언트가 같은 카드와 같은 돈이 된다', { timeout: 120_000 }, () => {
    const runSeed = '7d3a9c1e5b2f48a6907c3e1d5a2b4f68';
    const markets = seededLifeMarketsV3(runSeed);
    // 29세에 달리기 모임 사람과 사귀기 시작한 판. 45·55세 기념일 카드를 열 수 있다.
    const facts = [RUNNING_DATING];
    let run: VerifiedLife | undefined;
    let before: Account | undefined;
    let anniversary = 0;
    for (let chapter = 1; chapter <= LIFE_AGES.length; chapter++) {
      const age = LIFE_AGES[chapter - 1]!;
      const market = markets[chapter - 1]!;
      // 시드로 만드는 판의 서버는 기록 대신 같은 시장을 직접 만든다(routes/verifiedLives.ts generatedWorld)
      const server = openChapterMarket(market).world;
      if (!run) {
        run = freshLife(1, undefined, market);
        run.stories.push(...facts);
      }
      expect(run.chapter).toBe(chapter);
      run = applyLifeInput(run, { kind: 'start', speed: 1 }, server, 0);

      // 클라이언트: enterNextAge와 같은 순서
      const { world } = openChapterMarket(market, HOLIDAYS);
      const a = newAccount(world, market.entryDate);
      initializeRecovery(a, market, before);
      a.lifeEventAge = age;
      const deadline = chapterDeadline(world.calendar, a.startDay);
      a.lifeEventDays = deadline.day - a.startDay + 1;
      if (before) {
        a.cash = a.base = before.cash;
        a.retired = age === 67;
        carryEmployment(before, a, world.calendar);
        a.watch = [...before.watch];
        a.forks = before.forks?.filter(f => !f.pending && f.choice).map(f => ({ ...f, day: a.startDay }));
        carryLifeCardLog(before, a, world.calendar, datingNow(facts));
      } else {
        // 화면의 새 판(chapterPlay.ts firstChapter)과 서버의 새 판(freshLife)이 두는 표식을 그대로 둔다
        a.firstDayDinner = a.firstWeekStories = a.lifeCards35 = true;
        a.soldStockMates = [];
      }
      expect(run.account.lifeCardLog).toEqual(a.lifeCardLog);
      if (before) expect(a.lifeCardLog!.partner).toBe(true);

      for (let day = a.startDay; day < deadline.day; day++) {
        let t: GameTime = { day, minute: EVENING };
        sync(a, world, t);
        for (const card of pendingCards(a)) {
          const r = Rng.of('server-cards', runSeed, card.key).next();
          if (r < 0.2) continue;
          const pick = r < 0.6 ? 0 : 1;
          expect(chooseCard(a, card.key, pick, t)).toBe(true);
          run = applyLifeInput(run, { kind: 'card', at: t, key: card.key, pick }, server, 0);
          t = cap(advance(t, lifeCardById(card.card)!.choices![pick].minutes ?? 0), deadline);
          expect(run.account.at, card.card).toEqual(t);
          sync(a, world, t);
          notePartner(a, world.calendar, datingNow(facts));
          // 다 카드 때도 같은 자리에서 적는다(chapterPlay.ts persist)
          noteBridgeTimes(a, world.calendar, bridgeCardTimes(age, a, deadline, run.stories, world.calendar));
        }
      }
      sync(a, world, deadline);
      const settled = prepareChapterSettlement(a, world, deadline, 0, sellForChapterTransition, true);
      if (!settled.ok) throw new Error(settled.reason);
      sync(run.account, server, deadline);
      expect(run.account.cards.map(c => [c.key, c.choice ?? null, !!c.missed])).toEqual(a.cards.map(c => [c.key, c.choice ?? null, !!c.missed]));
      expect(run.account.lifeCardLog).toEqual(a.lifeCardLog);
      // 한 장에 같은 카드는 한 번(1회차 재주행 가4)이라 이 시드는 29~67세에 34·40·32·28·26장이 뜬다
      expect(a.lifeCardLog!.here.length).toBeGreaterThan(20);
      anniversary += a.lifeCardLog!.here.filter(e => e.card === 'anniversary-alert').length;
      run = applyLifeInput(run, { kind: 'settle', at: deadline, expectedCash: settled.account.cash }, server, 0, markets);
      retireEmployment(settled.account, world.calendar, deadline);
      before = settled.account;
      if (chapter < LIFE_AGES.length) expect(run.account.cash).toBe(settled.account.cash);
    }
    expect(run!.phase).toBe('complete');
    expect(anniversary).toBeLessThanOrEqual(1);
  });
});
