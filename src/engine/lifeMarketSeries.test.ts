import { describe, expect, it, vi } from 'vitest';
import { eventArtFor } from '../data/eventArt.ts';
import { lifeMarkets } from '../data/lifeMarkets.ts';
import { detailedNewsAffectsStock } from '../ui/newsImpact.ts';
import { chapterDeadline } from './chapterLife.ts';
import { openChapterMarket } from './chapterMarket.ts';
import { todayConditions } from './conditions.ts';

vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
const { newsBetween, recentNews } = await import('../ui/news.ts');
const { newGame } = await import('../ui/game.ts');
const { inChapterBreakingQueue, nextChapterBreakingAt } = await import('../ui/chapterBreaking.ts');

const chapters = lifeMarkets.map(market => openChapterMarket(market));
const worlds = chapters.map(chapter => chapter.world);
type ChapterWorld = (typeof worlds)[number];
type StageTime = readonly [date: string, hour: number, minute: number, stage: string, displayBody?: string];

function checkStages(chapter: number, template: string, stages: readonly StageTime[]) {
  const world = worlds[chapter]!;
  const articles = stages.map(([date, hour, minute, stage, displayBody], index) => {
    const day = world.calendar.indexOf(date);
    expect(day, date).toBeGreaterThanOrEqual(0);
    const before = { day, minute: hour * 60 + minute };
    const at = { day, minute: before.minute + 1 };
    const source = world.day(day);
    const headline = source.news.filter(item => item.date === date && item.headline);
    expect(headline, date).toHaveLength(1);
    const item = headline[0]!;
    expect(item).toMatchObject({ template, date, stage, minute: at.minute });
    if (displayBody) expect(item.body).not.toBe(displayBody);
    const entry = { day, item: { ...item, body: displayBody ?? item.body } };
    const published = newsBetween(before, at, world);
    expect(published).toContainEqual(entry);
    expect(recentNews(before, 1, world).flatMap(group => group.items).some(entry => entry.item.id === item.id)).toBe(false);
    const { account } = newGame('검수', lifeMarkets[chapter]!.entryDate, world);
    const queue = { account, world, seen: [], breaking: { day, minute: 7 * 60, ids: ['earlier-news'] } };
    expect(nextChapterBreakingAt(queue, day)).toBe(at.minute);
    expect(published.filter(entry => inChapterBreakingQueue(queue, entry, at))).toEqual([entry]);
    expect(todayConditions(world, at).events.ongoing.some(story => story.story === item.story))
      .toBe(index < stages.length - 1);
    for (const stock of Object.values(source.stocks)) {
      expect(stock.low, date).toBeGreaterThanOrEqual(stock.lower);
      expect(stock.high, date).toBeLessThanOrEqual(stock.upper);
    }
    const shift = (stock: string) => world.price(stock, at) / world.price(stock, before) - 1;
    return { item, shift, at };
  });
  expect(new Set(articles.map(({ item }) => item.story)).size).toBe(1);
  return articles;
}

function earlierClose(world: ChapterWorld, stock: string, day: number) {
  return world.day(day - 1).stocks[stock]!.regularClose;
}

describe('2.0 예약 시장 사건의 실제 분봉과 기사', () => {
  it('29세 금융주가 조달 비용 보도에 함께 내리고 두 거래일 뒤 차환 결과에 엇갈린다', () => {
    const [cost, rollover] = checkStages(0, 'funding-cost', [
      ['2026-04-15', 10, 35, 'cost'], ['2026-04-17', 11, 5, 'rollover'],
    ]);
    const bank = 'dundeun-bank';
    const savings = 'geumgo-savings';
    const world = worlds[0]!;
    expect(cost!.item).toMatchObject({
      title: '외화 조달 비용 상승, 금융주 동반 하락',
      body: '든든금융과 금고저축은행의 외화 만기가 다가왔다. 저축은행 쪽의 단기 조달 비중이 더 높다.',
      layer: 'industry', sectors: ['finance'],
      impact: { market: false, sectors: ['finance'], stocks: { [bank]: -1, [savings]: -1 } },
    });
    expect(rollover!.item).toMatchObject({
      title: '든든금융 차환 성공, 금고저축은행 지연',
      body: '든든금융은 만기 자금을 새로 마련했다. 금고저축은행은 자금 조달이 늦어지고 있다.',
      layer: 'industry', sectors: ['finance'],
      impact: { market: false, sectors: [], stocks: { [bank]: 1, [savings]: -1 } },
    });
    expect(rollover!.at.day - cost!.at.day).toBe(2);
    for (const [stock, direction] of [[bank, 1], [savings, -1]] as const) {
      expect(cost!.shift(stock)).toBeLessThanOrEqual(-0.03);
      expect(cost!.shift(stock)).toBeGreaterThanOrEqual(-0.08);
      expect(rollover!.shift(stock) * direction).toBeGreaterThanOrEqual(0.03);
      expect(rollover!.shift(stock) * direction).toBeLessThanOrEqual(0.09);
      expect((world.price(stock, rollover!.at) - world.price(stock, cost!.at)) * direction).toBeGreaterThan(0);
    }
    for (const { item } of [cost!, rollover!]) {
      expect(eventArtFor(item.template, item.stage)?.scene).toBe('marketBoard');
    }
  });

  it('2. 통화스와프 급등 뒤 금융권 조달과 환율 후속 보도에 업종별로 반응한다', () => {
    const [swap, funding, exchangeRate] = checkStages(0, 'currency-swap', [
      ['2026-07-13', 11, 20, 'swap'], ['2026-07-14', 10, 40, 'funding'], ['2026-07-16', 11, 5, 'exchange-rate'],
    ]);
    const shifts = worlds[0]!.stocks.map(stock => swap!.shift(stock.id)).sort((a, b) => a - b);
    expect(shifts.filter(change => change > 0).length).toBeGreaterThan(90);
    expect(shifts[50]).toBeGreaterThan(0.04);
    expect(swap!.shift('hanmaeum-sec')).toBeGreaterThan(0.18);
    expect(swap!.shift('jebi-air')).toBeGreaterThan(0.18);
    expect(swap!.shift('keun-mart')).toBeGreaterThan(0.08);
    expect(swap!.shift('hanbit-semi')).toBeLessThan(0.04);
    expect(funding!.at.day - swap!.at.day).toBe(1);
    expect(exchangeRate!.at.day - swap!.at.day).toBe(3);
    expect(funding!.shift('hanmaeum-sec')).toBeGreaterThan(0.04);
    expect(funding!.shift('eutteum-bank')).toBeGreaterThan(0.025);
    expect(funding!.shift('jebi-air')).toBeLessThan(-0.01);
    expect(funding!.shift('jebi-air')).toBeGreaterThan(-0.04);
    expect(exchangeRate!.shift('jebi-air')).toBeGreaterThan(0.04);
    expect(exchangeRate!.shift('myeonse-kingdom')).toBeGreaterThan(0.04);
    expect(exchangeRate!.shift('mirae-chips')).toBeLessThan(-0.04);
    expect(eventArtFor(swap!.item.template, swap!.item.stage)?.scene).toBe('govBrief');
    for (const { item } of [funding!, exchangeRate!]) {
      expect(eventArtFor(item.template, item.stage)?.scene).toBe('marketBoard');
    }
    expect(exchangeRate!.item.impact?.stocks).toMatchObject({ 'jebi-air': 1, 'myeonse-kingdom': 1, 'mirae-chips': -1 });
  });

  it('3. 연체에서 파산까지 저축은행 낙폭이 커지고 대출 문턱 보도에서 유통도 내린다', () => {
    const world = worlds[1]!;
    const [arrears, losses, failure, credit] = checkStages(1, 'credit-crunch', [
      ['2032-03-08', 10, 10, 'arrears'], ['2032-03-10', 11, 20, 'losses'],
      ['2032-03-12', 13, 10, 'failure'], ['2032-03-16', 10, 20, 'credit'],
    ]);
    const savings = 'geumgo-savings';
    const bank = 'dundeun-bank';
    expect(arrears!.shift(savings)).toBeLessThan(-0.045);
    expect(losses!.shift(savings)).toBeLessThan(arrears!.shift(savings) - 0.02);
    expect(failure!.shift(savings)).toBeLessThan(losses!.shift(savings) - 0.045);
    expect(failure!.shift(savings)).toBeLessThan(failure!.shift(bank) - 0.08);
    expect(world.price(savings, failure!.at) / earlierClose(world, savings, arrears!.at.day) - 1).toBeLessThan(-0.18);
    expect(credit!.shift('keun-mart')).toBeLessThan(-0.05);
    expect(credit!.shift('keun-mart')).toBeLessThan(credit!.shift('hanbit-semi') - 0.04);
  });

  it('35세 폭염 첫 분봉은 함께 오르고 비용 공개에서는 새벽배송과 은빈제과가 엇갈린다', () => {
    const world = worlds[1]!;
    const [surge, costs] = checkStages(1, 'heatwave-cold-delivery', [
      ['2032-06-02', 10, 30, 'surge'], ['2032-06-04', 13, 10, 'costs'],
    ]);
    const delivery = 'saebyeok-delivery';
    const confectionery = 'dalkom-confect';
    expect(surge!.item).toMatchObject({
      title: '이른 폭염에 냉동식품 주문 급증',
      body: '아이스크림과 냉동식품 주문이 몰리자 새벽배송이 임시 냉동차를 투입했다. 은빈제과의 아이스크림 납품도 늘었다.',
      layer: 'industry', sectors: ['consumer'],
      impact: { market: false, sectors: [], stocks: { [delivery]: 1, [confectionery]: 1 } },
    });
    expect(costs!.item).toMatchObject({
      title: '폭염 특수, 엇갈린 비용',
      body: '은빈제과는 기존 생산 여력으로 추가 주문을 소화했다. 새벽배송은 임시 냉동차와 추가 인력 비용이 늘었다.',
      layer: 'industry', sectors: ['consumer'],
      impact: { market: false, sectors: [], stocks: { [delivery]: -1, [confectionery]: 1 } },
    });
    expect(eventArtFor(surge!.item.template, surge!.item.stage)?.scene).toBe('robotFleet');
    expect(eventArtFor(costs!.item.template, costs!.item.stage)?.scene).toBe('earningsDesk');
    expect(costs!.at.day - surge!.at.day).toBe(2);
    for (const [change, low, high] of [
      [surge!.shift(delivery), 0.05, 0.07], [surge!.shift(confectionery), 0.02, 0.03],
      [costs!.shift(delivery), -0.08, -0.05], [costs!.shift(confectionery), 0.03, 0.05],
    ] as const) {
      expect(change).toBeGreaterThanOrEqual(low);
      expect(change).toBeLessThanOrEqual(high);
    }
    expect(world.price(delivery, costs!.at)).toBeLessThan(world.price(delivery, surge!.at));
    expect(world.price(confectionery, costs!.at)).toBeGreaterThan(world.price(confectionery, surge!.at));
  });

  it('4. 시범 평가 뒤 양산과 발주 때 공급주가 앞서며 발주의 가치 반영은 여러 날 이어진다', () => {
    const world = worlds[1]!;
    const [trial, approval, order] = checkStages(1, 'battery-orders', [
      ['2032-08-23', 10, 30, 'trial'], ['2032-08-25', 11, 30, 'approval'], ['2032-08-30', 10, 20, 'order'],
    ]);
    const battery = 'beongae-battery';
    const material = 'yanggeuk-material';
    expect(trial!.shift('lithium-mine')).toBeGreaterThan(0.01);
    expect(approval!.shift(battery) - approval!.shift('lithium-mine')).toBeGreaterThan(0.07);
    for (const stock of [battery, material]) {
      expect(order!.shift(stock)).toBeGreaterThan(0.11);
      expect(world.price(stock, order!.at) / earlierClose(world, stock, trial!.at.day) - 1).toBeGreaterThan(0.20);
      expect(world.day(order!.at.day).impulses).toContainEqual(expect.objectContaining({ kind: 'value', stock, days: 9 }));
    }
    expect(order!.shift('jeongoche-lab')).toBeLessThan(0.03);
  });

  it('5. 이동 제한의 피해주와 수혜주가 엇갈리고 해제와 예약 회복이 다른 날 반영된다', () => {
    const [cutbacks, restrictions, easing, bookings] = checkStages(2, 'travel-reopening', [
      ['2042-03-04', 10, 20, 'cutbacks'], ['2042-03-06', 11, 45, 'restrictions'],
      ['2042-03-13', 10, 20, 'easing', '이동 제한이 일부 풀리면서 여행·공연 업체들이 영업 재개를 준비하고 있다. 예약이 얼마나 늘지는 아직 알 수 없다.'],
      ['2042-03-18', 11, 20, 'bookings'],
    ]);
    expect(cutbacks!.shift('jebi-air')).toBeLessThan(-0.05);
    expect(restrictions!.shift('jebi-air')).toBeLessThan(-0.15);
    expect(restrictions!.shift('hansori-music')).toBeLessThan(-0.11);
    expect(restrictions!.shift('kit-nara')).toBeGreaterThan(0.14);
    expect(restrictions!.shift('molabogi-ott')).toBeGreaterThan(0.11);
    expect(easing!.shift('jebi-air')).toBeGreaterThan(0.06);
    expect(easing!.shift('kit-nara')).toBeLessThan(-0.05);
    expect(bookings!.shift('jebi-air')).toBeGreaterThan(easing!.shift('jebi-air') + 0.03);
    expect(bookings!.shift('hansori-music')).toBeGreaterThan(0.08);
  });

  it('6. 수출 허가 재개는 출하 대기 기업의 주가에 즉시 반영된다', () => {
    const [permit] = checkStages(2, 'export-permits', [['2042-09-02', 11, 10, 'permit']]);
    expect(permit!.shift('hanbit-semi')).toBeGreaterThan(0.13);
    expect(permit!.shift('mirae-chips')).toBeGreaterThan(0.20);
    expect(permit!.shift('himchan-motor')).toBeGreaterThan(0.12);
    expect(permit!.shift('mirae-chips') - permit!.shift('kkaebi-ai')).toBeGreaterThan(0.07);
    expect(permit!.shift('himchan-motor') - permit!.shift('jayul-lab')).toBeGreaterThan(0.05);
  });

  it('7. 원유 운송 중단 때 정유와 항공이 엇갈리고 비축유 발표에서 뒤집힌다', () => {
    const [inventory, terminal, release] = checkStages(3, 'oil-supply-shock', [
      ['2052-03-05', 10, 40, 'inventory'], ['2052-03-07', 11, 25, 'terminal'], ['2052-03-12', 13, 0, 'release'],
    ]);
    expect(inventory!.shift('keunbada-oil')).toBeGreaterThan(0.04);
    expect(inventory!.shift('blue-sky-air')).toBeLessThan(-0.03);
    expect(terminal!.shift('keunbada-oil')).toBeGreaterThan(0.11);
    expect(terminal!.shift('blue-sky-air')).toBeLessThan(-0.12);
    expect(release!.shift('keunbada-oil')).toBeLessThan(-0.08);
    expect(release!.shift('blue-sky-air')).toBeGreaterThan(0.10);
  });

  it('8. 첫 편입과 최종 편입이 모두 대상 종목을 올리고 이후 수급이 잦아든다', () => {
    const world = worlds[3]!;
    const [announcement, first, final, settled] = checkStages(3, 'index-inclusion', [
      ['2052-08-26', 10, 15, 'announcement'], ['2052-08-28', 14, 10, 'first'],
      ['2052-09-02', 14, 10, 'final'], ['2052-09-03', 10, 20, 'settled'],
    ]);
    for (const id of ['woozu-elec', 'gureum-storage', 'pyeonuijeom-24']) {
      expect(announcement!.shift(id)).toBeGreaterThan(0.02);
      expect(first!.shift(id)).toBeGreaterThan(0.07);
      expect(final!.shift(id)).toBeGreaterThan(0.07);
      expect(settled!.shift(id)).toBeLessThan(-0.025);
      const stock = world.stocks.find(stock => stock.id === id)!;
      expect(detailedNewsAffectsStock(final!.item.impact!, stock)).toBe(true);
    }
    expect(Math.abs(final!.shift('hanbit-semi'))).toBeLessThan(0.01);
    expect(detailedNewsAffectsStock(final!.item.impact!, world.stocks.find(stock => stock.id === 'hanbit-semi')!)).toBe(false);
  });

  it('9. 긴급 매도에서 여러 업종이 동반 하락하고 종료 때 대표주가 일부 반등한다', () => {
    const world = worlds[4]!;
    const [disclosure, complete] = checkStages(4, 'fund-liquidation', [
      ['2064-03-06', 11, 15, 'disclosure'], ['2064-03-10', 10, 30, 'complete'],
    ]);
    expect(world.stocks.filter(stock => disclosure!.shift(stock.id) < -0.04).length).toBeGreaterThan(85);
    expect(disclosure!.shift('hanbit-semi')).toBeLessThan(-0.14);
    expect(disclosure!.shift('eutteum-bank')).toBeLessThan(-0.14);
    expect(disclosure!.shift('onnuri-portal')).toBeLessThan(-0.10);
    expect(complete!.shift('hanbit-semi')).toBeGreaterThan(0.07);
    expect(complete!.shift('eutteum-bank')).toBeGreaterThan(0.07);
    expect(complete!.shift('onnuri-portal')).toBeLessThan(0.03);
  });

  it('10. 휴장 기사가 날짜를 유지하고 재개장 첫 분에 피해주와 복구 관련주가 엇갈린다', () => {
    const world = worlds[4]!;
    const [closure, reopen] = checkStages(4, 'emergency-market-reopen', [
      ['2064-08-27', 14, 20, 'closure'],
      ['2064-08-29', 8, 0, 'reopen', '거래소가 설비 점검을 마치고 오늘 장을 다시 연다. 투자자들은 여행·유통업체와 복구 관련 업체가 각각 어떤 영향을 받을지 살피고 있다.'],
    ]);
    expect(world.calendar.indexOf('2064-08-28')).toBe(-1);
    expect(reopen!.at.day).toBe(closure!.at.day + 1);
    const morning = { day: reopen!.at.day, minute: 7 * 60 };
    const articles = recentNews(morning, 2, world).flatMap(group => group.items);
    expect(articles.filter(({ item }) => item.template === reopen!.item.template)).toMatchObject([
      { item: { story: closure!.item.story, stage: 'recovery', date: '2064-08-28', minute: 12 * 60, impact: { direction: 0 } } },
      { item: { story: closure!.item.story, stage: 'closure', date: '2064-08-27' } },
    ]);
    expect(reopen!.shift('jebi-air')).toBeLessThan(-0.05);
    expect(reopen!.shift('keun-mart')).toBeLessThan(-0.05);
    expect(reopen!.shift('pureun-gas')).toBeGreaterThan(0.05);
    expect(reopen!.shift('gureum-storage')).toBeGreaterThan(0.07);
    const stocks = world.day(reopen!.at.day).stocks;
    const dailyChange = (stock: string) => world.price(stock, reopen!.at) / stocks[stock]!.base - 1;
    expect(dailyChange('jebi-air')).toBeLessThan(-0.15);
    expect(dailyChange('keun-mart')).toBeLessThan(-0.06);
    expect(dailyChange('pureun-gas')).toBeGreaterThan(0.035);
    expect(dailyChange('gureum-storage')).toBeGreaterThan(0.06);
  });

  it.each([
    {
      age: '45세', chapter: 2, template: 'ad-budget-shift', gap: 2, layer: 'industry', sector: 'platform', target: undefined,
      stages: [['2042-06-09', 11, 20, 'tracking'], ['2042-06-11', 14, 10, 'shift']],
      titles: ['앱 간 광고 추적 제한…검색 광고는 유지', '광고비 검색으로 이동…짤방 계약 일부 유지'],
      art: ['appScreen', 'appScreen'],
      reactions: [
        { stock: 'jjal-sns', first: [-0.06, -0.04], follow: [0.02, 0.04], heldDirection: 1 },
        { stock: 'onnuri-portal', first: [0.02, 0.04], follow: [0.03, 0.05], heldDirection: 1 },
      ],
    },
    {
      age: '55세', chapter: 3, template: 'clinical-safety-review', gap: 3, layer: 'company', sector: 'bio',
      stages: [['2052-06-03', 10, 40, 'efficacy'], ['2052-06-06', 12, 50, 'safety']],
      titles: ['새싹바이오, 항암 후보 효능 공개', '새싹바이오, 안전성 자료 추가 요청'],
      art: ['drugVial', 'marketBoard'], target: 'saessak-bio',
      reactions: [{ stock: 'saessak-bio', first: [0.05, 0.08], follow: [-0.10, -0.06], heldDirection: -1 }],
    },
    {
      age: '67세', chapter: 4, template: 'grocery-coupon-pilot', gap: 2, layer: 'industry', sector: 'consumer', target: undefined,
      stages: [['2064-06-05', 10, 10, 'pilot'], ['2064-06-09', 13, 40, 'merchants']],
      titles: ['장보기 쿠폰 시범안 발표…가맹 기준 예고', '장보기 쿠폰 사용처 공개…큰마트 제외'],
      art: ['govBrief', 'govBrief'],
      reactions: [
        { stock: 'keun-mart', first: [0.04, 0.06], follow: [-0.08, -0.05], heldDirection: -1 },
        { stock: 'pyeonuijeom-24', first: [0.02, 0.04], follow: [0.04, 0.06], heldDirection: 1 },
      ],
    },
  ] as const)('$age 첫 기사와 후속 기사에 관련 종목이 반응하고 기사 사이 보유 손익도 갈린다', ({
    chapter, template, gap, layer, sector, target, stages, titles, art, reactions,
  }) => {
    const [first, follow] = checkStages(chapter, template, stages);
    const world = worlds[chapter]!;
    expect(follow!.at.day - first!.at.day).toBe(gap);
    expect([first!.item.title, follow!.item.title]).toEqual(titles);
    expect([first!.item.tag, follow!.item.tag]).toEqual(['공식 발표', '후속 보도']);
    expect([first!, follow!].map(({ item }) => eventArtFor(item.template, item.stage)?.scene)).toEqual(art);

    for (const [article, bounds] of [[first!, 'first'], [follow!, 'follow']] as const) {
      const affectedStocks = Object.fromEntries(reactions.map(reaction => [reaction.stock, Math.sign(reaction[bounds][0])]));
      expect(article.item).toMatchObject({
        layer, stock: target, sectors: [sector], impact: { stocks: affectedStocks, market: false, sectors: [] },
      });
      for (const reaction of reactions) {
        const [low, high] = reaction[bounds];
        expect(article.shift(reaction.stock)).toBeGreaterThanOrEqual(low);
        expect(article.shift(reaction.stock)).toBeLessThanOrEqual(high);
      }
    }
    const heldReturns = reactions.map(({ stock, heldDirection }) => {
      const change = world.price(stock, follow!.at) / world.price(stock, first!.at) - 1;
      expect(Math.sign(change)).toBe(heldDirection);
      return change;
    });
    if (heldReturns.length === 2) expect(Math.abs(heldReturns[0]! - heldReturns[1]!)).toBeGreaterThan(0.02);
  });

  it.each(chapters.map((_chapter, i) => i))('장 %i에서 큰 기사 없는 기간은 125거래일 이하다', { timeout: 60_000 }, index => {
    const { world, entryDay } = chapters[index]!;
    const deadline = chapterDeadline(world.calendar, entryDay).day;
    let gap = 0;
    let longest = 0;
    for (let day = entryDay; day <= deadline; day++) {
      const { date, news } = world.day(day);
      gap = news.some(item => item.headline && item.date === date) ? 0 : gap + 1;
      longest = Math.max(longest, gap);
    }
    expect(longest).toBeLessThanOrEqual(125);
  });
});
