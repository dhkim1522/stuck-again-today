// 골목·차 안·겨울 방·날씨별 사무실과 하늘에 맞춘 특별 장면의 하늘 판 원화 (2.1 그림 L3~L11, V1~V11, D13·D14, H1~H7, W1~W6, A1-5·A1-6, S1-1,
// 설명서 docs/game-2.0/revamp/6-art-briefs.md, 연결 기록 docs/art/v2-1/sky-alley-car.md).
// 장면 이름(src/data/scenes.ts의 dayAlley·duskAlley·night… 와 차 안의 …Car)을 앞에서부터 처음 맞는 줄의 원화에 잇는다.
// 원화 파일이 없으면 fallback(같은 하늘에 가까운 그림)으로 물러난다. 이 표는 그림을 불러오지 않아 검사(test:assets)도 읽는다.

export interface SkyArt {
  /** 이 줄이 맡는 장면 이름 */
  scenes: RegExp;
  /** 에셋 이름. 그림 파일은 src/assets/redesign/scenes/<file ?? asset>.png */
  asset: string;
  /** 에셋 이름과 파일 이름이 다를 때의 파일 이름 */
  file?: string;
  /** 원화 이름(art-inbox/cards2/<원화>.png, scripts/art/import-v21-art.mjs) */
  original: string;
  /** 원화가 겨울 창밖으로 그려졌나. 그러면 겨울 이름이어도 푸른 빛을 덧입히지 않는다(sceneRedesign의 shadeScene) */
  winter?: true;
  /** asset이 없을 때 대신 쓰는 에셋 이름. 그것도 없으면 다시 이 표와 기존 원화에서 찾는다 */
  fallback: string;
  /**
   * 원화를 받는 중이다. 파일이 없어도 검사(test:assets, skyScenes.test)는 실패하지 않고 경고만 한다.
   * 원화를 넣으면(scripts/art/import-v21-art.mjs) 이 칸을 지운다. 파일이 있는데 남아 있으면 검사가 실패한다
   */
  pending?: true;
}

export const SKY_ART: readonly SkyArt[] = [
  // 차 안(퇴근길, 이름 뒤 Car). 모두 같은 차 실내에 창밖만 다르다. 비 오는 밤은 비가 그려진 nightClearCar.png 원화를 그대로 쓴다.
  // 눈 오는 낮은 흐린 낮, 눈 오는 겨울밤은 겨울밤 차 안에 눈을 덧그린다
  // 겨울 차 안(V7~V11)은 창밖이 잎 진 겨울이다. 원화가 오기 전에는 같은 하늘의 차 안에 겨울 빛을 덧입힌다
  { scenes: /^dayAlley(?:CloudyWinter|Snow).*Car$/, asset: 'carDayCloudyWinter', original: 'V9-1', winter: true, fallback: 'carDayCloudy', pending: true },
  { scenes: /^dayAlleyRainWinter.*Car$/, asset: 'carDayRainWinter', original: 'V10-1', winter: true, fallback: 'carDayRain', pending: true },
  { scenes: /^dayAlleyWinter.*Car$/, asset: 'carDayWinter', original: 'V7-1', winter: true, fallback: 'carDay', pending: true },
  { scenes: /^duskAlleyWinter.*Car$/, asset: 'carDuskWinter', original: 'V8-1', winter: true, fallback: 'carDusk', pending: true },
  { scenes: /^nightRainWinter.*Car$/, asset: 'carNightRainWinter', original: 'V11-1', winter: true, fallback: 'carNightRain', pending: true },
  { scenes: /^(?:morning|day)Alley(?:Cloudy|Snow).*Car$/, asset: 'carDayCloudy', original: 'V6-1', fallback: 'carDay' },
  { scenes: /^(?:morning|day)AlleyRain.*Car$/, asset: 'carDayRain', original: 'V4-1', fallback: 'carDay' },
  { scenes: /^(?:morning|day)Alley.*Car$/, asset: 'carDay', original: 'V3-1', fallback: 'nightClearCar' },
  { scenes: /^duskAlley.*Car$/, asset: 'carDusk', original: 'V2-1', fallback: 'nightClearCar' },
  { scenes: /^nightRain.*Car$/, asset: 'carNightRain', file: 'nightClearCar', original: 'nightClearCar.png', fallback: 'nightClearCar' },
  { scenes: /^night(?:Winter|Snow).*Car$/, asset: 'carNightWinter', original: 'V5-1', winter: true, fallback: 'carNight' },
  { scenes: /^night.*Car$/, asset: 'carNight', original: 'V1-1', fallback: 'nightClearCar' },
  // 골목(퇴근길과 거리 카드). 봄·여름·가을의 맑은 아침과 낮은 기존 원화(morningAlley·dayAlley)라 이 표에 없다
  { scenes: /^dayAlley(?:CloudyWinter|Snow)/, asset: 'dayAlleyCloudyWinter', original: 'L4-1', winter: true, fallback: 'dayAlleyCloudy' },
  { scenes: /^dayAlleyCloudy/, asset: 'dayAlleyCloudy', original: 'L8-1', fallback: 'dayAlley' },
  { scenes: /^dayAlleyRainWinter/, asset: 'dayAlleyRainWinter', original: 'L10-1', winter: true, fallback: 'dayAlleyRain' },
  { scenes: /^dayAlleyRain/, asset: 'dayAlleyRain', original: 'L6-1', fallback: 'morningAlleyRain' },
  { scenes: /^duskAlleyWinter/, asset: 'duskAlleyWinter', original: 'L11-1', winter: true, fallback: 'duskAlley' },
  { scenes: /^duskAlley/, asset: 'duskAlley', original: 'L5-1', fallback: 'dayAlley' },
  { scenes: /^dayAlleyWinter/, asset: 'dayAlleyWinter', original: 'L3-1', winter: true, fallback: 'dayAlley' },
  { scenes: /^nightRainWinter/, asset: 'nightRainWinter', original: 'L9-1', winter: true, fallback: 'nightRain' },
  { scenes: /^night(?:Winter|Snow)/, asset: 'nightWinter', original: 'L7-1', winter: true, fallback: 'nightClear' },
  // 상한가 날 퇴근길 (src/data/scenes.ts). 맑은 노을에는 노을 속 큰 금빛 달(A1-5), 겨울밤에는 잎 진 가지의 큰 달(A1-6).
  // 노을 판은 원화가 있을 때만 고르는 줄(art)이라 없으면 평소 노을 골목이 나온다. 겨울밤 판은 없으면 지금처럼 같은 달 그림에 겨울 빛을 덧입힌다.
  // 차를 산 사람은 같은 차의 하늘 판이다: 노을은 노을 차 안(V2), 겨울밤은 겨울밤 차 안(V5), 봄·여름·가을 밤은 맑은 밤 차 안(V1).
  // 상한가 노을 줄은 봄·여름·가을뿐이다(겨울 노을 16:50~17:40은 18:00 퇴근 전에 끝난다)
  { scenes: /^specialLimitUpDusk.*Car$/, asset: 'carDusk', original: 'V2-1', fallback: 'nightClearCar' },
  { scenes: /^specialLimitUpWinter.*Car$/, asset: 'carNightWinter', original: 'V5-1', winter: true, fallback: 'carNight' },
  { scenes: /^specialLimitUp.*Car$/, asset: 'carNight', original: 'V1-1', fallback: 'nightClearCar' },
  { scenes: /^specialLimitUpDusk/, asset: 'specialLimitUpDusk', original: 'A1-5', fallback: 'duskAlley', pending: true },
  { scenes: /^specialLimitUpWinter(?!.*Car$)/, asset: 'specialLimitUpWinter', original: 'A1-6', winter: true, fallback: 'specialLimitUp', pending: true },
  // 월급날 밤의 집 책상 (원룸·투룸 같은 그림). 비 안 오는 밤(S1-1)이고, 눈 오는 밤은 같은 그림 창 안에 눈을 덧그린다. 비 오는 밤은 기존 specialPayday
  { scenes: /^specialPayday(?:Clear|Snow)(?!.*Car$)/, asset: 'specialPaydayClear', original: 'S1-1', fallback: 'specialPayday', pending: true },
  // 겨울 방 (원룸·투룸). 원화가 겨울 창밖(잎 진 나무, 지붕의 눈)이라 푸른 빛을 덧입히지 않는다. 오기 전에는 지금 방에 겨울 빛을 덧입힌다.
  // 밤(H1·H2): 겨울밤과 눈 오는 밤, 겨울 비 오는 밤. 눈·비는 이름의 Snow·Rain으로 창 안에 덧그린다.
  // 노을(H3·H4): 겨울 맑은 날 16:50~17:40. 새벽(H5·H6): 겨울 07:00~07:30은 해 뜨기 전(SUNRISE 07:30)이라 맑음·흐림·눈 아침은 새벽 방이고,
  // 비 오는 아침은 계절과 상관없이 비 오는 아침 방(wakeMorningRain)이다. 겨울이 아닌 눈 아침(wakeMorningSnow)은 해 뜬 아침 방 그대로다
  { scenes: /^homeNight(?:Winter|Snow|RainWinter).*Two$/, asset: 'homeNightWinterTwo', original: 'H2-1', winter: true, fallback: 'homeNightTwo', pending: true },
  { scenes: /^homeNight(?:Winter|Snow|RainWinter)/, asset: 'homeNightWinter', original: 'H1-1', winter: true, fallback: 'homeNight', pending: true },
  { scenes: /^homeDuskWinter.*Two$/, asset: 'homeDuskWinterTwo', original: 'H4-1', winter: true, fallback: 'homeDuskTwo', pending: true },
  { scenes: /^homeDuskWinter/, asset: 'homeDuskWinter', original: 'H3-1', winter: true, fallback: 'homeDusk', pending: true },
  { scenes: /^wakeMorning(?:Winter|SnowWinter).*Two$/, asset: 'wakeMorningWinterTwo', original: 'H6-1', winter: true, fallback: 'wakeMorningTwo', pending: true },
  { scenes: /^wakeMorning(?:Winter|SnowWinter)/, asset: 'wakeMorningWinter', original: 'H5-1', winter: true, fallback: 'wakeMorning', pending: true },
  // 날씨별 사무실(W1~W6)과 책상 아래로 보는 폰(deskSneak…)은 같은 책상, 같은 창이다. 흐림(W1)·비(W2)는 봄·여름·가을,
  // 겨울은 흐림·눈(W3, 눈은 창 안에 덧그린다)·비(W4)·맑은 노을(W5)·노을 끝 뒤 18:00까지의 밤(W6). 비 판은 빗줄기가 그려졌다(sceneRedesign의 RAIN_DRAWN).
  // 겨울 판이 없으면 겨울 낮 사무실(H7)로, 그것도 없으면 지금 사무실로 물러난다. 노을·밤 판이 없는 동안은 지금처럼 저물녘 빛을 덧입힌다
  { scenes: /^(?:dayOffice|deskSneak)(?:CloudyWinter|Snow)/, asset: 'dayOfficeCloudyWinter', original: 'W3-1', winter: true, fallback: 'dayOfficeWinter', pending: true },
  { scenes: /^(?:dayOffice|deskSneak)RainWinter/, asset: 'dayOfficeRainWinter', original: 'W4-1', winter: true, fallback: 'dayOfficeWinter', pending: true },
  { scenes: /^(?:dayOffice|deskSneak)Cloudy/, asset: 'dayOfficeCloudy', original: 'W1-1', fallback: 'dayOffice', pending: true },
  { scenes: /^(?:dayOffice|deskSneak)Rain/, asset: 'dayOfficeRain', original: 'W2-1', fallback: 'dayOffice', pending: true },
  { scenes: /^duskOfficeWinter/, asset: 'duskOfficeWinter', original: 'W5-1', winter: true, fallback: 'dayOfficeWinter', pending: true },
  { scenes: /^nightOffice/, asset: 'nightOfficeWinter', original: 'W6-1', winter: true, fallback: 'dayOfficeWinter', pending: true },
  // 겨울 낮 사무실(H7): 겨울의 맑은 아침·낮 사무실과 책상 아래로 보는 폰(deskSneakWinter). 아침 빛은 그대로 덧입힌다
  { scenes: /^(?:(?:day|morning)OfficeWinter|deskSneakWinter)/, asset: 'dayOfficeWinter', original: 'H7-1', winter: true, fallback: 'dayOffice', pending: true },
  // 겨울의 흐림·비·눈 낮 방 (원룸 D13, 투룸 D14)
  { scenes: /^homeDay(?:CloudyWinter|RainWinter|Snow).*Two$/, asset: 'homeDayCloudyWinterTwo', original: 'D14-1', winter: true, fallback: 'homeDayCloudyTwo' },
  { scenes: /^homeDay(?:CloudyWinter|RainWinter|Snow)/, asset: 'homeDayCloudyWinter', original: 'D13-1', winter: true, fallback: 'homeDayCloudy' },
];

/** 이 장면이 하늘 판 표의 어느 줄인가 */
export function skyArtFor(scene: string): SkyArt | undefined {
  return SKY_ART.find(row => row.scenes.test(scene));
}

/** 에셋 이름에서 실제 그림: 있으면 그대로, 없으면 이 표의 fallback을 따라간다. has는 그 에셋의 그림 파일이 있는지 */
export function resolveSkyAsset(name: string, has: (asset: string) => boolean, seen = new Set<string>()): string | undefined {
  if (has(name)) return name;
  if (seen.has(name)) return undefined;
  seen.add(name);
  const row = SKY_ART.find(item => item.asset === name);
  return row ? resolveSkyAsset(row.fallback, has, seen) : undefined;
}

/** 표에 있지만 그림 파일이 아직 없는 줄 (그동안 fallback 그림이 나온다). 검사가 목록을 보여 준다. 받는 중(pending)인 줄도 들어 있다 */
export function missingSkyArt(hasFile: (file: string) => boolean): SkyArt[] {
  return SKY_ART.filter(row => !hasFile(row.file ?? row.asset));
}

/** 받는 중(pending)이라 적어 두었는데 그림 파일이 이미 있는 줄. 원화를 넣었으면 pending을 지운다 */
export function arrivedSkyArt(hasFile: (file: string) => boolean): SkyArt[] {
  return SKY_ART.filter(row => row.pending && hasFile(row.file ?? row.asset));
}
