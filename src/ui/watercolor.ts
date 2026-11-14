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

/** 그림 속 글꼴이 올 때까지 (오래 걸리면 2.5초에서 그냥 칠한다) */
export const fontsReady: Promise<unknown> = Promise.race([
  browser && document.fonts ? Promise.all([document.fonts.load('700 20px Gaegu'), document.fonts.load('700 15px "Noto Sans KR"')]) : Promise.resolve(),
  new Promise((r) => setTimeout(r, 2500)),
]).catch(() => undefined);
