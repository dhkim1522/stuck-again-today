// 폰 화면의 작은 도트 그림: 탭·뒤로·별·찾기 같은 조작 그림과 종목 그림.
// 단추를 작게 봐도 읽히도록 단색 윤곽을 쓰고, 업종 그림은 채도를 낮췄다.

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
  news: [
    '........................',
    '....cccccccccccccccc....',
    '...cc..............cc...',
    '...cc..cccccccccc..cc...',
    '...cc..cccccccccc..cc...',
    '...cc..............cc...',
    '...cc..cccc..cccc..cc...',
    '...cc..cccc..cccc..cc...',
    '...cc..cccc..cccc..cc...',
    '...cc..cccc........cc...',
    '...cc..............cc...',
    '...cc..cccccccccc..cc...',
    '...cc..cccccccccc..cc...',
    '...cc..............cc...',
    '...cc..cccccccccc..cc...',
    '...cc..cccccccccc..cc...',
    '...cc..............cc...',
    '...cc..cccccccccc..cc...',
    '...cc..............cc...',
    '...cccccccccccccccccc...',
    '........................',
    '........................',
    '........................',
    '........................',
  ],
  find: [
    '........................',
    '........................',
    '........ccccccc.........',
    '......ccc.....ccc.......',
    '.....cc.........cc......',
    '....cc...........cc.....',
    '...cc.............cc....',
    '...cc.............cc....',
    '...cc.............cc....',
    '...cc.............cc....',
    '...cc.............cc....',
    '....cc...........cc.....',
    '.....cc.........cc......',
    '......ccc.....ccc.......',
    '........ccccccc.cc......',
    '................ccc.....',
    '.................ccc....',
    '..................ccc...',
    '...................ccc..',
    '....................cc..',
    '........................',
    '........................',
    '........................',
    '........................',
  ],
  star: ['............', '.....cc.....', '.....cc.....', '....cccc....', '.cccccccccc.', '..cccccccc..', '...cccccc...', '...cccccc...', '..ccc..ccc..', '..cc....cc..', '............', '............'],
  bag: [
    '........................',
    '.......cccccccccc.......',
    '.....ccc........ccc.....',
    '.....cc..........cc.....',
    '.....cc..........cc.....',
    '...cccccccccccccccccc...',
    '..cc................cc..',
    '..cc................cc..',
    '..cc..cc........cc..cc..',
    '..cc..cc........cc..cc..',
    '..cc..cc........cc..cc..',
    '..cc...cccccccccc...cc..',
    '..cc................cc..',
    '..cc................cc..',
    '..cc................cc..',
    '..cc................cc..',
    '..cc................cc..',
    '..cc................cc..',
    '..cc................cc..',
    '...cccccccccccccccccc...',
    '........................',
    '........................',
    '........................',
    '........................',
  ],
  back: ['............', '............', '......cc....', '.....cc.....', '....cc......', '...cc.......', '...cc.......', '....cc......', '.....cc.....', '......cc....', '............', '............'],
  arrow: ['............', '............', '.....cc.....', '....cc......', '...cc.......', '..cccccccc..', '..cccccccc..', '...cc.......', '....cc......', '.....cc.....', '............', '............'],
  x: ['............', '............', '..cc....cc..', '..ccc..ccc..', '...cccccc...', '....cccc....', '....cccc....', '...cccccc...', '..ccc..ccc..', '..cc....cc..', '............', '............'],
  share: ['............', '.....cc.....', '....cccc....', '...cccccc...', '.....cc.....', '.....cc.....', '..c......c..', '..c......c..', '..c......c..', '..cccccccc..', '............', '............'],
  l: ['............', '............', '.......cc...', '......ccc...', '.....cccc...', '....ccccc...', '....ccccc...', '.....cccc...', '......ccc...', '.......cc...', '............', '............'],
  r: ['............', '............', '...cc.......', '...ccc......', '...cccc.....', '...ccccc....', '...ccccc....', '...cccc.....', '...ccc......', '...cc.......', '............', '............'],
  plus: ['............', '............', '.....cc.....', '.....cc.....', '.....cc.....', '..cccccccc..', '..cccccccc..', '.....cc.....', '.....cc.....', '.....cc.....', '............', '............'],
  gear: [
    '........................',
    '.........cccccc.........',
    '.........cccccc.........',
    '.....cc..cccccc..cc.....',
    '....cccccccccccccccc....',
    '...cccccccccccccccccc...',
    '...cccccc......cccccc...',
    '....cccc........cccc....',
    '...cccc..........cccc...',
    '.ccccc............ccccc.',
    '.ccccc....cccc....ccccc.',
    '.ccccc...cccccc...ccccc.',
    '.ccccc...cccccc...ccccc.',
    '.ccccc....cccc....ccccc.',
    '.ccccc............ccccc.',
    '...cccc..........cccc...',
    '....cccc........cccc....',
    '...cccccc......cccccc...',
    '...cccccccccccccccccc...',
    '....cccccccccccccccc....',
    '.....cc..cccccc..cc.....',
    '.........cccccc.........',
    '.........cccccc.........',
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
export type IconName = keyof typeof ICON;

/** 원화의 도트 수를 보존한다. 눌림 등으로 글자 색이 바뀌면 같은 색으로 다시 그린다. */
export function Icon({ name, on, size = 24, className }: { name: IconName; on?: unknown; size?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const rows = ICON[name];
  useLayoutEffect(() => {
    const canvas = ref.current!;
    paintRows(canvas, rows, { c: getComputedStyle(canvas).color });
  });
  return <canvas ref={ref} width={rows.length} height={rows.length} className={`icon ${className ?? ''}`} style={{ width: size, height: size }} aria-hidden="true" data-on={String(on)} />;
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
