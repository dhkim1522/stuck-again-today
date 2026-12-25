// life-v3 기사 글이 그 시점의 실제 시세와 맞는지, 같은 글이 짧은 사이에 되풀이되지 않는지 본다.
// 글을 고른 쪽(lifeV3News.ts)의 기억을 쓰지 않고, 장마다 world.price로 소문 때와 기사 때의 가격을 따로 잰다.
import { describe, expect, it } from 'vitest';
import { seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { LIFE_V3_CLAIMS, lifeV3EventsFor } from '../data/lifeV3/rules.ts';
import { TIME } from '../data/time.ts';
import { fingerprintRunSeed } from '../tools/market-fingerprint.ts';
import { chapterDeadline } from './chapterLife.ts';
import { openChapterMarket } from './chapterMarket.ts';
import { clueLines, stageTexts, type NewsItem } from './events.ts';
import { LIFE_V3_NEWS_GAP } from './lifeV3News.ts';

interface Seen { item: NewsItem; day: number; age: number; rise: number; tradingDate: string; name: string }

// 판 1·2의 다섯 장(29·35·45·55·67세). 장마다 처음부터 마감까지
const SAMPLE: Seen[][] = [1, 2].flatMap(run => seededLifeMarketsV3(fingerprintRunSeed(run)).map((market, chapter) => {
  const { world, entryDay } = openChapterMarket(market);
  const last = chapterDeadline(world.calendar, entryDay).day;
  const ref = new Map<string, number>();
  const out: Seen[] = [];
  for (let d = 0; d <= last; d++) {
    const day = world.day(d);
    for (const item of day.news) {
      const stock = item.stock && day.stocks[item.stock] ? item.stock : undefined;
      const price = stock && world.price(stock, { day: d, minute: item.date === day.date ? Math.min(item.minute, TIME.afterClose) - 1 : 0 });
      if (price && !ref.has(item.story)) ref.set(item.story, price);
      const first = ref.get(item.story);
      if (d < entryDay) continue;
      out.push({
        item, day: d, age: [29, 35, 45, 55, 67][chapter]!, rise: price && first ? price / first - 1 : 0, tradingDate: day.date,
        name: stock ? world.stocks.find(s => s.id === stock)!.name : '',
      });
    }
  }
  return out;
}));

describe('life-v3 기사 글과 시세', () => {
  it('글이 단정하는 오름폭·시각이 그때 실제 시세와 맞고, 틀린 숫자는 나오지 않는다', () => {
    const wrong: string[] = [];
    const checked = { rise: 0, before: 0 };
    for (const chapter of SAMPLE) for (const { item, age, rise, tradingDate, name } of chapter) {
      const text = item.title + '\n' + item.body;
      for (const claim of LIFE_V3_CLAIMS) {
        if (!text.includes(claim.bit.replaceAll('{stock}', name))) continue;
        const where = `${age}세 ${item.date} ${item.template}:${item.stage} ${item.title}`;
        if (claim.off) wrong.push(`${where}: 「${claim.bit}」는 나오지 않는다`);
        if (claim.rise !== undefined) {
          checked.rise++;
          if (!(rise >= claim.rise)) wrong.push(`${where}: 「${claim.bit}」인데 소문 뒤 ${(rise * 100).toFixed(1)}%`);
        }
        if (claim.before !== undefined) {
          checked.before++;
          if (!(item.date === tradingDate && item.minute < claim.before)) wrong.push(`${where}: 「${claim.bit}」인데 ${item.date} ${item.minute}분`);
        }
      }
    }
    expect(wrong).toEqual([]);
    expect(checked.rise).toBeGreaterThan(5);
    expect(checked.before).toBeGreaterThan(5);
  });

  it('소문 뒤 거의 오르지 않은 종목의 의심 기사는 과열 대신 근거를 묻는다', () => {
    const doubts = SAMPLE.flat().filter(({ item }) => item.stage === 'v3-doubt');
    const flat = doubts.filter(({ rise }) => rise < 0.03);
    expect(flat.length).toBeGreaterThan(5);
    for (const { item, rise } of flat) expect(item.title + item.body, `${item.date} ${(rise * 100).toFixed(1)}%`).not.toMatch(/급등|과열|오름폭|너무 올랐/);
  });

  it('장 첫 28거래일 안에서 같은 제목이 다른 이야기에 다시 나오는 일이 드물다', () => {
    let news = 0, repeats = 0;
    for (const chapter of SAMPLE) {
      const start = chapter[0]!.day;
      const seen = new Map<string, string>();
      for (const { item, day, name } of chapter) {
        if (day - start >= LIFE_V3_NEWS_GAP) break;
        if (!name) continue;
        news++;
        // 종목 이름만 다른 같은 글도 같은 글이다
        const title = item.title.replaceAll(name, '{stock}');
        const prev = seen.get(title);
        if (prev !== undefined && prev !== item.story) repeats++;
        seen.set(title, item.story);
      }
    }
    // 글을 다시 고르지 않으면 2106건 중 466건(22%), 고르면 276건(13%). 남는 반복은 대부분 실적 시즌의 실적 소문(글 6벌에 한 달 열 건 넘게)이다
    expect(news).toBeGreaterThan(1500);
    expect(repeats / news).toBeLessThan(0.16);
  });

  it('주장 목록의 글은 모두 v3에서 실제로 나올 수 있다', () => {
    const texts: string[] = [];
    const market = seededLifeMarketsV3(fingerprintRunSeed(1))[0]!;
    for (const tpl of lifeV3EventsFor(market.seed)) for (const stage of Object.values(tpl.stages)) {
      for (const date of ['2026-06-01', '2033-06-01', '2043-06-01', '2053-06-01', '2065-06-01']) {
        for (const text of stageTexts(stage, date)) texts.push(text.title, text.body);
        for (const set of stage.clues?.sets ?? []) texts.push(...clueLines(set, date));
      }
    }
    for (const claim of LIFE_V3_CLAIMS) expect(texts.some(text => text.includes(claim.bit)), claim.bit).toBe(true);
  });
});
