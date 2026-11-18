// 사건 창과 그 앞의 속보 연출, 위쪽 알림 한 줄. 시안: docs/pixel/breaking.src.html (타이밍은 handoff/engine.md "속보 연출과 새 사건 창")
// 사건이 생기면 속보 띠가 화면을 가로채 들어와 창의 머리띠가 되고, 창은 거기서 아래로 펼쳐진다. 폰을 보고 있어도 늘 가로챈다(사용자 결정 2026-11-17).
// 세기 셋: 1 보통(0.9초) · 2 내 종목(1.5초, 살짝 번쩍, 자막이 흐름) · 3 큰 사건(2.4초, 채널이 바뀌듯 지지직 → 방송 속보 화면 → 창).
// 연출 중 화면을 누르면 바로 창이 다 뜬다. 기기 설정이 움직임 줄이기면 연출 없이 창만. 뉴스 탭에서 다시 열 때는 조용히(quiet).
// 창 아래 판단 카드(사용자 결정 2026-11-17): 살래요 / 팔래요(보유일 때) / 지켜볼래요. 장이 닫혀 있으면 살래요·팔래요 대신 그 까닭 한 줄.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cropOf, eventArtFor } from '../data/eventArt.ts';
import type { SectorId } from '../data/sectors.ts';
import { isMarketOpen, type GameTime } from '../engine/clock.ts';
import { ICON, Icon, Logo, SectorLogo } from './art.tsx';
import { headOf, ownText, subjectOf, verdictOf, verdictText, type Level, type Subject } from './breaking.ts';
import type { CallKind } from './calls.ts';
import { pct, tone } from './format.ts';
import { devFlags, type Game } from './game.ts';
import { closedText, LIMIT_NAME, quote } from './market.ts';
import type { NewsEntry } from './news.ts';
import { eventImageUrl, loadLegacyScene } from './watercolor.ts';
import { reducedMotion, useLeave } from './motion.ts';
import { PanelHeader } from './UiChrome.tsx';
import './event-layout.css';
import './console-dialogs.css';

export type Entrance = 'rumor' | 'official' | 'quiet';

/** 효과음 고르기 (공식 발표는 쾅, 그 밖은 조용히) */
export function entranceOf(e: NewsEntry): Entrance {
  return e.item.tag === '공식 발표' ? 'official' : 'rumor';
}

/** 이미지가 준비된 장면은 사건 창과 도감에서 같은 파일을 쓴다. */
export function WcCut({ scene, alt, cropped = false }: { scene: string; alt: string; cropped?: boolean }) {
  const url = eventImageUrl(scene);
  const [failed, setFailed] = useState<string>();
  return (
    <div className="cut">
      {url && url !== failed ? (
        <img
          src={url}
          alt={alt}
          decoding="async"
          onError={() => setFailed(url)}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: cropped ? 'cover' : 'contain' }}
        />
      ) : <LegacyCut key={scene} scene={scene} alt={alt} />}
      <div className="veil" />
    </div>
  );
}

/** 기존 수채화 한 컷. 글꼴이 온 뒤에 칠하고 1초에 12장으로 움직인다. */
function LegacyCut({ scene, alt }: { scene: string; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    let alive = true;
    void loadLegacyScene(scene).then((sc) => {
      if (!alive || !sc || !ref.current) return;
      const c: Record<string, HTMLCanvasElement> = {};
      for (const k of ['back', 'clouds', 'front', 'fx', 'paper']) {
        const cv = document.createElement('canvas');
        cv.className = k;
        ref.current.appendChild(cv);
        c[k] = cv;
      }
      const frame = sc.setup(c, 2);
      const t0 = performance.now();
      let last = -1e9;
      const loop = (ms: number) => {
        if (ms - last >= (reducedMotion() ? 600 : 83)) {
          last = ms;
          frame((ms - t0) / 1000 + 3);
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });
    const container = ref.current;
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      container?.replaceChildren();
    };
  }, [scene]);
  return <div className="wc" ref={ref} role="img" aria-label={alt} />;
}

/** 시장 전체 그림. 발견 탭의 선 차트를 어두운 바탕에 담는다. */
function MarketLogo({ size }: { size: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const grid = ICON.chart.length + 8;
  useLayoutEffect(() => {
    const g = ref.current!.getContext('2d')!;
    g.clearRect(0, 0, grid, grid);
    g.fillStyle = '#2a2550';
    g.fillRect(2, 0, grid - 4, grid);
    g.fillRect(0, 2, grid, grid - 4);
    g.fillRect(1, 1, grid - 2, grid - 2);
    g.fillStyle = '#ece5d6';
    ICON.chart.forEach((row, y) => [...row].forEach((ch, x) => ch === 'c' && g.fillRect(4 + x, 4 + y, 1, 1)));
  }, [grid]);
  return <canvas ref={ref} width={grid} height={grid} className="logo" style={{ width: size, height: size }} aria-hidden="true" />;
}

function SubjectLogo({ s, size }: { s: Subject; size: number }) {
  if (s.stock) return <Logo stock={s.stock} size={size} />;
  if (s.sector) return <SectorLogo sector={s.sector as SectorId} size={size} />;
  return <MarketLogo size={size} />;
}

// ── 연출: 시각 t(ms)에서의 모습을 그대로 계산한다 (시안 breaking.src.html의 ribbonFlow·channelFlow) ──
const LEN: Record<Level, number> = { 1: 900, 2: 1500, 3: 2400 };
const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const eo = (x: number) => 1 - Math.pow(1 - x, 4); // --ease-out에 가깝게
const ei = (x: number) => x * x * x;
const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
function jitter(t: number, a: number, dur: number, amp: number): number {
  const x = seg(t, a, a + dur);
  if (x <= 0 || x >= 1) return 0;
  return Math.sin(x * Math.PI * 5) * amp * (1 - x);
}

interface FxEls {
  layer: HTMLDivElement;
  scrim: HTMLDivElement;
  flash: HTMLDivElement;
  modal: HTMLDivElement;
  header: HTMLElement;
  rib: HTMLDivElement;
  ribText: HTMLSpanElement;
  slate: HTMLDivElement;
  noise: HTMLCanvasElement;
  fold: HTMLDivElement;
}
const q = <T extends Element>(r: Element, s: string) => r.querySelector(s) as unknown as T;
const css = (el: HTMLElement | SVGElement, k: string, v: string) => el.style.setProperty(k, v);

/** 창이 머리띠 자리에서 아래로 펼쳐진다 (a = 시작 시각) */
function unroll(m: HTMLDivElement, t: number, a: number, dur: number): void {
  const x = eo(seg(t, a, a + dur));
  m.style.visibility = t >= a ? 'visible' : 'hidden';
  m.style.clipPath = x >= 1 ? '' : `inset(0 0 ${((1 - x) * 100).toFixed(2)}% 0)`;
  // 머리띠 아래는 차례로(30ms씩) 또렷해진다
  [...m.children].forEach((c, i) => {
    if (i > 0) (c as HTMLElement).style.opacity = eo(seg(t, a + 60 + i * 30, a + dur + i * 30)).toFixed(3);
  });
}

/** 띠가 들어와 창의 머리띠가 되는 흐름 (보통·내 종목) */
function ribbonFlow(E: FxEls, t: number, lv: 1 | 2): void {
  const m0 = lv === 1 ? 520 : 1060; // 띠가 창이 되기 시작하는 때
  css(E.scrim, 'opacity', eo(seg(t, 0, lv === 1 ? 520 : 700)).toFixed(3));
  if (lv === 2) css(E.flash, 'opacity', (0.32 * (1 - eo(seg(t, 0, 180)))).toFixed(3));
  const xin = eo(seg(t, 0, lv === 1 ? 240 : 280));
  const jx = lv === 2 ? jitter(t, 280, 220, 3) : 0;
  css(E.rib, 'opacity', (t < m0 ? 1 : 1 - seg(t, m0 + 80, m0 + 240)).toFixed(3));
  // 창이 되며 머리띠 크기와 자리에 맞춘다
  const nx = eo(seg(t, m0, m0 + 240));
  css(E.rib, 'top', `${E.modal.offsetTop}px`);
  css(E.rib, 'left', `${lerp(0, E.modal.offsetLeft, nx).toFixed(1)}px`);
  css(E.rib, 'width', `${lerp(E.layer.clientWidth, E.modal.offsetWidth, nx).toFixed(1)}px`);
  css(E.rib, 'height', `${E.header.offsetHeight}px`);
  css(E.rib, 'transform', `translateX(${((xin - 1) * E.layer.clientWidth + jx).toFixed(1)}px)`);
  // 내 종목: 자막이 흐른다
  const run = lv === 2 ? Math.max(0, E.ribText.scrollWidth - 180) : 0;
  css(E.ribText, 'transform', `translateX(${(-run * seg(t, 340, m0 + 120)).toFixed(1)}px)`);
  unroll(E.modal, t, m0, 340);
}

/** 지지직: 장면 크기(195×422칸) 회색 점 + 굴러가는 밝은 띠. 40ms마다 새 점 (그림 쪽 효과라 도트로 끊는다) */
function noise(cv: HTMLCanvasElement & { _f?: number }, t: number): void {
  const f = Math.floor(t / 40);
  if (cv._f === f) return;
  cv._f = f;
  const g = cv.getContext('2d');
  if (!g) return;
  const img = g.createImageData(195, 422);
  const d = img.data;
  let s = (f * 9301 + 49297) % 233280;
  const roll = (f * 37) % 422;
  for (let y = 0; y < 422; y++) {
    const band = Math.abs(y - roll) < 18 ? 40 : 0;
    for (let x = 0; x < 195; x++) {
      s = (s * 9301 + 49297) % 233280;
      const v = 30 + Math.floor((s / 233280) * 150) + band;
      const i = (y * 195 + x) * 4;
      d[i] = v * 0.92;
      d[i + 1] = v * 0.9;
      d[i + 2] = v;
      d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
}

/** 큰 사건: 화면이 가로줄로 접히며 밝아지고 → 지지직 → 방송 속보 화면 → 큰 띠가 창 머리띠 자리로 올라가 창이 된다 */
function channelFlow(E: FxEls, t: number): void {
  // 0~160 장면·위 표시가 가로줄로 접히며 밝아진다: 위아래 검은 막이 가운데(45%)로 모이고, 남은 줄은 밝게
  const k = ei(seg(t, 0, 160));
  const f = E.fold;
  if (t < 420) {
    const s = lerp(1, 0.012, k);
    css(f, 'opacity', '1');
    css(f, '--top', `${(45 * (1 - s)).toFixed(2)}%`);
    css(f, '--bot', `${(55 * (1 - s)).toFixed(2)}%`);
    css(f, '--bright', lerp(1, 2.4, k).toFixed(2));
  } else css(f, 'opacity', '0');
  // 140~470 지지직
  css(E.noise, 'opacity', (t < 140 ? 0 : 1 - seg(t, 360, 470)).toFixed(3));
  if (t >= 140 && t < 470) noise(E.noise, t);
  // 400~ 속보 화면
  const sl = E.slate;
  const off = seg(t, 1820, 2000);
  css(sl, 'opacity', seg(t, 400, 500).toFixed(3));
  css(q<HTMLElement>(sl, '.sd'), 'opacity', (1 - off).toFixed(3));
  const sb = q<HTMLElement>(sl, '.sb');
  const bx = eo(seg(t, 420, 640));
  const up = eo(seg(t, 1820, 2100));
  css(sb, 'transform', `translateX(${((bx - 1) * E.layer.clientWidth).toFixed(1)}px)`);
  css(sb, 'top', `calc(var(--broadcast-top) * ${1 - up} + ${E.modal.offsetTop * up}px)`);
  css(sb, 'left', `${lerp(0, E.modal.offsetLeft, up).toFixed(1)}px`);
  css(sb, 'width', `${lerp(E.layer.clientWidth, E.modal.offsetWidth, up).toFixed(1)}px`);
  css(sb, 'height', `${lerp(72, E.header.offsetHeight, up).toFixed(1)}px`);
  css(sb, 'opacity', (1 - seg(t, 2060, 2160)).toFixed(3));
  const lim = sb.querySelector<HTMLElement>('.lim');
  if (lim) css(lim, 'opacity', (1 - seg(t, 1820, 1900)).toFixed(3));
  const mid = q<HTMLElement>(sl, '.sm');
  const mx = eo(seg(t, 560, 820));
  css(mid, 'opacity', (mx * (1 - seg(t, 1820, 1940))).toFixed(3));
  css(mid, 'transform', `scale(${lerp(1.25, 1, mx).toFixed(3)})`);
  const tk = q<HTMLElement>(sl, '.st');
  css(tk, 'transform', `translateX(${((1 - eo(seg(t, 640, 860))) * 390).toFixed(1)}px)`);
  css(tk, 'opacity', (1 - seg(t, 1820, 1940)).toFixed(3));
  const rr = q<HTMLElement>(tk, '.rr');
  css(rr, 'transform', `translateX(${(400 - (rr.scrollWidth + 200) * seg(t, 700, 2000)).toFixed(1)}px)`);
  css(E.scrim, 'opacity', seg(t, 1820, 2000).toFixed(3));
  unroll(E.modal, t, 1960, 300);
  // 창이 다 펼쳐진 뒤 4px 한 번 떨림
  css(E.modal, 'transform', `translate(${jitter(t, 2200, 200, 4).toFixed(1)}px,${jitter(t, 2220, 180, 2).toFixed(1)}px)`);
}

/** 연출이 끝났거나 건너뛰었다: 창이 다 뜬 모습 (손댄 모양을 모두 걷는다) */
function settle(E: FxEls): void {
  // 연출 꼬리표(.fx)가 걷히기 전 한 장에도 창이 보이게 덮개·창은 다 뜬 값으로 둔다 (닫을 때의 움직임은 이 값을 덮는다)
  E.scrim.style.opacity = '1';
  E.modal.style.visibility = 'visible';
  E.modal.style.transform = '';
  E.modal.style.clipPath = '';
  E.flash.style.opacity = '';
  [...E.modal.children].forEach((c) => ((c as HTMLElement).style.opacity = ''));
}

/** 화면 확인용 -fx300: 연출을 그 순간(ms)에 멈춰 본다 */
const devFx = (() => {
  const f = devFlags.find((x) => /^fx\d+$/.test(x));
  return f ? Number(f.slice(2)) : null;
})();

/** 속보 연출을 돌린다. 끝나거나 누르면 false가 되어 연출 부품이 사라진다 */
function useBreaking(level: Level | 0, refs: { current: FxEls | null }): [boolean, () => void] {
  const still = devFlags.includes('still') || reducedMotion();
  const [on, setOn] = useState(level > 0 && !still);
  const skip = useRef(false);
  useLayoutEffect(() => {
    if (!on || !level) return;
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const E = refs.current;
      if (!E) return;
      const t = devFx ?? now - t0;
      if (skip.current || (devFx == null && t >= LEN[level])) {
        settle(E);
        setOn(false);
        return;
      }
      if (level === 3) channelFlow(E, t);
      else ribbonFlow(E, t, level);
      raf = requestAnimationFrame(step);
    };
    step(t0);
    return () => cancelAnimationFrame(raf);
  }, [on, level, refs]);
  return [on, () => (skip.current = true)];
}

export function EventModal({
  game,
  t,
  entry,
  level,
  onClose,
  onCall,
}: {
  game: Game;
  t: GameTime;
  entry: NewsEntry;
  /** 속보 연출의 세기. 0이면 연출 없이 조용히 (뉴스 탭에서 다시 볼 때) */
  level: Level | 0;
  onClose: () => void;
  /** 판단 카드: 살래요·팔래요는 주문 화면으로, 지켜볼래요는 닫는다 */
  onCall: (kind: CallKind) => void;
}) {
  const { item } = entry;
  const art = eventArtFor(item.template, item.stage);
  const s = subjectOf(entry, t);
  const verdict = verdictOf(item);
  const vText = verdictText(item);
  const own = ownText(item, game.account);
  const rumor = item.tag === '소문';
  const head = headOf(item);
  const chg = pct(s.change);
  const held = item.stock ? (game.account.holdings[item.stock]?.qty ?? 0) > 0 : false;
  const open = isMarketOpen(t.minute);
  const lock = item.stock && open ? quote(item.stock, t).lock : null;
  // 닫을 때는 살짝 내려가며 사라진 뒤 닫힌다
  const [leaving, close] = useLeave(onClose, entry);

  const layer = useRef<HTMLDivElement>(null);
  const els = useRef<FxEls | null>(null);
  useLayoutEffect(() => {
    const r = layer.current;
    if (!r) return;
    els.current = {
      layer: r,
      scrim: q(r, '.scrim'),
      flash: q(r, '.flash'),
      modal: q(r, '.modal'),
      header: q(r, '.modal .ui-header'),
      rib: q(r, '.rib'),
      ribText: q(r, '.rib .rr'),
      slate: q(r, '.slate'),
      noise: q(r, '.noise'),
      fold: q(r, '.fold'),
    };
  });
  const [fx, skip] = useBreaking(level, els);
  const lv = fx ? level : 0;

  const ribbon = (
    <>
      <span className="t11b">{s.name}</span>
      {'  '}
      {head}
      {'  '}
      <span className={tone(s.change)}>{chg}</span>
    </>
  );

  const label = `${rumor ? '소문, ' : ''}${verdict === 'good' ? '호재' : verdict === 'bad' ? '악재' : item.tag}: ${s.name} ${chg}, ${head}`;
  return (
    <div
      ref={layer}
      className={`event-layer brk${level ? '' : ' quiet'}${fx ? ` fx fx${level}` : ''}${leaving ? ' out' : ''}${devFlags.includes('still') ? ' still' : ''}`}
    >
      <div className="scrim" onClick={() => !fx && close()} />
      <div className={`modal nw ui-panel ${verdict}`} role="dialog" aria-label={label} tabIndex={0} inert={fx || leaving}>
        <PanelHeader title="속보" icon="radio" closeLabel="속보 닫기" onClose={close} />
        <div className="band">
          <span className={`t9 stg px6${rumor ? ' rumor' : ''}`}>{item.tag}</span>
          {vText && <span className="t11b vd">{vText}</span>}
          {own && <span className="t9 own px6">{own}</span>}
        </div>
        <div className="who">
          <SubjectLogo s={s} size={30} />
          <span className="t14 snm">{s.name}</span>
          <span className="mv">
            <span className={`t14 chg ${tone(s.change)}`}>{chg}</span>
            {s.limit ? <span className={`t9 lim ${s.limit === 'upper' ? 'up' : 'down'}`}>{LIMIT_NAME[s.limit]}</span> : <span className="t9 sub">{s.note}</span>}
          </span>
        </div>
        <div className="why">
          <h2 className="t11b hd">{head}</h2>
          <p className="t9 txt">{item.body}</p>
        </div>
        {art && (
          <div className="crop" style={{ ['--art-shift' as string]: `${cropOf(art.scene) + 40}px` }}>
            <WcCut scene={art.scene} alt={art.alt} cropped />
          </div>
        )}
        <div className={`btns calls${item.stock && open ? ` trade${held ? ' held' : ''}` : ''}`}>
          {item.stock &&
            (open ? (
              <>
                {lock && <span className="t9 why-no">{lock === 'upper' ? '상한가라 지금은 매수할 수 없어요.' : '하한가라 지금은 매도할 수 없어요.'}</span>}
                {held && (
                  <button type="button" className="cb sell ui-action t11b" disabled={lock === 'lower'} onClick={() => onCall('sell')}>
                    팔래요
                  </button>
                )}
                <button type="button" className="cb buy ui-action t11b" disabled={lock === 'upper'} onClick={() => onCall('buy')}>
                  살래요
                </button>
              </>
            ) : (
              <button type="button" className="cb ui-action t9" disabled>
                {closedText(t)}
              </button>
            ))}
          <button
            type="button"
            className="btn ui-action t11"
            onClick={() => {
              if (item.stock) onCall('watch');
              close();
            }}
          >
            {item.stock ? '지켜볼래요' : '닫기'}
          </button>
        </div>
      </div>
      {fx && (
        <>
          <div className="fold" aria-hidden="true">
            <i className="ft" />
            <i className="fm" />
            <i className="fb" />
          </div>
          <div className={`slate ${verdict}`} aria-hidden="true">
            <div className="sd" />
            <div className="sb">
              <span className="t28 w">속보</span>
              {s.limit && <span className="t11 lim">{LIMIT_NAME[s.limit]}</span>}
            </div>
            <div className="sm">
              <div className="nmr">
                <SubjectLogo s={s} size={60} />
                <span className="t14 bold">{s.name}</span>
              </div>
              <span className={`t28 big ${tone(s.change)}`}>{chg}</span>
              {own && <span className="t9 own px6">{own}</span>}
            </div>
            <div className="st">
              <span className="t11 rr">
                {head}
                {'  ·  '}
                {item.body}
              </span>
            </div>
          </div>
          <canvas className="noise" width={195} height={422} aria-hidden="true" />
          <div className={`rib ${rumor ? 'rumor' : verdict}`} aria-hidden="true">
            <span className="t11b rt">{rumor ? '소문' : '속보'}</span>
            {level === 2 && own && <span className="t9 rm px6">내 종목</span>}
            <span className="rv">
              <span className="t11 rr">{ribbon}</span>
            </span>
          </div>
        </>
      )}
      <div className="flash" />
      {/* 연출 중 화면 어디든 누르면 바로 창이 다 뜬 모습 */}
      {lv > 0 && <button type="button" className="fx-skip" aria-label="속보 연출 건너뛰기" onPointerDown={skip} onClick={skip} />}
    </div>
  );
}

/** 폰이 열려 있을 때: 모달 대신 위에 한 줄. 누르면 모달이 열린다 (생활 카드, 친구) */
export interface TopAlertItem {
  tag: string;
  title: string;
  life?: boolean;
  /** 친구 딱지 (친구가 시작했을 때, V3-3. 새 메시지, 2026-11-16) */
  friend?: boolean;
  /** 딱지 옆 작은 이름 (없으면 앱 이름 "개미증권". 친구 메시지는 "메시지") */
  app?: string;
  open: () => void;
}

export function TopAlert({ item }: { item: TopAlertItem }) {
  return (
    <button type="button" className={`alert px6${devFlags.includes('still') ? ' still' : ''}`} aria-label={`${item.tag} · ${item.title} 보기`} onClick={item.open}>
      <span className={`tag px6 t9${item.life ? ' life' : ''}${item.friend ? ' friend' : ''}${item.tag === '공식 발표' ? ' official' : ''}`}>{item.tag}</span>
      <span className="tt col">
        <span className="t9 app-name">{item.app ?? '개미증권'}</span>
        <span className="t9 ttl-line">{item.title}</span>
      </span>
      <Icon name="r" size={18} />
    </button>
  );
}
