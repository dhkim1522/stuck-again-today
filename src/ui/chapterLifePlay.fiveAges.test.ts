// 다섯 나이를 실제 계좌로 끝까지 이어 가는 검사. 나머지 규칙은 chapterLifePlay.rules.test.ts에 있다.
import { expect, it } from 'vitest';
import { DEFAULT_WARDROBE } from '../data/characterAppearance.ts';
import { HOUSEHOLD_FINAL } from '../data/lifeStoryBundle.ts';
import { TIME } from '../data/time.ts';
import { LIFE_AGES } from '../engine/chapterLife.ts';
import { isChapterProgress } from '../engine/chapterProgress.ts';
import { CHAPTER_TRADE_RULES, buy } from '../engine/player.ts';
import { skipMinutes, tick, enterNextAge, endingFor, start } from './chapterLifePlay.fixture.ts';

it('다섯 나이를 실제 계좌로 시작해 1년 뒤 최종가에 정리하고, 은퇴 뒤 월급 없이 완주한다', async () => {
  const appearance = { hair: 'short', face: 'rounded' } as const;
  let { session } = start(5_000_000, appearance);
  let wardrobe: typeof DEFAULT_WARDROBE = { hair: 'brown', outfit: 'suit', bottom: 'jeans', accessory: 'scarf' };
  const paidOutfit = 'sage-sweatshirt';
  const owned = [paidOutfit];
  expect(await session.game.commands!.wear(wardrobe)).toBe(true);
  session.game.clock.speed = 2;
  const dates = [
    ['2026-01-12', '2027-01-11'], ['2032-01-12', '2033-01-11'], ['2042-01-13', '2043-01-12'],
    ['2052-01-08', '2053-01-07'], ['2064-01-14', '2065-01-13'],
  ] as const;
  for (const [index, age] of LIFE_AGES.entries()) {
    const [entryDate, lastDate] = dates[index]!;
    const { game } = session;
    expect(game.life?.age).toBe(age);
    expect(game.appearance).toEqual(appearance);
    expect(game.wardrobe).toEqual(wardrobe);
    expect(game.ownedWardrobe).toEqual(age > 35 ? owned : []);
    if (age === 35) {
      const purchased = await game.commands!.buyWardrobeItem(paidOutfit);
      expect(purchased).toMatchObject({ ok: true });
      wardrobe = { ...wardrobe, outfit: paidOutfit };
      expect(await game.commands!.wear(wardrobe)).toBe(true);
    }
    expect(game.clock.speed).toBe(2);
    expect(game.world.calendar.dateOf(game.account.startDay)).toBe(entryDate);
    const bought = buy(game.account, game.world, { day: game.account.startDay, minute: 600 }, 'mirae-chips', 1, 'cash', CHAPTER_TRADE_RULES);
    expect(bought.ok).toBe(true);
    skipMinutes(game, (TIME.forcedSleepMinute - TIME.wakeMinute) * 265);
    const at = tick(game);
    expect(game.world.calendar.dateOf(at.day)).toBe(lastDate);
    expect(at.minute).toBe(TIME.afterClose);
    const finalPrice = game.world.price('mirae-chips', at);
    const result = await session.finishLife();
    if (!result.ok) throw Error(String(session.game.life?.age) + result.reason);
    expect(isChapterProgress(result.stage.progress)).toBe(true);
    expect(result.stage.progress.appearance).toEqual(appearance);
    expect(result.stage.progress.wardrobe).toEqual(wardrobe);
    expect(result.stage.progress.ownedWardrobe ?? []).toEqual(age >= 35 ? owned : []);
    if (age === 35) {
      expect(result.stage.progress.account.ledger).toContainEqual(expect.objectContaining({
        kind: 'wardrobePurchase', wardrobeItem: 'sage-sweatshirt', amount: -25_000,
      }));
    }
    expect(result.stage.progress).toMatchObject({ settlement: { annual: true, date: lastDate,
      quote: { at, sales: [{ price: finalPrice }] } } });
    expect(game.account.ledger.some(e => e.kind === 'salary')).toBe(age !== 67);
    if (age === 67) {
      const ending = endingFor(result.stage)!;
      expect(ending.chapters.map(c => c.age)).toEqual(LIFE_AGES);
      expect(ending.facts.map(f => f.id).sort()).toEqual([
        'blind-date-offer-missed', 'career.retired', HOUSEHOLD_FINAL, 'reunion-offer:missed', 'running-offer:missed',
      ]);
      expect(ending.facts.at(-1)?.text).toContain('마지막 주에 직접 체결한 주문은 없었다.');
      expect(ending.chapters.map(c => c.date)).toEqual(dates.map(([, lastDate]) => lastDate));
      return;
    }
    const arrived = await enterNextAge(result.stage);
    if (!arrived.ok) throw Error(arrived.reason);
    expect(arrived.stage.progress.appearance).toEqual(appearance);
    expect(arrived.stage.progress.ownedWardrobe ?? []).toEqual(age >= 35 ? owned : []);
    expect(arrived.stage.progress.startCash).toBe(result.stage.progress.account.cash);
    const started = await arrived.stage.start();
    if (!started.ok) throw Error(started.reason);
    session = started.session;
  }
}, 180_000);
