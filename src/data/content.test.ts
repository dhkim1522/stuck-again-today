import { describe, expect, it } from 'vitest';
import { SPECIAL_DAYS, WEATHER, SEASONS, ACCOUNT_MOOD } from './conditions.ts';
import { DAILY_LINES } from './dailyLines.ts';
import { EVENTS } from './events.ts';
import { LIFE_CARDS } from './lifeCards.ts';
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
    const base = DAILY_LINES.filter((r) => r.chance === 1 && Object.keys(r.when).every((k) => k === 'pnlMin' || k === 'pnlMax'));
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
  it('확인만 하는 카드이거나 고르는 카드다', () => {
    for (const c of LIFE_CARDS) {
      const plain = c.label != null && c.cash != null;
      expect(plain !== (c.choices != null), c.id).toBe(true);
    }
  });
  it('글이 카드에 들어간다', () => {
    for (const c of LIFE_CARDS) {
      expect(width(c.title), c.title).toBeLessThanOrEqual(22);
      expect(width(c.text), c.text).toBeLessThanOrEqual(50);
      for (const ch of c.choices ?? []) {
        expect(width(ch.label), ch.label).toBeLessThanOrEqual(7);
        expect(width(ch.after), ch.after).toBeLessThanOrEqual(50);
      }
    }
  });
  it('조건에 쓴 이름이 실제로 있다', () => {
    for (const c of LIFE_CARDS) {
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
    // cameo는 사업이 아니라 숨은 이름 표시(부끄러운 사건을 피하는 데만 쓴다)
    for (const t of stockTags) if (t !== 'cameo') expect(eventTags.has(t), t).toBe(true);
  });

  it('피하는 꼬리표(avoidTags)는 실제로 종목에 달려 있다', () => {
    for (const e of EVENTS) for (const t of e.pick?.avoidTags ?? []) expect(stockTags.has(t), `${e.id}: ${t}`).toBe(true);
  });
});
