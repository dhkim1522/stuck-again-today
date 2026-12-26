import { describe, expect, it } from 'vitest';
import messagesArt from '../assets/events/lifeMessages.jpg';
import messagesHomeArt from '../assets/events/lifeMessagesHome.webp';
import messagesMorningArt from '../assets/events/lifeMessagesMorning.webp';
import messagesMorningWinterArt from '../assets/events/lifeMessagesMorningWinter.webp';
import messagesOfficeArt from '../assets/events/lifeMessagesOffice.webp';
import billsArt from '../assets/events/lifeBills.jpg';
import billsMorningArt from '../assets/events/lifeBillsMorningWarm.webp';
import billsMorningWinterArt from '../assets/events/lifeBillsMorningWinter.webp';
import blankBillsArt from '../assets/events/lifeBillsMorning.webp';
import parkArt from '../assets/weekend/park.png';
import type { PlaceId, SeasonId } from '../data/conditions.ts';
import { LIFE_CARDS } from '../data/lifeCards.ts';
import { lifeIllustrations, timedIllustrations } from '../data/lifeIllustrations.ts';
import { lifeCardArt } from './lifeCardArt.ts';
import { PHONE_ART_SCENES, phoneArtAt, phoneArtFamily, phoneArtScene, phoneSceneAt, type PhoneArtFamily } from './phoneArt.ts';
import { eventImageUrl } from './watercolor.ts';

const h = (hh: number, mm = 0) => hh * 60 + mm;
const SEASONS: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];
const PLACES: PlaceId[] = ['home', 'commute', 'office', 'commuteHome'];
const SUNRISE: Record<SeasonId, number> = { spring: h(5), summer: h(5), autumn: h(5), winter: h(7, 30) };
// 노을 시작과 끝 (src/data/scenes.ts DUSK). 낮빛 판과 밤 판은 노을 끝에서 바뀐다
const DUSK_FROM: Record<SeasonId, number> = { spring: h(17, 50), summer: h(18, 40), autumn: h(17, 50), winter: h(16, 50) };
const DUSK: Record<SeasonId, number> = { spring: h(18, 40), summer: h(19, 40), autumn: h(18, 40), winter: h(17, 40) };
type Slot = 'beforeSunrise' | 'day' | 'dusk' | 'afterDusk' | 'night' | 'afterMidnight';
const SLOTS: Slot[] = ['beforeSunrise', 'day', 'dusk', 'afterDusk', 'night', 'afterMidnight'];
const minuteOf = (slot: Slot, season: SeasonId) => ({
  beforeSunrise: SUNRISE[season] - 1, day: h(10), dusk: DUSK_FROM[season] + 40, afterDusk: DUSK[season] + 10, night: h(22), afterMidnight: h(25),
})[slot];

// 정한 규칙을 그대로 옮긴 기대 그림 표 (docs/art/v2-1/n1-n3-phone.md 「고르는 규칙」).
// 창이 보이는 판은 그 순간 창밖과 같은 빛이다. 노을 동안은 낮빛 판이다. 사무실 판은 사무실에서만 나온다. 길의 휴대폰은 벤치 판이다
function expected(family: PhoneArtFamily, place: PlaceId, slot: Slot, season: SeasonId): string {
  const winter = season === 'winter';
  const day = slot === 'day' || slot === 'dusk';
  const office = place === 'office';
  if (family === 'messages') {
    if (office) return slot === 'day' ? 'lifeMessagesOffice' : 'lifeMessages';
    if (place === 'commute' || place === 'commuteHome') return day ? 'lifeMessagesWayDay' : 'lifeMessagesWayNight';
    if (day) return winter ? 'lifeMessagesMorningWinter' : 'lifeMessagesMorning';
    return winter ? 'lifeMessagesHomeNightWinter' : 'lifeMessagesHomeNight';
  }
  if (family === 'bills') {
    if (office) return 'lifeSheetsOffice';
    if (day) return winter ? 'lifeBillsMorningWinter' : 'lifeBillsMorningWarm';
    return winter ? 'lifeBillsWinter' : 'lifeBills';
  }
  if (office) return 'lifeFinanceOffice';
  if (day) return winter ? 'lifeFinanceMorningWinter' : 'lifeFinanceMorning';
  return winter ? 'lifeFinanceWinter' : 'lifeFinance';
}

const CASES = PLACES.flatMap(place => SEASONS.flatMap(season => SLOTS.map(slot => ({ place, season, slot, minute: minuteOf(slot, season) }))));
const label = (c: { place: PlaceId; season: SeasonId; slot: Slot }) => `${c.place} ${c.season} ${c.slot}`;

// 이야기 카드가 쓰는 지금 그림(정적 주소)과, 같은 그림을 빌려 쓰는 생활 카드(카드마다 그린 그림이 없는 것)
const STORY_ART: Record<PhoneArtFamily, string> = { messages: messagesArt, bills: billsArt, finance: eventImageUrl('lifeFinance')! };
const LIFE_CARD: Record<PhoneArtFamily, string> = { messages: 'tip', bills: 'gas-bill', finance: 'bonus' };

describe('휴대폰·고지서·명세서 그림 고르기', () => {
  it('새 판 그림 파일이 모두 있다', () => {
    for (const scene of Object.values(PHONE_ART_SCENES).flat()) expect(eventImageUrl(scene), scene).toBeTruthy();
  });

  it('장소 × 시각(해 뜨기 전·낮·노을·밤·자정 뒤) × 계절의 기대 그림 표와 같다. 어느 판에서 다시 골라도 같다', () => {
    for (const family of Object.keys(PHONE_ART_SCENES) as PhoneArtFamily[]) {
      for (const c of CASES) {
        for (const scene of PHONE_ART_SCENES[family]) {
          if (scene === 'lifeMessagesHome') continue;
          expect(phoneSceneAt(scene, c.place, c.minute, c.season), `${family} ${scene} ${label(c)}`).toBe(expected(family, c.place, c.slot, c.season));
        }
        expect(phoneArtScene(phoneArtAt(STORY_ART[family], c.place, c.minute, c.season)), `${family} 이야기 ${label(c)}`)
          .toBe(expected(family, c.place, c.slot, c.season));
      }
    }
  });

  it('사무실 책상 그림(N2·저녁 사무실 책상·O1·O2)은 사무실이 아닌 곳에서 나오지 않는다', () => {
    const officeOnly = new Set(['lifeMessagesOffice', 'lifeMessages', 'lifeSheetsOffice', 'lifeFinanceOffice']);
    for (const family of Object.keys(PHONE_ART_SCENES) as PhoneArtFamily[]) {
      for (const c of CASES) {
        if (c.place === 'office') continue;
        const scene = phoneArtScene(phoneArtAt(STORY_ART[family], c.place, c.minute, c.season))!;
        expect(officeOnly.has(scene), `${family} ${label(c)} ${scene}`).toBe(false);
      }
    }
    // 출근길·퇴근길 휴대폰은 집 식탁 대신 골목 벤치다: 노을 끝 전 낮빛 판, 그 뒤 밤 판. 계절을 가르지 않는다
    expect(phoneSceneAt('lifeMessages', 'commuteHome', h(18, 10), 'summer')).toBe('lifeMessagesWayDay');
    expect(phoneSceneAt('lifeMessages', 'commuteHome', h(18, 10), 'spring')).toBe('lifeMessagesWayDay');
    expect(phoneSceneAt('lifeMessages', 'commuteHome', h(18, 40), 'spring')).toBe('lifeMessagesWayNight');
    expect(phoneSceneAt('lifeMessages', 'commuteHome', h(18, 10), 'winter')).toBe('lifeMessagesWayNight');
    expect(phoneSceneAt('lifeMessages', 'commute', h(7, 40), 'winter')).toBe('lifeMessagesWayDay');
    expect(phoneSceneAt('lifeMessagesHome', 'commute', h(7, 40), 'autumn')).toBe('lifeMessagesWayDay');
    // 벤치 그림은 길에서만, 집 식탁 그림은 길에서 나오지 않는다
    for (const c of CASES) {
      const scene = phoneSceneAt('lifeMessages', c.place, c.minute, c.season);
      const way = c.place === 'commute' || c.place === 'commuteHome';
      expect(scene.startsWith('lifeMessagesWay'), label(c)).toBe(way);
    }
  });

  it('생활 카드는 이야기 카드와 같은 함수로 같은 판을 고르고, 설명은 그 판 것이다', () => {
    for (const family of Object.keys(LIFE_CARD) as PhoneArtFamily[]) {
      const card = LIFE_CARDS.find(item => item.id === LIFE_CARD[family])!;
      expect(lifeIllustrations[card.id]?.scene, card.id).toBe(PHONE_ART_SCENES[family][0]);
      for (const c of CASES) {
        const life = lifeCardArt(card, { place: c.place, minute: c.minute, season: c.season });
        const story = phoneArtScene(phoneArtAt(STORY_ART[family], c.place, c.minute, c.season));
        expect(phoneArtScene(life?.url), `${card.id} ${label(c)}`).toBe(story);
      }
    }
  });

  it('은퇴 뒤 가을 거실(C10) 카드는 가을 집 낮(노을 끝 전)에만 그 그림이고, 다른 계절·노을 뒤·밤은 같은 규칙의 식탁(N1·N4)이다', () => {
    for (const c of CASES) {
      const want = c.place === 'home' && c.season === 'autumn' && (c.slot === 'day' || c.slot === 'dusk') ? 'lifeMessagesHome' : expected('messages', c.place, c.slot, c.season);
      expect(phoneArtScene(phoneArtAt(messagesHomeArt, c.place, c.minute, c.season)), label(c)).toBe(want);
    }
    // 67세 가을 대화 카드는 09:00에 열리지만, 금요일 장 마감까지 열려 있어 저녁에도 열 수 있다
    expect(phoneArtAt(messagesHomeArt, 'home', h(9), 'autumn')).toBe(messagesHomeArt);
    expect(phoneArtScene(phoneArtAt(messagesHomeArt, 'home', h(19, 30), 'autumn'))).toBe('lifeMessagesHomeNight');
    expect(phoneArtAt(messagesHomeArt, 'home', h(14), 'winter')).toBe(messagesMorningWinterArt);
  });

  it('경계 시각: 해 뜨는 때, 그 계절 노을 끝, 사무실 휴대폰 17:30', () => {
    for (const season of SEASONS) {
      const night = season === 'winter' ? 'lifeMessagesHomeNightWinter' : 'lifeMessagesHomeNight';
      expect(phoneSceneAt('lifeMessages', 'home', SUNRISE[season], season), `${season} 해 뜰 때`).not.toBe(night);
      expect(phoneSceneAt('lifeMessages', 'home', DUSK_FROM[season], season), `${season} 노을 시작`).not.toBe(night);
      expect(phoneSceneAt('lifeMessages', 'home', DUSK[season] - 1, season), `${season} 노을 끝 전`).not.toBe(night);
      expect(phoneSceneAt('lifeMessages', 'home', DUSK[season], season), `${season} 노을 끝`).toBe(night);
      expect(phoneSceneAt('lifeMessages', 'commuteHome', DUSK[season] - 1, season), `${season} 길 노을 끝 전`).toBe('lifeMessagesWayDay');
      expect(phoneSceneAt('lifeMessages', 'commuteHome', DUSK[season], season), `${season} 길 노을 끝`).toBe('lifeMessagesWayNight');
      expect(phoneSceneAt('lifeFinance', 'home', DUSK[season] - 1, season), `${season} 노을 끝 전 명세서`).toBe(season === 'winter' ? 'lifeFinanceMorningWinter' : 'lifeFinanceMorning');
      expect(phoneSceneAt('lifeFinance', 'home', DUSK[season], season), `${season} 노을 끝 명세서`).toBe(season === 'winter' ? 'lifeFinanceWinter' : 'lifeFinance');
      expect(phoneSceneAt('lifeBills', 'home', DUSK[season] - 1, season), `${season} 노을 끝 전 고지서`).toBe(season === 'winter' ? 'lifeBillsMorningWinter' : 'lifeBillsMorningWarm');
    }
    for (const minute of [h(8), h(17, 29)]) expect(phoneArtAt(messagesArt, 'office', minute, 'spring'), `${minute}`).toBe(messagesOfficeArt);
    expect(phoneArtAt(messagesArt, 'office', h(17, 30), 'spring')).toBe(messagesArt);
    // 겨울 07:00 월급 카드처럼 해 뜨기 전 아침 집은 저녁·밤 식탁의 겨울 판이다 (장면도 밤 하늘)
    expect(phoneSceneAt('lifeMessages', 'home', h(7), 'winter')).toBe('lifeMessagesHomeNightWinter');
    expect(phoneArtAt(messagesArt, 'home', h(7), 'spring')).toBe(messagesMorningArt);
    expect(phoneArtAt(billsArt, 'home', h(5), 'spring')).toBe(billsMorningArt);
    expect(phoneSceneAt('lifeBills', 'home', h(7, 29), 'winter')).toBe('lifeBillsWinter');
    expect(phoneArtAt(billsArt, 'home', h(7, 30), 'winter')).toBe(billsMorningWinterArt);
    // 고지서는 노을 끝 전까지 낮빛 책상이다(예전에는 11:00 뒤 밤 책상, 그다음에는 노을 시작부터 밤 책상이었다)
    expect(phoneArtAt(billsArt, 'home', h(11), 'summer')).toBe(billsMorningArt);
    expect(phoneArtAt(billsArt, 'home', DUSK.summer - 1, 'summer')).toBe(billsMorningArt);
    expect(phoneArtAt(billsArt, 'home', DUSK.summer, 'summer')).toBe(billsArt);
    expect(billsMorningArt).not.toBe(blankBillsArt);
  });

  it('카드를 연 채 시각이 넘어가도 그림을 두도록, 한 갈래의 모든 판(정적·찾은 주소)은 같은 갈래다', () => {
    for (const [family, scenes] of Object.entries(PHONE_ART_SCENES)) {
      for (const scene of scenes) {
        expect(phoneArtFamily(eventImageUrl(scene)), scene).toBe(family);
        expect(phoneArtScene(eventImageUrl(scene)), scene).toBe(scene);
      }
    }
    for (const url of [messagesArt, messagesHomeArt, messagesMorningArt, messagesMorningWinterArt, messagesOfficeArt]) expect(phoneArtFamily(url)).toBe('messages');
    for (const url of [billsArt, billsMorningArt, billsMorningWinterArt]) expect(phoneArtFamily(url)).toBe('bills');
    // 고른 판에서 다시 골라도 같은 규칙이라, 연 뒤 시각이 넘어가 다시 골라지더라도 갈래 밖으로 나가지 않는다
    for (const c of CASES) expect(phoneArtFamily(phoneArtAt(messagesOfficeArt, c.place, c.minute, c.season)), label(c)).toBe('messages');
    expect(phoneArtFamily(parkArt)).toBeUndefined();
    expect(phoneArtAt(parkArt, 'office', h(10), 'spring')).toBe(parkArt);
  });
  it('판의 설명 글은 그 판이 나오는 어느 시각·날씨에도 맞는 말이다(낮 판은 노을 끝 전까지, 날씨와 상관없이 나온다)', () => {
    const scenes = Object.values(PHONE_ART_SCENES).flat().filter(scene => timedIllustrations[scene]);
    expect(scenes.length).toBe(Object.keys(timedIllustrations).length);
    for (const scene of scenes) expect(timedIllustrations[scene], scene).not.toMatch(/아침|저녁|밤|새벽|노을|햇빛|햇살|맑은|비 오는|흐린/);
  });
});
