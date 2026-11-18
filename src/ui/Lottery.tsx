// 즉석 복권 (V3-3, 기획서 7장 "초대", 시안 docs/pixel/lottery.src.html #ticket #scratch #win-… #lose).
// 초대장을 보낼 때마다 한 장(하루 5장까지, 뽑기는 서버 social.takeTicket). 손가락·마우스로 은박을 긁는다(은박은 도트 칸으로 지워진다).
// 55%를 넘게 긁으면 남은 은박이 부드럽게 사라지고 결과가 올라온다. 당첨금은 그때 가계부 수입("복권")으로 들어간다.
// 긁기 전에는 덮개를 눌러도 닫히지 않는다.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { LOTTERY, prizeLine } from '../data/lottery.ts';
import { won } from './format.ts';
import { devFlags } from './game.ts';
import { useLeave } from './motion.ts';
import { drawLifeIcon } from './pixel.ts';
import type { Ticket } from './social.ts';
import { PanelHeader } from './UiChrome.tsx';

/** 시안과 같은 무늬가 나오게 시안의 식 그대로 */
function hash2(x: number, y: number): number {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = ((n ^ (n >>> 13)) * 1274126177) | 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// ───────── 복권 그림 (161×106칸을 2배로) ─────────

function drawTicket(g: CanvasRenderingContext2D): void {
  const W = 158;
  const H = 103;
  const r = (x: number, y: number, w: number, h: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  g.clearRect(0, 0, 161, 106);
  // 그림자와 몸통 (모서리 계단)
  const body = (ox: number, oy: number, c: string) => {
    r(ox + 2, oy, W - 4, H, c);
    r(ox + 1, oy + 1, W - 2, H - 2, c);
    r(ox, oy + 2, W, H - 4, c);
  };
  body(3, 3, '#0b0918');
  body(0, 0, '#343e59');
  // 햇살 무늬: 왼쪽 위 개미에서 퍼진다
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      if ((x < 2 || x > W - 3) && (y < 2 || y > H - 3)) continue;
      const a = Math.atan2(y - 18, x - 20);
      const band = Math.floor((a + Math.PI) / (Math.PI / 14)) % 2;
      r(x, y, 1, 1, band ? '#edc786' : '#f7c97c');
    }
  // 안쪽 점선 테
  for (let i = 4; i < W - 4; i += 3) {
    r(i, 3, 2, 1, '#fff4d6');
    r(i, H - 4, 2, 1, '#fff4d6');
  }
  for (let j = 4; j < H - 4; j += 3) {
    r(3, j, 1, 2, '#fff4d6');
    r(W - 4, j, 1, 2, '#fff4d6');
  }
  // 결과 칸 (은박 아래 종이)
  r(12, 42, 136, 45, '#343e59');
  r(13, 43, 134, 43, '#fffaf0');
  for (let k = 15; k < 146; k += 3) {
    r(k, 44, 2, 1, '#efe1bd');
    r(k, 84, 2, 1, '#efe1bd');
  }
  // 바코드
  let bx = 116;
  for (let b = 0; b < 26; b++) {
    const w = hash2(b, 3) < 0.35 ? 2 : 1;
    if (hash2(b, 9) < 0.72) r(bx, 92, w, 5, '#343e59');
    bx += w + (hash2(b, 5) < 0.3 ? 1 : 0);
    if (bx > 146) break;
  }
  ant(g, 7, 4);
  // 작은 반짝임
  for (const [px, py] of [
    [142, 9],
    [150, 22],
    [62, 33],
  ] as const) {
    r(px, py - 2, 1, 5, '#fff8e6');
    r(px - 2, py, 5, 1, '#fff8e6');
    r(px, py, 1, 1, '#ffffff');
  }
}

/** 동전을 든 개미 (개미증권의 개미) */
function ant(g: CanvasRenderingContext2D, ox: number, oy: number): void {
  const K = '#343e59';
  const B = '#5a3a5e';
  const L = '#7a5682';
  const E = '#ffffff';
  const C = '#f5c542';
  const CD = '#b07a1c';
  const P = '#ee8a8a';
  const cells = new Map<string, string>();
  const set = (x: number, y: number, c: string) => cells.set(`${x},${y}`, c);
  const ell = (cx: number, cy: number, rx: number, ry: number, c: string) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1.05) set(x, y, c);
      }
  };
  const ln = (x0: number, y0: number, x1: number, y1: number, c: string) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) set(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c);
  };
  // 더듬이
  ln(9, 6, 6, 1, K);
  ln(15, 6, 18, 1, K);
  set(5, 0, K);
  set(6, 0, K);
  set(18, 0, K);
  set(19, 0, K);
  // 다리 (뒤쪽)
  ln(9, 22, 5, 25, K);
  ln(15, 22, 19, 25, K);
  ln(10, 26, 7, 30, K);
  ln(14, 26, 17, 30, K);
  // 배·가슴·머리
  ell(12, 27, 5.5, 3.6, B);
  ell(12, 21, 3, 2.4, B);
  ell(12, 11, 6.5, 5.6, B);
  // 몸 테두리
  for (const [k, v] of [...cells]) {
    if (v !== B) continue;
    const [x, y] = k.split(',').map(Number) as [number, number];
    const edge = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].some(([dx, dy]) => !cells.has(`${x + dx!},${y + dy!}`));
    if (edge) cells.set(k, K);
  }
  // 머리 윤기, 눈, 볼
  set(9, 7, L);
  set(10, 7, L);
  set(8, 8, L);
  for (const [ex, ey] of [
    [9, 10],
    [14, 10],
  ] as const) {
    set(ex, ey, E);
    set(ex + 1, ey, E);
    set(ex, ey + 1, E);
    set(ex + 1, ey + 1, K);
    set(ex, ey + 2, E);
    set(ex + 1, ey + 2, K);
  }
  set(8, 14, P);
  set(16, 14, P);
  set(11, 15, K);
  set(12, 15, K);
  set(13, 15, K);
  // 동전 (두 팔로 안았다)
  ell(21, 20, 4.4, 4.4, C);
  for (let y = 15; y <= 25; y++)
    for (let x = 16; x <= 26; x++) {
      const d = Math.hypot(x - 21, y - 20);
      if (d > 4.0 && d <= 4.9) set(x, y, CD);
    }
  for (const [x, y] of [
    [21, 18],
    [21, 19],
    [21, 20],
    [21, 21],
    [21, 22],
    [20, 19],
    [22, 21],
  ] as const)
    set(x, y, CD);
  set(19, 17, '#fff3c4');
  set(18, 18, '#fff3c4');
  ln(14, 20, 17, 18, K);
  ln(14, 22, 17, 23, K);
  for (const [k, c] of cells) {
    const [x, y] = k.split(',').map(Number) as [number, number];
    g.fillStyle = c;
    g.fillRect(ox + x, oy + y, 1, 1);
  }
}

// ───────── 은박 (134×43칸). 칸 단위로 지워진다 ─────────

const FW = 134;
const FH = 43;
const POINT = ['....kk........', '...kwwk.......', '...kwwk.......', '...kwwkkk.....', '...kwwkwwkk...', '.kkkwwkwwkwk..', 'kwwkwwwwwwwwk.', 'kwwwwwwwwwwwk.', '.kwwwwwwwwwwk.', '..kwwwwwwwwk..', '...kwwwwwwk...', '...kkkkkkkk...'];
/** 이만큼 넘게 긁으면 결과가 드러난다 */
const REVEAL = 0.55;

function drawFoil(g: CanvasRenderingContext2D): void {
  for (let y = 0; y < FH; y++)
    for (let x = 0; x < FW; x++) {
      let c = (x + y) % 9 < 2 ? '#cfcce0' : '#b9b6cc';
      // 동전 무늬 (돋을새김)
      const cx = Math.floor(y / 14) % 2 ? 7 : 0;
      const mx = ((x + cx) % 14) - 7;
      const my = (y % 14) - 7;
      const d = mx * mx + my * my;
      if (d <= 12) c = d <= 4 ? '#c6c3d8' : '#a9a5c0';
      if (d > 12 && d <= 16 && mx <= 0 && my <= 0) c = '#dcd9ea';
      if (y === 0) c = '#e2dfef';
      if (y >= FH - 2 || x >= FW - 1) c = '#8e8aa8';
      if (x === 0) c = '#d6d3e6';
      g.fillStyle = c;
      g.fillRect(x, y, 1, 1);
    }
  // 가운데 손가락 (말 대신 그림으로)
  POINT.forEach((row, yy) =>
    [...row].forEach((k, xx) => {
      if (k === '.') return;
      g.fillStyle = k === 'k' ? '#646b7a' : '#ece9f6';
      g.fillRect(60 + xx, 15 + yy, 1, 1);
    }),
  );
}

/** 화면 확인용 -scratch: 반쯤 긁은 모습 */
const DEV_STROKES: [number, number, number, number][] = [
  [6, 8, 50, 30],
  [20, 34, 70, 6],
  [40, 10, 76, 26],
  [30, 22, 64, 20],
];

export function LotteryModal({ ticket, onReveal, onDone }: { ticket: Ticket; onReveal: (prize: number) => void; onDone: () => void }) {
  const tcv = useRef<HTMLCanvasElement>(null);
  const foil = useRef<HTMLCanvasElement>(null);
  const coins = useRef<HTMLCanvasElement>(null);
  const still = devFlags.includes('still');
  // 화면 확인용 -lottery-50000이면 긁힌 채(결과까지), -scratch면 반쯤
  const devShown = devFlags.includes('lottery') && devFlags.some((f) => /^\d+$/.test(f)) && !devFlags.includes('scratch');
  const [revealed, setRevealed] = useState(devShown);
  const [pop, setPop] = useState(false);
  const gone = useRef(new Uint8Array(FW * FH));
  const left = useRef(FW * FH);
  const lastPt = useRef<[number, number] | null>(null);
  const paid = useRef(false);
  const [leaving, close] = useLeave(onDone, ticket);

  const reveal = (anim: boolean) => {
    setRevealed(true);
    setPop(anim && !still);
  };
  useEffect(() => {
    // 결과가 드러나면 당첨금을 넣는다 (한 번만)
    if (revealed && !paid.current) {
      paid.current = true;
      onReveal(ticket.prize);
    }
  }, [revealed, ticket, onReveal]);

  useLayoutEffect(() => {
    drawTicket(tcv.current!.getContext('2d')!);
    const g = foil.current!.getContext('2d')!;
    drawFoil(g);
    gone.current.fill(0);
    left.current = FW * FH;
    if (devFlags.includes('scratch')) {
      for (const [x0, y0, x1, y1] of DEV_STROKES) {
        lastPt.current = null;
        stroke([x0, y0], false);
        stroke([x1, y1], false);
      }
      lastPt.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticket]);
  useLayoutEffect(() => {
    if (ticket.prize && coins.current) drawLifeIcon(coins.current.getContext('2d')!, 'coins');
  }, [ticket]);

  const scratchAt = (cx: number, cy: number) => {
    const g = foil.current!.getContext('2d')!;
    const R = 4.2;
    for (let y = Math.floor(cy - R - 1); y <= cy + R + 1; y++)
      for (let x = Math.floor(cx - R - 1); x <= cx + R + 1; x++) {
        if (x < 0 || y < 0 || x >= FW || y >= FH || gone.current[y * FW + x]) continue;
        const d = Math.hypot(x - cx, y - cy);
        if (d > R + (hash2(x, y) - 0.5) * 1.6) continue;
        gone.current[y * FW + x] = 1;
        left.current--;
        g.clearRect(x, y, 1, 1);
      }
  };
  const stroke = (p: [number, number], check = true) => {
    const q = lastPt.current;
    if (q) {
      const n = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]));
      for (let i = 1; i <= n; i++) scratchAt(q[0] + ((p[0] - q[0]) * i) / n, q[1] + ((p[1] - q[1]) * i) / n);
    } else scratchAt(p[0], p[1]);
    lastPt.current = p;
    if (check && !revealed && left.current / (FW * FH) < 1 - REVEAL) reveal(true);
  };
  const toCell = (e: React.PointerEvent): [number, number] => {
    const b = foil.current!.getBoundingClientRect();
    return [((e.clientX - b.left) / b.width) * FW, ((e.clientY - b.top) / b.height) * FH];
  };

  const prize = ticket.prize;
  const line = prizeLine(prize, ticket.line);
  return (
    <div className={`event-layer lot-layer${leaving ? ' out' : ''}${still ? ' still' : ''}`}>
      <div className="scrim" onClick={() => revealed && close()} />
      <div className="modal lot-modal console-dialog ui-panel" role="dialog" aria-label="즉석 복권" inert={leaving}>
        <PanelHeader title="즉석 복권" icon="wallet" closeLabel="복권 닫기" onClose={revealed ? close : undefined} />
        <div className="console-dialog-content">
          <div className="meta">
            <span className="t9 sub">오늘 {ticket.nth}장째</span>
          </div>
          <div className="lot-ticket">
            <canvas ref={tcv} className="lot-cv" width={161} height={106} aria-hidden="true" />
            <span className="tname t14">{LOTTERY.name}</span>
            <span className="tmax t9 px6">{LOTTERY.max}</span>
            <span className="tno t9">No. {ticket.serial}</span>
            <div className={`under${pop ? ' pop' : ''}`} role="status" aria-label={revealed ? (prize ? `${won(prize)}원 당첨` : '꽝') : undefined}>
              {prize ? (
                <>
                  <canvas ref={coins} width={32} height={32} aria-hidden="true" />
                  <span className="t14 amt">
                    {won(prize)}
                    <small>원</small>
                  </span>
                </>
              ) : (
                <span className="amt lose">꽝</span>
              )}
            </div>
            <canvas
              ref={foil}
              className={`foil${revealed ? ' gone' : ''}`}
              width={FW}
              height={FH}
              role="img"
              aria-label="긁는 은박"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                lastPt.current = null;
                stroke(toCell(e));
              }}
              onPointerMove={(e) => {
                if (e.buttons || e.pointerType === 'touch') stroke(toCell(e));
              }}
              onPointerUp={() => (lastPt.current = null)}
            />
          </div>
          {revealed && (
            <div className={`lot-res${pop ? ' show' : ''}`}>
              <p className="t11 line">{line}</p>
              {prize > 0 && (
                <div className="money px6">
                  <span className="t9 sub">가계부 수입</span>
                  <span className="t11 in">+{won(prize)}원</span>
                </div>
              )}
              <button type="button" className="btn main ui-action t11b" onClick={close}>
                {prize ? '받기' : '확인'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
