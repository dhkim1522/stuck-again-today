import type { WcScene } from './watercolor.ts';

const files = import.meta.glob<string>('../../docs/watercolor/*.js', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const sceneFiles = Object.keys(files).filter((path) => path.includes('/scene-event-')).sort();
for (const path of ['../../docs/watercolor/wc.js', ...sceneFiles]) {
  const script = document.createElement('script');
  script.text = files[path] + `\n//# sourceURL=watercolor/${path.split('/').pop()}`;
  document.head.appendChild(script);
  script.remove();
}

const scenes = (globalThis as { WCScenes?: Record<string, WcScene> }).WCScenes ?? {};
const FONTS = ['700 20px Gaegu', '700 15px "Noto Sans KR"', '500 15px "Noto Sans KR"'];
const byFile = new Map<string, Promise<void>>();
let styles: Promise<void> | undefined;

/** 기존 수채화 컷을 코드로 그릴 때만 컷에 쓰는 글꼴을 받는다. */
function fontStyles(): Promise<void> {
  return (styles ??= new Promise<void>((ready) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Gaegu:wght@400;700&family=Noto+Sans+KR:wght@400;500;700&display=swap';
    link.onload = link.onerror = () => ready();
    document.head.append(link);
  }));
}

async function loadFonts(text: string | undefined): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      fontStyles().then(() => Promise.all(FONTS.map((font) => document.fonts.load(font, text)))),
      new Promise((resolve) => { timer = setTimeout(resolve, 4000); }),
    ]);
  } catch {
    // 글꼴이 오지 않아도 기본 글꼴로 그린다.
  } finally {
    clearTimeout(timer);
  }
}

/** 한글은 글자 묶음마다 따로 내려받으므로 이 컷에 필요한 글자를 넘긴다. */
function sceneText(path: string): string {
  const chars = new Set<string>();
  for (const match of files[path]!.matchAll(/(['"`])((?:(?!\1)[^\\\n]|\\.)*)\1/g)) {
    for (const char of match[2]!) chars.add(char);
  }
  return [...chars].join('');
}

export async function legacyScene(scene: string): Promise<WcScene | undefined> {
  const drawing = scenes[scene];
  if (!drawing || !document.fonts) return drawing;
  const path = sceneFiles.find((file) => new RegExp(`WCScenes\\.${scene}\\s*=|['"]${scene}['"]`).test(files[file]!));
  const key = path ?? '';
  let ready = byFile.get(key);
  if (!ready) {
    ready = loadFonts(path ? sceneText(path) : undefined);
    byFile.set(key, ready);
  }
  await ready;
  return drawing;
}
