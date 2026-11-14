// 도트 그림 도구와 장면(docs/pixel/*.js)을 게임에서 그대로 쓴다.
// 그 파일들은 시안과 render.cjs가 함께 쓰는 보통 스크립트(전역 PX, PXScenes)라서, 글로 읽어 와 차례로 실행한다.
// 디자이너가 scene-*.js를 더하면 따로 고치지 않아도 들어온다.

export interface PxSurface {
  render(opt: unknown): Uint8ClampedArray;
}
export interface PxScene {
  w: number;
  h: number;
  draw(S: PxSurface, t: number, o?: unknown): unknown;
}
interface PxGlobal {
  PX: { Surface: new (w: number, h: number) => PxSurface };
  PXScenes: Record<string, PxScene>;
}

const files = import.meta.glob('../../docs/pixel/*.js', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const file = (name: string) => files[`../../docs/pixel/${name}`]!;
const order = ['engine.js', 'glyphs.js', 'kit.js', 'life-icons.js', ...Object.keys(files).map((k) => k.split('/').pop()!).filter((n) => n.startsWith('scene-')).sort()];
for (const name of order) {
  const s = document.createElement('script');
  s.text = file(name) + `\n//# sourceURL=pixel/${name}`;
  document.head.appendChild(s); // 붙이는 순간 전역에서 실행된다
  s.remove();
}

const G = globalThis as unknown as PxGlobal;
export const PXScenes = G.PXScenes;

export function newSurface(w: number, h: number): PxSurface {
  return new G.PX.Surface(w, h);
}

/** 장면 속 작은 글자(glyphs.js)로 쓸 수 있는 글인가. 없는 글자는 docs/pixel/glyphs.cjs의 TEXT에 더해야 찍힌다 */
export function canWrite(text: string, font: 'b' | 's' = 's'): boolean {
  const table = (globalThis as unknown as { PXGlyphs: Record<string, Record<string, unknown>> }).PXGlyphs[font]!;
  return [...text].every((ch) => ch === ' ' || ch in table);
}

/** 장면 속 작은 글자로 쓴 글의 너비 (칸) */
export function textWidth(text: string, font: 'b' | 's' = 's'): number {
  return (globalThis as unknown as { PX: { kit: { textW(s: string, f: string): number } } }).PX.kit.textW(text, font);
}

/** 생활 카드의 작은 그림 (32×32칸, docs/pixel/life-icons.js) */
export function drawLifeIcon(g: CanvasRenderingContext2D, name: string): void {
  (globalThis as unknown as { drawLifeIcon(g: CanvasRenderingContext2D, n: string): void }).drawLifeIcon(g, name);
}

/** 주인공 옆모습 (docs/pixel/kit.js의 HERO, 결산의 얼굴에 쓴다) */
export function heroSprite(): { rows: string[]; map: Record<string, string> } {
  const k = (globalThis as unknown as { PX: { kit: { HERO: string[]; HEROMAP: Record<string, string> } } }).PX.kit;
  return { rows: k.HERO, map: k.HEROMAP };
}
