// 게임의 호명 규칙은 그대로 두고, 배경과 움직이는 에셋만 바꿔 끼운다.
const sources = import.meta.glob('../assets/redesign/scenes/*.{png,webp}', {
  query: '?url',
  import: 'default',
  eager: true,
}) as Record<string, string>;
const figures = import.meta.glob('../assets/redesign/hero-*.png', {
  query: '?url',
  import: 'default',
  eager: true,
}) as Record<string, string>;
const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.'));
const sceneImages = new Map(Object.entries(sources).map(([path, url]) => [nameOf(path), url]));
const heroImages = new Map(Object.entries(figures).map(([path, url]) => [nameOf(path), url]));

const SCENE_FAMILIES: [RegExp, string][] = [
  [/^specialLimitUp.*Car$/, 'specialLimitUpCar'],
  [/^specialPayday.*Car$/, 'specialPaydayCar'],
  [/^specialLimitUp/, 'specialLimitUp'],
  [/^specialPayday/, 'specialPayday'],
  [/^specialBigLoss/, 'specialBigLoss'],
  [/^specialJackpot/, 'specialJackpot'],
  [/^specialMarginCall/, 'specialMarginCall'],
  [/^(morningSubway|subwayGrip).*Car$/, 'morningSubwayCar'],
  [/^night.*Car$/, 'nightClearCar'],
  [/^officeStall/, 'officeStall'],
  [/^deskSneak/, 'deskSneak'],
  [/^storeCounter/, 'storeCounter'],
  [/^subwayGrip/, 'subwayGrip'],
  [/^morningSubway/, 'morningSubway'],
  [/^dayAlley/, 'dayAlley'],
  [/^(day|morning|dusk)Office/, 'dayOffice'],
  [/^wakeMorning.*Two$/, 'wakeMorningTwo'],
  [/^wakeMorning/, 'wakeMorning'],
  [/^homeNight.*Two$/, 'homeNightTwo'],
  [/^homeNight/, 'homeNight'],
  [/^nightRain/, 'nightRain'],
  [/^night/, 'nightClear'],
];

/** 실제로 프로젝트에 추가한 에셋 키. 보유 중인 차나 투룸을 일반 장면으로 바꾸지 않는다. */
export function pixelDesignAsset(scene: string): string | undefined {
  if (sceneImages.has(scene)) return scene;
  if (/^nightRain.*Car$/.test(scene) && sceneImages.has('nightRainCar')) return 'nightRainCar';
  const family = SCENE_FAMILIES.find(([rule]) => rule.test(scene))?.[1];
  if (family && sceneImages.has(family)) return family;
  // 상한가·월급날 차 안 장면은 같은 탑승 배경 위에 서로 다른 폰 연출을 그린다.
  if ((family === 'specialLimitUpCar' || family === 'specialPaydayCar') && sceneImages.has('nightClearCar')) return 'nightClearCar';
  return undefined;
}

type Picture = { image?: HTMLImageElement; failed: boolean; ready: Promise<void> };
const pictures = new Map<string, Picture>();
const KEEP_IMAGES = 12;

function loadPicture(url: string): Picture {
  const old = pictures.get(url);
  if (old) {
    pictures.delete(url);
    pictures.set(url, old);
    return old;
  }
  const image = new Image();
  image.decoding = 'async';
  let picture: Picture;
  const ready = new Promise<void>((done) => {
    image.onload = () => {
      picture.image = image;
      done();
    };
    image.onerror = () => {
      picture.failed = true;
      done();
    };
  });
  picture = { ready, failed: false };
  pictures.set(url, picture);
  if (pictures.size > KEEP_IMAGES) pictures.delete(pictures.keys().next().value!);
  image.src = url;
  return picture;
}

/** 주인공 분리 이미지가 있는 장면만 가벼운 정수 픽셀 움직임으로 그린다. */
type Hero = { file: string; x: number; bottom: number; height: number };
const HERO_SCENES: [RegExp, Hero][] = [
  [/^nightRain(?!.*Car$)/, { file: 'hero-commute', x: 137, bottom: 334, height: 111 }],
  [/^night(?!.*Car$)/, { file: 'hero-commute-clear', x: 137, bottom: 334, height: 103 }],
  [/^dayAlley/, { file: 'hero-commute-clear', x: 148, bottom: 338, height: 103 }],
  [/^(day|morning|dusk)Office/, { file: 'hero-office', x: 142, bottom: 351, height: 102 }],
  [/^homeNight/, { file: 'hero-home', x: 105, bottom: 310, height: 80 }],
  [/^morningSubway(?!.*Car$)/, { file: 'hero-subway', x: 126, bottom: 347, height: 111 }],
];

function heroFor(scene: string): (Hero & { url: string }) | undefined {
  const hero = HERO_SCENES.find(([rule]) => rule.test(scene))?.[1];
  const url = hero && heroImages.get(hero.file);
  return hero && url ? { ...hero, url } : undefined;
}

export async function preparePixelDesign(scene: string): Promise<void> {
  const asset = pixelDesignAsset(scene);
  if (!asset) return;
  const hero = heroFor(scene);
  await Promise.all([loadPicture(sceneImages.get(asset)!).ready, hero && loadPicture(hero.url).ready]);
}

// 폰의 기존 탭 위치와 손 움직임은 투명 전경 레이어로 유지한다.
export function hasPixelForeground(scene: string): boolean {
  return /^(special|officeStall|deskSneak|subwayGrip|storeCounter|wakeMorning)|Car$/.test(scene);
}

function drawPicture(g: CanvasRenderingContext2D, image: HTMLImageElement): void {
  const { width, height } = g.canvas;
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const w = width / scale;
  const h = height / scale;
  g.drawImage(image, (image.naturalWidth - w) / 2, (image.naturalHeight - h) / 2, w, h, 0, 0, width, height);
}

function shadeScene(g: CanvasRenderingContext2D, scene: string): void {
  const tint = /^morningOffice/.test(scene) ? '#edb06e26'
    : /^duskOffice/.test(scene) ? '#9a4f682e'
      : /Autumn/.test(scene) ? '#a85f2222'
        : /Winter|Snow|RainSummer/.test(scene) ? '#4691bb27'
          : /Spring/.test(scene) ? '#b9618f18'
            : undefined;
  if (tint) {
    g.fillStyle = tint;
    g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  }
}

function drawWeather(g: CanvasRenderingContext2D, scene: string, t: number): void {
  const snow = /Snow/.test(scene);
  const rain = /Rain/.test(scene);
  const petals = /Spring/.test(scene) && !rain;
  const leaves = /Autumn/.test(scene);
  if (/Xmas/.test(scene) && !scene.endsWith('Car')) {
    const colors = ['#f7bf6a', '#dc8d7d', '#91c0a6'];
    for (let i = 0; i < 18; i++) {
      g.globalAlpha = 0.55 + 0.45 * Math.sin(t * 1.9 + i * 2.1) ** 2;
      g.fillStyle = colors[i % colors.length]!;
      g.fillRect(3 + i * 5, 211 + Math.round(Math.sin(i / 3) * 2), 2, 2);
    }
    g.globalAlpha = 1;
  }
  if (!snow && !rain && !petals && !leaves) return;
  const { width: w, height: h } = g.canvas;
  const indoor = /^(day|morning|dusk)Office|^homeNight|^wakeMorning|^morningSubway|^subwayGrip/.test(scene) || scene.endsWith('Car');
  // 실내 장면의 비·눈은 창 근처에만 남긴다.
  const bottom = indoor ? Math.round(h * 0.39) : h;
  g.fillStyle = snow ? '#e2ecff9e' : rain ? '#b9d6f859' : petals ? '#fec3db9e' : '#e2b479a8';
  const count = rain ? 112 : snow ? 64 : 26;
  for (let i = 0; i < count; i++) {
    const speed = rain ? 91 + i % 7 * 6 : 9 + i % 5 * 3;
    const y = Math.floor((i * 71 + t * speed) % bottom);
    const sway = rain ? -y / 7 : Math.sin(t + i) * 6;
    const x = Math.floor((i * 41 + sway + w) % w);
    g.fillRect(x, y, 1 + (snow && i % 5 === 0 ? 1 : 0), rain ? 4 : 1);
    if (rain && i % 3 === 0) g.fillRect(x - 1, y + 4, 1, 2);
  }
  if (!rain || indoor) return;
  for (let i = 0; i < 14; i++) {
    const phase = (t * (0.7 + i % 3 * 0.19) + i * 0.27) % 1;
    if (phase > 0.64) continue;
    const x = (i * 43 + 10) % w;
    const y = h - 16 - i * 19 % 67;
    const radius = Math.floor(phase * 14) + 1;
    g.fillStyle = x < w / 2 ? '#ffce8056' : '#b9d6f85c';
    g.fillRect(x - radius, y, radius * 2 + 1, 1);
    if (phase < 0.34) g.fillRect(x, y - 1, 1, 3);
  }
}

/** 준비될 때는 직전 프레임을 유지하고, 그림을 열 수 없으면 이전 원화로 돌아간다. */
export function drawPixelDesign(g: CanvasRenderingContext2D, scene: string, t: number, opt?: unknown): 'drawn' | 'loading' | 'unavailable' {
  const asset = pixelDesignAsset(scene);
  if (!asset) return 'unavailable';
  const picture = loadPicture(sceneImages.get(asset)!);
  if (picture.failed) return 'unavailable';
  if (!picture.image) return 'loading';
  const hero = heroFor(scene);
  const heroState = hero ? loadPicture(hero.url) : undefined;
  const heroPicture = heroState?.image;
  if (heroState && !heroPicture && !heroState.failed) return 'loading';
  g.imageSmoothingEnabled = false;
  drawPicture(g, picture.image);
  shadeScene(g, scene);
  if (hero && heroPicture) {
    const w = Math.round(hero.height * heroPicture.naturalWidth / heroPicture.naturalHeight);
    const tired = /Bad/.test(scene);
    const breath = tired ? 0 : Math.round(0.8 * Math.sin(t * 2));
    const stretch = typeof opt === 'object' && opt && 'stretch' in opt && typeof opt.stretch === 'number' ? Math.round(4 * opt.stretch) : 0;
    const x = hero.x - Math.round(w / 2);
    g.drawImage(heroPicture, x, hero.bottom - hero.height + breath - stretch, w, hero.height - breath + stretch);
  }
  drawWeather(g, scene, t);
  return 'drawn';
}
