// 휴대폰·고지서·명세서 그림을 카드가 열린 시각과 장소로 고른다 (2.1 그림 N1~N3, O1~O3, 설명서 docs/game-2.0/revamp/6-art-briefs.md).
// 이야기 카드는 그림 열쇠 하나(`messages`, `bills`)를 여러 곳에서 쓴다. 카드마다 바꾸지 않고 여기서 한 번에 고른다.
import messagesArt from '../assets/events/lifeMessages.jpg';
import messagesMorningArt from '../assets/events/lifeMessagesMorning.webp';
import messagesMorningWinterArt from '../assets/events/lifeMessagesMorningWinter.webp';
import messagesOfficeArt from '../assets/events/lifeMessagesOffice.webp';
import billsArt from '../assets/events/lifeBills.jpg';
import billsMorningArt from '../assets/events/lifeBillsMorningWarm.webp';
import billsMorningWinterArt from '../assets/events/lifeBillsMorningWinter.webp';
import type { PlaceId, SeasonId } from '../data/conditions.ts';
import { DUSK, SUNRISE } from '../data/scenes.ts';
import { eventImageUrl } from './watercolor.ts';

// 아침 식탁(N1)과 아침 책상(N3)은 겨울(12~2월)에 잎 없는 창밖 판(N1-3, N3-5)이다. 고지서 아침은 봄·여름·가을 N3-4
// (그전 판 lifeBillsMorning.webp는 고지서가 백지라 쓰지 않는다)
// 사무실 책상의 월말 표(O1)는 받는 중이라 파일이 있을 때만 쓴다. 없으면 지금 그림(고지서 판)이 나온다
const sheetsOfficeArt = eventImageUrl('lifeSheetsOffice');
const MESSAGES = [messagesArt, messagesMorningArt, messagesMorningWinterArt, messagesOfficeArt];
const BILLS = [billsArt, billsMorningArt, billsMorningWinterArt, ...(sheetsOfficeArt ? [sheetsOfficeArt] : [])];
const h = (hh: number, mm = 0) => hh * 60 + mm;
/** 고지서가 아침 책상(N3)으로 보이는 끝 시각 */
const BILLS_MORNING_TO = h(11);
/** 사무실 휴대폰(N2)·월말 표(O1)·명세서(O2)가 낮빛인 끝 시각. 그 뒤 사무실은 저녁 그림이다 */
const OFFICE_DAY_TO = h(17, 30);

/** 그림이 휴대폰·고지서 갈래인가. 같은 갈래 안에서는 시각이 바뀌어도 카드를 연 때 그림을 둔다(BlindDateCard) */
export function phoneArtFamily(url: string | undefined): 'messages' | 'bills' | undefined {
  if (!url) return undefined;
  if (MESSAGES.includes(url)) return 'messages';
  if (BILLS.includes(url)) return 'bills';
  return undefined;
}

/**
 * 휴대폰 그림: 사무실이면 17:30 전까지 사무실 책상(N2), 집·출근길이면 해 뜬 뒤부터 그 계절 노을 전까지 아침빛 식탁(N1), 그 밖(저녁·밤·퇴근길)은 저녁 휴대폰.
 * 해 뜨는 시각은 장면의 하늘과 같은 SUNRISE 표다(봄·여름·가을 05:00, 겨울 07:30). 그 전과 자정 뒤(24시 넘은 분)는 밤 판이다.
 * 무직이거나 은퇴해 낮에 집에 있으면 장소가 집이라 N1이다. 고지서 그림: 해 뜬 뒤~11:00이면 아침 책상(N3), 그 밖은 지금 그림.
 * 겨울의 아침 식탁·아침 책상은 겨울 판이다.
 * sheets는 고지서 그림을 빌려 쓰는 월말 표 카드(src/data/careerStory.ts)다. 사무실에서 해 뜬 뒤 17:30 전이면 사무실 책상의 월말 표(O1),
 * 그 밖은 고지서 그림과 같다. 진짜 고지서 카드는 sheets가 아니라 사무실에서 열려도 월말 표가 되지 않는다.
 * 휴대폰·고지서가 아닌 그림은 그대로 돌려준다
 */
export function phoneArtAt(url: string, place: PlaceId, minute: number, season: SeasonId, sheets = false): string {
  const family = phoneArtFamily(url);
  if (!family) return url;
  const morning = minute >= SUNRISE[season] && minute < 24 * 60;
  const winter = season === 'winter';
  if (family === 'bills' && sheets && sheetsOfficeArt && place === 'office' && morning && minute < OFFICE_DAY_TO) return sheetsOfficeArt;
  if (family === 'bills') return morning && minute < BILLS_MORNING_TO ? (winter ? billsMorningWinterArt : billsMorningArt) : billsArt;
  if (!morning) return messagesArt;
  if (place === 'office') return minute < OFFICE_DAY_TO ? messagesOfficeArt : messagesArt;
  if (place === 'home' || place === 'commute') return minute < DUSK[season][0] ? (winter ? messagesMorningWinterArt : messagesMorningArt) : messagesArt;
  return messagesArt;
}

/** 명세서 그림(lifeFinance)의 시각·장소 판 이름. 사무실 낮(해 뜬 뒤~17:30)은 사무실 책상(O2), 집에서 해 뜬 뒤~노을 전은 아침빛 책상(O3), 그 밖은 지금 그림 */
export function financeSceneAt(place: PlaceId, minute: number, season: SeasonId): 'lifeFinanceOffice' | 'lifeFinanceMorning' | undefined {
  if (minute < SUNRISE[season] || minute >= 24 * 60) return undefined;
  if (place === 'office') return minute < OFFICE_DAY_TO ? 'lifeFinanceOffice' : undefined;
  if (place === 'home') return minute < DUSK[season][0] ? 'lifeFinanceMorning' : undefined;
  return undefined;
}
