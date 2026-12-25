// 네 겹 주가 모델 (기획서 4장)
//
// 로그 가격 = 기업 가치                       (1겹: 서서히 변함)
//           + 시장 심리×민감도 + 업종 분위기×민감도 + 종목 분위기   (2겹: 충격 뒤 반감기로 되돌림)
//           + 선반영                          (3겹: 소문 때 미리 오르고 발표 때 빠짐)
//           + 세력                            (4겹: 소형주를 띄웠다가 던짐)
//           + 잔물결                          (일상 잡음)
//
// 이것이 "속마음 가격"이고, 실제 체결 가격은 여기에 상·하한가(±30%)와 호가 단위를 씌운 값이다.
// 속마음 가격이 상한가보다 높으면 다음 날도 상한가로 출발할 수 있다(연속 상한가).
//
// 1분마다 한 번 계산한다(08:00~20:00, 하루 720번). 플레이어 매매는 주가에 영향을 주지 않는다.

import { MARKET } from '../data/market.ts';
import { SEEDED_LAYER_INTERVAL } from '../data/seededMarketSampling.ts';
import { TIME } from '../data/time.ts';
import { CHARACTERS, type Character, type CharacterId } from '../data/characters.ts';
import type { StockDef } from '../data/stocks.ts';
import { Rng } from './rng.ts';
import { priceLimits, roundToTick } from './ticks.ts';

export const MINUTES_PER_DAY = TIME.afterClose - TIME.preOpen; // 720
/** 분봉은 해당 분이 끝날 때부터 체결가로 조회된다. */
export const BAR_DURATION_MINUTES = 1;
/** 정규장 마지막 분의 칸 번호 (15:29~15:30) */
export const REGULAR_CLOSE_INDEX = TIME.regularClose - TIME.preOpen - 1;

// ───────────────────────── 바깥에서 주가에 주는 충격 (이벤트 엔진이 만든다) ─────────────────────────

export type Impulse =
  /** 기업 가치를 size만큼 days일에 걸쳐 서서히 바꾼다 */
  | { kind: 'value'; stock: string; size: number; days: number }
  /** 분위기에 즉시 충격. 그 뒤 반감기에 따라 되돌아간다 (과잉 반응 후 되돌림) */
  | { kind: 'mood'; scope: 'market'; size: number }
  | { kind: 'mood'; scope: 'sector'; sector: string; size: number }
  | { kind: 'mood'; scope: 'stock'; stock: string; size: number }
  /** 선반영 목표를 정한다. 같은 key의 소문은 하나로 묶인다. level 0 = 풀림(발표·헛소문 판명) */
  | { kind: 'anticipate'; stock: string; key: string; level: number }
  /**
   * 정해 둔 시세 (life-v3 인증방). 이 분의 체결가를 전날 종가 대비 change로 맞춘다. 맞추려고 더한 값은
   * 다음 맞춤까지 그대로 남고, 그사이 다른 겹은 평소대로 흔들린다
   */
  | { kind: 'pin'; stock: string; change: number }
  /** 그날 아침 이 종목에 새 세력이 붙지 않는다. 이미 붙은 세력은 그대로 간다 */
  | { kind: 'quiet'; stock: string };

/** minute: 그날 몇 시 몇 분에 일어나는가. 08:00 이전이면 개장 직전에 반영돼 시초가가 튄다 */
export type ScheduledImpulse = Impulse & { minute: number };

// ───────────────────────── 상태 (하루가 시작할 때의 모습. 그대로 저장·복원할 수 있다) ─────────────────────────

export type PumpPhase = 'idle' | 'accumulate' | 'pump' | 'dump' | 'fade';

export interface PumpState {
  phase: PumpPhase;
  level: number;
  /** 이번 단계가 끝날 때 도달할 값 */
  target: number;
  /** 이번 단계의 시작 값 */
  from: number;
  days: number;
  dayInPhase: number;
}

export interface Anticipation {
  key: string;
  level: number;
  target: number;
  halfLife: number;
}

export interface StockState {
  value: number;
  mood: number;
  ripple: number;
  anticipation: Anticipation[];
  valuePending: { perDay: number; daysLeft: number }[];
  pump: PumpState;
  /** 전날 정규장 종가 (오늘 상·하한가 기준) */
  base: number;
  /** 마지막 체결가 */
  last: number;
  /** 정해 둔 시세를 맞추려고 더한 값 (로그). life-v3 인증방 종목만 있다 */
  pin?: number;
  /** 다음 기록 걸음에서 맞출 전날 종가 대비 변화 */
  pinTo?: number;
}

export interface MarketState {
  marketMood: number;
  sectorMood: Record<string, number>;
  stocks: Record<string, StockState>;
}

export function initialMarketState(stocks: StockDef[]): MarketState {
  const st: MarketState = { marketMood: 0, sectorMood: {}, stocks: {} };
  for (const s of stocks) {
    st.sectorMood[s.sector] = 0;
    st.stocks[s.id] = {
      value: Math.log(s.price),
      mood: 0,
      ripple: 0,
      anticipation: [],
      valuePending: [],
      pump: { phase: 'idle', level: 0, target: 0, from: 0, days: 0, dayInPhase: 0 },
      base: s.price,
      last: s.price,
    };
  }
  return st;
}

export function cloneMarketState(s: MarketState): MarketState {
  return structuredClone(s);
}

// ───────────────────────── 하루치 결과 ─────────────────────────

export interface StockDay {
  /** 1분마다 체결가 (720칸, 08:01 ... 20:00 시점) */
  prices: Float64Array;
  open: number;
  high: number;
  low: number;
  /** 20:00 마지막 가격 */
  close: number;
  /** 15:30 정규장 종가 (다음 날 기준가) */
  regularClose: number;
  base: number;
  upper: number;
  lower: number;
  hitUpper: boolean;
  hitLower: boolean;
  /** 이날 아침 세력 단계 (검증용) */
  pumpPhase: PumpPhase;
  /** 이날 끝의 네 겹 값 (검증용) */
  layers: { value: number; mood: number; anticipation: number; pump: number };
}

export interface MarketDay {
  stocks: Record<string, StockDay>;
  /** 시장 심리 (720칸). 0 근처 = 보통, + = 탐욕, - = 공포 */
  marketMood: Float64Array;
}

// ───────────────────────── 하루 안의 활발함 (흔들림 크기) ─────────────────────────

const ACTIVITY: Float64Array = (() => {
  const a = MARKET.activity;
  const w = new Float64Array(MINUTES_PER_DAY);
  for (let i = 0; i < MINUTES_PER_DAY; i++) {
    const m = TIME.preOpen + i;
    if (m < TIME.regularOpen) w[i] = a.pre;
    else if (m < TIME.regularOpen + 30) w[i] = a.regular * a.regularOpenBoost;
    else if (m >= TIME.regularClose - 30 && m < TIME.regularClose) w[i] = a.regular * a.regularCloseBoost;
    else if (m < TIME.regularClose) w[i] = a.regular;
    else w[i] = a.after;
  }
  return w;
})();
const ACTIVITY_SUM = ACTIVITY.reduce((x, y) => x + y, 0);
const ACTIVITY_MEAN = ACTIVITY_SUM / MINUTES_PER_DAY;

/** 반감기 → 한 걸음(dt)마다 남는 비율 */
function keep(halfLife: number, dt: number): number {
  return Math.pow(0.5, dt / halfLife);
}

/** 평균으로 돌아가는 흔들림 (OU 과정) 한 걸음. sd는 오래 두었을 때의 표준편차 */
function ouStep(x: number, halfLife: number, sd: number, dt: number, z: number): number {
  const k = keep(halfLife, dt);
  return x * k + sd * Math.sqrt(1 - k * k) * z;
}

// ───────────────────────── 세력 ─────────────────────────

function pumpDayStart(p: PumpState, ch: Character, rng: Rng): void {
  const P = MARKET.pump;
  const next = (phase: PumpPhase, days: number, target: number) => {
    p.phase = phase;
    p.days = days;
    p.dayInPhase = 0;
    p.from = p.level;
    p.target = target;
  };
  // rng를 쓰는 횟수가 단계와 상관없이 같도록 미리 뽑는다
  const r = [rng.next(), rng.next(), rng.next()] as const;
  const lerp = (range: readonly [number, number], u: number) => range[0] + (range[1] - range[0]) * u;
  const days = (range: readonly [number, number], u: number) =>
    range[0] + Math.floor(u * (range[1] - range[0] + 1));

  if (p.phase === 'idle') {
    if (ch.pumpChance > 0 && r[0] < ch.pumpChance) {
      next('accumulate', days(P.accumulate.days, r[1]), lerp(P.accumulate.rise, r[2]));
    }
    return;
  }
  if (p.phase === 'fade') {
    if (Math.abs(p.level) < 0.004) next('idle', 0, 0);
    return;
  }
  if (p.dayInPhase < p.days) return;
  if (p.phase === 'accumulate') next('pump', days(P.pump.days, r[1]), p.level + lerp(ch.pumpRise, r[2]));
  else if (p.phase === 'pump') next('dump', days(P.dump.days, r[1]), lerp(P.dump.to, r[2]));
  else if (p.phase === 'dump') next('fade', 0, 0);
}

/** 오늘 끝에 도달할 목표 */
function pumpDayGoal(p: PumpState): number {
  if (p.phase === 'idle' || p.phase === 'fade') return 0;
  const f = Math.min(1, (p.dayInPhase + 1) / p.days);
  return p.from + (p.target - p.from) * f;
}

// ───────────────────────── 하루 시뮬레이션 ─────────────────────────

export interface DayContext {
  seed: string;
  day: number;
  /** 직전 거래일과 사이에 쉰 날 수 (평일 연속이면 0, 주말이면 2). 첫날은 -1 */
  closedDays: number;
  stocks: StockDef[];
  impulses: ScheduledImpulse[];
  balance?: {
    seeded?: boolean;
    seededMarketMoodScale?: number;
    characters: Partial<Record<CharacterId, Partial<Character>>>;
    stockMoodHalfLife: number;
    pumpVolBoost: number;
  };
}

/**
 * 하루를 계산한다. state는 바뀌어 그날 끝의 상태가 된다.
 * 같은 (seed, day, 시작 상태, 충격 목록)이면 항상 같은 결과가 나온다.
 */
export function simulateDay(state: MarketState, ctx: DayContext): MarketDay {
  const { seed, day, stocks, balance } = ctx;
  const M = MARKET;
  const stockMoodHalfLife = balance?.stockMoodHalfLife ?? M.stockMood.halfLife;
  const pumpVolBoost = balance?.pumpVolBoost ?? M.pump.volBoost;

  const seeded = balance?.seeded === true;
  const marketSd = M.marketMood.sd * (seeded ? balance.seededMarketMoodScale ?? 1 : 1);
  const marketRng = Rng.of(seed, 'market-mood', day);
  for (const def of stocks) if (!(def.sector in state.sectorMood)) state.sectorMood[def.sector] = 0;
  const sectorIds = Object.keys(state.sectorMood).sort();
  const sectorRng: Record<string, Rng> = {};
  for (const id of sectorIds) sectorRng[id] = Rng.of(seed, 'sector-mood', id, day);

  // 충격을 분 칸별로 모아 둔다 (08:00 이전 것은 0번 칸 앞에서)
  const byIndex = new Map<number, ScheduledImpulse[]>();
  for (const imp of ctx.impulses) {
    const idx = Math.max(-1, Math.min(MINUTES_PER_DAY - 1, Math.floor(imp.minute - TIME.preOpen)));
    const list = byIndex.get(idx) ?? [];
    list.push(imp);
    byIndex.set(idx, list);
  }
  const applyImpulses = (idx: number) => {
    const list = byIndex.get(idx);
    if (!list) return;
    for (const imp of list) applyImpulse(state, imp);
  };

  // 하루 시작: 세력 단계 정하기, 상·하한가 계산
  const per: {
    def: StockDef;
    ch: Character;
    s: StockState;
    rng: Rng;
    out: StockDay;
    goal: number;
    quoteRng?: Rng;
    anchorRaw: number;
  }[] = [];
  for (const def of stocks) {
    // 새로 상장한 종목은 첫날 아침에 상태를 만든다
    if (!state.stocks[def.id]) {
      const fresh = initialMarketState([def]);
      state.stocks[def.id] = fresh.stocks[def.id]!;
    }
    if (!(def.sector in state.sectorMood)) state.sectorMood[def.sector] = 0;
    const s = state.stocks[def.id]!;
    const base = CHARACTERS[def.character];
    const ch = balance ? { ...base, ...balance.characters[def.character] } : base;
    const quiet = ctx.impulses.some(imp => imp.kind === 'quiet' && imp.stock === def.id);
    // 난수는 붙든 안 붙든 같은 수만큼 쓴다
    pumpDayStart(s.pump, quiet ? { ...ch, pumpChance: 0 } : ch, Rng.of(seed, 'pump', def.id, day));
    const { upper, lower } = priceLimits(s.base, M.priceLimit);
    per.push({
      def,
      ch,
      s,
      rng: Rng.of(seed, 'stock', def.id, day),
      quoteRng: seeded ? Rng.of(seed, 'minute-quote', def.id, day) : undefined,
      anchorRaw: 0,
      goal: pumpDayGoal(s.pump),
      out: {
        prices: new Float64Array(MINUTES_PER_DAY),
        open: 0,
        high: -Infinity,
        low: Infinity,
        close: 0,
        regularClose: 0,
        base: s.base,
        upper,
        lower,
        hitUpper: false,
        hitLower: false,
        pumpPhase: s.pump.phase,
        layers: { value: 0, mood: 0, anticipation: 0, pump: 0 },
      },
    });
  }

  const marketMoodOut = new Float64Array(MINUTES_PER_DAY);

  // 한 걸음: dt는 "거래일" 단위. activity는 흔들림 배수(잔물결용)
  const step = (dt: number, act: number, idx: number, span = 1, record = true) => {
    state.marketMood = ouStep(state.marketMood, M.marketMood.halfLife, marketSd, dt, marketRng.normal());
    for (const id of sectorIds) {
      state.sectorMood[id] = ouStep(state.sectorMood[id]!, M.sectorMood.halfLife, M.sectorMood.sd, dt, sectorRng[id]!.normal());
    }
    for (const p of per) {
      const { def, ch, s, rng } = p;
      const z1 = rng.normal();
      const z2 = rng.normal();
      const z3 = rng.normal();
      const u = rng.next();
      const u2 = rng.next();

      // 1겹. 기업 가치
      const vsd = ch.valueSd;
      const drift = Math.log(1 + ch.growth) / 250 - (vsd * vsd) / 2;
      s.value += drift * dt + vsd * Math.sqrt(dt) * z1;
      for (const pend of s.valuePending) {
        const use = Math.min(dt, pend.daysLeft);
        s.value += pend.perDay * use;
        pend.daysLeft -= use;
      }
      if (s.valuePending.length && s.valuePending.some((x) => x.daysLeft <= 1e-9)) {
        s.valuePending = s.valuePending.filter((x) => x.daysLeft > 1e-9);
      }

      // 2겹. 종목 분위기 (세력이 띄우고 던질 때는 더 크게 흔들림)
      const pumping = s.pump.phase === 'pump' || s.pump.phase === 'dump';
      const msd = ch.moodSd * (pumping ? pumpVolBoost : 1);
      s.mood = ouStep(s.mood, stockMoodHalfLife, msd, dt, z2);

      // 3겹. 선반영
      let antic = 0;
      if (s.anticipation.length) {
        for (const a of s.anticipation) {
          a.level = a.target + (a.level - a.target) * keep(a.halfLife, dt);
          antic += a.level;
        }
        if (s.anticipation.some((a) => a.target === 0 && Math.abs(a.level) < 1e-4)) {
          s.anticipation = s.anticipation.filter((a) => !(a.target === 0 && Math.abs(a.level) < 1e-4));
        }
      }

      // 4겹. 세력
      const pp = s.pump;
      if (pp.phase === 'accumulate') {
        // 조용히, 고르게
        const left = MINUTES_PER_DAY - idx + span - 1;
        pp.level += (p.goal - pp.level) * span / Math.max(1, left);
      } else if (pp.phase === 'pump' || pp.phase === 'dump') {
        // 몇 번에 나눠 확 올리거나 던진다. 던질 때는 아침에 몰린다
        const early = pp.phase === 'dump' && idx < 120 ? 3 : 1;
        const chance = 0.012 * act * early;
        if (u < (span === 1 ? chance : 1 - (1 - chance) ** span)) pp.level += (p.goal - pp.level) * (0.25 + 0.45 * u2);
        if (idx === MINUTES_PER_DAY - 1) pp.level += (p.goal - pp.level) * 0.5;
      } else if (pp.phase === 'fade') {
        pp.level *= keep(M.pump.fade.halfLife, dt);
      }

      // 잔물결 (분 단위)
      const rsd = ch.rippleSd;
      if (idx >= 0 && record) {
        const k = keep(M.ripple.halfLifeMinutes, 1);
        s.ripple = s.ripple * k + rsd * Math.sqrt(1 - k * k) * Math.sqrt(act / ACTIVITY_MEAN) * z3;
      }

      if (idx < 0 || !record) continue; // 밤사이 걸음은 기록하지 않음
      let latent =
        s.value +
        ch.marketBeta * state.marketMood +
        ch.sectorBeta * state.sectorMood[def.sector]! +
        s.mood +
        antic +
        pp.level +
        s.ripple;
      if (s.pinTo !== undefined) {
        s.pin = Math.log(s.base * (1 + s.pinTo)) - latent;
        delete s.pinTo;
      }
      if (s.pin !== undefined) latent += s.pin;
      const raw = Math.exp(latent);
      if (seeded) p.anchorRaw = raw;
      const o = p.out;
      const price = Math.min(o.upper, Math.max(o.lower, roundToTick(raw)));
      o.prices[idx] = price;
      if (idx === 0) o.open = price;
      if (price > o.high) o.high = price;
      if (price < o.low) o.low = price;
      if (price >= o.upper) o.hitUpper = true;
      if (price <= o.lower) o.hitLower = true;
      if (idx === REGULAR_CLOSE_INDEX) o.regularClose = price;
      s.last = price;
      if (idx === MINUTES_PER_DAY - 1) {
        o.close = price;
        o.layers = {
          value: s.value,
          mood: ch.marketBeta * state.marketMood + ch.sectorBeta * state.sectorMood[def.sector]! + s.mood,
          anticipation: antic,
          pump: pp.level,
        };
      }
    }
    if (idx >= 0 && record) marketMoodOut[idx] = state.marketMood;
  };

  // 밤사이: 장 마감부터 오늘 개장까지 쌓인 흔들림 + 개장 전 충격
  if (ctx.closedDays >= 0) {
    const overnight = M.overnight.share * (1 + M.overnight.perExtraDay * ctx.closedDays);
    applyImpulses(-1);
    step(overnight, ACTIVITY_MEAN, -1);
  } else {
    applyImpulses(-1);
  }

  // 낮: 1분씩
  const dayDt = 1 - M.overnight.share;
  if (!seeded) {
    for (let i = 0; i < MINUTES_PER_DAY; i++) {
      applyImpulses(i);
      step((dayDt * ACTIVITY[i]!) / ACTIVITY_SUM, ACTIVITY[i]!, i);
    }
  } else {
    const anchors = new Set([0, REGULAR_CLOSE_INDEX, MINUTES_PER_DAY - 1]);
    for (let i = 1; i < MINUTES_PER_DAY; i++) {
      if (ACTIVITY[i] !== ACTIVITY[i - 1]) anchors.add(i);
    }
    const intervals = Rng.of(seed, 'layer-interval', day);
    for (let i = 0; i < MINUTES_PER_DAY; i += intervals.int(SEEDED_LAYER_INTERVAL.min, SEEDED_LAYER_INTERVAL.max)) {
      anchors.add(i);
    }
    for (const i of byIndex.keys()) if (i >= 0) anchors.add(i);

    const rippleKeep = keep(M.ripple.halfLifeMinutes, 1);
    // Uniform(-0.5, 0.5) has variance 1/12.
    const rippleScale = Math.sqrt(12 * (1 - rippleKeep ** 2) / ACTIVITY_MEAN);
    let previous = -1;
    for (const i of [...anchors].sort((a, b) => a - b)) {
      const first = previous + 1;
      const act = ACTIVITY[i]!;
      const minuteDt = dayDt * act / ACTIVITY_SUM;
      // 정해진 간격은 활발함이 달라지는 시각과 정렬된다. 미래 사건은 이 구간의
      // 어느 분봉에도 영향을 주지 않고, 해당 분이 시작될 때 비로소 상태를 바꾼다.
      let span = 1;
      let elapsed = minuteDt;
      if (first < i) {
        const gapAct = ACTIVITY[first]!;
        marketMoodOut.fill(state.marketMood, first, i);
        for (const p of per) {
          const { s, out, anchorRaw } = p;
          const rng = p.quoteRng!;
          const startRipple = s.ripple;
          const noise = rippleScale * Math.sqrt(gapAct) * p.ch.rippleSd;
          for (let j = first; j < i; j++) {
            s.ripple = s.ripple * rippleKeep + noise * (rng.next() - 0.5);
            const raw = anchorRaw * (1 + s.ripple - startRipple);
            const price = Math.min(out.upper, Math.max(out.lower, roundToTick(raw)));
            out.prices[j] = price;
            out.high = Math.max(price, out.high);
            out.low = Math.min(price, out.low);
          }
        }
        const gapDt = dayDt * gapAct / ACTIVITY_SUM * (i - first);
        if (byIndex.has(i)) {
          step(gapDt, gapAct, i - 1, i - first, false);
        } else {
          span += i - first;
          elapsed += gapDt;
        }
      }
      applyImpulses(i);
      step(elapsed, act, i, span);
      previous = i;
    }
    for (const { out } of per) {
      out.hitUpper = out.high === out.upper;
      out.hitLower = out.low === out.lower;
    }
  }

  // 하루 끝
  const out: Record<string, StockDay> = {};
  for (const p of per) {
    p.s.base = p.out.regularClose;
    if (p.s.pump.phase !== 'idle' && p.s.pump.phase !== 'fade') p.s.pump.dayInPhase += 1;
    out[p.def.id] = p.out;
  }
  return { stocks: out, marketMood: marketMoodOut };
}

export function applyImpulse(state: MarketState, imp: Impulse): void {
  switch (imp.kind) {
    case 'value': {
      const s = state.stocks[imp.stock];
      if (!s) return;
      const days = Math.max(1e-6, imp.days);
      s.valuePending.push({ perDay: imp.size / days, daysLeft: days });
      return;
    }
    case 'mood': {
      if (imp.scope === 'market') state.marketMood += imp.size;
      else if (imp.scope === 'sector') {
        if (imp.sector in state.sectorMood) state.sectorMood[imp.sector]! += imp.size;
      } else {
        const s = state.stocks[imp.stock];
        if (s) s.mood += imp.size;
      }
      return;
    }
    case 'pin': {
      const s = state.stocks[imp.stock];
      if (s) s.pinTo = imp.change;
      return;
    }
    case 'quiet':
      return;
    case 'anticipate': {
      const s = state.stocks[imp.stock];
      if (!s) return;
      const A = MARKET.anticipation;
      const existing = s.anticipation.find((a) => a.key === imp.key);
      const halfLife = imp.level === 0 ? A.unwindHalfLife : A.rumorHalfLife;
      if (existing) {
        existing.target = imp.level;
        existing.halfLife = halfLife;
      } else if (imp.level !== 0) {
        s.anticipation.push({ key: imp.key, level: 0, target: imp.level, halfLife });
      }
      return;
    }
  }
}

/** 시장 심리를 0~100 "공포·탐욕 지수"로 (50 = 보통) */
export function fearGreedIndex(marketMood: number): number {
  return Math.round(50 + 50 * Math.tanh(marketMood / (MARKET.marketMood.sd * 1.5)));
}
