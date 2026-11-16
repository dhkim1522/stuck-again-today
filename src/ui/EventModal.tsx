// 이벤트 모달과 폰 위 알림 한 줄. 시안: docs/pixel/event-in.src.html(등장 연출), phone.src.html(알림)
// 소문(과 후속 보도·해명·종결)은 화면이 어두워지며 조용히 올라오고, 수채화가 번진 데서 또렷해진다.
// 공식 발표는 번쩍하고 한 번에 뜨며 화면이 흔들린다. 뉴스 탭에서 다시 볼 때는 연출 없이 조용히.

import { useEffect, useRef } from 'react';
import { eventArtFor } from '../data/eventArt.ts';
import type { GameTime } from '../engine/clock.ts';
import { Logo } from './art.tsx';
import { tone } from './format.ts';
import { devFlags, type Game } from './game.ts';
import { stockOf } from './market.ts';
import { moveText, newsMove, newsSector, newsWhen, type NewsEntry } from './news.ts';
import { fontsFor, WCScenes } from './watercolor.ts';
import { reducedMotion, useLeave } from './motion.ts';

export type Entrance = 'rumor' | 'official' | 'quiet';

export function entranceOf(e: NewsEntry): Entrance {
  return e.item.tag === '공식 발표' ? 'official' : 'rumor';
}

/** 수채화 한 컷 (358×240). 글꼴이 온 뒤에 칠하고 1초에 12장으로 움직인다 */
export function WcCut({ scene, alt }: { scene: string; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    let alive = true;
    void fontsFor(scene).then(() => {
      const sc = WCScenes[scene];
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
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, [scene]);
  return (
    <div className="cut">
      <div className="wc" ref={ref} role="img" aria-label={alt} />
      <div className="veil" />
    </div>
  );
}

export function EventModal({
  game,
  t,
  entry,
  entrance,
  onClose,
  onStock,
}: {
  game: Game;
  t: GameTime;
  entry: NewsEntry;
  entrance: Entrance;
  onClose: () => void;
  onStock: (id: string) => void;
}) {
  const { item } = entry;
  const art = eventArtFor(item.template, item.stage);
  const move = newsMove(entry, t);
  const held = item.stock ? game.account.holdings[item.stock]?.qty : undefined;
  const official = item.tag === '공식 발표';
  // 닫을 때는 살짝 내려가며 사라진 뒤 닫힌다
  const [leaving, close] = useLeave(onClose, entry);
  return (
    <div className={`event-layer ${entrance}${leaving ? ' out' : ''}${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="scrim" onClick={() => close()} />
      <div className={`modal px10${art ? '' : ' no-art'}`} role="dialog" aria-label={`${item.tag}: ${item.title}`}>
        {art && <WcCut scene={art.scene} alt={art.alt} />}
        <div className="body">
          <div className="meta">
            <span className={`tag px6 t9${official ? ' official' : ''}`}>{item.tag}</span>
            <span className="t9 sub">
              {newsWhen(entry)} · {newsSector(item)}
            </span>
          </div>
          <h1 className="t14 title">{item.title}</h1>
          <p className="t9 txt">{item.body}</p>
          {item.stock ? (
            <div className="rel px6">
              <Logo stock={stockOf(item.stock)} />
              <span className="nm">
                <span className="t11">{stockOf(item.stock).name}</span>
                <span className="t9 sub">{held ? `보유 ${held}주` : newsSector(item)}</span>
              </span>
              <span className={`t11 ${tone(move.change)}`}>{moveText({ ...move, label: '' }).trim()}</span>
            </div>
          ) : (
            <div className="rel px6">
              <span className="nm">
                <span className="t9 sub">{entry.day === t.day ? '오늘' : '그날'}</span>
                <span className={`t11 ${tone(move.change)}`}>{moveText(move)}</span>
              </span>
            </div>
          )}
          <div className="btns">
            <button type="button" className="btn px6 t11" onClick={() => close()}>
              닫기
            </button>
            {item.stock && (
              <button type="button" className="btn main px6 t11b" onClick={() => onStock(item.stock!)}>
                종목 보기
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="flash" />
    </div>
  );
}

/** 폰이 열려 있을 때: 모달 대신 위에 한 줄. 누르면 모달이 열린다 (소식, 생활 카드) */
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
    <button type="button" className={`alert px6${devFlags.includes('still') ? ' still' : ''}`} onClick={item.open}>
      <span className={`tag px6 t9${item.life ? ' life' : ''}${item.friend ? ' friend' : ''}${item.tag === '공식 발표' ? ' official' : ''}`}>{item.tag}</span>
      <span className="tt col">
        <span className="t9 app-name">{item.app ?? '개미증권'}</span>
        <span className="t9 ttl-line">{item.title}</span>
      </span>
      <span className="t9">보기</span>
    </button>
  );
}
