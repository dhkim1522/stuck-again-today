// 새 판(life-v3) 생활 카드가 이야기 카드 시각을 피해 옮겨진 날을 서버가 같은 시각으로 재생하는지 본다.
// 클라이언트는 5분마다 동기화하고 카드가 뜨자마자 고르며, 서버는 고른 시각에만 동기화한다. 규칙은 src/data/money.ts CHAPTER_LIFE_CARD_MINUTES.
import { describe, expect, it } from 'vitest';
import { lifeCardById } from '../../src/data/lifeCardCatalog.ts';
import { COWORKER_DINNER_ID } from '../../src/data/lifeCards.ts';
import { HOLIDAYS } from '../../src/data/holidays.ts';
import { seededLifeMarketsV3 } from '../../src/data/lifeMarkets.ts';
import { chapterDeadline } from '../../src/engine/chapterLife.ts';
import { chapterLifeMinute } from '../../src/engine/chapterEvents.ts';
import { openChapterMarket } from '../../src/engine/chapterMarket.ts';
import { advance, compareTime, type GameTime } from '../../src/engine/clock.ts';
import { chooseCard, newAccount, pendingCards, sync } from '../../src/engine/player.ts';
import { isFirstWeekCard } from '../../src/engine/account/lifeCards.ts';
import { initializeRecovery } from '../../src/engine/recovery.ts';
import { Rng } from '../../src/engine/rng.ts';
import { applyLifeInput, freshLife } from '../src/verifiedLife.ts';

const STEP = 5;
// 18:20·19:20으로 옮긴 카드(src/data/lifeCardTimes.ts)까지 보도록 결산 전까지 민다
const EVENING = 20 * 60;
const later = (x: GameTime, y: GameTime) => compareTime(x, y) < 0 ? y : x;

describe('새 판 생활 카드 시각 옮김 서버 재생', () => {
  it('29세: 옮겨진 카드를 뜨자마자 골라도 서버가 같은 시각에 같은 카드를 띄운다', { timeout: 120_000 }, () => {
    const runSeed = '0c0041dfaf99b1a5219fcbe0f21a153e';
    const market = seededLifeMarketsV3(runSeed)[0]!;
    const server = openChapterMarket(market).world;
    let run = applyLifeInput(freshLife(1, undefined, market), { kind: 'start', speed: 1 }, server, 0);

    const { world } = openChapterMarket(market, HOLIDAYS);
    const a = newAccount(world, market.entryDate);
    initializeRecovery(a, market, undefined);
    a.lifeEventAge = 29;
    const deadline = chapterDeadline(world.calendar, a.startDay);
    a.lifeEventDays = deadline.day - a.startDay + 1;
    a.firstDayDinner = a.firstWeekStories = true;
    expect(run.account.lifeCardLog).toEqual(a.lifeCardLog);

    const movedPicks: string[] = [];
    let t: GameTime = { day: a.startDay, minute: 7 * 60 };
    while (compareTime(t, deadline) < 0) {
      sync(a, world, t);
      for (const card of pendingCards(a)) {
        const r = Rng.of('server-card-gap', runSeed, card.key).next();
        const pick = r < 0.5 ? 0 : 1;
        expect(chooseCard(a, card.key, pick, t)).toBe(true);
        run = applyLifeInput(run, { kind: 'card', at: t, key: card.key, pick }, server, 0);
        expect(run.account.cards.find(c => c.key === card.key)?.choice).toBe(pick);
        if (!isFirstWeekCard(a, card) && !(card.card === COWORKER_DINNER_ID && card.day === a.startDay) && card.minute !== chapterLifeMinute(a.seed, world.calendar.dateOf(card.day))) {
          movedPicks.push(`${world.calendar.dateOf(card.day)}@${card.minute}`);
        }
        t = later(t, advance(t, lifeCardById(card.card)!.choices![pick].minutes ?? 0));
        sync(a, world, t);
      }
      const next = advance(t, STEP);
      t = next.minute > EVENING ? { day: t.day + 1, minute: 7 * 60 } : next;
    }
    sync(a, world, deadline);
    sync(run.account, server, deadline);
    const shown = (cards: typeof a.cards) => cards.map(c => [c.key, c.day, c.minute, c.choice ?? null, !!c.missed]);
    expect(shown(run.account.cards)).toEqual(shown(a.cards));
    expect(run.account.lifeCardLog).toEqual(a.lifeCardLog);
    // 이 시드의 29세는 근무 중에 뽑힌 카드를 글에 맞는 때로 옮긴다(src/data/lifeCardTimes.ts): 집 카드(「보일러가 멈췄다」,
    // 「노트북과 커피」, 「바질의 근황」)는 19:20, 「친구의 이삿날」·「늘 드시던 걸로요?」·「계산대 옆 바질 화분」·
    // 「2인분부터 됩니다」·「대학 친구들이 모인다」(금요일 저녁)는 18:20.
    // 한 장에 한 번씩·안 본 카드 먼저(1회차 재주행 가4)로 뽑는 카드가 바뀌어 날짜가 달라졌다. 모두 고르는 카드다.
    // 한 해에 고르게 뽑기(#50)로 묶음을 쉬기도 해서 옮긴 날이 가을·겨울까지 퍼졌다. 재직 판의 밖 카드는 점심에 뜨지 않아(#50) 03-23도 18:20이다
    // 글이 집 냉장고인 「엄마의 반찬 택배」도 집 시간으로 옮겨 07-08 19:20에 뜬다(2026-12-26)
    // 파출소에 지갑을 찾으러 가는 「돌아온 지갑」(밖 카드)도 04-14 18:20에 뜬다(2026-12-28)
    expect(movedPicks).toEqual(['2026-02-04@1160', '2026-03-23@1100', '2026-04-14@1100', '2026-04-23@1100', '2026-06-29@1100', '2026-07-08@1160', '2026-07-28@1160', '2026-08-18@1100',
      '2026-09-04@1160', '2026-09-14@1100', '2026-11-12@1100', '2026-12-24@1100']);
  });
});
