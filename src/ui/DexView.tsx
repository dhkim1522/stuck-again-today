// 사건 도감 (V2-3, 기획서 7장 "사건 도감"). 시안: docs/pixel/notebook.src.html의 도감 칸(내용은 codex.src.html)
// 수첩의 도감 칸(층 고르기, 두 줄 격자: 종이에 붙인 사진) → 칸을 누르면 자세히 보기(수채화가 움직인다, 결말 도장. 폰 모달과 같은 틀로 수첩 위에 뜬다).
// 못 본 칸은 점선 상자에 물음표와 층 이름만, 못 본 결말은 "아직 못 본 결말"로 숨긴다. 기록은 dex.ts.

import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { EVENT_ART } from '../data/eventArt.ts';
import { EVENTS, type EventLayer, type EventTemplate } from '../data/events.ts';
import { dexEndingList, dexName, dexOf, dexProgress, type DexEntry } from './dex.ts';
import { WcCut } from './EventModal.tsx';
import { dateLabel, newsTag } from './format.ts';
import { devFlags, type Game } from './game.ts';
import { stockOf } from './market.ts';
import { eventImageUrl, loadLegacyScene, type WcScene } from './watercolor.ts';
import './dex.css';
import { useLeave } from './motion.ts';

const LAYERS: EventLayer[] = ['macro', 'industry', 'company'];
const LAYER: Record<EventLayer, string> = { macro: '시장 전체', industry: '업종', company: '개별 기업' };

/** 막대는 16칸으로 끊어 채운다 */
const fill16 = (seen: number, total: number) => `${(Math.round((seen / Math.max(1, total)) * 16) / 16) * 100}%`;

/** 도장 (8×8을 2배로): 본 결말은 노란 도장에 어두운 체크, 못 본 결말은 빈 테두리, 못 본 칸은 물음표(종이 위라 흐린 잉크) */
const STAMP = {
  on: ['..cccc..', '.cccccc.', 'cccccckc', 'ckccckkc', 'ckkckkcc', 'cckkkccc', '.cckccc.', '..cccc..'],
  off: ['..cccc..', '.c....c.', 'c......c', 'c......c', 'c......c', 'c......c', '.c....c.', '..cccc..'],
  q: ['..cccc..', '.cc..cc.', '.....cc.', '....cc..', '...cc...', '...cc...', '........', '...cc...'],
};

export function Stamp({ kind, color: ink }: { kind: keyof typeof STAMP; color?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const g = ref.current!.getContext('2d')!;
    g.clearRect(0, 0, 8, 8);
    const color = ink ?? (kind === 'on' ? '#fcd58e' : '#6258a0');
    STAMP[kind].forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch === '.') return;
        g.fillStyle = ch === 'k' ? '#151228' : color;
        g.fillRect(x, y, 1, 1);
      }),
    );
  }, [kind, ink]);
  return <canvas ref={ref} width={8} height={8} aria-hidden="true" />;
}

// ───────── 칸의 작은 수채화: 그림마다 한 번만(dpr 1, 움직이지 않음) 칠해 두고 같은 그림의 칸이 함께 쓴다 ─────────

const thumbs = new Map<string, Promise<string>>();
let thumbChain: Promise<unknown> = Promise.resolve();

/** 수채화 다섯 겹을 한 장으로 (종이 겹은 곱하기) */
function paintThumb(sc: WcScene): string {
  const c: Record<string, HTMLCanvasElement> = {};
  for (const k of ['back', 'clouds', 'front', 'fx', 'paper']) c[k] = document.createElement('canvas');
  sc.setup(c, 1)(3);
  const out = document.createElement('canvas');
  out.width = sc.w;
  out.height = sc.h;
  const g = out.getContext('2d')!;
  g.fillStyle = '#fbf8f1';
  g.fillRect(0, 0, sc.w, sc.h);
  for (const k of ['back', 'clouds', 'front', 'fx']) g.drawImage(c[k]!, 0, 0, sc.w, sc.h);
  g.globalCompositeOperation = 'multiply';
  g.drawImage(c.paper!, 0, 0, sc.w, sc.h);
  return out.toDataURL();
}

/** 하나씩 차례로 칠한다(화면이 멈추지 않게 사이사이 쉰다) */
function thumbOf(scene: string): Promise<string> {
  let p = thumbs.get(scene);
  if (!p) {
    p = thumbChain.then(() => loadLegacyScene(scene)).then((drawing) => new Promise<string>((res) => {
      setTimeout(() => res(drawing ? paintThumb(drawing) : ''), 0);
    }));
    thumbChain = p.catch(() => '');
    thumbs.set(scene, p);
  }
  return p;
}

function Thumb({ scene }: { scene: string }) {
  const url = eventImageUrl(scene);
  const [failed, setFailed] = useState<string>();
  if (url && url !== failed) {
    return <img src={url} alt="" loading="lazy" decoding="async" onError={() => setFailed(url)} style={{ objectFit: 'contain' }} />;
  }
  return <LegacyThumb key={scene} scene={scene} />;
}

function LegacyThumb({ scene }: { scene: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let alive = true;
    void thumbOf(scene).then((s) => alive && setSrc(s));
    return () => {
      alive = false;
    };
  }, [scene]);
  return src ? <img src={src} alt="" /> : null;
}

// ───────── 도감 칸 (수첩 종이 위) ─────────

/** 화면 확인용(-detail): 결말을 하나라도 봤고 아직 남은 사건(없으면 처음 본 사건)을 연다 */
function devDetail(game: Game): string | null {
  const dex = dexOf(game);
  const ids = EVENTS.map((e) => e.id).filter((id) => dex[id] && EVENT_ART[id]);
  return ids.find((id) => dex[id]!.endings.length > 0 && dex[id]!.endings.length < dexEndingList(id).length) ?? ids[0] ?? null;
}

export function DexView({ game }: { game: Game }) {
  const [filter, setFilter] = useState<EventLayer | ''>(() => LAYERS.find((L) => devFlags.includes(L)) ?? '');
  const [detail, setDetail] = useState<string | null>(() => (devFlags.includes('detail') ? devDetail(game) : null));
  const p = dexProgress(game);
  const dex = dexOf(game);
  const stage = document.getElementById('stage');
  return (
    <div className="dex">
      <div className="nb-ph">
        <span className="t14">
          <span className="hl" style={{ '--hl': '#c4e8c6' } as CSSProperties}>
            사건 도감
          </span>
        </span>
      </div>
      <div className="dex-prog">
        <div className="kv">
          <span className="t9 ps">본 사건</span>
          <span className="t14 bign">
            {p.seen}
            <small>/ {p.total}</small>
          </span>
        </div>
        <div className="nb-bar" role="img" aria-label={`${p.total} 중 ${p.seen}`}>
          <i style={{ width: fill16(p.seen, p.total) }} />
        </div>
        <div className="kv">
          <span className="t9 ps">결말 도장 {p.stamps}개</span>
          <span className="t9 ps">{p.total - p.seen}개 남음</span>
        </div>
      </div>
      <div className="dex-chips" role="group" aria-label="사건 묶음">
        {(['', ...LAYERS] as const).map((L) => (
          <button key={L} type="button" className="t9 px6" aria-pressed={filter === L} onClick={() => setFilter(L)}>
            {L ? LAYER[L] : '전체'}
          </button>
        ))}
      </div>
      {LAYERS.filter((L) => !filter || filter === L).map((L) => (
        <Fragment key={L}>
          <div className="dex-sec">
            <span className="t11">{LAYER[L]}</span>
            <span className="t9 ps">
              {p.byLayer[L].total} 중 {p.byLayer[L].seen}
            </span>
          </div>
          <div className="dex-grid">
            {EVENTS.filter((e) => e.layer === L).map((e) =>
              dex[e.id] ? <SeenCell key={e.id} e={e} d={dex[e.id]!} onOpen={() => setDetail(e.id)} /> : <HiddenCell key={e.id} layer={L} />,
            )}
          </div>
        </Fragment>
      ))}
      {detail && dex[detail] && stage && createPortal(<DexDetail id={detail} d={dex[detail]!} onClose={() => setDetail(null)} />, stage)}
    </div>
  );
}

function HiddenCell({ layer }: { layer: EventLayer }) {
  return (
    <div className="dex-cell no" role="img" aria-label={`아직 못 본 ${LAYER[layer]} 사건`}>
      <div className="pic">
        <Stamp kind="q" color="#a49cbf" />
      </div>
      <div className="txt">
        <span className="t9 nm">{LAYER[layer]}</span>
      </div>
    </div>
  );
}

function SeenCell({ e, d, onOpen }: { e: EventTemplate; d: DexEntry; onOpen: () => void }) {
  const name = dexName(e.id);
  const ends = dexEndingList(e.id);
  const stock = d.stock ? stockOf(d.stock).name : '';
  const art = EVENT_ART[e.id];
  return (
    <button
      type="button"
      className="dex-cell"
      aria-label={`${name}, ${LAYER[e.layer]}, 처음 본 날 ${dateLabel(d.first)}${stock ? `, ${stock}` : ''}, 결말 ${ends.length}개 중 ${d.endings.length}개`}
      onClick={onOpen}
    >
      <i className="tape" />
      <div className="pic">
        {art && <Thumb scene={art.scene} />}
        {d.held && <span className="held t9 px6">보유</span>}
        <span className="stamps px6">
          {ends.map((en) => (
            <Stamp key={en.k} kind={d.endings.includes(en.k) ? 'on' : 'off'} />
          ))}
        </span>
      </div>
      <div className="txt">
        <span className="t9 nm">{name}</span>
        {stock && <span className="t9 ps nm">{stock}</span>}
        <span className="t9 ps nm">{dateLabel(d.first).slice(0, -2)}</span>
      </div>
    </button>
  );
}

// ───────── 자세히 보기 (이벤트 모달과 같은 틀) ─────────

function DexDetail({ id, d, onClose }: { id: string; d: DexEntry; onClose: () => void }) {
  const e = EVENTS.find((x) => x.id === id)!;
  const name = dexName(id);
  const art = EVENT_ART[id];
  const ends = dexEndingList(id);
  const stock = d.stock ? stockOf(d.stock).name : '';
  const fill = (s: string) => s.replace(/\{stock\}/g, stock || '○○').replace(/\{person\}/g, '○○');
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => close.current?.focus({ preventScroll: true }), []);
  const all = d.endings.length >= ends.length;
  const [leaving, leave] = useLeave(onClose, id);
  return (
    <div className={`event-layer dex-layer${leaving ? ' out' : ''}${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="scrim" onClick={() => leave()} />
      <div className="modal dex-modal px10" role="dialog" aria-label={`사건 도감: ${name}`}>
        {art && <WcCut scene={art.scene} alt={art.alt} />}
        <div className="body">
          <div className="meta">
            <span className="tag px6 t9">{LAYER[e.layer]}</span>
            <span className="t9 sub">처음 본 날 {dateLabel(d.first)}</span>
          </div>
          <h1 className="t14 title">{name}</h1>
          <div className="dex-info px6">
            {stock ? (
              <>
                <div className="kv">
                  <span className="t9 sub">종목</span>
                  <span className="t11">{stock}</span>
                </div>
                <div className="kv">
                  <span className="t9 sub">그때 나는</span>
                  <span className={`t11${d.held ? '' : ' sub'}`}>{d.held ? '들고 있었다' : '들고 있지 않았다'}</span>
                </div>
              </>
            ) : (
              <div className="kv">
                <span className="t9 sub">범위</span>
                <span className="t11">{e.layer === 'industry' ? '업종 전체' : '시장 전체'}</span>
              </div>
            )}
          </div>
          <div className="dex-ends px6">
            <div className="kv">
              <span className="t9 sub">
                결말 {ends.length}개 중 {d.endings.length}개
              </span>
              {all && <span className="t9">다 봤어요</span>}
            </div>
            {ends.map((en) => {
              const seen = d.endings.includes(en.k);
              return (
                <div key={en.k} className="end">
                  <Stamp kind={seen ? 'on' : 'off'} />
                  {seen ? (
                    <>
                      <span className={`tag px6 t9${newsTag(en.tag)}`}>{en.tag}</span>
                      <span className="t9 tt">{fill(en.title)}</span>
                    </>
                  ) : (
                    <span className="t9 tt dim-t">아직 못 본 결말</span>
                  )}
                </div>
              );
            })}
          </div>
          <button type="button" className="btn px6 t11" ref={close} onClick={() => leave()}>
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
