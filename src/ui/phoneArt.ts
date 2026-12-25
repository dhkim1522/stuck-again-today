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
  // 휴대폰: 저녁 사무실 책상(지금 그림), 아침 식탁 N1(겨울 N1-3), 사무실 책상 N2, 은퇴 뒤 가을 거실 C10, 집 저녁·밤 식탁 N4-1(겨울 N4-2)
  messages: ['lifeMessages', 'lifeMessagesMorning', 'lifeMessagesMorningWinter', 'lifeMessagesOffice', 'lifeMessagesHome',
    'lifeMessagesHomeNight', 'lifeMessagesHomeNightWinter'],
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
/** 고지서가 아침 책상(N3)으로 보이는 끝 시각 */
const BILLS_MORNING_TO = h(11);
/** 사무실 휴대폰(N2)·월말 표(O1)·명세서(O2)가 낮빛인 끝 시각. 그 뒤 사무실은 저녁 그림이다 */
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
 * 해 뜨는 시각은 장면의 하늘과 같은 SUNRISE 표(봄·여름·가을 05:00, 겨울 07:30), 노을 시작은 DUSK 표(봄·가을 17:50, 여름 18:40, 겨울 16:50)다.
 * 해 뜨기 전과 자정 뒤(24시 넘은 분)는 밤이다. 무직이거나 은퇴했으면 부르는 쪽이 장소를 집으로 넘긴다.
 * - 휴대폰: 사무실은 해 뜬 뒤~17:30 사무실 책상(N2), 그 밖은 저녁 사무실 책상(지금 그림). 퇴근길도 지금 그림.
 *   집·출근길은 해 뜬 뒤~노을 전 아침 식탁(N1). 집은 노을부터 해 뜨기 전까지(자정 뒤 포함), 출근길은 해 뜨기 전에 저녁·밤 식탁(N4).
 *   은퇴 뒤 가을 거실(C10, lifeMessagesHome) 카드는 가을 집 낮에만 그 그림이고, 그 밖의 때는 같은 규칙의 N1·N4다.
 * - 고지서: 해 뜬 뒤~11:00 아침 책상(N3), 그 밖은 밤 책상(지금 그림). sheets는 고지서 그림을 빌려 쓰는 월말 표 카드
 *   (src/data/careerStory.ts)다. 사무실에서 해 뜬 뒤 17:30 전이면 사무실 책상의 월말 표(O1)다. 진짜 고지서 카드는 sheets가 아니다.
 * - 명세서: 사무실 낮(해 뜬 뒤~17:30) 사무실 책상(O2), 집에서 해 뜬 뒤~노을 전 낮빛 책상(O3), 그 밖(밤·퇴근길 등)은 밤 책상(지금 그림).
 * 겨울(12~2월)이면 아침 식탁·아침 책상·저녁 식탁·밤 책상·집 낮 명세서는 잎 진 창밖의 겨울 판(N1-3, N3-5, N4-2, O6, O5, O4)이다.
 * 판 그림 파일이 없으면 겨울 판은 그 계절 판으로, 그 밖은 지금 그림으로 물러난다.
 */
export function phoneSceneAt(scene: string, place: PlaceId, minute: number, season: SeasonId, sheets = false): string {
  const family = familyOf.get(scene);
  if (!family) return scene;
  const morning = minute >= SUNRISE[season] && minute < 24 * 60;
  const beforeDusk = morning && minute < DUSK[season][0];
  const officeDay = place === 'office' && morning && minute < OFFICE_DAY_TO;
  const winter = season === 'winter';
  const pick = (warm: string, cold: string, fallback: string) => {
    const want = winter && urlOf(cold) ? cold : warm;
    return urlOf(want) ? want : fallback;
  };
  if (family === 'finance') {
    if (officeDay) return pick('lifeFinanceOffice', 'lifeFinanceOffice', pick('lifeFinance', 'lifeFinanceWinter', 'lifeFinance'));
    if (place === 'home' && beforeDusk) return pick('lifeFinanceMorning', 'lifeFinanceMorningWinter', pick('lifeFinance', 'lifeFinanceWinter', 'lifeFinance'));
    return pick('lifeFinance', 'lifeFinanceWinter', 'lifeFinance');
  }
  if (family === 'bills') {
    if (sheets && officeDay && urlOf('lifeSheetsOffice')) return 'lifeSheetsOffice';
    if (morning && minute < BILLS_MORNING_TO) return pick('lifeBillsMorningWarm', 'lifeBillsMorningWinter', 'lifeBills');
    return pick('lifeBills', 'lifeBillsWinter', 'lifeBills');
  }
  if (place === 'office') return officeDay ? 'lifeMessagesOffice' : 'lifeMessages';
  if (place !== 'home' && place !== 'commute') return 'lifeMessages';
  if (beforeDusk) {
    if (scene === 'lifeMessagesHome' && place === 'home' && season === 'autumn') return scene;
    return pick('lifeMessagesMorning', 'lifeMessagesMorningWinter', 'lifeMessages');
  }
  if (place === 'home' || !morning) return pick('lifeMessagesHomeNight', 'lifeMessagesHomeNightWinter', 'lifeMessages');
  return 'lifeMessages';
}

/** 이야기 카드의 그림 주소로 고른다(phoneSceneAt). 휴대폰·고지서·명세서가 아닌 그림은 그대로 돌려준다 */
export function phoneArtAt(url: string, place: PlaceId, minute: number, season: SeasonId, sheets = false): string {
  const scene = sceneOfUrl.get(url);
  if (!scene) return url;
  const picked = phoneSceneAt(scene, place, minute, season, sheets);
  return picked === scene ? url : urlOf(picked) ?? url;
}
