// 오프닝 컷 (사용자 결정 2026-11-16, 기획서 7장 "처음 시작"). 처음 시작에서 이름을 넣고 출근하기를 누르면 도트 장면 다섯 컷에 두 줄씩.
// 글·장면·때는 src/data/guide.ts의 OPENING. 시안: docs/pixel/onboard.src.html (#cut1 ~ #cut5), 치수와 때는 handoff/engine.md "받은 부탁".
// 화면을 누르면 글이 다 안 나왔으면 다 보이게, 다 나왔으면 다음 컷. 건너뛰기는 오른쪽 위. 마지막 컷 뒤에는 어두워지며 07:00 아침으로(onDone).

import { useEffect, useRef, useState } from 'react';
import { LOSS_SUMMARY_MS, OPENING } from '../data/guide.ts';
import { Icon } from './art.tsx';
import { reducedMotion } from './motion.ts';
import { paintPixelScene, preparePixelDesign } from './pixel.ts';
import './onboard.css';

const DEFAULT_AT = [0.4, 1.4];

export function Opening({ name, from = 0, still = false, decorative = false, onDone }: {
  name: string;
  from?: number;
  still?: boolean;
  decorative?: boolean;
  onDone?: () => void | Promise<boolean>;
}) {
  const [idx, setIdx] = useState(from);
  /** 지금 컷에서 나타난 줄 수, 제목이 떴나, 다 나왔나 */
  const [shown, setShown] = useState(0);
  const [title, setTitle] = useState(false);
  const [full, setFull] = useState(false);
  const [veil, setVeil] = useState<{ on: boolean; ms: number }>({ on: false, ms: 300 });
  const [saveFailed, setSaveFailed] = useState(false);
  const busy = useRef(false);
  const cut = OPENING[idx]!;
  const lines = cut.lines.map((l) => l.replace('{name}', name));
  const at = cut.at ?? DEFAULT_AT;
  const reduce = reducedMotion() || still;

  // 장면: 1초에 12장 (움직임 줄이기면 1초에 한 장), 컷이 시작된 때부터 t = 0
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = cv.current!.getContext('2d')!;
    const loss = cut.scene === 'specialBigLoss';
    const paint = (sec: number) => {
      const opt = loss && (still || sec * 1000 < LOSS_SUMMARY_MS) ? { lossSummary: true } : undefined;
      paintPixelScene(g, cut.scene, sec, opt);
    };
    if (still) {
      const time = cut.scene === 'specialPayday' ? 7 : Math.max(...at) + 1.5;
      let current = true;
      paint(time);
      void preparePixelDesign(cut.scene).then(() => { if (current) paint(time); });
      return () => { current = false; };
    }
    let t0 = loss ? null : performance.now();
    // 계좌 화면은 배경을 불러온 뒤부터 읽을 시간을 준다.
    if (loss) void preparePixelDesign(cut.scene).then(() => { t0 = performance.now(); });
    let last = -1e9;
    let raf = 0;
    const loop = (ms: number) => {
      if (ms - last >= (reducedMotion() ? 1000 : 83)) {
        last = ms;
        paint(t0 == null ? 0 : Math.max(0, ms - t0) / 1000);
      }
      raf = requestAnimationFrame(loop);
    };
    paint(0);
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  // 글이 모두 나타난 뒤 다음 컷으로 넘어갈 수 있다. 제목은 첫 줄보다 0.8초 앞서 표시한다.
  useEffect(() => {
    if (reduce) {
      setShown(lines.length);
      setTitle(true);
      setFull(true);
      return;
    }
    setShown(0);
    setTitle(false);
    setFull(false);
    const ids: number[] = [];
    if (cut.title != null) ids.push(window.setTimeout(() => setTitle(true), Math.max(0, at[0]! - 0.8) * 1000));
    lines.forEach((_, k) =>
      ids.push(
        window.setTimeout(() => {
          setShown((count) => Math.max(count, k + 1));
          if (k === lines.length - 1) ids.push(window.setTimeout(() => setFull(true), 500));
        }, (at[k] ?? at[at.length - 1]!) * 1000),
      ),
    );
    return () => ids.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  /** 어두운 막을 inMs에 덮고, mid를 하고, outMs에 걷는다 (움직임 줄이기면 바로) */
  const through = (inMs: number, outMs: number, mid: () => void, keep = false) => {
    if (busy.current) return;
    if (reduce) return mid();
    busy.current = true;
    setVeil({ on: true, ms: inMs });
    window.setTimeout(() => {
      mid();
      if (keep) return;
      window.setTimeout(() => {
        setVeil({ on: false, ms: outMs });
        busy.current = false;
      }, 60);
    }, inMs + 20);
  };

  const tap = () => {
    if (still || busy.current) return;
    if (!full) {
      setShown(lines.length);
      setTitle(true);
      setFull(true);
      return;
    }
    if (idx < OPENING.length - 1) through(300, 450, () => setIdx(idx + 1));
    else finish(600);
  };
  const finish = (ms: number) => through(ms, 0, () => {
    busy.current = true;
    setSaveFailed(false);
    const retry = () => {
      setVeil({ on: false, ms: 300 });
      busy.current = false;
      setSaveFailed(true);
    };
    void onDone?.()?.then(saved => { if (!saved) retry(); }, retry);
  }, true);
  const skip = () => {
    if (!still) finish(400);
  };

  return (
    <div className={`opening${still ? ' still' : ''}`} onClick={decorative ? undefined : tap}
      role={decorative ? undefined : 'region'} aria-label={decorative ? undefined : `오프닝 ${idx + 1}컷: ${lines.join(' ')}`}
      aria-hidden={decorative || undefined} inert={decorative}>
      <canvas id="scene" ref={cv} width={195} height={422} aria-hidden="true" />
      {!decorative && <div className="cut-top">
        <span className="pips px6" aria-hidden="true">
          {OPENING.map((c, k) => (
            <i key={c.id} className={k < idx ? 'done' : k === idx ? 'now' : ''} />
          ))}
        </span>
        <button
          type="button"
          className="skip px6 t9"
          onClick={(e) => {
            e.stopPropagation();
            skip();
          }}
        >
          건너뛰기
        </button>
      </div>}
      {cut.title != null && (
        <>
          <span className={`logo-title cut-logo${title ? ' on' : ''}`} style={{ top: cut.title }}>
            오늘도 물렸다
          </span>
          <span className={`t11 cut-logo-sub${title ? ' on' : ''}`} style={{ top: cut.title + 68 }}>
            직장인 주식 인생
          </span>
        </>
      )}
      {!decorative && <><div className="cap px6 t11" key={idx} style={{ top: `min(${cut.y}px, calc(100% - var(--ui-touch) - 108px))` }}>
        {lines.map((l, k) => (
          <span key={k} className={`ln${k < shown ? ' on' : ''}`}>
            {l}
          </span>
        ))}
      </div>
      <button
        type="button"
        className="cut-next px6 t9"
        onClick={(e) => {
          e.stopPropagation();
          tap();
        }}
      >
        계속 <Icon name="r" size={18} />
      </button>
      {saveFailed && <p className="opening-save-error px6 t9" role="alert">기록을 저장하지 못했어요. 다시 눌러 주세요.</p>}
      <div className={`veil${veil.on ? ' on' : ''}`} style={{ transitionDuration: `${veil.ms}ms` }} />
      </>}
    </div>
  );
}
