// 새 판(life-v3) 생활 카드가 글에 맞는 때에 뜨는지 본다. 표는 src/data/lifeCardTimes.ts, 판정은 lifeCardTime.ts.
// 근무 중(08:00~18:00 회사)에는 회사에서 일어날 수 있는 카드와 어디서 받아도 되는 소식만 뜬다.
import { describe, expect, it } from 'vitest';
import { COWORKER_DINNER_ID } from '../../data/lifeCards.ts';
import { LIFE_CARD_TIMES, LIFE_CARD_TIME_WINDOWS, type LifeCardTime } from '../../data/lifeCardTimes.ts';
import { HOLIDAYS } from '../../data/holidays.ts';
import { OFFICE_STALL_MINUTES } from '../../data/scenes.ts';
import { seededLifeMarkets, seededLifeMarketsV3 } from '../../data/lifeMarkets.ts';
import { CHAPTER_LIFE_CARD_MINUTES as LIFE } from '../../data/money.ts';
import { chapterDeadline } from '../chapterLife.ts';
import { chapterLifeMinute } from '../chapterEvents.ts';
import { openChapterMarket } from '../chapterMarket.ts';
import { isEmployed } from '../employment.ts';
import { newAccount, sync, type Account } from '../player.ts';
import { runLifeCards, type CardRunAge } from '../../tools/lifeCardRun.ts';
import { isFirstWeekCard } from './lifeCards.ts';
import { lifeCardTimeFits } from './lifeCardTime.ts';
import { newStoryPool } from './lifeCardsV3Draw.ts';

const SEEDS = ['0123456789abcdef0123456789abcdef', '7d3a9c1e5b2f48a6907c3e1d5a2b4f68', '0c0041dfaf99b1a5219fcbe0f21a153e'];
const at = (hour: number, minute = 0) => hour * 60 + minute;

describe('생활 카드 시각 표', () => {
  const pool = new Map(newStoryPool().map(e => [e.card.id, e]));

  it('표의 카드는 모두 새 판 카드이고, 이유가 적혀 있다', () => {
    for (const [id, entry] of Object.entries(LIFE_CARD_TIMES)) {
      expect(pool.has(id), id).toBe(true);
      expect(entry.why.length, id).toBeGreaterThan(0);
    }
  });

  it('회사 카드는 재직 중에만 뜨는 카드다', () => {
    for (const [id, entry] of Object.entries(LIFE_CARD_TIMES)) {
      if (entry.time === 'office') expect(pool.get(id)!.employedOnly, id).toBe(true);
    }
  });

  it('때마다 맞는 후보 시각이 생기는 날이 있다(회사와 「일하지 않는 날의 늦은 점심」은 한쪽만)', () => {
    const candidates = (first: number) => [first, ...LIFE.laterSlots.filter(m => m > first)];
    for (const time of Object.keys(LIFE_CARD_TIME_WINDOWS) as LifeCardTime[]) {
      for (const employed of [true, false]) {
        const windows = LIFE_CARD_TIME_WINDOWS[time][employed ? 'employed' : 'jobless'];
        if (!windows.length) continue;
        // 정해 둔 시각(11:00~17:00) 가운데 맞는 후보가 생기는 날이 있다. 집·밖·퇴근길은 17:00이어도 맞는다
        const fits = (first: number) => candidates(first).some(m => windows.some(([from, to]) => m >= from && m < to));
        const firsts = Array.from({ length: LIFE.to - LIFE.from + 1 }, (_, i) => LIFE.from + i);
        expect(firsts.some(fits), `${time} ${employed}`).toBe(true);
        if (['home', 'out', 'commute', 'meal', 'dinner', 'shopHours'].includes(time)) expect(fits(LIFE.to), `${time} ${employed}`).toBe(true);
      }
    }
  });

  it.each([
    ['phone', at(14), true, false],
    ['phone', at(18, 20), true, true],
    ['chicken', at(14), true, false],
    ['chicken', at(19, 20), true, true],
    ['chicken', at(14), false, true],
    ['tip', at(14), true, true],
    ['tip', at(19, 20), true, false],
    ['spring-one-tree', at(12, 20), true, true],
    ['spring-one-tree', at(15), true, false],
    ['cafe-regular', at(15), true, false],
    ['cafe-regular', at(15), false, true],
    ['weekday-lunch', at(13, 30), false, true],
    ['weekday-lunch', at(12, 20), true, false],
    ['two-servings', at(19, 20), true, true],
    ['subscriptions', at(14), true, true],
    ['gas-bill', at(14), true, false],
    ['meetup', at(13, 10), true, false],
    ['meetup', at(13, 10), false, false],
    ['meetup', at(18, 20), true, true],
    // 재직 판의 밖(out)·영업시간(shopHours) 카드는 점심에 뜨지 않는다. 시계 옆이 「회사」인 때다(#50)
    ['laundromat-sock', at(12, 20), true, false],
    ['hair-dye', at(12, 20), true, false],
    ['gym-pass', at(12, 20), true, false],
    ['blood-donation', at(12, 20), true, false],
    // 헌혈 버스는 아침 출근길에 서 있지 않는다(영업시간)
    ['blood-donation', at(7, 40), true, false],
    ['blood-donation', at(18, 20), true, true],
    ['hair-dye', at(12, 20), false, true],
    ['janggi-coffee', at(12, 20), true, false],
  ] as const)('%s %i분 재직 %s → %s', (id, minute, employed, expected) => {
    expect(lifeCardTimeFits(id, minute, employed)).toBe(expected);
  });
});

const runs = new Map<string, CardRunAge[]>();
const runOf = (seed: string) => runs.get(seed) ?? runs.set(seed, runLifeCards(seededLifeMarketsV3(seed), seed)).get(seed)!;
const fixedCard = (run: CardRunAge, card: { card: string; day: number; key: string }) =>
  isFirstWeekCard(run.account, card as never) || (card.card === COWORKER_DINNER_ID && card.day === run.startDay);

describe('종이 고지서 카드는 집에서 본다', () => {
  it.each(['gas-bill', 'electric-bill'])('%s: 재직 판은 근무 중에 뜨지 않고 아침·저녁 집에서 뜬다', id => {
    expect(LIFE_CARD_TIMES[id]?.time).toBe('home');
    for (const minute of [at(9), at(12, 30), at(15), at(18, 20)]) expect(lifeCardTimeFits(id, minute, true), String(minute)).toBe(false);
    for (const minute of [at(7, 10), at(19, 30), at(21)]) expect(lifeCardTimeFits(id, minute, true), String(minute)).toBe(true);
    expect(lifeCardTimeFits(id, at(15), false)).toBe(true);
  });
});

describe('정류장 그림의 교통비 카드는 출퇴근길에 뜬다 (재주행 2)', () => {
  it('bus-fare: 재직 판은 근무 중 회사·집에서 뜨지 않고 출퇴근길에 뜬다', () => {
    // 재주행 2에서 「교통비가 올랐다」(정류장 벤치 그림)가 11~16시 「회사」와 밤 「집」에서 떴다
    expect(LIFE_CARD_TIMES['bus-fare']?.time).toBe('commute');
    for (const minute of [at(11), at(14, 16), at(16, 30), at(20, 30)]) expect(lifeCardTimeFits('bus-fare', minute, true), String(minute)).toBe(false);
    for (const minute of [at(7, 40), at(18, 20)]) expect(lifeCardTimeFits('bus-fare', minute, true), String(minute)).toBe(true);
    expect(lifeCardTimeFits('bus-fare', at(14, 16), false)).toBe(true);
  });
});

describe('그림이 집·식탁인 카드는 재직 판에서 집 시각에 뜬다', () => {
  it.each([
    'friends-mother', 'three-glasses', 'bp-pills', 'coin-jar', 'mom-sidedish', 'mosquito',
    'old-me-mail', 'friend-medal', 'year-spending',
  ])('%s', id => {
    expect(LIFE_CARD_TIMES[id]?.time).toBe('home');
    // 55세 재직 판 4월 22일 14:16에 「친구 어머니의 목소리」(식탁 위 전화기)가 시계 옆 「화장실」로 떴다.
    // 45세 「보낸 사람은 나」(거실 탁자의 전화기)는 17:00 「회사」로 떴다
    for (const minute of [at(11), at(14, 16), at(16, 30), at(18, 20)]) expect(lifeCardTimeFits(id, minute, true), String(minute)).toBe(false);
    expect(lifeCardTimeFits(id, at(19, 20), true)).toBe(true);
    expect(lifeCardTimeFits(id, at(14, 16), false)).toBe(true);
  });
});

describe('재직 중 화장실 칸 장면 시각에는 생활 카드를 열지 않는다', () => {
  it('때가 적히지 않은 카드와 회사 카드도 14:10~14:30, 10:40~11:00에는 다음 후보를 기다린다', () => {
    for (const id of ['lotto', 'gym-text', 'desk-chocolate']) {
      for (const minute of [at(10, 40), at(10, 59), at(14, 10), at(14, 16), at(14, 29)]) expect(lifeCardTimeFits(id, minute, true), `${id} ${minute}`).toBe(false);
      for (const minute of [at(14, 9), at(14, 30)]) expect(lifeCardTimeFits(id, minute, true), `${id} ${minute}`).toBe(true);
    }
    // 일하지 않는 사람에게는 칸 장면이 없다
    expect(lifeCardTimeFits('lotto', at(14, 16), false)).toBe(true);
  });

  it.each(SEEDS)('%s: 재직한 나이에 뜬 카드 가운데 칸 장면 시각에 뜬 카드가 없다', { timeout: 120_000 }, seed => {
    for (const run of runOf(seed)) {
      if (!isEmployed(run.account)) continue;
      for (const card of run.cards) {
        if (fixedCard(run, card)) continue;
        const stall = OFFICE_STALL_MINUTES.some(([from, to]) => card.minute >= from && card.minute < to);
        expect(stall, `${run.age}세 ${run.world.calendar.dateOf(card.day)} ${card.card} ${card.minute}`).toBe(false);
      }
    }
  });
});

describe('문 닫는 시각이 있는 곳의 카드는 영업시간에 뜬다 (#320)', () => {
  // 치과·안경점·미용실·정비소 카드가 아침 출근길이나 밤 9시 뒤에 떠서, 그 시각에 진료·염색·점검을 받았다
  const SHOP = [
    'molar-crack', 'implant-done', 'molar-again', 'font-max', 'hair-dye', 'dye-cycle', 'silver-hair', 'car-inspection',
    'library-card', 'song-contest', 'laundry-coat', 'blood-donation',
  ];

  it.each(SHOP)('%s: 영업시간 카드다', id => {
    expect(LIFE_CARD_TIMES[id]?.time).toBe('shopHours');
  });

  it('빵집 케이크 줄은 아침이 아니라 저녁에 선다', () => {
    expect(LIFE_CARD_TIMES['christmas-cake']?.time).toBe('dinner');
    expect(lifeCardTimeFits('christmas-cake', at(7, 40), true)).toBe(false);
    expect(lifeCardTimeFits('christmas-cake', at(18, 20), true)).toBe(true);
  });

  it('재직 판은 퇴근 뒤 18:00~19:30, 일하지 않는 판은 10:00~17:30이다', () => {
    expect(LIFE_CARD_TIME_WINDOWS.shopHours).toEqual({ employed: [[at(18), at(19, 30)]], jobless: [[at(10), at(17, 30)]] });
    for (const id of SHOP) {
      for (const minute of [at(7, 40), at(12, 20), at(17, 59), at(19, 30), at(21), at(23)]) expect(lifeCardTimeFits(id, minute, true), `${id} ${minute}`).toBe(false);
      for (const minute of [at(18), at(18, 20), at(19, 20), at(19, 29)]) expect(lifeCardTimeFits(id, minute, true), `${id} ${minute}`).toBe(true);
      for (const minute of [at(7, 40), at(9, 59), at(17, 30), at(18, 20), at(19, 20)]) expect(lifeCardTimeFits(id, minute, false), `${id} ${minute}`).toBe(false);
      for (const minute of [at(10), at(11), at(12, 20), at(17), at(17, 29)]) expect(lifeCardTimeFits(id, minute, false), `${id} ${minute}`).toBe(true);
    }
  });

  it('두 판 모두 매 거래일 창 안에 드는 후보 시각이 있다(재직 18:20·19:20, 일하지 않는 날 11:00~17:00과 12:20)', () => {
    const { employed, jobless } = LIFE_CARD_TIME_WINDOWS.shopHours;
    const inside = (windows: readonly (readonly [number, number])[], m: number) => windows.some(([from, to]) => m >= from && m < to);
    for (let first = LIFE.from; first <= LIFE.to; first++) {
      const candidates = [first, ...LIFE.laterSlots.filter(m => m > first)];
      expect(candidates.some(m => inside(employed, m)), `재직 ${first}`).toBe(true);
      expect(inside(jobless, first), `일하지 않음 ${first}`).toBe(true);
    }
  });

  it('재생에서 영업시간 카드가 실제로 뜨고, 뜬 시각이 모두 창 안이다', { timeout: 360_000 }, () => {
    let shown = 0;
    for (const seed of SEEDS) {
      for (const run of runOf(seed)) {
        const employed = isEmployed(run.account);
        for (const card of run.cards) {
          if (LIFE_CARD_TIMES[card.card]?.time !== 'shopHours') continue;
          shown++;
          const [[from, to]] = LIFE_CARD_TIME_WINDOWS.shopHours[employed ? 'employed' : 'jobless'] as [[number, number]];
          expect(card.minute >= from && card.minute < to, `${seed} ${run.age}세 ${card.card} ${card.minute} 재직 ${employed}`).toBe(true);
        }
      }
    }
    expect(shown).toBeGreaterThan(SEEDS.length);
  });
});

describe('새 판 생활 카드는 글에 맞는 때에 뜬다', () => {
  let waited = 0;
  let evening = 0;

  it.each(SEEDS)('%s: 다섯 나이의 모든 카드가 그 시각과 재직 여부에 맞는다', { timeout: 120_000 }, seed => {
    for (const run of runOf(seed)) {
      // 이 실행기는 직업을 바꾸지 않으므로 그 나이 내내 재직 여부가 같다
      expect(run.account.employment?.history.filter(h => h.age === run.age && h.at.day > run.startDay) ?? []).toEqual([]);
      const employed = isEmployed(run.account);
      for (const card of run.cards) {
        if (fixedCard(run, card)) continue;
        const where = `${run.age}세 ${run.world.calendar.dateOf(card.day)} ${card.card} ${card.minute} 재직 ${employed}`;
        expect(lifeCardTimeFits(card.card, card.minute, employed), where).toBe(true);
        if (card.minute >= at(18)) evening++;
        if (card.minute !== chapterLifeMinute(run.account.seed, run.world.calendar.dateOf(card.day)) &&
          (LIFE.laterSlots as readonly number[]).includes(card.minute)) waited++;
      }
    }
  });

  it('때를 기다려 퇴근길·집 시각에 뜬 카드가 실제로 있다', () => {
    expect(waited).toBeGreaterThan(SEEDS.length);
    expect(evening).toBeGreaterThan(SEEDS.length);
  });

  it(`${SEEDS[0]}: 29세 첫 60거래일을 한 번에 넘긴 계좌와 7분마다 20시까지 넘긴 계좌의 카드가 같다`, { timeout: 120_000 }, () => {
    const market = seededLifeMarketsV3(SEEDS[0]!)[0]!;
    const { world } = openChapterMarket(market, HOLIDAYS);
    const make = () => {
      const a = newAccount(world, market.entryDate);
      a.lifeEventAge = 29;
      a.lifeEventDays = chapterDeadline(world.calendar, a.startDay).day - a.startDay + 1;
      a.firstDayDinner = a.firstWeekStories = true;
      return a;
    };
    const once = make();
    const steps = make();
    const last = once.startDay + 60;
    sync(once, world, { day: last, minute: at(20, 30) });
    for (let day = steps.startDay; day <= last; day++) {
      for (let minute = at(7, 3); minute < at(20, 30); minute += 7) sync(steps, world, { day, minute });
      sync(steps, world, { day, minute: at(20, 30) });
    }
    const cards = (a: Account) => a.cards.map(c => `${c.key}@${c.minute}`);
    expect(cards(steps)).toEqual(cards(once));
    expect(once.cards.some(c => c.minute >= at(18))).toBe(true);
  });
});

describe('기존 판(life-v1)은 시각 표를 읽지 않는다', () => {
  it('생활 카드는 그대로 11~17시에 뜬다', { timeout: 120_000 }, () => {
    const run = runLifeCards(seededLifeMarkets(SEEDS[0]!), SEEDS[0]!, { ages: 2 });
    for (const age of run) {
      for (const card of age.cards) {
        if (fixedCard(age, card)) continue;
        expect(card.minute, `${age.age} ${card.card}`).toBe(chapterLifeMinute(age.account.seed, age.world.calendar.dateOf(card.day)));
      }
    }
  });
});
