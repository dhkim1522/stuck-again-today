import { describe, expect, it } from 'vitest';
import { eventImageUrl } from '../ui/watercolor.ts';
import { eventArtFor } from './eventArt.ts';
import { FIRST_LIFE_MARKET_EVENTS } from './firstLifeMarketEvents.ts';
import { SPECIAL_DAYS, WEATHER, SEASONS, ACCOUNT_MOOD } from './conditions.ts';
import { DAILY_LINES, RETIRED_DAILY_LINES } from './dailyLines.ts';
import {
  DAILY_LINE_V3_BEFORE, DAILY_LINE_V3_EVENTS, DAILY_LINE_V3_LINE_RULES, DAILY_LINES_V3_MORE, QUIET_WEEKEND_LINES, RETIRED_DAILY_LINES_V3, WORK_DAY_LINES,
} from './dailyLinesV3.ts';
import { EVENTS } from './events.ts';
import { LIFE_CARDS } from './lifeCards.ts';
import { lifeCardById } from './lifeCardCatalog.ts';
import { FROM_35_NEW, LEGACY_CARD_RANGES, LIFE_CARDS_V3 } from './lifeCardsV3.ts';
import { LIFE_MARKET_SERIES_EVENTS } from './lifeMarketSeriesEvents.ts';
import { lifeIllustrations } from './lifeIllustrations.ts';
import { FIRST_DAY, GUIDE, OPENING } from './guide.ts';
import { MILESTONES } from './milestones.ts';
import { PEOPLE } from './people.ts';
import { STOCKS } from './stocks.ts';

/** 화면에서 차지하는 폭: 한글 한 자를 1, 그 밖(띄어쓰기, 숫자, 문장부호)을 0.5로 센다 */
const width = (s: string) => [...s].reduce((a, ch) => a + (/[가-힣]/.test(ch) ? 1 : 0.5), 0);

const specials = new Set(SPECIAL_DAYS.map((d) => d.id));
const weathers = new Set<string>(WEATHER.kinds.map((k) => k.id));
const seasons = new Set<string>(SEASONS.map((s) => s.id));
const moods = new Set(Object.keys(ACCOUNT_MOOD.names));
const events = new Set(EVENTS.map((e) => e.id));

describe('오늘의 한 줄', () => {
  it('이름표가 겹치지 않고 문구가 비어 있지 않다', () => {
    expect(new Set(DAILY_LINES.map((r) => r.id)).size).toBe(DAILY_LINES.length);
    for (const r of DAILY_LINES) expect(r.lines.length, r.id).toBeGreaterThan(0);
  });
  it('문구가 결산 칸에 들어간다 (길어도 세 줄)', () => {
    for (const r of DAILY_LINES) for (const line of r.lines) expect(width(line), line).toBeLessThanOrEqual(21);
  });
  it('조건에 쓴 이름이 실제로 있다', () => {
    for (const r of DAILY_LINES) {
      for (const s of r.when.special ?? []) expect(specials.has(s), `${r.id}: ${s}`).toBe(true);
      for (const w of r.when.weather ?? []) expect(weathers.has(w), `${r.id}: ${w}`).toBe(true);
    }
  });
  it('어떤 손익률에도 맞는 묶음이 있다', () => {
    // 20시 결산 묶음만 (주말·돌아옴 화면의 묶음 on은 빼고)
    const base = DAILY_LINES.filter((r) => !r.on && r.chance === 1 && Object.keys(r.when).every((k) => k === 'pnlMin' || k === 'pnlMax'));
    for (let p = -30; p <= 30; p += 0.5) {
      const hit = base.some((r) => (r.when.pnlMin ?? -Infinity) <= p && p < (r.when.pnlMax ?? Infinity));
      expect(hit, `손익률 ${p}%`).toBe(true);
    }
  });
});

describe('오늘의 한 줄: 새 판(life-v3)', () => {
  const v3 = [...DAILY_LINE_V3_BEFORE, QUIET_WEEKEND_LINES, WORK_DAY_LINES, ...RETIRED_DAILY_LINES_V3];
  const more = Object.values(DAILY_LINES_V3_MORE).flat();
  it('이름표가 겹치지 않고 문구가 비어 있지 않다', () => {
    const ids = [...DAILY_LINES, ...v3].map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const r of v3) expect(r.lines.length, r.id).toBeGreaterThan(0);
    for (const r of v3) expect(new Set(r.lines).size, r.id).toBe(r.lines.length);
  });
  it('문구가 결산 칸에 들어간다 (길어도 세 줄)', () => {
    for (const r of v3) for (const line of r.lines) expect(width(line), line).toBeLessThanOrEqual(21);
    for (const line of more) expect(width(line), line).toBeLessThanOrEqual(21);
  });
  it('재직 판에 새 판에서만 더하는 문장(#50)은 있는 묶음에 붙고, 어느 묶음의 문장과도 겹치지 않는다', () => {
    for (const id of Object.keys(DAILY_LINES_V3_MORE)) expect(DAILY_LINES.some((r) => r.id === id), id).toBe(true);
    const others = [...DAILY_LINES, ...v3.filter((r) => r !== WORK_DAY_LINES)].flatMap((r) => r.lines);
    const added = [...WORK_DAY_LINES.lines, ...more];
    expect(added).toHaveLength(26 + 16 + 4 + 4);
    expect(new Set(added).size).toBe(added.length);
    for (const line of added) expect(others, line).not.toContain(line);
  });
  it('조건에 쓴 이름이 실제로 있다', () => {
    for (const r of v3) {
      for (const s of r.when.special ?? []) expect(specials.has(s), `${r.id}: ${s}`).toBe(true);
      for (const w of r.when.weather ?? []) expect(weathers.has(w), `${r.id}: ${w}`).toBe(true);
      for (const s of r.when.season ?? []) expect(seasons.has(s), `${r.id}: ${s}`).toBe(true);
    }
    const ids = new Set([...DAILY_LINES, ...RETIRED_DAILY_LINES_V3].map((r) => r.id));
    for (const id of DAILY_LINE_V3_EVENTS) expect(ids.has(id), id).toBe(true);
  });
  it('문장마다 붙인 조건은 실제 문장을 가리킨다', () => {
    const all = new Set([...[...DAILY_LINES, ...v3].flatMap((r) => r.lines), ...more]);
    for (const line of Object.keys(DAILY_LINE_V3_LINE_RULES)) expect(all.has(line), line).toBe(true);
  });
  it('일터 없는 판은 기존 아홉 문장을 모두 품고 #322에서 늘린 문장까지 중복이 없다', () => {
    const lines = RETIRED_DAILY_LINES_V3.flatMap((r) => r.lines);
    // 10-retired-lines에서 마지막 결산 셋 제외, 거래한 날 다섯과 #322의 음수 잔액·보유 없음 열여섯 추가
    expect(lines).toHaveLength(280 - 3 + 5 + 16);
    expect(new Set(lines).size).toBe(lines.length);
    for (const line of RETIRED_DAILY_LINES.flatMap((r) => r.lines)) expect(lines, line).toContain(line);
    expect(RETIRED_DAILY_LINES_V3.some((r) => r.id === 'retired-final-day')).toBe(false);
  });
  it('일터 없는 판에서 어떤 손익률에도 맞는 묶음이 있다 (67세 층이 아니어도)', () => {
    const base = RETIRED_DAILY_LINES_V3.filter((r) => !r.needs && !r.unless && r.chance === 1 && Object.keys(r.when).every((k) => k === 'pnlMin' || k === 'pnlMax'));
    for (let p = -30; p <= 30; p += 0.5) {
      const hit = base.some((r) => (r.when.pnlMin ?? -Infinity) <= p && p < (r.when.pnlMax ?? Infinity));
      expect(hit, `손익률 ${p}%`).toBe(true);
    }
  });
});

describe('생활 카드', () => {
  it('이름표가 겹치지 않는다', () => {
    expect(new Set(LIFE_CARDS.map((c) => c.id)).size).toBe(LIFE_CARDS.length);
  });
  it('카드마다 실제 수채화 파일과 대체 설명이 있다', () => {
    for (const card of LIFE_CARDS) {
      const art = lifeIllustrations[card.id];
      expect(art?.alt.trim(), card.id).toBeTruthy();
      expect(art && eventImageUrl(art.scene), card.id).toBeTruthy();
    }
  });
  it('확인만 하는 카드이거나 고르는 카드다', () => {
    for (const c of [...LIFE_CARDS, ...LIFE_CARDS_V3]) {
      const plain = c.label != null && c.cash != null;
      expect(plain !== (c.choices != null), c.id).toBe(true);
    }
  });
  it('새 판 카드는 빌려 쓸 수채화나 그릴 그림 한 줄이 있고, 수채화는 실제 파일과 대체 설명이 있다', () => {
    for (const card of LIFE_CARDS_V3) {
      expect(card.art || card.draw?.trim(), card.id).toBeTruthy();
      if (!card.art) continue;
      expect(card.art.alt.trim(), card.id).toBeTruthy();
      expect(eventImageUrl(card.art.scene), `${card.id}: ${card.art.scene}`).toBeTruthy();
    }
  });
  it('새 판 카드 이름표는 기존 카드와도 겹치지 않는다', () => {
    const ids = [...LIFE_CARDS, ...LIFE_CARDS_V3].map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('글이 카드에 들어간다', () => {
    const v3Copies = LEGACY_CARD_RANGES.flatMap(range => range.copy ? [lifeCardById(range.id, true)!] : []);
    for (const c of [...LIFE_CARDS, ...LIFE_CARDS_V3, ...v3Copies]) {
      expect(width(c.title), c.title).toBeLessThanOrEqual(22);
      expect(width(c.text), c.text).toBeLessThanOrEqual(50);
      for (const ch of c.choices ?? []) {
        expect(width(ch.label), ch.label).toBeLessThanOrEqual(7);
        expect(width(ch.after), ch.after).toBeLessThanOrEqual(50);
      }
    }
  });
  it('35세 새 카드(#356) 20장은 35세부터 뜨고 새 판 목록에 들어 있다', () => {
    expect(FROM_35_NEW).toHaveLength(20);
    const all = new Set(LIFE_CARDS_V3.map((c) => c.id));
    for (const c of FROM_35_NEW) {
      expect(all.has(c.id), c.id).toBe(true);
      expect([[35], [35, 45]].map((a) => a.join()), c.id).toContain(c.ages.join());
    }
  });
  it('조건에 쓴 이름이 실제로 있다', () => {
    for (const c of [...LIFE_CARDS, ...LIFE_CARDS_V3]) {
      for (const s of c.when?.special ?? []) expect(specials.has(s), `${c.id}: ${s}`).toBe(true);
      for (const w of c.when?.weather ?? []) expect(weathers.has(w), `${c.id}: ${w}`).toBe(true);
      for (const s of c.when?.season ?? []) expect(seasons.has(s), `${c.id}: ${s}`).toBe(true);
      for (const m of c.when?.mood ?? []) expect(moods.has(m), `${c.id}: ${m}`).toBe(true);
      for (const e of c.when?.event ?? []) expect(events.has(e), `${c.id}: ${e}`).toBe(true);
    }
  });
});

describe('이벤트와 종목 꼬리표', () => {
  const stockTags = new Set(STOCKS.flatMap((s) => s.tags ?? []));
  const eventTags = new Set(EVENTS.flatMap((e) => e.pick?.tags ?? []));

  it('이벤트 이름표가 겹치지 않는다', () => {
    expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length);
  });

  it('이벤트가 쓰는 꼬리표마다 그 꼬리표를 단 종목이 업종 안에 있다', () => {
    for (const e of EVENTS) {
      if (!e.pick?.tags) continue;
      expect(e.pick.sectors, `${e.id}: 꼬리표 이벤트는 업종도 적는다`).toBeDefined();
      const n = STOCKS.filter((s) => s.tags?.some((t) => e.pick!.tags!.includes(t)) && e.pick!.sectors!.includes(s.sector)).length;
      expect(n, `${e.id}`).toBeGreaterThan(0);
    }
  });

  it('종목에 단 꼬리표마다 그 사업 이야기가 하나 이상 있다', () => {
    for (const t of stockTags) expect(eventTags.has(t), t).toBe(true);
  });

  it('여러 벌 글은 비어 있지 않고, 제목은 한 줄(폭 28 안팎), 같은 단계 안에서 겹치지 않는다', () => {
    for (const e of EVENTS) for (const [k, st] of Object.entries(e.stages)) {
      const all = [st, ...(st.versions ?? [])];
      for (const v of all) {
        expect(v.title.length && v.body.length, `${e.id}.${k}`).toBeTruthy();
        expect(width(v.title.replace('{stock}', '종목이름').replace('{person}', '이름')), `${e.id}.${k}: ${v.title}`).toBeLessThanOrEqual(28.5);
      }
      expect(new Set(all.map((v) => v.title)).size, `${e.id}.${k}`).toBe(all.length);
    }
  });

  // 새 사건 창의 "무슨 일" 칸: 폭 318px, 띄어쓰기에서만 줄을 바꾼다(keep-all).
  // 본문 Galmuri9 18px(한글 18px) → 한 줄 17.5, 제목 Galmuri11 굵게 22px(한글 22px) → 한 줄 14.
  // 폭은 한글(과 …·%·~) 1, 그 밖 0.5. 제목이 "{stock}, " / "{stock} "으로 시작하면 창에서 그 부분을 뗀다.
  // {stock}은 가장 긴 종목 이름, {person}은 가장 긴 숨은 이름으로 잰다.
  const lineWidth = (s: string) => [...s].reduce((a, ch) => a + (/[가-힣ㄱ-ㅎ…%~]/.test(ch) ? 1 : 0.5), 0);
  const lineCount = (s: string, cap: number) => {
    let n = 1;
    let cur = -0.5;
    for (const word of s.split(' ')) {
      const ww = lineWidth(word);
      if (cur < 0 || cur + 0.5 + ww <= cap) cur += 0.5 + ww;
      else { n++; cur = ww; }
    }
    return n;
  };
  const longest = (xs: readonly string[]) => xs.reduce((a, b) => (lineWidth(b) > lineWidth(a) ? b : a), '');
  const stockName = longest(STOCKS.map((s) => s.name));
  const personName = longest(PEOPLE);
  const fill = (s: string) => s.replaceAll('{stock}', stockName).replaceAll('{person}', personName);

  it('새 사건 창에서 제목과 본문이 두 줄 안에 든다 (여러 벌 글도)', () => {
    for (const e of EVENTS) for (const [k, st] of Object.entries(e.stages)) for (const v of [st, ...(st.versions ?? [])]) {
      expect(lineCount(fill(v.title.replace(/^\{stock\}(, | )/, '')), 14), `${e.id}.${k} 제목: ${v.title}`).toBeLessThanOrEqual(2);
      expect(lineCount(fill(v.body), 17.5), `${e.id}.${k} 본문: ${v.body}`).toBeLessThanOrEqual(2);
    }
  });
});

describe('숨은 이름', () => {
  it('이름이 겹치지 않고, 이벤트 글에 이름 자리({person})가 있다', () => {
    expect(PEOPLE.length).toBeGreaterThan(0);
    expect(new Set(PEOPLE).size).toBe(PEOPLE.length);
    const texts = EVENTS.flatMap((e) => Object.values(e.stages).flatMap((st) => [st.title, st.body]));
    expect(texts.some((t) => t.includes('{person}'))).toBe(true);
  });

  it('이벤트 글에 이름을 직접 적지 않는다(이름은 {person} 자리로만, 여러 벌 글도)', () => {
    for (const e of EVENTS) for (const st of Object.values(e.stages)) for (const v of [st, ...(st.versions ?? [])]) for (const n of PEOPLE) {
      expect(`${v.title} ${v.body}`.includes(`${n} `) || `${v.title} ${v.body}`.includes(`${n}의`), `${e.id}: ${n}`).toBe(false);
    }
  });

  it('횡령 같은 범죄 사건 글에는 {person}을 쓰지 않는다', () => {
    for (const st of Object.values(EVENTS.find((e) => e.id === 'embezzle')!.stages)) {
      for (const v of [st, ...(st.versions ?? [])]) expect(`${v.title} ${v.body}`).not.toContain('{person}');
    }
  });
});

describe('처음 안내', () => {
  it('이름표가 겹치지 않고, 한 줄은 폭 44 이하', () => {
    expect(new Set(GUIDE.map((g) => g.id)).size).toBe(GUIDE.length);
    for (const g of GUIDE) expect(width(g.text), g.id).toBeLessThanOrEqual(44);
  });

  it('오프닝 컷: 두 줄까지, 줄마다 폭 14 이하(이름은 여섯 자로 셈)', () => {
    expect(new Set(OPENING.map((c) => c.id)).size).toBe(OPENING.length);
    for (const c of OPENING) {
      expect(c.lines.length, c.id).toBeLessThanOrEqual(2);
      for (const line of c.lines) expect(width(line.replace('{name}', '여섯글자이름')), line).toBeLessThanOrEqual(14);
    }
  });

  it('첫날 따라 하기: 이름표가 겹치지 않고, 말은 폭 44 이하, 점은 1~7을 차례로', () => {
    expect(new Set(FIRST_DAY.map((s) => s.id)).size).toBe(FIRST_DAY.length);
    for (const s of FIRST_DAY) expect(width(s.text), s.id).toBeLessThanOrEqual(44);
    for (let i = 1; i < FIRST_DAY.length; i++) expect(FIRST_DAY[i]!.stage - FIRST_DAY[i - 1]!.stage).toBeGreaterThanOrEqual(0);
    expect(new Set(FIRST_DAY.map((s) => s.stage))).toEqual(new Set([1, 2, 3, 4, 5, 6, 7]));
  });
});

describe('자산 단계와 갈림길', () => {
  it('이름표가 겹치지 않고, 금액이 커지는 순서다', () => {
    expect(new Set(MILESTONES.map((m) => m.id)).size).toBe(MILESTONES.length);
    for (let i = 1; i < MILESTONES.length; i++) expect(MILESTONES[i]!.at).toBeGreaterThan(MILESTONES[i - 1]!.at);
  });
  it('켜진 갈림길마다 수채화 파일과 대체 설명이 있다', () => {
    for (const fork of MILESTONES.filter((m) => m.on)) {
      expect(fork.art.alt.trim(), fork.id).toBeTruthy();
      expect(eventImageUrl(fork.art.scene), fork.id).toBeTruthy();
    }
  });
});

describe('사건 도감 이름', () => {
  it('모든 사건에 짧은 이름이 있고 겹치지 않는다', () => {
    const names = EVENTS.map((e) => e.name);
    for (const n of names) {
      expect(n, '이름 없음').toBeTruthy();
      expect([...n!].length, n).toBeLessThanOrEqual(10);
      expect(n, '이름에 종목·사람 자리를 쓰지 않는다').not.toMatch(/[{}]/);
    }
    expect(new Set(names).size).toBe(names.length);
  });
  it('종목 이름이 들어가지 않는다', () => {
    for (const e of EVENTS) for (const s of STOCKS) expect(e.name, e.id).not.toContain(s.name);
  });
});

it('예약 사건은 기존 추첨과 겹치지 않고 모든 기사에 실제 그림과 대체 설명이 있다', () => {
  const stockIds = new Set(STOCKS.map(stock => stock.id));
  const chapters = [FIRST_LIFE_MARKET_EVENTS, ...LIFE_MARKET_SERIES_EVENTS];
  const scheduledIds = new Set<string>();
  for (const { templates, schedule } of chapters) for (const event of templates) {
    expect(events.has(event.id), event.id).toBe(false);
    expect(event.weight, event.id).toBe(0);
    expect(scheduledIds.has(event.id), event.id).toBe(false);
    scheduledIds.add(event.id);
    expect(schedule.filter(start => start.template === event.id), event.id).toHaveLength(1);
    for (const [key, stage] of Object.entries(event.stages)) {
      expect(stage.title.trim(), key).toBeTruthy();
      expect(width(stage.title), key).toBeLessThanOrEqual(28.5);
      expect(stage.body.trim(), key).toBeTruthy();
      for (const stock of Object.keys(stage.impactOverride?.stocks ?? {})) expect(stockIds.has(stock), key).toBe(true);
      const art = eventArtFor(event.id, key);
      expect(art?.alt.trim(), key).toBeTruthy();
      expect(art && eventImageUrl(art.scene), key).toBeTruthy();
    }
  }
});
