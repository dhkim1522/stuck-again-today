// 장면 목록 (기획서 7장 "장면은 조건이 붙은 목록"). 그림은 docs/pixel/scene-*.js에 있고, 여기에는 이름과 조건만 적는다.
// 게임은 오늘의 조건에 맞는 장면 중 조건이 가장 많이 붙은(더 구체적인) 것을 고른다. 같으면 위에 있는 것.
// 장면을 더할 때는 이 목록에 한 줄 더하면 된다. 그 장소의 기본 장면(조건 없음)은 꼭 하나 있어야 한다.
//
// 지금 목록은 하루 흐름 시안(docs/pixel/day.src.html)의 시간표를 따른다.

import type { AccountMoodId, PlaceId, SeasonId, TimeOfDayId, WeatherId } from './conditions.ts';

export interface SceneRule {
  newStoryOnly?: true;
  /** 그림 이름 (docs/pixel의 PXScenes 열쇠) */
  scene: string;
  place: Exclude<PlaceId, 'bedroom'>;
  /** 화면 위 시계 아래에 쓰는 장소 이름. 없으면 시간표의 장소 이름 */
  label?: string;
  /** 그날 시각 범위 [from, to) (0시부터 센 분). 여러 개면 그중 하나 */
  minutes?: [number, number][];
  timeOfDay?: TimeOfDayId[];
  season?: SeasonId[];
  weather?: WeatherId[];
  account?: AccountMoodId[];
  /** 특별한 날 id (conditions.ts의 SPECIAL_DAYS) 중 하나 */
  special?: string[];
  /**
   * 갈림길로 바뀐 판 (src/data/milestones.ts의 scene). 집 장면은 home 판(예: 'tworoom'), 출퇴근은 commute 판(예: 'car')과 견준다.
   * 판을 고른 사람에게는 이 줄이 붙은 장면이 먼저 나온다. 그 판의 그림이 아직 없으면 기본 장면이 나온다
   */
  variant?: string;
  /**
   * 하늘이 이 때일 때만 (src/engine/scenes.ts의 skyAt: 해 뜬 뒤 낮, 맑은 날의 노을, 그 밖의 밤). 조건 수에는 넣지 않는다.
   * 집·골목·차가 같은 순간에 같은 하늘을 보이게 하는 문이다. 밤 골목 줄에는 모두 'night'를 붙여 낮·노을 골목과 겹치지 않게 한다
   */
  sky?: SkyId[];
  /** 갈림길로 바뀐 판이 아닐 때만 (그림이 기본 판의 방이라 투룸으로 이사했으면 평소 장면이 나온다) */
  baseOnly?: true;
  /**
   * 가까이 잡은 특별 장면의 때 (src/ui/moments.ts): 'upperDay' 상한가 날, 'bigLoss' 크게 물린 날(-7%), 'bigWin' 대박 날(+7%), 'payday' 월급날,
   * 'marginCall' 신용으로 산 주식이 아침에 강제로 팔린 날(반대매매), 'bankrupt' 파산이 정해진 밤, 'rebuy' 빚을 갚고 처음 다시 산 뒤의 아침.
   * 겹치면 그 순서가 먼저이고, 같은 특별 장면은 7거래일 안에 다시 나오지 않는다. 장소는 퇴근길·밤의 집을 권한다
   */
  moment?: ('bankrupt' | 'upperDay' | 'bigLoss' | 'bigWin' | 'rebuy' | 'payday' | 'marginCall')[];
  /**
   * (지금은 쓰지 않음: 폰 모드 버튼을 2026-11-14에 없앴다. 다시 쓸 때를 위해 값은 둔다)
   * 폰 모드의 작은 장면 창(맨 위 80px)에 보일 높이. 장면(화면 높이 844px)을 위로 얼마나 올리나(px, 음수).
   * 주인공의 머리와 어깨가 창 가운데에 오게 잡는다. 없으면 FOCUS_DEFAULT
   */
  focus?: number;
  /**
   * 결산 카드(V3-1)의 붙인 사진으로 쓸 때 잘라 낼 자리 [x, y] (칸). 장면(195×422)에서 168×108칸을 잘라 6배로 붙인다.
   * 없으면 CARD_DEFAULT. 이름 뒤에 Two·Car를 붙인 판은 붙이기 전 이름의 줄을 따르고,
   * 차 안(이름 끝 Car)인데 그 줄에 card가 없으면 CARD_CAR
   */
  card?: [number, number];
  /** 결산 카드 사진 아래에 날짜 뒤로 쓰는 말. 없으면 날씨에 따라 "비 오는 퇴근길 / 눈 오는 퇴근길 / 퇴근길" */
  cardCap?: string;
  /**
   * 이 원화(src/assets/redesign/scenes/<art>.png, 하늘 판 표 src/ui/skyArt.ts)가 들어 있을 때만 고르는 줄. 원화를 받는 동안 그 줄을 건너뛰어
   * 평소 장면이 나오고, 특별 장면이면 그날을 본 것으로 세지 않는다. 엔진은 그림을 모르니 게임 화면이 그림이 있는 줄만 넘긴다(src/ui/sceneRedesign.ts의 SHOWN_SCENES)
   */
  art?: string;
}

/** 폰 모드 작은 창의 기본 높이 (낮 골목 시안 값) */
export const FOCUS_DEFAULT = -540;

/** 결산 카드 사진의 기본 자르는 자리 (퇴근길 거리) */
export const CARD_DEFAULT: [number, number] = [14, 198];

/** 차 안 장면의 자르는 자리 (앞차·네온 간판·폰의 종목과 등락. 기본 자리는 계기판이라 어둡다) */
export const CARD_CAR: [number, number] = [14, 92];

const h = (hh: number, mm = 0) => hh * 60 + mm;

/** 회사에서 책상 대신 화장실 칸(officeStall)이 나오는 때 [from, to). 새 판 생활 카드는 재직 중 이때 열지 않는다(engine/account/lifeCardTime.ts) */
export const OFFICE_STALL_MINUTES: [number, number][] = [[h(10, 40), h(11)], [h(14, 10), h(14, 30)]];
/** 하늘의 때: 해 뜬 뒤 낮, 맑은 날의 노을, 그 밖(해 뜨기 전·노을 끝 뒤)은 밤 */
export type SkyId = 'day' | 'dusk' | 'night';
/** 해 뜨는 시각. 봄·여름·가을은 05:00, 겨울(12~2월)은 07:30이다. 그 전은 밤이다 */
export const SUNRISE: Record<SeasonId, number> = { spring: h(5), summer: h(5), autumn: h(5), winter: h(7, 30) };
/** 봄·여름·가을 아침 골목(L1·L2)의 끝. 그 뒤 낮은 낮 골목이다 */
export const MORNING_ALLEY_TO = h(9);
/**
 * 노을 시각 [from, to) (2.1 그림 D11·D12, 설명서 docs/game-2.0/revamp/6-art-briefs.md). 맑은 날에만 노을 방이 나오고,
 * 흐림·비·눈인 날은 노을 없이 흐린 낮 방이 이 시각 끝까지 이어진 뒤 밤 방이 된다. 휴대폰 그림 고르기(src/ui/phoneArt.ts)도 이 표로 저녁을 가른다
 */
export const DUSK: Record<SeasonId, [number, number]> = {
  spring: [h(17, 50), h(18, 40)],
  summer: [h(18, 40), h(19, 40)],
  autumn: [h(17, 50), h(18, 40)],
  winter: [h(16, 50), h(17, 40)],
};
const DAY_FROM = h(7, 30);
/** 계절 묶음별 집에 있는 낮 (맑음: 노을 전까지, 흐림·비·눈: 노을이 끝날 때까지) */
const HOME_DAY_SEASONS: SeasonId[][] = [['spring', 'autumn'], ['summer'], ['winter']];
const homeDayRules = (scene: (season: SeasonId[]) => string, weather: WeatherId): SceneRule[] => HOME_DAY_SEASONS.map(season => ({
  scene: scene(season), place: 'home', season, weather: [weather], focus: -456,
  minutes: [[DAY_FROM, DUSK[season[0]!][weather === 'clear' ? 0 : 1]]],
}));

const NIGHT: SkyId[] = ['night'];
const WARM: SeasonId[] = ['spring', 'summer', 'autumn'];
const ALL_SEASONS: SeasonId[] = [...WARM, 'winter'];
/** 골목 계절 판의 이름 (밤 골목과 같다). 가을은 은행잎 특별일에만 Autumn이 붙는다 */
const STREET_SEASON: Record<SeasonId, string> = { spring: 'Spring', summer: 'Summer', autumn: '', winter: 'Winter' };
/** 퇴근길 편의점 계산대가 나오는 시각 [from, to) */
export const STORE_MINUTES: [number, number] = [h(18, 35), h(18, 50)];
/** 편의점 유리문 밖의 판: [이름의 하늘·날씨, 날씨, 하늘(없으면 아무 때나)] */
type StoreLook = [tag: string, weather: WeatherId[], sky?: SkyId[]];
/** 봄·여름·가을. 맑은 날은 노을(여름 18:35~18:40의 낮도 노을 판), 노을이 끝나면 밤이다. 흐림·비는 골목처럼 노을 끝까지 낮이다 */
const STORE_WARM: StoreLook[] = [
  ['Dusk', ['clear'], ['day', 'dusk']],
  ['Night', ['clear', 'cloudy'], NIGHT],
  ['Day', ['cloudy'], ['day']],
  ['DayRain', ['rain'], ['day']],
  ['Rain', ['rain'], NIGHT],
];
/**
 * 퇴근길 편의점 계산대의 판 [이름의 계절, 계절, 판] (2.1 그림 T1-1~T6-2, 연결 표 src/ui/skyArt.ts). 장면 줄과 67세 가게 알바(src/ui/ShiftScene.tsx)가 함께 쓴다.
 * 겨울 18:35는 노을(16:50~17:40)이 끝난 밤이라 하늘을 가르지 않는다. 봄·가을은 이름에 계절을 붙이지 않는다(가게 안이 같다)
 */
export const STORE_COUNTER: [seasonTag: string, season: SeasonId[], looks: StoreLook[]][] = [
  ['', ['spring', 'autumn'], STORE_WARM],
  ['Summer', ['summer'], STORE_WARM],
  ['Winter', ['winter'], [['Night', ['clear', 'cloudy']], ['Snow', ['snow']], ['Rain', ['rain']]]],
];
/**
 * 해 뜬 뒤 낮과 노을의 골목 (2.1 그림 L1~L11, 설명서 docs/game-2.0/revamp/6-art-briefs.md). 퇴근길과 거리 카드가 함께 쓴다.
 * [이름 앞부분, 하늘, 날씨, 계절, 해 뜬 뒤~09:00만]. 노을은 맑은 날에만 있고, 흐림·비·눈은 노을이 끝날 때까지 낮 골목이다.
 * 원화가 아직 없는 이름은 src/ui/skyArt.ts가 지금 있는 원화로 물러나게 한다
 */
const DAY_STREETS: [string, SkyId, WeatherId, SeasonId[], boolean][] = [
  ['morningAlley', 'day', 'clear', WARM, true],
  ['morningAlleyRain', 'day', 'rain', WARM, true],
  ['dayAlley', 'day', 'clear', ALL_SEASONS, false],
  ['dayAlleyCloudy', 'day', 'cloudy', ALL_SEASONS, false],
  ['dayAlleyRain', 'day', 'rain', ALL_SEASONS, false],
  ['dayAlleySnow', 'day', 'snow', ALL_SEASONS, false],
  ['duskAlley', 'dusk', 'clear', ALL_SEASONS, false],
];
/**
 * 밤 골목처럼 물린 날(Bad), 은행잎(Autumn), 연말(Xmas) 판의 이름을 붙인다. 특별일 줄은 계절 조건 없이 그날로만 가린다
 * (은행잎은 늘 가을, 연말은 늘 겨울). 18:35~18:50 편의점(시각·계절·날씨, 물린 날은 넷)은 이 줄들보다 조건이 많거나 같고 위에 있어 늘 이긴다.
 * 같은 점수면 먼저 나온 줄이 이기므로 특별일 줄을 평소 줄보다 앞에 둔다
 */
const dayStreetRules = (): SceneRule[] => DAY_STREETS.flatMap(([name, sky, weather, seasons, morning]) => seasons.flatMap(season => {
  const days: [string | undefined, string][] = [
    ...(season === 'autumn' ? [['ginkgo', 'Autumn'] as [string, string]] : []),
    ...(season === 'winter' ? [['yearEnd', weather === 'snow' ? 'Xmas' : 'WinterXmas'] as [string, string]] : []),
    [undefined, weather === 'snow' ? '' : STREET_SEASON[season]],
  ];
  return days.flatMap(([special, tag]) => [false, true].map((stuck): SceneRule => ({
    scene: stuck ? `${name}${tag.replace(/Xmas$/, '')}Bad${tag.endsWith('Xmas') ? 'Xmas' : ''}` : `${name}${tag}`,
    place: 'commuteHome', label: '퇴근길', sky: [sky], weather: [weather],
    ...(special ? { special: [special] } : { season: [season] }),
    ...(morning ? { minutes: [[SUNRISE[season], MORNING_ALLEY_TO]] as [number, number][] } : {}),
    ...(stuck ? { account: ['stuck'] as AccountMoodId[] } : {}),
    focus: -452,
  })));
}));

export const SCENES: SceneRule[] = [
  // 가까이 잡은 특별 장면 (V2-4, 1인칭, docs/pixel/scene-special.js). 때(moment)는 src/ui/moments.ts가 정한다.
  // moment가 붙은 줄은 조건 수와 상관없이 그날 늘 먼저 고른다(src/engine/scenes.ts). 상한가 밤 골목과 월급날 책상은 겨울 판이 따로 있어 계절로 가른다
  // 상한가 날 퇴근길은 그 순간의 하늘(sky)에 맞춘다. 밤(노을 끝 뒤)은 큰 금빛 달과 별똥별이 뜬 맑은 골목(겨울은 잎 진 가지 판 A1-6),
  // 봄·여름·가을 맑은 날의 노을 시각은 노을 속 큰 금빛 달(A1-5, 원화가 있을 때만. 겨울 노을은 퇴근 전에 끝난다). 낮 하늘(여름 18:00~18:40, 흐린 날의 노을 끝 전)은 평소 골목이고,
  // 그날 밤 집의 치킨(specialJackpot)으로 이어진다. 하늘이 맞지 않아 평소 골목이 나온 퇴근길은 상한가 장면을 본 것으로 세지 않는다
  // 새 판의 비 오는 밤에는 젖은 골목 또는 차 안, 겨울 눈길에는 걸을 때만 눈 쌓인 골목을 쓴다.
  { scene: 'specialLimitUpRain', newStoryOnly: true, place: 'commuteHome', label: '퇴근길', moment: ['upperDay'], weather: ['rain'], sky: NIGHT, art: 'specialLimitUpRain', card: [14, 106] },
  { scene: 'specialLimitUpSnowWinter', newStoryOnly: true, place: 'commuteHome', label: '퇴근길', moment: ['upperDay'], season: ['winter'], weather: ['snow'], sky: NIGHT, baseOnly: true, art: 'specialLimitUpSnowWinter', card: [14, 106] },
  { scene: 'specialLimitUp', place: 'commuteHome', label: '퇴근길', moment: ['upperDay'], season: ['spring', 'summer', 'autumn'], weather: ['clear', 'cloudy'], sky: NIGHT, card: [14, 106] },
  { scene: 'specialLimitUpWinter', place: 'commuteHome', label: '퇴근길', moment: ['upperDay'], season: ['winter'], weather: ['clear', 'cloudy'], sky: NIGHT, card: [14, 106] },
  { scene: 'specialLimitUpDusk', place: 'commuteHome', label: '퇴근길', moment: ['upperDay'], season: WARM, weather: ['clear'], sky: ['dusk'], art: 'specialLimitUpDusk', card: [14, 106] },
  // 월급날은 밤의 집 책상(급여봉투와 도시락)이다. 비 오는 밤은 비 젖은 창의 기존 원화, 비 안 오는 밤은 S1-1, 눈 오는 밤은 S1-1 창 안에 눈을 덧그린다(S1-1이 있을 때만).
  // 07:00 아침 방(그날 아침에 월급이 들어와도)은 평소 장면이다. 투룸은 책상만 보이는 같은 그림이다(대박 날처럼 Two 판을 따로 두지 않는다)
  ...([
    ['specialPayday', ['rain'], WARM],
    ['specialPaydayWinter', ['rain'], ['winter']],
    ['specialPaydayClear', ['clear', 'cloudy'], WARM, 'specialPaydayClear'],
    ['specialPaydayClearWinter', ['clear', 'cloudy'], ['winter'], 'specialPaydayClear'],
    ['specialPaydaySnow', ['snow'], undefined, 'specialPaydayClear'],
  ] as [string, WeatherId[], SeasonId[] | undefined, string?][]).map(([scene, weather, season, art]): SceneRule => ({
    scene, place: 'home', moment: ['payday'], weather, ...(season ? { season } : {}), ...(art ? { art } : {}), sky: NIGHT,
    minutes: [[h(12), h(30)]], card: [27, 146], cardCap: '월급 들어온 밤',
  })),
  // 크게 물린 날·대박 날·반대매매 날·파산한 밤의 집은 밤 그림이라 월급날처럼 그 순간의 하늘이 밤(노을 끝 뒤)일 때만 나온다.
  // 집에 있는 낮과 노을(무직·은퇴한 낮, 여름 19:00~19:40)과 07:00 아침 방에는 평소 방이 나오고, 그때는 그 특별 장면을 본 것으로 세지 않는다
  { scene: 'specialBigLoss', place: 'home', moment: ['bigLoss'], sky: NIGHT, minutes: [[h(12), h(30)]], card: [27, 162], cardCap: '밤, 천장' },
  // 대박 날(+7%)과 상한가 날의 집은 같은 치킨 그림이다. 겨울은 잎 진 창밖의 겨울밤 판(J1-1)이고, 눈·비는 그 창 안에 덧그린다
  ...([
    ['specialJackpot', WARM, undefined],
    ['specialJackpotSnow', undefined, ['snow']],
    ['specialJackpotRainWinter', ['winter'], ['rain']],
    ['specialJackpotWinter', ['winter'], undefined],
  ] as [string, SeasonId[] | undefined, WeatherId[] | undefined][]).map(([scene, season, weather]): SceneRule => ({
    scene, place: 'home', moment: ['bigWin', 'upperDay'], ...(season ? { season } : {}), ...(weather ? { weather } : {}),
    sky: NIGHT, minutes: [[h(12), h(30)]], card: [0, 82], cardCap: '치킨 시킨 밤',
  })),
  // 반대매매 날 밤의 책상. 비 오는 봄·여름·가을 밤은 기존 원화, 비 안 오는 밤은 M1-1, 겨울밤은 M2-1(눈은 창 안에 덧그린다), 겨울 비 밤은 M3-1
  ...([
    ['specialMarginCall', WARM, ['rain']],
    ['specialMarginCallClear', WARM, ['clear', 'cloudy']],
    ['specialMarginCallSnow', undefined, ['snow']],
    ['specialMarginCallRainWinter', ['winter'], ['rain']],
    ['specialMarginCallWinter', ['winter'], ['clear', 'cloudy']],
  ] as [string, SeasonId[] | undefined, WeatherId[]][]).map(([scene, season, weather]): SceneRule => ({
    scene, place: 'home', moment: ['marginCall'], ...(season ? { season } : {}), weather,
    sky: NIGHT, minutes: [[h(12), h(30)]], card: [14, 196], cardCap: '컵라면 저녁',
  })),
  // 재기 기록(src/engine/recovery.ts)의 파산한 밤과 처음 다시 산 뒤의 아침. 원룸 책상(homeNight와 같은 방)이라 투룸에서는 평소 장면이다.
  // 파산한 밤은 놓치지 않게 비·눈 오는 밤에도 나오고 창에 날씨만 덧그린다. 겨울밤은 잎 진 창밖의 겨울 판(B1-1)이고 비·눈도 그 창에 덧그린다.
  // 눈 줄을 겨울 줄보다 위에 둬서 같은 점수면 눈이 이긴다
  { scene: 'specialBankrupt', place: 'home', moment: ['bankrupt'], sky: NIGHT, minutes: [[h(12), h(30)]], baseOnly: true },
  { scene: 'specialBankruptRain', place: 'home', moment: ['bankrupt'], weather: ['rain'], sky: NIGHT, minutes: [[h(12), h(30)]], baseOnly: true },
  { scene: 'specialBankruptSnow', place: 'home', moment: ['bankrupt'], weather: ['snow'], sky: NIGHT, minutes: [[h(12), h(30)]], baseOnly: true },
  { scene: 'specialBankruptRainWinter', place: 'home', moment: ['bankrupt'], season: ['winter'], weather: ['rain'], sky: NIGHT, minutes: [[h(12), h(30)]], baseOnly: true },
  { scene: 'specialBankruptWinter', place: 'home', moment: ['bankrupt'], season: ['winter'], sky: NIGHT, minutes: [[h(12), h(30)]], baseOnly: true },
  // 다시 산 아침은 맑거나 흐린 아침까지 미룬다. 봄·여름·가을 맑은 아침은 해 든 기존 원화, 흐린 아침은 R2-1, 겨울(07:00~07:30은 해 뜨기 전)은 R1-1
  { scene: 'specialRebuy', place: 'home', moment: ['rebuy'], minutes: [[h(7), h(7, 30)]], season: WARM, weather: ['clear'], baseOnly: true },
  { scene: 'specialRebuyCloudy', place: 'home', moment: ['rebuy'], minutes: [[h(7), h(7, 30)]], season: WARM, weather: ['cloudy'], baseOnly: true },
  { scene: 'specialRebuyWinter', place: 'home', moment: ['rebuy'], minutes: [[h(7), h(7, 30)]], season: ['winter'], weather: ['clear', 'cloudy'], baseOnly: true },
  // 집: 아침은 이불 속 1인칭, 저녁부터는 방 안 책상
  { scene: 'homeNight', place: 'home', focus: -456 },
  { scene: 'wakeMorning', place: 'home', minutes: [[h(7), h(7, 30)]], focus: -536 },
  // 비 오는 아침 (2.1, 원화 wakeMorningRain·wakeMorningTwoRain): 햇살·노을 없이 흐린 빛에 젖은 창. 계절 판(…RainSpring 등)이 없는 가을·겨울 비도 이 줄이 맑은 아침 방을 이긴다
  { scene: 'wakeMorningRain', place: 'home', minutes: [[h(7), h(7, 30)]], weather: ['rain'], focus: -536 },
  // 집에 있는 낮 (2.1, 원화 homeDay·homeDayWinter·homeDayCloudy): 무직이거나 은퇴해 평일 낮에도 집이면 07:30부터 낮 방이다.
  // 맑으면 해 드는 방(겨울은 잎 없는 창밖의 homeDayWinter)이 노을 전까지, 그다음 노을 방(homeDusk)이 노을 끝까지 나온다.
  // 흐림·비·눈은 흐린 방이 노을 끝까지 이어진다(비·눈은 창 안에 날씨를 덧그린다). 그 뒤는 밤 방이다. 시각은 위 DUSK 표를 따른다.
  // 시각·계절·날씨 세 조건이라 밤의 계절·날씨 판(조건 하나~둘)을 이긴다. 투룸은 게임이 이름 뒤에 Two를 붙인다(homeDayWinterTwo·homeDuskTwo)
  ...homeDayRules(season => season.includes('winter') ? 'homeDayWinter' : 'homeDay', 'clear'),
  // 겨울 노을 방은 잎 진 창밖의 겨울 판(2.1 그림 H3·H4, src/ui/skyArt.ts)이다
  ...HOME_DAY_SEASONS.map((season): SceneRule => ({
    scene: season.includes('winter') ? 'homeDuskWinter' : 'homeDusk', place: 'home', season, weather: ['clear'], minutes: [DUSK[season[0]!]], focus: -456,
  })),
  // 겨울의 흐림·비는 잎 없는 창밖의 흐린 방(2.1 그림 D13·D14, 이름의 Winter). 눈은 이름이 homeDaySnow라도 같은 겨울 방이다(src/ui/skyArt.ts)
  ...homeDayRules(season => season.includes('winter') ? 'homeDayCloudyWinter' : 'homeDayCloudy', 'cloudy'),
  ...homeDayRules(season => season.includes('winter') ? 'homeDayRainWinter' : 'homeDayRain', 'rain'),
  ...homeDayRules(() => 'homeDaySnow', 'snow'),
  // 집의 겨울 (2026-11-15): 창밖 지붕에 눈과 유리의 성에, 바닥의 전기난로(밤), 초록 겨울 이불(아침), 책상 위 귤. 눈 오는 날은 흐린 하늘에 눈이 내린다.
  // 눈 줄을 겨울 줄보다 위에 둬서 같은 점수면 눈이 이긴다. 투룸은 게임이 이름 뒤에 Two를 붙인다(homeNightSnowTwo 등, 모두 그려 두었다)
  // 2.1 원화는 겨울밤 방(H1·H2)과 해 뜨기 전 겨울 새벽 방(H5·H6)이다. 겨울 비 오는 밤과 겨울 눈 오는 아침은 그 판의 창 안에 비·눈을 덧그린다(이름의 Rain·Snow).
  // 겨울 비 오는 아침은 잎 진 창밖의 비 오는 아침 방(2.1 그림 K1·K2)이고 빗줄기는 창 안에 덧그린다. 시각·계절·날씨 세 조건이라 비 오는 아침 방(wakeMorningRain)을 이긴다
  { scene: 'wakeMorningRainWinter', place: 'home', minutes: [[h(7), h(7, 30)]], season: ['winter'], weather: ['rain'], focus: -536 },
  { scene: 'homeNightSnow', place: 'home', weather: ['snow'], focus: -456 },
  { scene: 'homeNightRainWinter', place: 'home', season: ['winter'], weather: ['rain'], focus: -456 },
  { scene: 'homeNightWinter', place: 'home', season: ['winter'], focus: -456 },
  { scene: 'wakeMorningSnowWinter', place: 'home', minutes: [[h(7), h(7, 30)]], season: ['winter'], weather: ['snow'], focus: -536 },
  { scene: 'wakeMorningSnow', place: 'home', minutes: [[h(7), h(7, 30)]], weather: ['snow'], focus: -536 },
  { scene: 'wakeMorningWinter', place: 'home', minutes: [[h(7), h(7, 30)]], season: ['winter'], focus: -536 },
  // 집의 봄 (2026-11-15): 창 왼쪽 위로 들어온 마당 벚나무 가지와 날리는 꽃잎(밤·아침 같은 가지), 봄비 아침은 흐린 빛에 유리를 타고 흐르는 빗줄기. 투룸 판(…Two)도 그려 두었다
  { scene: 'homeNightSpring', place: 'home', season: ['spring'], focus: -456 },
  { scene: 'wakeMorningRainSpring', place: 'home', minutes: [[h(7), h(7, 30)]], season: ['spring'], weather: ['rain'], focus: -536 },
  { scene: 'wakeMorningSpring', place: 'home', minutes: [[h(7), h(7, 30)]], season: ['spring'], focus: -536 },
  // 집의 장마 (2026-11-16, 여름의 비 오는 날): 창밖만 바뀐다. 밤은 도시 불빛에 물든 비구름·물안개·유리의 물방울·아랫단의 김, 아침은 벚나무 없는 비 오는 창에 굵은 비. 투룸 판(…Two)도 그려 두었다
  { scene: 'homeNightRainSummer', place: 'home', season: ['summer'], weather: ['rain'], focus: -456 },
  { scene: 'wakeMorningRainSummer', place: 'home', minutes: [[h(7), h(7, 30)]], season: ['summer'], weather: ['rain'], focus: -536 },
  // 집의 맑은 여름 (2026-11-16, 비 아닌 여름날. 장마 줄이 위에 있어 비 오는 날은 장마 판이 이긴다): 밤은 난로 자리의 선풍기(고개를 젓는다)와 모기향, 아침은 얇은 홑이불·센 아침 해·유리에 붙은 매미. 투룸 판(…Two)도 그려 두었다
  { scene: 'homeNightSummer', place: 'home', season: ['summer'], focus: -456 },
  { scene: 'wakeMorningSummer', place: 'home', minutes: [[h(7), h(7, 30)]], season: ['summer'], focus: -536 },
  // 집의 가을 (2026-11-16, 특별일 ginkgo 10-20~11-10): 창밖만 바뀐다. 봄 벚나무 가지 자리의 마당 은행나무와 팔랑이며 떨어지는 잎(밤·아침 같은 가지), 비 오는 가을 아침은 젖은 잎과 흐린 빛. 투룸 판(…Two)도 그려 두었다
  { scene: 'homeNightAutumn', place: 'home', special: ['ginkgo'], focus: -456 },
  // 봄·가을 비 오는 밤의 방 (2026-12-26): 따로 그린 판이 없어 밤 방(원룸 homeNight, 투룸 homeNightTwo) 창 안에 비를 덧그린다(이름의 Rain, src/ui/sceneRedesign.ts).
  // 이 줄이 없으면 같은 시각 골목·편의점에 비가 와도 방 창밖은 맑은 밤이었다. 계절(또는 은행잎 철)과 날씨 두 조건이라 계절 판(조건 하나)을 이긴다.
  // 봄비에는 꽃잎을 그리지 않고(이름에 Rain), 은행잎 철의 비에는 은행잎이 함께 떨어진다(이름의 Autumn). 은행잎 철이 지난 가을 비는 비만 내린다.
  // 은행잎 줄과 가을 줄은 조건 수가 같아 위의 은행잎 줄이 먼저 이긴다. 특별 장면(파산한 밤 등, moment)은 늘 이 줄들보다 먼저다
  { scene: 'homeNightRainSpring', place: 'home', season: ['spring'], weather: ['rain'], focus: -456 },
  { scene: 'homeNightRainAutumn', place: 'home', special: ['ginkgo'], weather: ['rain'], focus: -456 },
  { scene: 'homeNightRain', place: 'home', season: ['autumn'], weather: ['rain'], focus: -456 },
  { scene: 'wakeMorningRainAutumn', place: 'home', minutes: [[h(7), h(7, 30)]], special: ['ginkgo'], weather: ['rain'], focus: -536 },
  { scene: 'wakeMorningAutumn', place: 'home', minutes: [[h(7), h(7, 30)]], special: ['ginkgo'], focus: -536 },
  // 은행잎 철이 지난 가을의 비 오는 아침 (2026-12-25): 따로 그린 판이 없어 같은 판을 쓴다. 이 줄이 없으면 비가 와도 맑은 창이 나왔다.
  // 은행잎 줄과 조건 수가 같아 위의 은행잎 줄이 먼저 이긴다. 제품 배경은 비 오는 아침 방(wakeMorningRain)이고 이름의 Rain으로 창에 비가 내린다(src/ui/sceneRedesign.ts)
  { scene: 'wakeMorningRainAutumn', place: 'home', minutes: [[h(7), h(7, 30)]], season: ['autumn'], weather: ['rain'], focus: -536 },
  // 출근길
  // 1인칭 출근길 (2026-11-15, docs/pixel/scene-subway-grip.js): 막 올라탄 만원 전철 안, 손잡이를 잡고 폰을 본다. 출근길 뒤쪽 15분(07:40의 기본 장면 확인과 겹치지 않게).
  // 비·눈 오는 날은 밖에서 잡은 전철 판이 그대로다(창밖 날씨를 따로 그리지 않아서). 차를 산 사람은 차 안 출근길 컷(…Car)이 나온다
  // 봄은 창밖 둑길의 벚나무와 스치는 꽃잎, 여름은 반팔(맨팔)·소나기구름·앞사람의 손풍기 (2026-11-16). 기본 판은 가을
  // 흐린 날은 이름에 Cloudy를 넣는다. 걸어서 가는 사람의 그림은 같은 전철 안이고, 차를 산 사람은 그 날씨의 차 안 낮 판이다(src/ui/skyArt.ts)
  ...(['clear', 'cloudy'] as WeatherId[]).flatMap(weather => ([['Spring', 'spring'], ['Summer', 'summer'], ['', 'autumn'], ['Winter', 'winter']] as [string, SeasonId][]).map(([tag, season]): SceneRule => ({
    scene: `subwayGrip${weather === 'cloudy' ? 'Cloudy' : ''}${tag}`, place: 'commute', label: '출근길', minutes: [[h(7, 45), h(8)]], season: [season], weather: [weather], focus: -306, card: [14, 90],
  }))),
  { scene: 'morningSubway', place: 'commute', label: '출근길', focus: -306 },
  { scene: 'morningSubwaySnow', place: 'commute', label: '출근길', weather: ['snow'], focus: -306 },          // 눈 오는 아침(겨울 옷)
  { scene: 'morningSubwayWinter', place: 'commute', label: '출근길', season: ['winter'], focus: -306 },      // 겨울 옷
  { scene: 'morningSubwaySpring', place: 'commute', label: '출근길', season: ['spring'], focus: -306 },      // 봄 (2026-11-15): 강 건너 둑길의 벚나무, 날리는 꽃잎
  { scene: 'morningSubwayRainSummer', place: 'commute', label: '출근길', season: ['summer'], weather: ['rain'], focus: -306 },   // 장마 (2026-11-16): 잿빛 하늘, 불어난 강, 뒤로 흐르는 비, 김 서린 창, 접은 우산. 차를 산 사람은 비 오는 아침의 차 안(…Car)
  { scene: 'morningSubwaySummer', place: 'commute', label: '출근길', season: ['summer'], focus: -306 },
  // 흐림·비 오는 아침의 전철 창밖 (2.1 그림 P2-1·P3-1, 겨울은 잎 진 나무의 P5-1·P6-1, src/ui/skyArt.ts). 계절과 날씨 두 조건이라 계절 판을 이긴다.
  // 봄은 이름의 Spring으로 꽃잎을, 은행잎 철은 Autumn으로 은행잎을 창 안에 덧그린다. 은행잎 줄은 같은 점수의 가을 줄보다 위에 둔다.
  // 겨울 맑은 아침(morningSubwayWinter)은 잎 진 새벽노을 판(P4-1), 눈 오는 아침(morningSubwaySnow)은 겨울 흐린 판에 눈을 덧그린다
  ...([
    ['Cloudy', 'cloudy'],
    ['Rain', 'rain'],
  ] as [string, WeatherId][]).flatMap(([tag, weather]): SceneRule[] => [
    { scene: `morningSubway${tag}Spring`, place: 'commute', label: '출근길', season: ['spring'], weather: [weather], focus: -306 },
    ...(weather === 'rain' ? [] : [{ scene: `morningSubway${tag}Summer`, place: 'commute' as const, label: '출근길', season: ['summer'] as SeasonId[], weather: [weather], focus: -306 }]),
    { scene: `morningSubway${tag}Autumn`, place: 'commute', label: '출근길', special: ['ginkgo'], weather: [weather], focus: -306 },
    { scene: `morningSubway${tag}`, place: 'commute', label: '출근길', season: ['autumn'], weather: [weather], focus: -306 },
    { scene: `morningSubway${tag}Winter`, place: 'commute', label: '출근길', season: ['winter'], weather: [weather], focus: -306 },
  ]),
  // 가을 은행나무 (10-20~11-10, 특별일 ginkgo): 둑길 은행나무 줄. 차를 산 사람은 같은 둑길이 보이는 차 안 가을 판(이름 뒤 Car, 2026-11-16)
  { scene: 'morningSubwayAutumn', place: 'commute', label: '출근길', special: ['ginkgo'], focus: -306 },
  // 회사: 책상(아침·한낮·노을로 빛이 바뀐다), 가끔 화장실 칸
  { scene: 'dayOffice', place: 'office', focus: -556 },
  // 화장실 칸은 날씨와 상관없는 칸 안이라 날씨를 모두 적어 둔다(조건 두 개). 그래서 같은 점수인 날씨별 사무실 줄보다 위에 있는 이 줄이 이긴다
  { scene: 'officeStall', place: 'office', label: '화장실', minutes: OFFICE_STALL_MINUTES, weather: ['clear', 'cloudy', 'rain', 'snow'], focus: -306 },
  { scene: 'deskSneak', place: 'office', minutes: [[h(13, 30), h(13, 50)], [h(15, 40), h(16)]], focus: -400 },   // 1인칭: 책상 아래로 몰래 보는 폰
  // 아침·저물녘 빛은 맑은 날의 햇빛이다. 흐림·비·눈인 날은 아래 날씨별 사무실이 하루 내내 나온다.
  // 저물녘은 노을 표(DUSK)의 맑은 노을 시각(sky)에만이다: 봄·가을 17:50~18:00, 겨울 16:50~17:40. 여름 노을(18:40~)은 퇴근 뒤라 사무실에 없다
  { scene: 'morningOffice', place: 'office', minutes: [[h(8), h(11)]], weather: ['clear'], focus: -556 },
  { scene: 'duskOffice', place: 'office', minutes: [[h(16, 30), h(18)]], sky: ['dusk'], focus: -556 },
  // 겨울의 사무실 (2026-11-15): 의자에 건 흰 롱패딩과 초록 목도리, 유리 아랫단의 김 서림. 2.1 원화는 맑은 낮(H7)과 노을(W5)이다
  { scene: 'dayOfficeWinter', place: 'office', season: ['winter'], focus: -556 },
  { scene: 'morningOfficeWinter', place: 'office', minutes: [[h(8), h(11)]], season: ['winter'], weather: ['clear'], focus: -556 },
  { scene: 'duskOfficeWinter', place: 'office', minutes: [[h(16, 30), h(18)]], season: ['winter'], sky: ['dusk'], focus: -556 },
  // 책상 아래로 보는 폰도 사무실 책상 원화라 겨울에는 겨울 사무실(2.1 그림 H7)이다
  { scene: 'deskSneakWinter', place: 'office', minutes: [[h(13, 30), h(13, 50)], [h(15, 40), h(16)]], season: ['winter'], focus: -400 },
  // 봄의 회사 (2026-11-15): 창밖 건물 사이 길가의 벚나무 셋과 유리 앞을 지나는 꽃잎, 달력은 4월. 방 안은 그대로
  { scene: 'dayOfficeSpring', place: 'office', season: ['spring'], focus: -556 },
  { scene: 'morningOfficeSpring', place: 'office', minutes: [[h(8), h(11)]], season: ['spring'], weather: ['clear'], focus: -556 },
  { scene: 'duskOfficeSpring', place: 'office', minutes: [[h(16, 30), h(18)]], season: ['spring'], sky: ['dusk'], focus: -556 },
  // 맑은 여름의 사무실 (2026-11-16): 한낮 창밖은 짙은 하늘에 높이 솟은 소나기구름, 유리에 붙은 매미, 책상에 아이스커피와 작은 선풍기, 반팔 티. 달력은 8월
  { scene: 'dayOfficeSummer', place: 'office', season: ['summer'], focus: -556 },
  { scene: 'morningOfficeSummer', place: 'office', minutes: [[h(8), h(11)]], season: ['summer'], weather: ['clear'], focus: -556 },
  // 가을의 회사 (2026-11-16, 특별일 ginkgo): 봄 벚나무 자리의 길가 가로수 셋이 노란 은행나무, 유리 앞으로 팔랑이며 떨어지는 은행잎. 달력은 10월. 방 안은 그대로
  { scene: 'dayOfficeAutumn', place: 'office', special: ['ginkgo'], focus: -556 },
  { scene: 'morningOfficeAutumn', place: 'office', minutes: [[h(8), h(11)]], special: ['ginkgo'], weather: ['clear'], focus: -556 },
  { scene: 'duskOfficeAutumn', place: 'office', minutes: [[h(16, 30), h(18)]], special: ['ginkgo'], sky: ['dusk'], focus: -556 },
  // 날씨별 사무실 (2.1 그림 W1~W4, src/ui/skyArt.ts): 흐림·비·눈인 날은 하루 내내 흐린 창이다. 계절 줄(조건 하나)과 은행잎 줄보다 조건이 많아(계절과 날씨) 이긴다.
  // 비 판(W2·W4)은 빗줄기가 그려진 원화다. 눈은 겨울 흐린 판(W3) 창 안에 덧그린다(이름의 Snow). 파일이 빠지면 물러난 지금 사무실에 비·눈을 덧그린다
  { scene: 'dayOfficeCloudy', place: 'office', season: WARM, weather: ['cloudy'], focus: -556 },
  { scene: 'dayOfficeRain', place: 'office', season: WARM, weather: ['rain'], focus: -556 },
  { scene: 'dayOfficeCloudyWinter', place: 'office', season: ['winter'], weather: ['cloudy'], focus: -556 },
  { scene: 'dayOfficeRainWinter', place: 'office', season: ['winter'], weather: ['rain'], focus: -556 },
  { scene: 'dayOfficeSnow', place: 'office', season: ['winter'], weather: ['snow'], focus: -556 },
  { scene: 'deskSneakCloudy', place: 'office', minutes: [[h(13, 30), h(13, 50)], [h(15, 40), h(16)]], season: WARM, weather: ['cloudy'], focus: -400 },
  { scene: 'deskSneakRain', place: 'office', minutes: [[h(13, 30), h(13, 50)], [h(15, 40), h(16)]], season: WARM, weather: ['rain'], focus: -400 },
  { scene: 'deskSneakCloudyWinter', place: 'office', minutes: [[h(13, 30), h(13, 50)], [h(15, 40), h(16)]], season: ['winter'], weather: ['cloudy'], focus: -400 },
  { scene: 'deskSneakRainWinter', place: 'office', minutes: [[h(13, 30), h(13, 50)], [h(15, 40), h(16)]], season: ['winter'], weather: ['rain'], focus: -400 },
  { scene: 'deskSneakSnow', place: 'office', minutes: [[h(13, 30), h(13, 50)], [h(15, 40), h(16)]], season: ['winter'], weather: ['snow'], focus: -400 },
  // 겨울 노을이 끝난 뒤(17:40) 18:00 퇴근까지는 바깥이 밤이다(W6). 날씨를 가리지 않고, 비·눈은 창 안에 덧그린다.
  // 봄·여름·가을의 사무실은 18:00 전에 밤이 되지 않는다(야근은 시간을 건너뛰어 사무실 장면이 나오지 않는다)
  { scene: 'nightOfficeWinter', place: 'office', minutes: [[DUSK.winter[1], h(18)]], season: ['winter'], weather: ['clear', 'cloudy'], focus: -556 },
  { scene: 'nightOfficeRainWinter', place: 'office', minutes: [[DUSK.winter[1], h(18)]], season: ['winter'], weather: ['rain'], focus: -556 },
  { scene: 'nightOfficeSnowWinter', place: 'office', minutes: [[DUSK.winter[1], h(18)]], season: ['winter'], weather: ['snow'], focus: -556 },
  // 퇴근길: 편의점 앞. 맑은 저녁이 기본이고 비 오는 날은 우산. 물린 날은 삼각김밥 하나
  // 1인칭 편의점 계산대 (2026-11-15, docs/pixel/scene-store-counter.js): 퇴근길에 들른 편의점, 점원이 삼각김밥을 찍는 동안 폰으로 종가를 본다. 15분(결산 카드가 그날 저녁 장면으로 삼는 18:30은 피했다).
  // 유리문 밖은 그 순간의 하늘과 날씨다(아래 STORE_COUNTER, 2.1 그림 T1-1~T6-2). 이름은 storeCounter + 계절 + 하늘·날씨 + 물린 날 Bad.
  // 시각·계절·날씨 세 조건(물린 날은 넷)이라 같은 때의 골목 줄을 이기고, 같은 점수인 연말 물린 날 골목보다 위에 있어 편의점이 나온다. 차를 산 사람도 같은 컷
  ...STORE_COUNTER.flatMap(([seasonTag, season, looks]) => looks.flatMap(([tag, weather, sky]) => [false, true].map((stuck): SceneRule => ({
    scene: `storeCounter${seasonTag}${tag}${stuck ? 'Bad' : ''}`, place: 'commuteHome', label: '편의점', minutes: [STORE_MINUTES], season, weather,
    ...(sky ? { sky } : {}), ...(stuck ? { account: ['stuck'] as AccountMoodId[] } : {}), card: [27, 240], cardCap: '퇴근길 편의점',
  })))),
  { scene: 'nightClear', place: 'commuteHome', label: '퇴근길', focus: -452 },
  { scene: 'nightClearBad', place: 'commuteHome', label: '퇴근길', sky: NIGHT, account: ['stuck'], focus: -452 },
  { scene: 'nightRain', place: 'commuteHome', label: '퇴근길', sky: NIGHT, weather: ['rain'], focus: -452 },
  { scene: 'nightRainBad', place: 'commuteHome', label: '퇴근길', sky: NIGHT, weather: ['rain'], account: ['stuck'], focus: -452 },
  // 봄 (2026-11-15): 왼쪽 위를 덮는 벚나무 가지(밤벚꽃), 길의 꽃잎, 날리는 꽃잎. 비 오는 봄밤도 같은 가지. 차를 산 사람은 보도의 벚나무와 보닛의 꽃잎이 보이는 차 안 봄 판(이름 뒤 Car, 그려 둠)
  { scene: 'nightSpring', place: 'commuteHome', label: '퇴근길', sky: NIGHT, season: ['spring'], focus: -452 },
  { scene: 'nightSpringBad', place: 'commuteHome', label: '퇴근길', sky: NIGHT, season: ['spring'], account: ['stuck'], focus: -452 },
  { scene: 'nightRainSpring', place: 'commuteHome', label: '퇴근길', sky: NIGHT, season: ['spring'], weather: ['rain'], focus: -452 },
  { scene: 'nightRainSpringBad', place: 'commuteHome', label: '퇴근길', sky: NIGHT, season: ['spring'], weather: ['rain'], account: ['stuck'], focus: -452 },
  // 장마 (2026-11-16, 여름의 비 오는 밤): 우산 행렬, 보도에 고인 물, 김 서린 가게 유리, 빗물받이에서 쏟아지는 물, 굵은 비. 차를 산 사람은 비 오는 차 안 컷(…Car로 이어 둠)
  { scene: 'nightRainSummer', place: 'commuteHome', label: '퇴근길', sky: NIGHT, season: ['summer'], weather: ['rain'], focus: -452 },
  { scene: 'nightRainSummerBad', place: 'commuteHome', label: '퇴근길', sky: NIGHT, season: ['summer'], weather: ['rain'], account: ['stuck'], focus: -452 },
  // 맑은 여름 (2026-11-16, 비 아닌 여름 저녁): 해가 길어 아직 밝은 노을 하늘, 펼친 파라솔, 아이스크림 냉동고와 수박, 치킨집의 선풍기, 해충 퇴치등, 반팔 행인, 반팔 티의 주인공. 차를 산 사람은 맑은 저녁의 차 안(…Car)
  { scene: 'nightSummer', place: 'commuteHome', label: '퇴근길', sky: NIGHT, season: ['summer'], focus: -452 },
  { scene: 'nightSummerBad', place: 'commuteHome', label: '퇴근길', sky: NIGHT, season: ['summer'], account: ['stuck'], focus: -452 },
  // 가을 은행나무 (10-20~11-10, 특별일 ginkgo): 봄 벚나무 자리의 은행나무 가지, 쌓인 잎. 차를 산 사람은 보도의 은행나무와 쓸려 모인 잎이 보이는 차 안 가을 판(이름 뒤 Car, 비 오는 밤 포함, 2026-11-16)
  { scene: 'nightAutumn', place: 'commuteHome', label: '퇴근길', sky: NIGHT, special: ['ginkgo'], focus: -452 },
  { scene: 'nightAutumnBad', place: 'commuteHome', label: '퇴근길', sky: NIGHT, special: ['ginkgo'], account: ['stuck'], focus: -452 },
  { scene: 'nightRainAutumn', place: 'commuteHome', label: '퇴근길', sky: NIGHT, special: ['ginkgo'], weather: ['rain'], focus: -452 },
  { scene: 'nightRainAutumnBad', place: 'commuteHome', label: '퇴근길', sky: NIGHT, special: ['ginkgo'], weather: ['rain'], account: ['stuck'], focus: -452 },
  // 겨울: 눈 오는 밤(눈이 쌓이고 눈사람이 서 있다. 물린 날은 머리에 눈이 쌓인다), 눈이 없는 날은 겨울 옷만
  { scene: 'nightSnow', place: 'commuteHome', label: '퇴근길', sky: NIGHT, weather: ['snow'], focus: -452 },
  { scene: 'nightSnowBad', place: 'commuteHome', label: '퇴근길', sky: NIGHT, weather: ['snow'], account: ['stuck'], focus: -452 },
  { scene: 'nightWinter', place: 'commuteHome', label: '퇴근길', sky: NIGHT, season: ['winter'], focus: -452 },
  { scene: 'nightWinterBad', place: 'commuteHome', label: '퇴근길', sky: NIGHT, season: ['winter'], account: ['stuck'], focus: -452 },
  { scene: 'nightRainWinter', place: 'commuteHome', label: '퇴근길', sky: NIGHT, season: ['winter'], weather: ['rain'], focus: -452 },
  { scene: 'nightRainWinterBad', place: 'commuteHome', label: '퇴근길', sky: NIGHT, season: ['winter'], weather: ['rain'], account: ['stuck'], focus: -452 },
  // 연말 (2026-11-15, special yearEnd = 12월 20일~31일): 편의점에 꼬마전구·리스·작은 트리, 눈사람에 산타 모자. 눈 줄을 위에 둬서 같은 점수면 눈이 이긴다.
  // 차를 산 사람은 게임이 이름 뒤에 Car를 붙이는데, 그 이름도 그려 두었다(차 안 컷 그대로)
  { scene: 'nightSnowXmas', place: 'commuteHome', label: '퇴근길', sky: NIGHT, weather: ['snow'], special: ['yearEnd'], focus: -452 },
  { scene: 'nightSnowBadXmas', place: 'commuteHome', label: '퇴근길', sky: NIGHT, weather: ['snow'], account: ['stuck'], special: ['yearEnd'], focus: -452 },
  { scene: 'nightWinterXmas', place: 'commuteHome', label: '퇴근길', sky: NIGHT, season: ['winter'], special: ['yearEnd'], focus: -452 },
  { scene: 'nightWinterBadXmas', place: 'commuteHome', label: '퇴근길', sky: NIGHT, season: ['winter'], account: ['stuck'], special: ['yearEnd'], focus: -452 },
  { scene: 'nightRainWinterXmas', place: 'commuteHome', label: '퇴근길', sky: NIGHT, season: ['winter'], weather: ['rain'], special: ['yearEnd'], focus: -452 },
  { scene: 'nightRainWinterBadXmas', place: 'commuteHome', label: '퇴근길', sky: NIGHT, season: ['winter'], weather: ['rain'], account: ['stuck'], special: ['yearEnd'], focus: -452 },
  // 해 뜬 뒤 낮과 노을의 골목 (위 DAY_STREETS). 밤 골목 줄은 sky: NIGHT라 겹치지 않고, 기본 장면 nightClear만 늘 맞는다.
  // 편의점보다 아래에 둬서 18:35~18:50에 점수가 같으면 편의점이 이긴다
  ...dayStreetRules(),
];

