// 사건 창·도감·결산 카드는 src/assets/events/의 scene 키로 같은 그림을 불러온다.
// 기존 수채화 코드는 이미지가 없거나 불러오지 못했을 때만 싣는다.

export interface WcScene {
  w: number;
  h: number;
  setup(canvases: Record<string, HTMLCanvasElement>, dpr: number): (t: number) => void;
}

const bitmaps = import.meta.glob<string>('../assets/events/*.{webp,png,jpg}', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
});
export function eventImageUrl(scene: string): string | undefined {
  const base = `../assets/events/${scene}`;
  return bitmaps[`${base}.webp`] ?? bitmaps[`${base}.png`] ?? bitmaps[`${base}.jpg`];
}

const WAIT_MS = 4000;

/** 카드 저장 때 이미지가 준비되지 않으면 기존 그림으로 계속 그린다. */
export async function loadEventImage(scene: string): Promise<HTMLImageElement | undefined> {
  const url = eventImageUrl(scene);
  if (!url) return undefined;
  const img = new Image();
  img.src = url;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([img.decode(), new Promise((resolve) => { timer = setTimeout(resolve, WAIT_MS); })]);
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
  return img.complete && img.naturalWidth > 0 ? img : undefined;
}

export async function loadLegacyScene(scene: string): Promise<WcScene | undefined> {
  if (typeof document === 'undefined') return undefined;
  try {
    const fallback = await import('./watercolorLegacy.ts');
    return await fallback.legacyScene(scene);
  } catch {
    return undefined;
  }
}
