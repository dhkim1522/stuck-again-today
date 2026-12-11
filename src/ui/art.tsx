// 화면의 공통 조작 아이콘과 장면·종목에 쓰는 도트 그림.

import { useLayoutEffect, useRef } from 'react';
import { SECTORS } from '../data/sectors.ts';
import { STOCKS, type StockDef } from '../data/stocks.ts';

/** 12×12 또는 24×24칸 그림. 조작부의 글자 색을 따른다. */
export const ICON = {
  chart: [
    '........................',
    '........................',
    '...cc...................',
    '...cc...................',
    '...cc...................',
    '...cc...........ccc.....',
    '...cc..........cc.cc....',
    '...cc.........cc...cc...',
    '...cc........cc.....cc..',
    '...cc...cc..cc..........',
    '...cc..cc.ccc...........',
    '...cc.cc...c............',
    '...cccc.................',
    '...ccc..................',
    '...cc...................',
    '...cc...................',
    '...cc...................',
    '...cc...................',
    '...cccccccccccccccccc...',
    '...cccccccccccccccccc...',
    '........................',
    '........................',
    '........................',
    '........................',
  ],
};

/** 여러 색 그림 (글자 한 자 = 한 칸, pal에 없는 글자는 비운다) */
export function paintRows(c: HTMLCanvasElement, rows: string[], pal: Record<string, string>): void {
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, c.width, c.height);
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      const col = pal[ch];
      if (col) {
        g.fillStyle = col;
        g.fillRect(x, y, 1, 1);
      }
    }),
  );
}
/** 공통 조작부의 24칸 윤곽. 장면용 도트 그림과 별도로 현재 글자색을 따른다. */
const ICON_PATHS = {
  chart: 'M4 4v16h16 M7 15l4-5 4 3 5-7',
  news: 'M20 18V5H6v13a2 2 0 0 1-4 0V9h4 M4 20h14a2 2 0 0 0 2-2 M9 8h7 M9 11h4 M9 14h7 M9 17h4',
  find: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l5 5',
  star: 'm12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z',
  bag: 'M4 8h16v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z M8 8V7a4 4 0 0 1 8 0v1 M8 12v1 M16 12v1',
  back: 'm14 6-6 6 6 6',
  arrow: 'M19 12H5m0 0 6-6m-6 6 6 6',
  x: 'm6 6 12 12M18 6 6 18',
  share: 'M7 10H4v10h16V10h-3 M12 14V3m-4 4 4-4 4 4',
  image: 'M3 5h18v14H3z M3 16l5-5 5 5 3-3 5 5 M16 9h.01',
  download: 'M4 15v5h16v-5 M12 3v12m-4-4 4 4 4-4',
  l: 'm14 6-6 6 6 6',
  r: 'm10 6 6 6-6 6',
  plus: 'M12 5v14m-7-7h14',
  check: 'm5 12 4 4 10-10',
  gear: 'm9.6 3-.8 2.5-2.4 1-2.4-1.1-2 3.4L4.1 11v2L2 15.2l2 3.4 2.4-1.1 2.4 1 .8 2.5h4.8l.8-2.5 2.4-1 2.4 1.1 2-3.4L19.9 13v-2L22 8.8l-2-3.4-2.4 1.1-2.4-1-.8-2.5z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 11v5 m0-8h.01',
  'fast-forward': 'M3 5 11 12 3 19Z M13 5 21 12 13 19Z',
  warning: 'M10.3 4.3 2.7 18a1.7 1.7 0 0 0 1.5 2.5h15.6a1.7 1.7 0 0 0 1.5-2.5L13.7 4.3a1.9 1.9 0 0 0-3.4 0Z M12 9v4 m0 4h.01',
  person: 'M15.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z M5 20v-1a7 7 0 0 1 14 0v1Z',
  calendar: 'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z M8 3v4 M16 3v4 M4 9h16 M8 13h3 M8 16h5',
  notebook: 'M7 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z M3 7h4 M3 12h4 M3 17h4 M10 7h6 M10 11h6',
  messages: 'M4 4h13a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9l-4 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z M12 18h4l4 3v-3h1a1 1 0 0 0 1-1v-6 M7 8h7 M7 11h5',
  'chevron-down': 'm6 9 6 6 6-6',
  crown: 'm3 7 4.5 4L12 5l4.5 6L21 7l-2 11H5L3 7Z M5 20h14',
  medal: 'M17 10a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z M9 14l-2 7 5-2 5 2-2-7',
  more: 'M5 12h.01 M12 12h.01 M19 12h.01',
  menu: 'M4 6h16 M4 12h16 M4 18h16',
  wrench: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a5.5 5.5 0 0 1-7.3 7.3l-7 7a2.1 2.1 0 0 1-3-3l7-7a5.5 5.5 0 0 1 7.3-7.3z',
  radio: 'M8 8a6 6 0 0 0 0 8 M16 8a6 6 0 0 1 0 8 M5 5a10 10 0 0 0 0 14 M19 5a10 10 0 0 1 0 14 M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  receipt: 'M5 3h14v18l-2.3-1.5-2.35 1.5L12 19.5 9.65 21 7.3 19.5 5 21V3Zm3 4h8M8 12l2.5 2.5L16 9',
  wallet: 'M4 5h14a2 2 0 0 1 2 2v2 M4 5a2 2 0 0 0 0 4h16a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7 M22 12h-5a1.5 1.5 0 0 0 0 3h5 M17 13.5h.01',
  lock: 'M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z M8 10V7a4 4 0 0 1 8 0v3 M12 15h.01',
  message: 'M5 5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 3v-3a2 2 0 0 1-1-2V7a2 2 0 0 1 2-2Z M7 9h10 M7 13h7',
  ticket: 'M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4Z M15 8h.01 m0 4h.01 m0 4h.01',
  fingerprint: 'M4 11a8 8 0 0 1 16 0v4 M7 16v-5a5 5 0 0 1 10 0v5c0 2-.5 3.5-1 4 M10 21c1-2 1-4 1-6v-4a1 1 0 0 1 2 0v5c0 2-.3 4-1 6 M7 19l-.4 1 M4 14v3',
} as const;

export type IconName = keyof typeof ICON_PATHS;

export function Icon({ name, on, size = 24, className }: { name: IconName; on?: unknown; size?: number; className?: string }) {
  const fastForward = name === 'fast-forward';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className ? `icon ${className}` : 'icon'} aria-hidden="true" data-on={String(on)}>
      <path d={ICON_PATHS[name]} fill={fastForward || (name === 'star' && on) ? 'currentColor' : 'none'} stroke={fastForward ? 'none' : 'currentColor'} strokeWidth={name === 'more' ? 3 : 1.7} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** 업종마다 그림 하나, 종목마다 바탕색을 조금씩 달리한다 (종목별 그림은 차차 따로 그려 넣는다) */
const SECTOR_ART: Record<string, { bg: [number, number, number]; map: Record<string, string>; rows: string[] }> = {
  semi: { bg: [200, 34, 31], map: { a: '#a8d1d2', b: '#364c62', p: '#769eb4' }, rows: ['............', '....p..p....', '..paaaaaap..', '...aabbba...', '.ppaababapp.', '...aabbba...', '...aabaab...', '.ppaabbbapp.', '...aaaaaa...', '....p..p....', '....p..p....', '............'] },
  defense: { bg: [222, 22, 32], map: { a: '#c7cfd6', b: '#748b9e' }, rows: ['............', '.....aa.....', '...aaaaaa...', '..aaabbbaa..', '..abbbbbba..', '..abbaaaba..', '..abbaaaba..', '...abbbba...', '...aabba....', '....aaa.....', '.....a......', '............'] },
  oil: { bg: [29, 26, 29], map: { a: '#edc786', b: '#9d583c' }, rows: ['............', '...aaaaa....', '..aaaaaaa...', '..abbbbaa...', '..abbbbaab..', '..aaaaaaabab', '..abaaababa.', '..abaaaabba.', '..abaaab....', '..aaaaaa....', '.aaaaaaaa...', '............'] },
  bio: { bg: [153, 23, 32], map: { a: '#c4d6b5', b: '#659580' }, rows: ['............', '...aaaaaa...', '...aaaaaa...', '....abba....', '....abba....', '...abbbba...', '...aaaaaa...', '...abaaba...', '...abbbba...', '...abbbba...', '....aaaa....', '............'] },
  platform: { bg: [209, 32, 36], map: { a: '#d3e3e4', b: '#89a7c6' }, rows: ['............', '..aaaaaaaa..', '.aa......aa.', '.a.b.bb.b.a.', '.a.b.bb.b.a.', '.a........a.', '.aaaaaaaaaa.', '.aaaaaaaba..', '...aaba.....', '...aaa......', '...a........', '............'] },
  ent: { bg: [322, 23, 35], map: { a: '#e6b9a4', b: '#99566a' }, rows: ['............', '.......aaa..', '...aaaaabb..', '.aaabbaa....', '..aaa.......', '..aaaaaaaa..', '..aabbbbaa..', '..aabbaaba..', '..aabbbbaa..', '..aaaaaaaa..', '............', '............'] },
  travel: { bg: [214, 33, 39], map: { a: '#dcdfdb', b: '#7d9cbb' }, rows: ['............', '....aa......', '....aa......', '....aaa.....', '....aaaa....', 'aaaaaaaaaaa.', '.aaaaaaabaaa', '....aaaa....', '....aaa.....', '....aaa.....', '...a..a.....', '............'] },
  battery: { bg: [126, 25, 33], map: { a: '#e6d383', b: '#819757' }, rows: ['............', '.....aa.....', '....aaaa....', '...aaaaaa...', '...abbbba...', '...abbaaa...', '...abaaab...', '...aaabba...', '...abbbba...', '...aaaaaa...', '...aaaaaa...', '............'] },
  finance: { bg: [42, 28, 31], map: { a: '#ead19e', b: '#9f7948' }, rows: ['............', '...aaaaaa...', '..aaaaaaaa..', '.aabaaaaaba.', '.aaabaaaaba.', '.aabbbbbbaa.', '.aaababbbaa.', '.aaababbbaa.', '.aabbbbbbaa.', '..aaaaaaaa..', '...aaaaaa...', '............'] },
  consumer: { bg: [11, 30, 38], map: { a: '#ecd3bc', b: '#b97561' }, rows: ['............', '....aaaa....', '...a....a...', '..a......a..', '.aaaaaaaaaa.', '.aaaaaaaaaa.', '..abbabbba..', '..abbabbba..', '..abbabbba..', '...aaaaaa...', '............', '............'] },
};
// 업종이 늘면 그림이 없는 업종은 첫 그림을 빌려 쓴다
const artOf = (s: StockDef) => SECTOR_ART[s.sector] ?? SECTOR_ART[SECTORS[0].id]!;

/** 업종 안에서의 순서 (바탕색을 조금씩 달리하는 데 쓴다) */
const RANK = new Map<string, number>();
{
  const seen = new Map<string, number>();
  for (const s of STOCKS) {
    const k = seen.get(s.sector) ?? 0;
    RANK.set(s.id, k);
    seen.set(s.sector, k + 1);
  }
}

/** 종목마다 조금씩 다른 바탕색 (hsl) */
function logoHsl(stock: StockDef): [number, number, number] {
  const A = artOf(stock);
  const k = RANK.get(stock.id) ?? 0;
  return [A.bg[0] + ((k % 5) - 2) * 7, A.bg[1], A.bg[2] + ((k % 3) - 1) * 5];
}

/** hsl → '#rrggbb' */
function hex([h0, s, l]: [number, number, number]): string {
  const h = ((h0 % 360) + 360) % 360;
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const v = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(Math.max(0, Math.min(1, v)) * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/** 장면 속 폰 화면에 그릴 종목 그림 (docs/pixel/kit.js의 stockLogo가 읽는 o.logo): 바탕색과 12×12칸 그림 */
export function logoArt(stock: StockDef): { bg: string; rows: string[]; map: Record<string, string> } {
  const A = artOf(stock);
  return { bg: hex(logoHsl(stock)), rows: A.rows, map: A.map };
}

/** 종목 그림 (20×20칸, 모서리를 한 칸씩 깎은 바탕 위에 12×12칸 그림) */
export function Logo({ stock, size = 40 }: { stock: StockDef; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const A = artOf(stock);
    const [h, s, l] = logoHsl(stock);
    const g = ref.current!.getContext('2d')!;
    g.clearRect(0, 0, 20, 20);
    g.fillStyle = `hsl(${h},${s}%,${l}%)`;
    g.fillRect(2, 0, 16, 20);
    g.fillRect(0, 2, 20, 16);
    g.fillRect(1, 1, 18, 18);
    A.rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        const col = A.map[ch];
        if (col) {
          g.fillStyle = col;
          g.fillRect(4 + x, 4 + y, 1, 1);
        }
      }),
    );
  }, [stock]);
  return <canvas ref={ref} width={20} height={20} className="logo" style={{ width: size, height: size }} aria-hidden="true" />;
}

/** 업종 그림 (업종 사건의 창: 그 업종 그림에 업종의 기본 바탕색) */
export function SectorLogo({ sector, size = 40 }: { sector: string; size?: number }) {
  const stock = STOCKS.find((s) => s.sector === sector && RANK.get(s.id) === 0) ?? STOCKS[0]!;
  return <Logo stock={stock} size={size} />;
}

/** 주문 완료 표시 (18×18칸 체크) */
export const CHECK = ['..................', '...............cc.', '..............ccc.', '.............ccc..', '............ccc...', '...........ccc....', '..........ccc.....', '.cc......ccc......', '.ccc....ccc.......', '..ccc..ccc........', '...cccccc.........', '....cccc..........', '.....cc...........'];
