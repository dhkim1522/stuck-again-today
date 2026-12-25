// 게임의 장면 이름을 1인칭 배경에 연결한다.
// 골목은 195×422 게임 캔버스에 찍히는 픽셀을 WebP로 저장했다. PNG는 편집 원본이다.
// nightRainCar.png는 차 실내가 다른 차라 쓰지 않는다(비 오는 밤 차 안은 같은 차의 nightClearCar.png 원화, 아래 carNightRain)
import { SKY_ART, resolveSkyAsset, skyArtFor } from './skyArt.ts';

const sources = import.meta.glob([
  '../assets/redesign/scenes/*.{png,webp}',
  '!../assets/redesign/scenes/dayAlley.png',
  '!../assets/redesign/scenes/deskSneak.png',
  '!../assets/redesign/scenes/nightRainCar.png',
], {
  query: '?url',
  import: 'default',
  eager: true,
}) as Record<string, string>;
const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.'));
const sceneImages = new Map(Object.entries(sources).map(([path, url]) => [nameOf(path), url]));

// nightClearCar.png는 이름과 달리 비가 그려진 원화다. 비 오는 밤 차 안(carNightRain, src/ui/skyArt.ts)으로 쓰고,
// nightClearCar 이름은 대리운전과 함께 쓰는 맑은 날 차 안 그림(상한가·월급날 퇴근길, 하늘 판 원화가 없을 때)으로 둔다.
const rainyNightCar = sceneImages.get('nightClearCar');
if (rainyNightCar) sceneImages.set('carNightRain', rainyNightCar);
export const clearNightCarImage = import.meta.env.BASE_URL + 'assets/designated-driver-night-clear.webp';
sceneImages.set('nightClearCar', clearNightCarImage);

// 상한가 날 퇴근길은 맑거나 흐린 날에만 나온다(src/data/scenes.ts). 겨울은 같은 원화에 색만 덧입히고, 차 안은 맑은 날 차 안 그림이다.
const SCENE_FAMILIES: [RegExp, string][] = [
  [/^special(?:LimitUp|Payday).*Car$/, 'nightClearCar'],
  [/^specialLimitUp/, 'specialLimitUp'],
  [/^specialPayday/, 'specialPayday'],
  [/^specialBigLoss/, 'specialBigLoss'],
  [/^specialJackpot/, 'specialJackpot'],
  [/^specialMarginCall/, 'specialMarginCall'],
  [/^specialBankrupt/, 'specialBankrupt'],
  [/^specialRebuy/, 'specialRebuy'],
  [/^(morningSubway|subwayGrip).*Car$/, 'morningSubwayCar'],
  [/^night.*Car$/, 'nightClearCar'],
  [/^officeStall/, 'officeStall'],
  [/^deskSneak/, 'dayOffice'],
  [/^storeCounter/, 'storeCounter'],
  [/^subwayGrip/, 'subwayGrip'],
  [/^morningSubway/, 'morningSubway'],
  [/^dayAlley/, 'dayAlley'],
  [/^(day|morning|dusk)Office/, 'dayOffice'],
  // 비 오는 아침은 계절과 상관없이 비 오는 방 원화다(계절 색은 shadeScene이 덧입힌다)
  [/^wakeMorningRain.*Two$/, 'wakeMorningTwoRain'],
  [/^wakeMorningRain/, 'wakeMorningRain'],
  [/^wakeMorning.*Two$/, 'wakeMorningTwo'],
  [/^wakeMorning/, 'wakeMorning'],
  // 집에 있는 낮: 맑으면 해 드는 방, 흐림·비·눈은 흐린 방(비·눈은 이름의 Rain·Snow로 창 안에 날씨를 덧그린다)
  [/^homeDay(?:Cloudy|Rain|Snow).*Two$/, 'homeDayCloudyTwo'],
  [/^homeDay(?:Cloudy|Rain|Snow)/, 'homeDayCloudy'],
  [/^homeDay.*Two$/, 'homeDayTwo'],
  [/^homeDay/, 'homeDay'],
  // 노을 방(D11·D12)과 아침 골목(L1·L2)은 맑은 날 하나씩이라 이름 그대로 원화를 찾는다
  [/^homeDusk.*Two$/, 'homeDuskTwo'],
  [/^homeDusk/, 'homeDusk'],
  [/^morningAlleyRain/, 'morningAlleyRain'],
  [/^morningAlley/, 'morningAlley'],
  [/^homeNight.*Two$/, 'homeNightTwo'],
  [/^homeNight/, 'homeNight'],
  [/^nightRain/, 'nightRain'],
  [/^night/, 'nightClear'],
];

/**
 * 실제로 프로젝트에 추가한 에셋 키. 보유 중인 차나 투룸을 일반 장면으로 바꾸지 않는다.
 * 하늘 판 표(src/ui/skyArt.ts)를 먼저 본다. 그래서 맑은 밤 차 안(nightClearCar)도 이름의 그림이 아니라 V1 원화다
 */
export function pixelDesignAsset(scene: string): string | undefined {
  const sky = skyArtFor(scene);
  if (sky) {
    const found = resolveSkyAsset(sky.asset, name => sceneImages.has(name));
    if (found) return found;
  }
  if (sceneImages.has(scene)) return scene;
  const family = SCENE_FAMILIES.find(([rule]) => rule.test(scene))?.[1];
  if (family && sceneImages.has(family)) return family;
  return undefined;
}

/** 원화가 겨울 창밖으로 그려진 에셋. 겨울 이름이어도 푸른 빛을 덧입히지 않는다 */
function winterArt(asset: string): boolean {
  return asset.startsWith('homeDayWinter') || SKY_ART.some(item => item.asset === asset && item.winter);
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

export async function preparePixelDesign(scene: string): Promise<void> {
  const asset = pixelDesignAsset(scene);
  if (asset) await loadPicture(sceneImages.get(asset)!).ready;
}

// 월급날 책상의 알림과 크게 물린 날의 짧은 계좌 요약만 전경으로 그린다.
export function hasPixelForeground(scene: string, opt: unknown): boolean {
  if (scene === 'specialPayday' || scene === 'specialPaydayWinter') return true;
  return scene === 'specialBigLoss' && opt != null && typeof opt === 'object' && 'lossSummary' in opt && opt.lossSummary === true;
}

function drawPicture(g: CanvasRenderingContext2D, image: HTMLImageElement): void {
  const { width, height } = g.canvas;
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const w = width / scale;
  const h = height / scale;
  g.drawImage(image, (image.naturalWidth - w) / 2, (image.naturalHeight - h) / 2, w, h, 0, 0, width, height);
}

function shadeScene(g: CanvasRenderingContext2D, scene: string, asset: string): void {
  // 겨울 원화(2.1 그림 D9·D10, D13·D14, 겨울 골목 L3·L4·L7·L9~L11, 겨울밤 차 안 V5)는 창밖이 이미 겨울이라 겨울 빛을 덧입히지 않는다
  const tint = winterArt(asset) ? undefined
    : /^morningOffice/.test(scene) ? '#edb06e26'
    : /^duskOffice/.test(scene) ? '#9a4f682e'
      // 가을이어도 비 오는 아침은 비 오는 아침 방 위에 여름비와 같은 흐린 빛을 덮는다
      : /RainAutumn/.test(scene) ? '#4691bb27'
      : /Autumn/.test(scene) ? '#a85f2222'
        : /Winter|Snow|RainSummer/.test(scene) ? '#4691bb27'
          : /Spring/.test(scene) ? '#b9618f18'
            : undefined;
  if (tint) {
    g.fillStyle = tint;
    g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  }
}

// 390×844 원화의 유리 영역. 창틀, 실내 소품과 자동차의 거울은 제외한다.
type Point = readonly [x: number, y: number];
type Glass = readonly [Point, Point, Point, ...Point[]];
const pane = (left: number, top: number, right: number, bottom: number): Glass =>
  [[left, top], [right, top], [right, bottom], [left, bottom]];

// 집 책상 앞 창 (원룸·투룸). 밤·낮 원화가 같은 자리다
const ONE_ROOM_GLASS: readonly Glass[] = [[[82, 158], [323, 158], [323, 337], [310, 337], [301, 341], [279, 340],
  [261, 347], [249, 368], [249, 389], [103, 389], [94, 379], [82, 374]]];
const TWO_ROOM_GLASS: readonly Glass[] = [
  [[87, 198], [181, 198], [181, 376], [116, 376], [106, 360], [97, 352], [87, 349]],
  pane(193, 198, 289, 377),
];

const CAR_GLASS: readonly Glass[] = [[[55, 165], [75, 150], [340, 138], [340, 162], [300, 168], [294, 180],
  [294, 215], [305, 226], [389, 226], [389, 515], [66, 523], [58, 500], [52, 280]]];

const WEATHER_WINDOWS: Record<string, readonly Glass[]> = {
  dayOffice: [pane(0, 170, 32, 380), pane(54, 195, 118, 362), pane(132, 238, 208, 340)],
  wakeMorning: [pane(166, 174, 252, 221), pane(269, 174, 340, 190), pane(269, 190, 303, 221)],
  wakeMorningTwo: [pane(19, 200, 68, 314), pane(327, 267, 350, 335), pane(358, 267, 371, 335)],
  // 비 오는 아침 방은 맑은 아침 방과 창 자리가 같다
  wakeMorningRain: [pane(166, 174, 252, 221), pane(269, 174, 340, 190), pane(269, 190, 303, 221)],
  wakeMorningTwoRain: [pane(19, 200, 68, 314), pane(327, 267, 350, 335), pane(358, 267, 371, 335)],
  homeNight: ONE_ROOM_GLASS,
  // 파산한 밤과 낮의 방은 homeNight와 같은 방, 같은 창이다
  specialBankrupt: ONE_ROOM_GLASS,
  homeDay: ONE_ROOM_GLASS,
  homeDayCloudy: ONE_ROOM_GLASS,
  // 겨울 낮 방과 노을 방(2.1 그림 D9~D12)도 같은 방, 같은 창이다
  homeDayWinter: ONE_ROOM_GLASS,
  homeDusk: ONE_ROOM_GLASS,
  homeNightTwo: TWO_ROOM_GLASS,
  homeDayTwo: TWO_ROOM_GLASS,
  homeDayCloudyTwo: TWO_ROOM_GLASS,
  homeDayWinterTwo: TWO_ROOM_GLASS,
  homeDuskTwo: TWO_ROOM_GLASS,
  subwayGrip: [[[190, 255], [389, 187], [389, 405], [190, 387]]],
  morningSubway: [[[0, 220], [117, 225], [120, 348], [0, 359]]],
  morningSubwayCar: [[[22, 177], [51, 161], [348, 151], [348, 169], [295, 177], [286, 194],
    [287, 224], [389, 228], [389, 494], [118, 509], [42, 521], [24, 476], [12, 397], [13, 220]]],
  nightClearCar: [[[62, 168], [95, 152], [339, 135], [339, 160], [309, 171], [296, 182],
    [294, 213], [307, 225], [389, 224], [389, 506], [73, 524], [60, 497], [47, 277]]],
  // 비가 그려진 nightClearCar.png 원화와 하늘 판 차 안(V1~V6)은 같은 차, 같은 앞유리다(룸미러는 뺀다)
  carNightRain: CAR_GLASS,
  carDay: CAR_GLASS,
  carDayCloudy: CAR_GLASS,
  carDayRain: CAR_GLASS,
  carDusk: CAR_GLASS,
  carNight: CAR_GLASS,
  carNightWinter: CAR_GLASS,
  // 겨울의 흐린 방(2.1 그림 D13·D14)도 같은 방, 같은 창이다
  homeDayCloudyWinter: ONE_ROOM_GLASS,
  homeDayCloudyWinterTwo: TWO_ROOM_GLASS,
};

function drawWeather(g: CanvasRenderingContext2D, scene: string, asset: string, t: number): void {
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
  const windows = WEATHER_WINDOWS[asset];
  let bottom = h;
  if (windows) {
    const scaleX = w / 390;
    const scaleY = h / 844;
    bottom = 0;
    g.save();
    g.beginPath();
    for (const [[startX, startY], ...points] of windows) {
      g.moveTo(startX * scaleX, startY * scaleY);
      bottom = Math.max(bottom, startY);
      for (const [x, y] of points) {
        g.lineTo(x * scaleX, y * scaleY);
        bottom = Math.max(bottom, y);
      }
      g.closePath();
    }
    g.clip();
    bottom = Math.ceil(bottom * scaleY);
  }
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
  if (windows) g.restore();
  if (!rain || windows) return;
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

/** 갈림길 판(투룸의 …Two)에 기본 판과 다른 원화가 있나. 도트 판 없이 원화만 있는 장면(비 오는 아침 등)도 이사한 방을 고른다 */
export function hasOwnVariantArt(scene: string, tail: string): boolean {
  const own = pixelDesignAsset(scene + tail);
  return own !== undefined && own !== pixelDesignAsset(scene);
}

/**
 * 갈림길 판 이름을 원화만으로 고를 수 있나 (도트 판이 없을 때). 집은 투룸 원화가 따로 있으면,
 * 출퇴근은 하늘 판 차 안(src/ui/skyArt.ts, 낮·노을 골목의 …Car 등)이 있으면 고른다. 그 밖의 출퇴근 장면은 지금처럼 도트 판이 있을 때만이다
 */
export function hasVariantArt(scene: string, tail: string, place: string): boolean {
  if (!tail) return false;
  if (place !== 'home' && !skyArtFor(scene + tail)) return false;
  return hasOwnVariantArt(scene, tail);
}

/** 그림을 받는 동안에는 이전 프레임을 두고, 실패는 그리는 쪽에서 처리한다. */
export function drawPixelDesign(g: CanvasRenderingContext2D, scene: string, t: number): 'drawn' | 'loading' | 'unavailable' {
  const asset = pixelDesignAsset(scene);
  if (!asset) return 'unavailable';
  const picture = loadPicture(sceneImages.get(asset)!);
  if (picture.failed) return 'unavailable';
  if (!picture.image) return 'loading';

  g.imageSmoothingEnabled = false;
  drawPicture(g, picture.image);
  shadeScene(g, scene, asset);
  drawWeather(g, scene, asset, t);
  return 'drawn';
}
