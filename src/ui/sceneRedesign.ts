// 게임의 호명 규칙은 그대로 두고, 배경과 움직이는 에셋만 바꿔 끼운다.
// 골목은 195×422 게임 캔버스에 찍히는 픽셀을 WebP로 저장했다. PNG는 편집 원본이다.
const sources = import.meta.glob(['../assets/redesign/scenes/*.{png,webp}', '!../assets/redesign/scenes/dayAlley.png'], {
  query: '?url',
  import: 'default',
  eager: true,
}) as Record<string, string>;
const figures = import.meta.glob(['../assets/redesign/hero-*.{png,webp}', '!../assets/redesign/hero-commute-clear.png'], {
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
type Hero = { file: string; x: number; bottom: number; height: number; width?: number };
const HERO_SCENES: [RegExp, Hero][] = [
  [/^nightRain(?!.*Car$)/, { file: 'hero-commute', x: 137, bottom: 334, height: 111 }],
  [/^night(?!.*Car$)/, { file: 'hero-commute-clear', x: 137, bottom: 334, height: 103 }],
  [/^dayAlley/, { file: 'hero-commute-clear', x: 148, bottom: 338, height: 103 }],
  [/^(day|morning|dusk)Office/, { file: 'hero-office', x: 142, bottom: 333, height: 114, width: 102 }],
  [/^homeNight.*Two$/, { file: 'hero-home', x: 91, bottom: 280, height: 79, width: 68 }],
  [/^homeNight/, { file: 'hero-home', x: 103, bottom: 292, height: 88, width: 76 }],
  [/^morningSubway(?!.*Car$)/, { file: 'hero-subway', x: 126, bottom: 347, height: 111 }],
];

type Outline = readonly (readonly [number, number])[];
type Chair = { source: string; outlines: readonly Outline[]; x: number; y: number; scale: number };

// 의자 외곽은 배경 원화(390×844) 좌표다. 인물 위에 해당 픽셀만 다시 그린다.
const HOME_CHAIR: readonly Outline[] = [
  [[151, 491], [154, 480], [161, 474], [174, 468], [206, 465], [235, 467], [248, 472], [256, 479], [261, 490], [262, 506], [257, 528], [254, 548], [255, 568], [263, 581], [258, 593], [248, 600], [228, 605], [205, 608], [182, 605], [161, 600], [150, 592], [146, 578], [149, 560], [155, 542], [155, 520]],
  [[128, 523], [145, 523], [151, 535], [143, 539], [142, 570], [149, 581], [152, 592], [140, 588], [133, 572], [134, 539], [123, 539], [123, 530]],
  [[256, 525], [275, 523], [282, 535], [278, 542], [274, 542], [272, 573], [268, 587], [258, 592], [254, 583], [263, 574], [266, 541], [256, 541]],
  [[196, 599], [216, 599], [216, 624], [235, 629], [255, 638], [272, 644], [277, 655], [275, 672], [264, 672], [260, 665], [260, 653], [234, 648], [215, 642], [212, 663], [212, 683], [207, 690], [197, 690], [194, 680], [198, 667], [198, 644], [175, 650], [145, 657], [145, 668], [130, 670], [130, 655], [137, 645], [166, 637], [194, 627]],
];
const OFFICE_CHAIR: readonly Outline[] = [
  [[224, 658], [228, 607], [237, 577], [246, 560], [257, 554], [287, 550], [332, 545], [357, 540], [368, 542], [374, 549], [375, 563], [370, 587], [362, 612], [352, 653], [348, 678], [342, 697], [332, 705], [304, 712], [266, 709], [243, 701], [231, 689]],
  [[156, 631], [160, 623], [171, 623], [200, 629], [214, 636], [216, 645], [209, 651], [199, 652], [202, 680], [217, 690], [212, 705], [192, 694], [185, 648], [166, 645]],
  [[160, 683], [170, 668], [187, 666], [220, 676], [244, 690], [278, 698], [337, 685], [347, 693], [347, 708], [337, 720], [303, 730], [257, 735], [219, 729], [186, 715], [166, 704]],
];
const CHAIRS: Record<string, Chair> = {
  homeNight: { source: 'homeNight', outlines: HOME_CHAIR, x: 0, y: 0, scale: 1 },
  homeNightTwo: { source: 'homeNight', outlines: HOME_CHAIR, x: -4, y: 35, scale: 0.9 },
  dayOffice: { source: 'dayOffice', outlines: OFFICE_CHAIR, x: 0, y: 0, scale: 1 },
};

function chairPicture(chair: Chair | undefined): Picture | undefined {
  const url = chair && sceneImages.get(chair.source);
  return url ? loadPicture(url) : undefined;
}

function heroFor(scene: string): (Hero & { url: string }) | undefined {
  const hero = HERO_SCENES.find(([rule]) => rule.test(scene))?.[1];
  const url = hero && heroImages.get(hero.file);
  return hero && url ? { ...hero, url } : undefined;
}

export async function preparePixelDesign(scene: string): Promise<void> {
  const asset = pixelDesignAsset(scene);
  if (!asset) return;
  const hero = heroFor(scene);
  await Promise.all([
    loadPicture(sceneImages.get(asset)!).ready,
    hero && loadPicture(hero.url).ready,
    chairPicture(CHAIRS[asset])?.ready,
  ]);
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

function shadeScene(g: CanvasRenderingContext2D, scene: string, width = g.canvas.width, height = g.canvas.height): void {
  const tint = /^morningOffice/.test(scene) ? '#edb06e26'
    : /^duskOffice/.test(scene) ? '#9a4f682e'
      : /Autumn/.test(scene) ? '#a85f2222'
        : /Winter|Snow|RainSummer/.test(scene) ? '#4691bb27'
          : /Spring/.test(scene) ? '#b9618f18'
            : undefined;
  if (tint) {
    g.fillStyle = tint;
    g.fillRect(0, 0, width, height);
  }
}

function drawChair(g: CanvasRenderingContext2D, chair: Chair, picture: HTMLImageElement, scene: string): void {
  g.save();
  g.scale(g.canvas.width / 390, g.canvas.height / 844);
  g.translate(chair.x, chair.y);
  g.scale(chair.scale, chair.scale);
  g.beginPath();
  for (const outline of chair.outlines) {
    const [first, ...rest] = outline;
    if (!first) continue;
    g.moveTo(...first);
    for (const point of rest) g.lineTo(...point);
    g.closePath();
  }
  g.clip();
  g.drawImage(picture, 0, 0, 390, 844);
  shadeScene(g, scene, 390, 844);
  g.restore();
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
  const hero = heroFor(scene);
  const heroState = hero ? loadPicture(hero.url) : undefined;
  const chair = CHAIRS[asset];
  const chairState = chairPicture(chair);
  if (picture.failed || heroState?.failed || chairState?.failed || (chair && !chairState)) return 'unavailable';
  if (!picture.image || (heroState && !heroState.image) || (chairState && !chairState.image)) return 'loading';
  const heroPicture = heroState?.image;
  g.imageSmoothingEnabled = false;
  drawPicture(g, picture.image);
  shadeScene(g, scene);
  if (hero && heroPicture) {
    const w = hero.width ?? Math.round(hero.height * heroPicture.naturalWidth / heroPicture.naturalHeight);
    const tired = /Bad/.test(scene);
    const breath = tired ? 0 : Math.round(0.8 * Math.sin(t * 2));
    const stretch = typeof opt === 'object' && opt && 'stretch' in opt && typeof opt.stretch === 'number' ? Math.round(4 * opt.stretch) : 0;
    const x = hero.x - Math.round(w / 2);
    g.drawImage(heroPicture, x, hero.bottom - hero.height + breath - stretch, w, hero.height - breath + stretch);
  }
  if (chair && chairState?.image && (heroPicture || chair.source !== asset)) drawChair(g, chair, chairState.image, scene);
  drawWeather(g, scene, t);
  return 'drawn';
}
