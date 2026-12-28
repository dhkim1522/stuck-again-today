// 첫날 따라 하기 화면 (기획서 7장 "처음 시작"). 시안: docs/pixel/onboard.src.html (#work ~ #sleep), 치수는 handoff/engine.md "받은 부탁".
// 빛낼 곳만 뚫린 옅은 덮개, 숨 쉬는 청록 테 셋, 꼬리 달린 말풍선(처음 안내 한 줄과 한 식구). 덮개·테는 누름을 막지 않는다.
// 무엇을 띄울지는 firstDay.ts가 지금 화면으로 고르고, 여기서는 그 단계의 빛낼 곳을 화면(DOM)에서 재어 그린다.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CHAPTER_SPEED_GUIDE } from '../data/guide.ts';
import { chapterEdition } from '../edition.ts';
import type { GameTime } from '../engine/clock.ts';
import { Icon } from './art.tsx';
import { endFirstDay, passStep, skipWaitIfGone, stepNow, stepOf, type Screen, type StepId } from './firstDay.ts';
import type { Game } from './game.ts';
import { track } from './metrics.ts';
import { reducedMotion } from './motion.ts';
import './onboard.css';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 화면이 지금 그대로라면 알 수 있는 것만 받는다. 폰 안의 주문 화면과 배속 단추는 화면에서 직접 본다 */
export type ScreenBase = Omit<Screen, 'view' | 'hold' | 'speed'> & { stockId?: string };

const STAGE_W = 390;
const STAGE_H = 844;

const visible = (e: Element | null | undefined): e is HTMLElement => !!e && (e as HTMLElement).offsetParent !== null;
const all = (sel: string) => [...document.querySelectorAll(sel)].filter(visible);

/** 폰 안의 주문 화면 (StockDetail.tsx Order·DoneView): 매수 주문이면 수량으로, 매도 주문·체결 화면이면 그 밖 */
function phoneView(base: ScreenBase): Screen['view'] {
  const over = all('.sheet .over')[0];
  if (!over) return base.stockId ? 'stock' : 'list';
  const action = over.querySelector<HTMLButtonElement>('.trade-order > .acts .act.buy');
  if (!action) return 'other';
  if (over.closest('#stage[data-keyboard-panel="order"]')) return 'other';
  return action.disabled ? 'qty0' : 'qty';
}

/** 빛낼 곳 (#stage 칸, 화면 끝에 붙은 것은 테가 보이게 안으로 줄인다. 시안 targetOf) */
function targetOf(id: StepId, stage: HTMLElement, height: number): Rect | null {
  const sr = stage.getBoundingClientRect();
  const k = sr.width / STAGE_W || 1;
  const rectOf = (els: Element[]): Rect | null => {
    if (!els.length) return null;
    let l = 1e9;
    let t = 1e9;
    let r = -1e9;
    let b = -1e9;
    for (const e of els) {
      const q = e.getBoundingClientRect();
      l = Math.min(l, q.left);
      t = Math.min(t, q.top);
      r = Math.max(r, q.right);
      b = Math.max(b, q.bottom);
    }
    const x = Math.max(0, (l - sr.left) / k);
    const y = Math.max(0, (t - sr.top) / k);
    const x2 = Math.min(STAGE_W, (r - sr.left) / k);
    const y2 = Math.min(height, (b - sr.top) / k);
    return x2 > x && y2 > y ? { x, y, w: x2 - x, h: y2 - y } : null;
  };
  const one = (sel: string) => {
    const e = all(sel)[0];
    return e ? rectOf([e]) : null;
  };
  switch (id) {
    case 'work':
      return one('.sleep.work');
    case 'phone': {
      // 화면 양끝에서 강조선이 잘리지 않게 안으로 들인다.
      const r = one('.sheet .peek-row');
      return r ? { ...r, x: r.x + 12, w: r.w - 24 } : null;
    }
    case 'discover': {
      const e = all('.sheet .tabs button')[1];
      const r = e ? rectOf([e]) : null;
      return r ? { x: r.x + 4, y: r.y + 4, w: r.w - 8, h: Math.min(68, r.h - 8) } : null;
    }
    case 'pick':
      return rectOf(all('.sheet button.stock-row').slice(0, 3));
    case 'buy':
      return rectOf(all('.sheet .act.buy').filter((e) => !e.closest('.over')).slice(0, 1));
    case 'qty':
      return rectOf(all('.sheet .trade-order :is(.trade-quantity, .order-shortcuts)'));
    case 'confirm':
      return one('.sheet .over .acts .act.buy');
    case 'wait':
      return one('.sheet .hold');
    case 'clock':
      return one('.hud .clock');
    case 'close':
    case 'closeSleep':
      return one('.sheet.open button[aria-label="주식 닫기"]');
    case 'speed':
      return rectOf(all('.hud .speed-toggle'));
    case 'settle':
      return one('.settle-modal .say');
    case 'sleep':
      return one('.sleep:not(.work)');
  }
}

/** 계단 모서리 네모 (px6과 같은 모양) */
function poly(x: number, y: number, w: number, h: number): string {
  const c = 6;
  const d = 2;
  const r = x + w;
  const b = y + h;
  return `M${x} ${y + c}H${x + d}V${y + d}H${x + c}V${y}H${r - c}V${y + d}H${r - d}V${y + c}H${r}V${b - c}H${r - d}V${b - d}H${r - c}V${b}H${x + c}V${b - d}H${x + d}V${b - c}H${x}Z`;
}
const grow = (t: Rect, o: number) => poly(t.x - o, t.y - o, t.w + o * 2, t.h + o * 2);
const even = (v: number) => Math.round(v / 2) * 2;
const same = (a: Rect | null, b: Rect | null) => (!a || !b ? a === b : a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h);

export function FirstDayCoach({
  game,
  t,
  base,
  force,
  still = false,
  onShow,
}: {
  game: Game;
  t: GameTime;
  base: ScreenBase;
  /** 화면 확인용: 이 단계를 띄운 채 */
  force?: StepId;
  still?: boolean;
  /** 말풍선이 떠 있나 (그동안 처음 안내 한 줄은 기다린다) */
  onShow?: (on: boolean) => void;
}) {
  const [screen, setScreen] = useState<Screen>({ ...base, view: base.stockId ? 'stock' : 'list', hold: false, speed: false });
  const [{ rect, height }, setTarget] = useState<{ rect: Rect | null; height: number }>({ rect: null, height: STAGE_H });
  const [, redraw] = useState(0);
  const baseRef = useRef(base);
  useLayoutEffect(() => {
    baseRef.current = base;
  }, [base]);

  // 화면을 자주 다시 본다: 폰 시트가 올라오는 동안에도 빛낼 곳이 따라가게
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const look = (ms: number) => {
      if (ms - last > 120) {
        last = ms;
        const b = baseRef.current;
        const s: Screen = {
          ...b,
          view: b.open ? phoneView(b) : 'list',
          // 주문은 종목 상세에서 갱신하므로 부모 화면이 다시 그려지기 전에 보유 수량을 읽는다.
          hold: !!b.stockId && (game.account.holdings[b.stockId]?.qty ?? 0) > 0,
          speed: visible(document.querySelector('.hud .speed')),
        };
        setScreen((p) => (JSON.stringify(p) === JSON.stringify(s) ? p : s));
      }
      raf = requestAnimationFrame(look);
    };
    raf = requestAnimationFrame(look);
    return () => cancelAnimationFrame(raf);
  }, [game]);

  useEffect(() => skipWaitIfGone(game, screen), [game, screen]);
  const step = force ?? stepNow(game, t, screen);

  useEffect(() => {
    if (!step) {
      setTarget((prev) => prev.rect ? { ...prev, rect: null } : prev);
      return;
    }
    let raf = 0;
    const measure = () => {
      const stage = document.getElementById('stage');
      if (stage) {
        const height = stage.offsetHeight;
        const r = targetOf(step, stage, height);
        const rect = r && { x: even(r.x), y: even(r.y), w: even(r.w), h: even(r.h) };
        setTarget((prev) => prev.height === height && same(prev.rect, rect) ? prev : { rect, height });
      }
      raf = requestAnimationFrame(measure);
    };
    measure();
    return () => cancelAnimationFrame(raf);
  }, [step]);

  const showing = !!(step && rect);
  useEffect(() => {
    onShow?.(showing);
  }, [showing, onShow]);
  useEffect(() => () => onShow?.(false), [onShow]);

  // 말풍선은 그린 다음 장에 켠다 (8px 밀려오며 나타남)
  const [on, setOn] = useState(still);
  useEffect(() => {
    if (still) return;
    setOn(false);
    if (!step || !rect) return;
    const id = window.setTimeout(() => setOn(true), reducedMotion() ? 0 : 280);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, !!rect]);

  // 말풍선 자리: 빛나는 곳이 화면 위 절반이면 그 아래, 아래 절반이면 그 위 (꼬리가 가리킨다)
  const card = useRef<HTMLDivElement>(null);
  const [bh, setBh] = useState(96);
  useLayoutEffect(() => {
    if (card.current) setBh(card.current.offsetHeight);
  });

  if (!step || !rect) return null;
  const s = stepOf(step);
  let message = s.text;
  if (chapterEdition && step === 'phone') message = '화면 아래 ‘내 주식’을 누르면 주식 화면이 열려요.';
  if (chapterEdition && step === 'speed') message = CHAPTER_SPEED_GUIDE;
  const below = rect.y + rect.h / 2 < height / 2;
  const top = even(Math.max(12, Math.min(height - bh - 12, below ? rect.y + rect.h + 26 : rect.y - 26 - bh)));
  const tail = even(Math.max(28, Math.min(358 - 28 - 16, rect.x + rect.w / 2 - 16 - 8)));
  const next = () => {
    passStep(game, step);
    redraw((n) => n + 1);
  };
  const skip = () => {
    track('firstday-skip', { step });
    endFirstDay(game, t.day);
    redraw((n) => n + 1);
  };

  return (
    <>
      <svg className={`tut${on ? ' on' : ''}${still ? ' still' : ''}`} viewBox={`0 0 ${STAGE_W} ${height}`} shapeRendering="crispEdges" aria-hidden="true">
        <path className="dim" fillRule="evenodd" d={`M0 0H${STAGE_W}V${height}H0Z${grow(rect, 4)}`} />
        <path className="r3" fillRule="evenodd" d={grow(rect, 14) + grow(rect, 12)} />
        <path className="r2" fillRule="evenodd" d={grow(rect, 10) + grow(rect, 8)} />
        <path className="r1" fillRule="evenodd" d={grow(rect, 6) + grow(rect, 4)} />
      </svg>
      <div className={`bubble${on ? ' on' : ''}${still ? ' still' : ''}`} style={{ top, ['--from' as string]: below ? '-8px' : '8px' }} aria-live="polite">
        <div className="bcard px6" ref={card}>
          <div className="brow">
            <span className="btag px6 t9"><Icon name="info" size={18} />도움말</span>
            <span className="bdots" role="img" aria-label={`7단계 중 ${s.stage}단계`}>
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <i key={n} className={n < s.stage ? 'done' : n === s.stage ? 'now' : ''} />
              ))}
            </span>
            <button type="button" className="bskip t9" onClick={skip}>
              도움말 건너뛰기
            </button>
          </div>
          <div className="bmessage">
            <span className="t9 btxt">{message}</span>
            {s.tap && <button type="button" className="bnext px6 t9" onClick={next}>다음</button>}
          </div>
        </div>
        <svg className={`btail ${below ? 'up' : 'down'}`} style={{ left: tail }} viewBox="0 0 16 10" shapeRendering="crispEdges" aria-hidden="true">
          {below ? (
            <>
              <path fill="#619a9d" d="M6 0h4v2h2v2h2v2h2v4H0V6h2V4h2V2h2z" />
              <path fill="#191f31" d="M7 4h2v2h2v2h2v2H3V8h2V6h2z" />
            </>
          ) : (
            <>
              <path fill="#619a9d" d="M0 0h16v4h-2v2h-2v2h-2v2H6V8H4V6H2V4H0z" />
              <path fill="#191f31" d="M3 0h10v2h-2v2h-2v2H7V4H5V2H3z" />
            </>
          )}
        </svg>
      </div>
    </>
  );
}
