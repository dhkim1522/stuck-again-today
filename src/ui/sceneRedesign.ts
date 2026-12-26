// 게임의 장면 이름을 1인칭 배경에 연결한다.
// 골목은 195×422 게임 캔버스에 찍히는 픽셀을 WebP로 저장했다. PNG는 편집 원본이다.
// nightRainCar.png는 차 실내가 다른 차라 쓰지 않는다(비 오는 밤 차 안은 같은 차의 nightClearCar.png 원화, 아래 carNightRain)
import { SCENES } from '../data/scenes.ts';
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

// 상한가 날 퇴근길은 맑거나 흐린 날의 밤 하늘에만 나온다(src/data/scenes.ts, 노을 판과 겨울밤 판은 src/ui/skyArt.ts).
// 겨울밤 판 원화(A1-6)가 없으면 같은 달 그림에 색만 덧입힌다. 차 안은 하늘 판 표의 같은 차(V1·V2·V5)이고, 아래 줄은 그 그림이 없을 때의
// 맑은 밤 차 안이다. 월급날 Car 판은 집으로 옮겨 이제 고르지 않는다.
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
  [/^(day|morning|dusk|night)Office/, 'dayOffice'],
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

/** 장면 이름의 원화 주소 (덧그림 없이 그림만 쓰는 화면용). 원화가 없으면 undefined */
export function pixelDesignImage(scene: string): string | undefined {
  const asset = pixelDesignAsset(scene);
  return asset ? sceneImages.get(asset) : undefined;
}

/**
 * 게임 화면이 고르는 장면 목록: art 칸이 있는 줄(src/data/scenes.ts)은 그 원화 파일이 있을 때만 넣는다.
 * 그래서 상한가 노을 판(A1-5)·비 안 오는 월급날(S1-1) 파일이 빠지면 평소 장면이 나오고, 특별 장면도 본 것으로 세지 않는다
 */
export const SHOWN_SCENES = SCENES.filter((rule) => !rule.art || sceneImages.has(rule.art));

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

// 월급날 책상의 알림과 크게 물린 날의 짧은 계좌 요약만 전경으로 그린다. 월급날은 비 오는 밤·비 안 오는 밤·눈 오는 밤 책상(원룸·투룸 같은 그림) 모두다
export function hasPixelForeground(scene: string, opt: unknown): boolean {
  if (/^specialPayday/.test(scene) && !scene.endsWith('Car')) return true;
  return scene === 'specialBigLoss' && opt != null && typeof opt === 'object' && 'lossSummary' in opt && opt.lossSummary === true;
}

function drawPicture(g: CanvasRenderingContext2D, image: HTMLImageElement): void {
  const { width, height } = g.canvas;
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const w = width / scale;
  const h = height / scale;
  g.drawImage(image, (image.naturalWidth - w) / 2, (image.naturalHeight - h) / 2, w, h, 0, 0, width, height);
}

/** 결과가 나오는 장소 그림(src/data/resultPlaces.ts). 날씨·계절 판이 따로 그려져 있어 빛·날씨를 덧입히지 않는다(src/ui/placeScenes.ts) */
function placeArt(scene: string, asset: string): boolean {
  return /^place[A-Z]/.test(scene) || /^place[A-Z]/.test(asset);
}

/** 장면 이름과 원화로 고른 덧입힐 빛. undefined면 원화 그대로다 */
export function sceneTint(scene: string, asset: string): string | undefined {
  if (placeArt(scene, asset)) return undefined;
  // 겨울 원화(2.1 그림 D9·D10, D13·D14, H1~H7, W3~W6, 겨울 골목 L3·L4·L7·L9~L11, 겨울밤 차 안 V5)는 창밖이 이미 겨울이라 겨울 빛을 덧입히지 않는다.
  // 사무실의 아침·저물녘 빛은 계절이 아니라 맑은 날 시각의 빛이라 겨울 낮 사무실(H7)에도 덧입힌다. 노을·밤이 그려진 사무실(W5·W6)에는 덧입히지 않고,
  // 그 파일이 없을 때 물러난 그림에만 저물녘 빛을 얹는다. 흐림·비·눈인 날의 사무실(dayOffice…·deskSneak…, W1~W4)에는 아침·저물녘 빛이 없다(src/data/scenes.ts)
  const tint = /^morningOffice/.test(scene) ? '#edb06e26'
    : /^(?:dusk|night)Office/.test(scene) && asset !== 'duskOfficeWinter' && asset !== 'nightOfficeWinter' ? '#9a4f682e'
    : winterArt(asset) ? undefined
      // 가을이어도 비 오는 아침은 비 오는 아침 방 위에 여름비와 같은 흐린 빛을 덮는다
      : /RainAutumn/.test(scene) ? '#4691bb27'
      : /Autumn/.test(scene) ? '#a85f2222'
        // 노을 방은 겨울 판(H3·H4)이 오기 전에도 지금처럼 노을빛 그대로 둔다
        : /^homeDusk/.test(scene) ? undefined
        : /Winter|Snow|RainSummer/.test(scene) ? '#4691bb27'
          : /Spring/.test(scene) ? '#b9618f18'
            : undefined;
  return tint;
}

function shadeScene(g: CanvasRenderingContext2D, scene: string, asset: string): void {
  const tint = sceneTint(scene, asset);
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

// 사무실 책상 앞 창 세 칸 (낮 사무실과 겨울·날씨별 사무실 H7·W1~W6이 같은 자리다)
const OFFICE_GLASS: readonly Glass[] = [pane(0, 170, 32, 380), pane(54, 195, 118, 362), pane(132, 238, 208, 340)];

const CAR_GLASS: readonly Glass[] = [[[55, 165], [75, 150], [340, 138], [340, 162], [300, 168], [294, 180],
  [294, 215], [305, 226], [389, 226], [389, 515], [66, 523], [58, 500], [52, 280]]];

// 편의점 계산대 유리문 (기존 storeCounter와 2.1 그림 T1-1~T6-2가 같은 자리다. 들어온 원화에 겹쳐 확인했다)
const STORE_GLASS: readonly Glass[] = [[[5, 31], [113, 101], [106, 367], [5, 406]]];
// 출근길 전철 창 (기존 morningSubway와 2.1 그림 P1-1~P6-1이 같은 자리다)
const SUBWAY_GLASS: readonly Glass[] = [[[0, 220], [117, 225], [120, 348], [0, 359]]];
// 반대매매 날 책상의 오른쪽 위 창 (2.1 그림 M1-1~M3-1). 아래쪽 스탠드 갓은 뺀다
const MARGIN_GLASS: readonly Glass[] = [pane(140, 0, 389, 118)];

const WEATHER_WINDOWS: Record<string, readonly Glass[]> = {
  dayOffice: OFFICE_GLASS,
  // 겨울 사무실·겨울 방(2.1 그림 H1~H7)은 원본과 같은 방, 같은 창이다(들어온 원화에 겹쳐 확인했다)
  dayOfficeWinter: OFFICE_GLASS,
  // 날씨별 사무실(W1~W6)도 같은 책상, 같은 창이다(들어온 원화에 겹쳐 확인했다). 비 판(W2·W4)은 빗줄기와 작은 물방울이 그려져 비를 덧그리지 않고,
  // 눈 오는 낮(W3)과 겨울밤(W6)의 비·눈은 이 창 안에 덧그린다
  dayOfficeCloudy: OFFICE_GLASS,
  dayOfficeRain: OFFICE_GLASS,
  dayOfficeCloudyWinter: OFFICE_GLASS,
  dayOfficeRainWinter: OFFICE_GLASS,
  duskOfficeWinter: OFFICE_GLASS,
  nightOfficeWinter: OFFICE_GLASS,
  wakeMorningWinter: [pane(166, 174, 252, 221), pane(269, 174, 340, 190), pane(269, 190, 303, 221)],
  wakeMorningWinterTwo: [pane(19, 200, 68, 314), pane(327, 267, 350, 335), pane(358, 267, 371, 335)],
  homeNightWinter: ONE_ROOM_GLASS,
  homeNightWinterTwo: TWO_ROOM_GLASS,
  homeDuskWinter: ONE_ROOM_GLASS,
  homeDuskWinterTwo: TWO_ROOM_GLASS,
  wakeMorning: [pane(166, 174, 252, 221), pane(269, 174, 340, 190), pane(269, 190, 303, 221)],
  wakeMorningTwo: [pane(19, 200, 68, 314), pane(327, 267, 350, 335), pane(358, 267, 371, 335)],
  // 비 오는 아침 방은 맑은 아침 방과 창 자리가 같다
  wakeMorningRain: [pane(166, 174, 252, 221), pane(269, 174, 340, 190), pane(269, 190, 303, 221)],
  wakeMorningTwoRain: [pane(19, 200, 68, 314), pane(327, 267, 350, 335), pane(358, 267, 371, 335)],
  // 겨울 비 오는 아침 방(K1·K2)도 같은 창이다. 빗줄기가 흐려 창 안에 덧그린다
  wakeMorningRainWinter: [pane(166, 174, 252, 221), pane(269, 174, 340, 190), pane(269, 190, 303, 221)],
  wakeMorningRainWinterTwo: [pane(19, 200, 68, 314), pane(327, 267, 350, 335), pane(358, 267, 371, 335)],
  homeNight: ONE_ROOM_GLASS,
  // 파산한 밤과 낮의 방은 homeNight와 같은 방, 같은 창이다
  specialBankrupt: ONE_ROOM_GLASS,
  // 겨울의 파산한 밤(B1-1)과 대박 날 치킨(J1-1)도 같은 방, 같은 창이다
  specialBankruptWinter: ONE_ROOM_GLASS,
  specialJackpotWinter: ONE_ROOM_GLASS,
  specialMarginCallClear: MARGIN_GLASS,
  specialMarginCallWinter: MARGIN_GLASS,
  specialMarginCallRainWinter: MARGIN_GLASS,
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
  morningSubway: SUBWAY_GLASS,
  morningSubwayClearSummer: SUBWAY_GLASS,
  morningSubwayCloudy: SUBWAY_GLASS,
  morningSubwayRain: SUBWAY_GLASS,
  morningSubwayClearWinter: SUBWAY_GLASS,
  morningSubwayCloudyWinter: SUBWAY_GLASS,
  morningSubwayRainWinter: SUBWAY_GLASS,
  storeCounter: STORE_GLASS,
  storeCounterDusk: STORE_GLASS,
  storeCounterDay: STORE_GLASS,
  storeCounterDayRain: STORE_GLASS,
  storeCounterNight: STORE_GLASS,
  storeCounterNightWinter: STORE_GLASS,
  storeCounterRainWinter: STORE_GLASS,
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
  // 겨울 차 안(V7~V11)도 같은 차, 같은 앞유리다(들어온 원화에 겹쳐 확인했다)
  carDayWinter: CAR_GLASS,
  carDuskWinter: CAR_GLASS,
  carDayCloudyWinter: CAR_GLASS,
  carDayRainWinter: CAR_GLASS,
  carNightRainWinter: CAR_GLASS,
  // 겨울의 흐린 방(2.1 그림 D13·D14)도 같은 방, 같은 창이다
  homeDayCloudyWinter: ONE_ROOM_GLASS,
  homeDayCloudyWinterTwo: TWO_ROOM_GLASS,
  // 비 안 오는 월급날 책상(S1-1)은 왼쪽 위 창이다. 위는 블라인드 끝, 아래는 창틀, 오른쪽 아래의 스탠드 빛은 뺀다. 눈 오는 밤(specialPaydaySnow)만 덧그린다
  specialPaydayClear: [[[0, 70], [160, 24], [168, 24], [168, 105], [156, 134], [0, 172]]],
};

/**
 * 빗줄기·물웅덩이가 이미 그려진 원화. 비 덧그림을 얹으면 두 겹이 되어 뺀다(아침 방의 비 젖은 창은 물방울만 있어 창 안에 빗줄기를 덧그린다).
 * 겨울 비 차 안(V10·V11)도 V4·nightClearCar.png처럼 앞유리에 빗줄기와 물방울이 그려졌다.
 * 편의점(기존 storeCounter, T4-2, T6-2), 전철(P3-1, P6-1), 겨울 비 밤의 반대매매 책상(M3-1)도 빗줄기가 그려진 판이다
 */
const RAIN_DRAWN = new Set(['morningAlleyRain', 'dayAlleyRain', 'dayAlleyRainWinter', 'nightRain', 'nightRainWinter',
  'carDayRain', 'carNightRain', 'carDayRainWinter', 'carNightRainWinter', 'specialPayday', 'dayOfficeRain', 'dayOfficeRainWinter',
  'storeCounter', 'storeCounterDayRain', 'storeCounterRainWinter', 'morningSubwayRain', 'morningSubwayRainWinter', 'specialMarginCallRainWinter']);

/**
 * 연말(이름에 Xmas) 꼬마전구를 거는 처마: 원화마다 390×844 좌표의 [시작 x, y, 끝 x, y, 전구 수, 전구 크기(칸)].
 * 골목(L3·L4·L7·L9~L11과 dayAlley·nightRain)은 편의점 차양 앞단, 겨울 차 안(V5, V7~V11)은 창밖 왼쪽 집의 처마다(여섯 장 모두 같은 자리).
 * 이 표에 없는 원화(겨울 차 안 파일이 없어 물러난 여름 차 안 등)에는 그리지 않는다
 */
type Eave = readonly [x1: number, y1: number, x2: number, y2: number, count: number, size: number];
const AWNING: readonly Eave[] = [[29, 414, 188, 438, 18, 2]];
const CAR_EAVE: readonly Eave[] = [[59, 283, 87, 294, 5, 1]];
const XMAS_EAVES: Record<string, readonly Eave[]> = {
  dayAlleyWinter: AWNING,
  dayAlleyCloudyWinter: AWNING,
  dayAlleyRainWinter: AWNING,
  duskAlleyWinter: AWNING,
  nightWinter: AWNING,
  dayAlley: [[33, 416, 191, 438, 18, 2]],
  // 비 오는 밤 골목(L9, nightRain)은 차양이 조금 위·오른쪽이다
  nightRainWinter: [[59, 391, 196, 410, 16, 2]],
  nightRain: [[59, 391, 196, 410, 16, 2]],
  carNightWinter: CAR_EAVE,
  carDayWinter: CAR_EAVE,
  carDuskWinter: CAR_EAVE,
  carDayCloudyWinter: CAR_EAVE,
  carDayRainWinter: CAR_EAVE,
  carNightRainWinter: CAR_EAVE,
};

function drawXmas(g: CanvasRenderingContext2D, asset: string, t: number): void {
  const eaves = XMAS_EAVES[asset];
  if (!eaves) return;
  const scaleX = g.canvas.width / 390;
  const scaleY = g.canvas.height / 844;
  const colors = ['#f7bf6a', '#dc8d7d', '#91c0a6'];
  let n = 0;
  for (const [x1, y1, x2, y2, count, size] of eaves) {
    for (let i = 0; i < count; i++, n++) {
      const u = count > 1 ? i / (count - 1) : 0;
      // 전구 줄은 세 칸마다 살짝 늘어진다
      const sag = Math.abs(Math.sin(i * Math.PI / 3)) * 3;
      g.globalAlpha = 0.55 + 0.45 * Math.sin(t * 1.9 + n * 2.1) ** 2;
      g.fillStyle = colors[n % colors.length]!;
      g.fillRect(Math.round((x1 + (x2 - x1) * u) * scaleX), Math.round((y1 + (y2 - y1) * u + sag) * scaleY), size, size);
    }
  }
  g.globalAlpha = 1;
}

/**
 * 장면 이름(Snow·Rain·Spring·Autumn)과 원화로 날씨를 덧그리는 곳: 창 영역, 화면 전체('screen'), 그리지 않음(undefined).
 * 하늘이 보이는 창 자리를 모르는 실내 특별 장면(월급날 책상 등)에는 날씨를 덧그리지 않는다. 창이 없는 골목은 화면 전체다
 */
export function weatherArea(scene: string, asset: string): readonly Glass[] | 'screen' | undefined {
  if (placeArt(scene, asset)) return undefined;
  const rain = /Rain/.test(scene) && !RAIN_DRAWN.has(asset);
  const petals = /Spring/.test(scene) && !/Rain/.test(scene);
  if (!/Snow/.test(scene) && !rain && !petals && !/Autumn/.test(scene)) return undefined;
  const windows = WEATHER_WINDOWS[asset];
  if (!windows && /^special/.test(asset)) return undefined;
  return windows ?? 'screen';
}

function drawWeather(g: CanvasRenderingContext2D, scene: string, asset: string, t: number): void {
  const snow = /Snow/.test(scene);
  const rain = /Rain/.test(scene) && !RAIN_DRAWN.has(asset);
  const petals = /Spring/.test(scene) && !/Rain/.test(scene);
  if (/Xmas/.test(scene)) drawXmas(g, asset, t);
  const area = weatherArea(scene, asset);
  if (!area) return;
  const { width: w, height: h } = g.canvas;
  const windows = area === 'screen' ? undefined : area;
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
  const count = rain ? 112 : snow ? 120 : 26;
  for (let i = 0; i < count; i++) {
    const speed = rain ? 91 + i % 7 * 6 : 9 + i % 5 * 3;
    const y = Math.floor((i * 71 + t * speed) % bottom);
    const sway = rain ? -y / 7 : Math.sin(t + i) * 6;
    const x = Math.floor((i * 41 + sway + w) % w);
    if (snow) {
      // 눈송이는 아래·오른쪽에 바탕색 그늘 한 칸을 둬 흐린 겨울 낮(L4)의 밝은 하늘에서도 보이게 한다.
      // 집 밤 창처럼 좁은 창에서도 눈이 오는 것을 알아보게 120송이, 둘 중 하나는 2칸 송이다(1칸 도트는 그대로)
      const size = i % 2 === 0 ? 2 : 1;
      g.fillStyle = '#191f3140';
      g.fillRect(x + 1, y + 1, size, size);
      g.fillStyle = '#e2ecffd9';
      g.fillRect(x, y, size, size);
      continue;
    }
    g.fillStyle = rain ? '#b9d6f859' : petals ? '#fec3db9e' : '#e2b479a8';
    g.fillRect(x, y, 1, rain ? 4 : 1);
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
