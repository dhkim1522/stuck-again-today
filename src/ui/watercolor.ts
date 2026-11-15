// 수채화 이벤트 그림(docs/watercolor/wc.js, scene-event-*.js)을 게임에서 그대로 쓴다. pixel.ts와 같은 방식.
// 그림 속 글자는 Gaegu·Noto Sans KR 글꼴로 쓰므로(index.html에서 불러옴), 글꼴이 온 뒤에 칠한다.
// 브라우저가 아닌 곳(시험)에서 불러와도 깨지지 않게, 화면이 없으면 그림을 싣지 않는다.

interface WcScene {
  w: number;
  h: number;
  setup(canvases: Record<string, HTMLCanvasElement>, dpr: number): (t: number) => void;
}

const files = import.meta.glob('../../docs/watercolor/*.js', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const names = Object.keys(files).map((k) => k.split('/').pop()!);
const browser = typeof document !== 'undefined';
for (const name of browser ? ['wc.js', ...names.filter((n) => n.startsWith('scene-event-')).sort()] : []) {
  const s = document.createElement('script');
  s.text = files[`../../docs/watercolor/${name}`] + `\n//# sourceURL=watercolor/${name}`;
  document.head.appendChild(s);
  s.remove();
}

export const WCScenes = (globalThis as unknown as { WCScenes?: Record<string, WcScene> }).WCScenes ?? {};

/**
 * 그림 속 글꼴. 한글 글꼴은 글자 묶음마다 따로 받아서, 글꼴 이름만으로 기다리면 그 그림의 글자가 든 묶음이
 * 오기 전에 칠해져 손글씨 크기가 섞인다. 그래서 그 그림 파일의 글(따옴표 안 글자)을 넘겨 그 묶음까지 기다린다.
 */
const FONTS = ['700 20px Gaegu', '700 15px "Noto Sans KR"', '500 15px "Noto Sans KR"'];
const WAIT_MS = 4000;

const wait = (p: Promise<unknown>): Promise<unknown> => Promise.race([p, new Promise((r) => setTimeout(r, WAIT_MS))]).catch(() => undefined);

/** 그 파일의 따옴표 안 글자 */
function textOf(file: string): string {
  const set = new Set<string>();
  for (const m of files[`../../docs/watercolor/${file}`]!.matchAll(/(['"`])((?:(?!\1)[^\\\n]|\\.)*)\1/g)) for (const ch of m[2]!) set.add(ch);
  return [...set].join('');
}

/** 글꼴 기본 (글자 묶음 없이). 그림마다는 fontsFor */
export const fontsReady: Promise<unknown> = wait(browser && document.fonts ? Promise.all(FONTS.map((f) => document.fonts.load(f))) : Promise.resolve());

const byFile = new Map<string, Promise<unknown>>();
/** 그 그림(WCScenes 이름)의 글자까지 글꼴이 올 때까지 (오래 걸리면 4초에서 그냥 칠한다) */
export function fontsFor(scene: string): Promise<unknown> {
  if (!browser || !document.fonts) return Promise.resolve();
  const file = names.find((n) => n.startsWith('scene-event-') && new RegExp(`WCScenes\\.${scene}\\s*=|['"]${scene}['"]`).test(files[`../../docs/watercolor/${n}`]!));
  if (!file) return fontsReady;
  let p = byFile.get(file);
  if (!p) {
    const text = textOf(file);
    p = wait(Promise.all(FONTS.map((f) => document.fonts.load(f, text))));
    byFile.set(file, p);
  }
  return p;
}
