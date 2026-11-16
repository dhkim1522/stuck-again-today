// 폰 화면의 작은 도트 그림: 탭·뒤로·별·찾기 같은 12×12칸 그림과 종목 그림.
// 그림은 시안(docs/pixel/list.src.html, stock.src.html, mock.src.html)에서 옮겼다.

import { useLayoutEffect, useRef } from 'react';
import { SECTORS } from '../data/sectors.ts';
import { STOCKS, type StockDef } from '../data/stocks.ts';

/** 12×12칸, 한 가지 색(글자 색을 따라간다) */
export const ICON = {
  chart: ['............', '............', '........ccc.', '........ccc.', '....ccc.ccc.', '....ccc.ccc.', 'ccc.ccc.ccc.', 'ccc.ccc.ccc.', 'ccc.ccc.ccc.', 'ccc.ccc.ccc.', '............', '............'],
  news: ['............', '.cccccccccc.', '.c........c.', '.c.cccc.c.c.', '.c......c.c.', '.c.cccc.c.c.', '.c........c.', '.c.cccccc.c.', '.c........c.', '.c.cccccc.c.', '.cccccccccc.', '............'],
  find: ['............', '...ccccc....', '..cc...cc...', '.cc.....cc..', '.cc.....cc..', '.cc.....cc..', '..cc...cc...', '...cccccc...', '.......ccc..', '........ccc.', '.........cc.', '............'],
  star: ['.....cc.....', '.....cc.....', '....cccc....', 'cccccccccccc', '.cccccccccc.', '..cccccccc..', '...cccccc...', '...cccccc...', '..cccccccc..', '..ccc..ccc..', '.ccc....ccc.', '.c........c.'],
  bag: ['............', '....cccc....', '...c....c...', '...c....c...', '.cccccccccc.', '.cccccccccc.', '.cccccccccc.', '.cccc..cccc.', '.cccccccccc.', '.cccccccccc.', '.cccccccccc.', '............'],
  back: ['............', '......cc....', '.....cc.....', '....cc......', '...cc.......', '..cc........', '..cc........', '...cc.......', '....cc......', '.....cc.....', '......cc....', '............'],
  /** 화살표 뒤로 (사건 도감, 시안 codex.src.html) */
  arrow: ['............', '.....cc.....', '....cc......', '...cc.......', '..cc........', '.cccccccccc.', '.cccccccccc.', '..cc........', '...cc.......', '....cc......', '.....cc.....', '............'],
  /** 닫기 (수첩, 시안 notebook.src.html) */
  x: ['............', '............', '..cc....cc..', '..ccc..ccc..', '...cccccc...', '....cccc....', '....cccc....', '...cccccc...', '..ccc..ccc..', '..cc....cc..', '............', '............'],
  /** 톱니 (설정 머리줄, 시안 settings.src.html) */
  /** 보내기 (결산 카드, 시안 share.src.html) */
  share: ['.....c......', '....ccc.....', '...c.c.c....', '.....c......', '.....c......', '.....c......', '.cc..c..cc..', '.c...c...c..', '.c.......c..', '.c.......c..', '.ccccccccc..', '............'],
  /** 전날·다음 날, 더하기 (수첩 친구 칸, 시안 notebook.src.html) */
  l: ['............', '.......c....', '......cc....', '.....ccc....', '....cccc....', '...ccccc....', '...ccccc....', '....cccc....', '.....ccc....', '......cc....', '.......c....', '............'],
  r: ['............', '....c.......', '....cc......', '....ccc.....', '....cccc....', '....ccccc...', '....ccccc...', '....cccc....', '....ccc.....', '....cc......', '....c.......', '............'],
  plus: ['............', '.....cc.....', '.....cc.....', '.....cc.....', '.....cc.....', '.cccccccccc.', '.cccccccccc.', '.....cc.....', '.....cc.....', '.....cc.....', '.....cc.....', '............'],
  gear: ['....cccc....', '.cc.cccc.cc.', '.cccccccccc.', '..cccccccc..', 'ccccc..ccccc', 'cccc....cccc', 'cccc....cccc', 'ccccc..ccccc', '..cccccccc..', '.cccccccccc.', '.cc.cccc.cc.', '....cccc....'],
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

/** 12×12칸 그림. 색은 글자 색(color)을 따른다. on이 바뀌면(눌림 등) 다시 그린다 */
export function Icon({ name, on, size = 24, className }: { name: IconName; on?: unknown; size?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!;
    const g = c.getContext('2d')!;
    g.clearRect(0, 0, 12, 12);
    g.fillStyle = getComputedStyle(c).color;
    ICON[name].forEach((row, y) => [...row].forEach((ch, x) => ch === 'c' && g.fillRect(x, y, 1, 1)));
  });
  return <canvas ref={ref} width={12} height={12} className={`icon ${className ?? ''}`} style={{ width: size, height: size }} aria-hidden="true" data-on={String(on)} />;
}

/** 업종마다 그림 하나, 종목마다 바탕색을 조금씩 달리한다 (종목별 그림은 차차 따로 그려 넣는다) */
const SECTOR_ART: Record<string, { bg: [number, number, number]; map: Record<string, string>; rows: string[] }> = {
  semi: { bg: [200, 54, 27], map: { a: '#96d6d8', b: '#1f4e6a', p: '#58a8bd' }, rows: ['...p.p.p.p..', '..aaaaaaaa..', '.paaaaaaaap.', '..aabbbbaa..', '.paabbbbaap.', '..aabbbbaa..', '.paabbbbaap.', '..aaaaaaaa..', '.paaaaaaaap.', '..aaaaaaaa..', '...p.p.p.p..', '............'] },
  defense: { bg: [248, 35, 30], map: { a: '#c3c0ea', b: '#6258a0' }, rows: ['............', '.aaaaabaaaa.', '.aaaaabaaaa.', '.aaaaabaaaa.', '.bbbbbbbbbb.', '.aaaaabaaaa.', '..aaaabaaa..', '..aaaabaaa..', '...aaabaa...', '....aabaa...', '.....ab.....', '............'] },
  oil: { bg: [26, 45, 24], map: { a: '#f0b060', b: '#fff0c8' }, rows: ['............', '.....aa.....', '.....aa.....', '....aaaa....', '....aaaa....', '...aaaaaa...', '..aaaaaaaa..', '..abaaaaaa..', '..abaaaaaa..', '..aabaaaaa..', '...aaaaaa...', '....aaaa....'] },
  bio: { bg: [161, 40, 30], map: { a: '#b0d07e' }, rows: ['............', '....aaaa....', '....aaaa....', '....aaaa....', '.aaaaaaaaaa.', '.aaaaaaaaaa.', '.aaaaaaaaaa.', '.aaaaaaaaaa.', '....aaaa....', '....aaaa....', '....aaaa....', '............'] },
  platform: { bg: [216, 56, 42], map: { a: '#ece5d6', b: '#2f5fa8' }, rows: ['............', '.aaaaaaaaaa.', '.aaaaaaaaaa.', '.aabaabaaba.', '.aabaabaaba.', '.aaaaaaaaaa.', '.aaaaaaaaaa.', '.aaaaaaaaaa.', '...aaa......', '...aa.......', '...a........', '............'] },
  ent: { bg: [309, 35, 38], map: { a: '#fcd58e' }, rows: ['.....aa.....', '.....aa.....', '....aaaa....', 'aaaaaaaaaaaa', '.aaaaaaaaaa.', '..aaaaaaaa..', '...aaaaaa...', '...aaaaaa...', '..aaaaaaaa..', '..aaa..aaa..', '.aaa....aaa.', '.a........a.'] },
  travel: { bg: [219, 72, 56], map: { a: '#ece5d6', b: '#c3c0ea' }, rows: ['............', '.........aa.', '.......aaaa.', '.....aaaaaa.', '...aaaaaaa..', '.aaaabbaaa..', '...aabbaaa..', '.....bbaaa..', '.....baa....', '.....ba.....', '.....b......', '............'] },
  battery: { bg: [135, 43, 29], map: { a: '#fce070' }, rows: ['............', '......aaa...', '.....aaa....', '....aaa.....', '...aaa......', '..aaaaaaa...', '...aaaaaaa..', '......aaa...', '.....aaa....', '....aaa.....', '...aaa......', '............'] },
  finance: { bg: [45, 43, 29], map: { a: '#fcd58e', b: '#6a5a2a' }, rows: ['............', '...aaaaaa...', '..aaaaaaaa..', '.aaabbbbaaa.', '.aaabaaaaaa.', '.aaabbbaaaa.', '.aaaaaabaaa.', '.aaaaaabaaa.', '.aaabbbaaaa.', '..aaaaaaaa..', '...aaaaaa...', '............'] },
  consumer: { bg: [0, 47, 43], map: { a: '#ece5d6', b: '#f0a0a0' }, rows: ['............', '...b..b..b..', '..b..b..b...', '...b..b..b..', '............', 'aaaaaaaaaaaa', '.aaaaaaaaaa.', '.aaaaaaaaaa.', '..aaaaaaaa..', '...aaaaaa...', '...aaaaaa...', '............'] },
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
