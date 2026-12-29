// 도트 그림 도구와 장면(docs/pixel/*.js)을 게임에서 그대로 쓴다.
// 그 파일들은 시안과 render.cjs가 함께 쓰는 보통 스크립트(전역 PX, PXScenes)라서, 글로 읽어 와 차례로 실행한다.
// 디자이너가 scene-*.js를 더하면 따로 고치지 않아도 들어온다.

import { drawPixelDesign, hasPixelForeground } from './sceneRedesign.ts';

export interface PxSurface {
  render(opt: unknown): Uint8ClampedArray;
}
export interface PxScene {
  w: number;
  h: number;
  draw(S: PxSurface, t: number, o?: unknown): unknown;
}
interface PxGlobal {
  PX: { Surface: new (w: number, h: number, layer?: boolean) => PxSurface };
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

export { hasOwnVariantArt, hasVariantArt, pixelDesignAsset, preparePixelDesign, SHOWN_SCENES } from './sceneRedesign.ts';

type Foreground = { context: CanvasRenderingContext2D; surface: PxSurface; frame: ImageData };
const foregrounds = new WeakMap<CanvasRenderingContext2D, Foreground>();

function foregroundFor(g: CanvasRenderingContext2D) {
  const previous = foregrounds.get(g);
  if (previous) return previous;
  const { width, height } = g.canvas;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  const layer = { context, surface: new G.PX.Surface(width, height, true), frame: context.createImageData(width, height) };
  foregrounds.set(g, layer);
  return layer;
}

/**
 * 플레이 화면·오프닝·결산 사진 모두 같은 장면과 라이브 값을 그린다.
 * 그림을 아직 받는 중이면 'loading'을 돌려주고 캔버스에는 이전 그림이 남는다
 */
export function paintPixelScene(g: CanvasRenderingContext2D, name: string, t: number, opt?: unknown): 'drawn' | 'loading' | 'unavailable' {
  const design = drawPixelDesign(g, name, t);
  if (design === 'unavailable') {
    // 이전 원화에 들어 있던 손과 휴대폰이 드러나지 않게 배경색으로 대체한다.
    g.fillStyle = '#191f31';
    g.fillRect(0, 0, g.canvas.width, g.canvas.height);
    return design;
  }
  if (design !== 'drawn' || !hasPixelForeground(name, opt)) return design;
  const scene = PXScenes[name];
  if (!scene) return design;
  const { context, surface, frame } = foregroundFor(g);
  try {
    frame.data.set(surface.render(scene.draw(surface, t, opt)));
  } catch (e) {
    console.error(e);
    return design;
  }
  context.putImageData(frame, 0, 0);
  g.drawImage(context.canvas, 0, 0);
  return design;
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
