// 휴대폰·고지서·명세서 그림을 카드가 열린 시각과 장소로 고른다 (2.1 그림 N1~N4, O1~O6, 설명서 docs/game-2.0/revamp/6-art-briefs.md).
// 이야기 카드는 그림 열쇠 하나(`messages`, `bills`)를 여러 곳에서 쓰고, 생활 카드도 같은 그림(lifeMessages·lifeBills·lifeFinance)을 빌려 쓴다.
// 카드마다 바꾸지 않고 여기 한 곳(phoneSceneAt)에서 고른다. 이야기 카드는 phoneArtAt(그림 주소), 생활 카드는 lifeCardArt(장면 이름)로 부른다.
import messagesArt from '../assets/events/lifeMessages.jpg';
import messagesHomeArt from '../assets/events/lifeMessagesHome.webp';
import messagesMorningArt from '../assets/events/lifeMessagesMorning.webp';
import messagesMorningWinterArt from '../assets/events/lifeMessagesMorningWinter.webp';
import messagesOfficeArt from '../assets/events/lifeMessagesOffice.webp';
import billsArt from '../assets/events/lifeBills.jpg';
import billsMorningArt from '../assets/events/lifeBillsMorningWarm.webp';
import billsMorningWinterArt from '../assets/events/lifeBillsMorningWinter.webp';
import type { PlaceId, SeasonId } from '../data/conditions.ts';
import { DUSK, SUNRISE } from '../data/scenes.ts';
import { eventImageUrl } from './watercolor.ts';

export type PhoneArtFamily = 'messages' | 'bills' | 'finance';

/** 갈래마다 고를 수 있는 판(장면 이름). 첫째가 지금 그림(밤 판)이다 */
export const PHONE_ART_SCENES = {
  // 휴대폰: 저녁 사무실 책상(지금 그림), 아침 식탁 N1(겨울 N1-3), 사무실 책상 N2, 은퇴 뒤 가을 거실 C10, 집 저녁·밤 식탁 N4-1(겨울 N4-2),
  // 출근길·퇴근길 골목 벤치의 낮빛 판과 밤 판(계절 구분 없음)
  messages: ['lifeMessages', 'lifeMessagesMorning', 'lifeMessagesMorningWinter', 'lifeMessagesOffice', 'lifeMessagesHome',
    'lifeMessagesHomeNight', 'lifeMessagesHomeNightWinter', 'lifeMessagesWayDay', 'lifeMessagesWayNight'],
  // 고지서: 밤 방 책상(지금 그림, 겨울 O6), 아침 책상 N3-4(겨울 N3-5), 사무실 월말 표 O1
  bills: ['lifeBills', 'lifeBillsWinter', 'lifeBillsMorningWarm', 'lifeBillsMorningWinter', 'lifeSheetsOffice'],
  // 명세서: 밤 책상(지금 그림, 겨울 O5), 사무실 낮 O2, 집 낮 O3(겨울 O4)
  finance: ['lifeFinance', 'lifeFinanceWinter', 'lifeFinanceOffice', 'lifeFinanceMorning', 'lifeFinanceMorningWinter'],
} as const satisfies Record<PhoneArtFamily, readonly string[]>;

// 이야기 카드가 가져다 쓰는 그림 주소. 그 밖의 판은 eventImageUrl로 찾고, 파일이 없으면 고르지 않는다(지금 그림이 나온다)
const IMPORTED: Record<string, string> = {
  lifeMessages: messagesArt, lifeMessagesHome: messagesHomeArt, lifeMessagesMorning: messagesMorningArt,
  lifeMessagesMorningWinter: messagesMorningWinterArt, lifeMessagesOffice: messagesOfficeArt,
  lifeBills: billsArt, lifeBillsMorningWarm: billsMorningArt, lifeBillsMorningWinter: billsMorningWinterArt,
};
const urlOf = (scene: string) => IMPORTED[scene] ?? eventImageUrl(scene);
const familyOf = new Map<string, PhoneArtFamily>();
const sceneOfUrl = new Map<string, string>();
for (const [family, scenes] of Object.entries(PHONE_ART_SCENES) as [PhoneArtFamily, readonly string[]][]) {
  for (const scene of scenes) {
    familyOf.set(scene, family);
    for (const url of [IMPORTED[scene], eventImageUrl(scene)]) if (url) sceneOfUrl.set(url, scene);
  }
}

const h = (hh: number, mm = 0) => hh * 60 + mm;
/** 사무실 휴대폰(N2)이 낮빛인 끝 시각. 그 뒤 사무실 휴대폰은 저녁 사무실 책상(지금 그림)이다 */
const OFFICE_DAY_TO = h(17, 30);

/** 그림 주소의 장면 이름. 휴대폰·고지서·명세서 갈래가 아니면 undefined다 */
export function phoneArtScene(url: string | undefined): string | undefined {
  return url ? sceneOfUrl.get(url) : undefined;
}

/** 그림이 휴대폰·고지서·명세서 갈래인가. 같은 갈래 안에서는 시각이 바뀌어도 카드를 연 때 그림을 둔다(BlindDateCard) */
export function phoneArtFamily(url: string | undefined): PhoneArtFamily | undefined {
  const scene = url && sceneOfUrl.get(url);
  return scene ? familyOf.get(scene) : undefined;
}

/**
 * 장면 이름(scene)의 갈래에서 연 때와 곳에 맞는 판을 고른다. 갈래가 아닌 그림은 그대로 돌려준다.
 * 해 뜨는 시각은 장면의 하늘과 같은 SUNRISE 표(봄·여름·가을 05:00, 겨울 07:30), 노을 끝은 DUSK 표의 둘째 값(봄·가을 18:40, 여름 19:40, 겨울 17:40)이다.
 * 해 뜨기 전과 자정 뒤(24시 넘은 분)는 밤이다. 장소는 장면과 같은 판정(scenePlace, src/ui/earlyRetirement.ts)으로 부르는 쪽이 넘긴다.
 * 창이 보이는 판은 그 순간 창밖과 같은 빛이어야 한다. 그래서 사무실이 아니면(집·출근길·퇴근길) 해 뜬 뒤~노을 끝 전은 낮빛 판, 그 밖은 밤 판이다.
 * 노을 동안(노을 시작~끝)도 낮빛 판인 까닭: 흐림·비·눈인 날의 집 창은 노을 끝까지 흐린 낮이고, 맑은 날 노을은 금빛이라 밤 창 그림보다 낮빛 그림이 가깝다.
 * - 휴대폰: 사무실은 해 뜬 뒤~17:30 사무실 책상(N2), 그 밖은 저녁 사무실 책상(지금 그림). 집은 낮빛 아침 식탁(N1), 밤은 저녁·밤 식탁(N4).
 *   출근길·퇴근길은 집 식탁 대신 골목 벤치의 낮빛 판(lifeMessagesWayDay)과 밤 판(lifeMessagesWayNight)이다. 벤치 판은 계절을 가르지 않는다.
 *   사무실 책상 그림은 사무실에서만 나온다. 은퇴 뒤 가을 거실(C10, lifeMessagesHome) 카드는 가을 집 낮에만 그 그림이고, 그 밖의 때는 같은 규칙의 N1·N4(길에서는 벤치)다.
 * - 고지서: 사무실이면 시각과 상관없이 창이 없는 사무실 책상의 표(O1). 사무실이 아니면 낮빛 아침 책상(N3-4), 밤은 밤 책상(지금 그림).
 *   고지서 그림을 빌려 쓰는 월말 표 카드(src/data/careerStory.ts)도 같은 규칙이다.
 * - 명세서: 사무실이면 시각과 상관없이 사무실 책상(O2). 사무실이 아니면 낮빛 책상(O3), 밤은 밤 책상(지금 그림).
 * 겨울(12~2월)이면 아침 식탁·아침 책상·저녁 식탁·밤 책상·낮 명세서는 잎 진 창밖의 겨울 판(N1-3, N3-5, N4-2, O6, O4, O5)이다.
 * 판 그림 파일이 없으면 겨울 판은 그 계절 판으로, 벤치 판은 집 식탁 판으로, 그 밖은 지금 그림으로 물러난다.
 */
export function phoneSceneAt(scene: string, place: PlaceId, minute: number, season: SeasonId): string {
  const family = familyOf.get(scene);
  if (!family) return scene;
  const morning = minute >= SUNRISE[season] && minute < 24 * 60;
  // 해 뜬 뒤~노을 끝 전. 낮빛 판이 나온다
  const daylight = morning && minute < DUSK[season][1];
  const office = place === 'office';
  const winter = season === 'winter';
  const pick = (warm: string, cold: string, fallback: string) => {
    const want = winter && urlOf(cold) ? cold : warm;
    return urlOf(want) ? want : fallback;
  };
  if (family === 'finance') {
    const night = pick('lifeFinance', 'lifeFinanceWinter', 'lifeFinance');
    if (office) return pick('lifeFinanceOffice', 'lifeFinanceOffice', night);
    return daylight ? pick('lifeFinanceMorning', 'lifeFinanceMorningWinter', night) : night;
  }
  if (family === 'bills') {
    if (office && urlOf('lifeSheetsOffice')) return 'lifeSheetsOffice';
    return daylight ? pick('lifeBillsMorningWarm', 'lifeBillsMorningWinter', 'lifeBills') : pick('lifeBills', 'lifeBillsWinter', 'lifeBills');
  }
  if (office) return morning && minute < OFFICE_DAY_TO ? 'lifeMessagesOffice' : 'lifeMessages';
  const way = daylight ? 'lifeMessagesWayDay' : 'lifeMessagesWayNight';
  if ((place === 'commute' || place === 'commuteHome') && urlOf(way)) return way;
  if (daylight) {
    if (scene === 'lifeMessagesHome' && place === 'home' && season === 'autumn') return scene;
    return pick('lifeMessagesMorning', 'lifeMessagesMorningWinter', 'lifeMessages');
  }
  return pick('lifeMessagesHomeNight', 'lifeMessagesHomeNightWinter', 'lifeMessages');
}

/** 이야기 카드의 그림 주소로 고른다(phoneSceneAt). 휴대폰·고지서·명세서가 아닌 그림은 그대로 돌려준다 */
export function phoneArtAt(url: string, place: PlaceId, minute: number, season: SeasonId): string {
  const scene = sceneOfUrl.get(url);
  if (!scene) return url;
  const picked = phoneSceneAt(scene, place, minute, season);
  return picked === scene ? url : urlOf(picked) ?? url;
}
