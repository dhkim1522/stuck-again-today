// life-v3에서 시간이 걸리는 선택을 고른 뒤 결과를 읽는 장소.
// 장면 그림은 src/assets/redesign/scenes/<scene>.png 이고, 날씨·계절 변형이 있는 장소는
// src/ui/placeScenes.ts 의 placeSceneName이 그날에 맞는 그림을 고른다.

import type { BlindDateChoice, BlindDateStep } from '../engine/blindDateWindows.ts';

export const PLACE_SCENES = [
  'placeBloodBus', 'placeBlossom', 'placeCafe', 'placeClinic', 'placeContest', 'placeCrossing',
  'placeDiner', 'placeEmptyHome', 'placeExit', 'placeFuneral', 'placeGym', 'placeHallway',
  'placeLaundry', 'placeLibrary', 'placeMeeting', 'placeMoving', 'placePark', 'placePromo',
  'placeRestaurant', 'placeWedding', 'placeFriendRoom', 'placeTeaHouse', 'placeParkRainNight',
  'placeBusStopRainNight', 'placeStationNight', 'dayAlley',
] as const;
export type PlaceSceneBase = typeof PLACE_SCENES[number];

/** 시계 옆에 보일 장소 이름과 그 장소 그림. */
export type ResultPlace = { label: string; scene: PlaceSceneBase };

const alley: ResultPlace = { label: '동네 골목', scene: 'dayAlley' };
const cafe: ResultPlace = { label: '카페', scene: 'placeCafe' };
const friendHome: ResultPlace = { label: '친구 집', scene: 'placeFriendRoom' };
const park: ResultPlace = { label: '공원', scene: 'placePark' };
const restaurant: ResultPlace = { label: '고깃집', scene: 'placeRestaurant' };

/** 생활 카드 선택(v3)의 결과 장소. 키는 카드 id와 선택 번호. */
export const LIFE_RESULT_PLACES: Readonly<Record<string, ResultPlace>> = {
  'meetup:0': restaurant,
  'coworker-dinner:0': restaurant,
  'gym-text:0': { label: '헬스장', scene: 'placeGym' },
  'gym-pass:0': { label: '헬스장', scene: 'placeGym' },
  'first-checkup:0': { label: '병원', scene: 'placeClinic' },
  'checkup-two-stars:0': { label: '병원', scene: 'placeClinic' },
  'knee-stairs:0': { label: '정형외과', scene: 'placeClinic' },
  'checkup-clean:0': alley,
  'wrist-band:0': alley,
  'park-exercise:0': park,
  'park-exercise:1': park,
  'exercise-youngest:0': park,
  'exercise-youngest:1': park,
  'paper-plane:0': park,
  'paper-plane:1': park,
  'weekday-lunch:1': park,
  'vending-two:0': park,
  'janggi-coffee:0': { label: '공원 정자', scene: 'placePark' },
  'janggi-coffee:1': { label: '공원 정자', scene: 'placePark' },
  'weekday-lunch:0': { label: '식당', scene: 'placeDiner' },
  'crossing-flag:0': { label: '건널목', scene: 'placeCrossing' },
  'crossing-flag:1': { label: '건널목', scene: 'placeCrossing' },
  'exit-three:0': { label: '3번 출구', scene: 'placeExit' },
  'exit-three:1': { label: '3번 출구', scene: 'placeExit' },
  'spring-one-tree:0': { label: '벚나무 길', scene: 'placeBlossom' },
  'library-card:0': { label: '도서관', scene: 'placeLibrary' },
  'library-card:1': { label: '도서관', scene: 'placeLibrary' },
  'song-contest:0': { label: '주민센터 강당', scene: 'placeContest' },
  'song-contest:1': { label: '주민센터 강당', scene: 'placeContest' },
  'flyer-face:0': { label: '반찬 가게', scene: 'placeDiner' },
  'flyer-face:1': { label: '반찬 가게', scene: 'placeDiner' },
  'free-tissue:0': { label: '상가 2층', scene: 'placePromo' },
  'laundry-coat:0': { label: '세탁소', scene: 'placeLaundry' },
  'blood-donation:0': { label: '헌혈 버스', scene: 'placeBloodBus' },
  'doorstep-cat:0': { label: '집 앞 복도', scene: 'placeHallway' },
  'doorstep-cat:1': { label: '집 앞 복도', scene: 'placeHallway' },
  'fire-alarm:0': { label: '복도', scene: 'placeHallway' },
  'fire-alarm:1': { label: '복도', scene: 'placeHallway' },
  'friend-moving:0': { label: '친구 이삿집', scene: 'placeMoving' },
  'friend-cast:0': friendHome,
  'housewarming-carried:0': friendHome,
  'housewarming-carried:1': friendHome,
  'housewarming-sent:0': friendHome,
  'friend-grandkids:0': { label: '찻집', scene: 'placeTeaHouse' },
  'friend-grandkids:1': { label: '찻집', scene: 'placeTeaHouse' },
  'obituary-text:0': { label: '빈소', scene: 'placeFuneral' },
  'kid-wedding:0': { label: '예식장', scene: 'placeWedding' },
  'kid-wedding:1': { label: '예식장', scene: 'placeWedding' },
  'cafe-regular:0': cafe,
  'cafe-regular:1': cafe,
  'phone-face-down:0': cafe,
  'phone-face-down:1': cafe,
};

export function lifeChoiceResultPlace(cardId: string, pick: number): ResultPlace | undefined {
  return LIFE_RESULT_PLACES[`${cardId}:${pick}`];
}

const STORY_RESULT_PLACES: Readonly<Record<string, ResultPlace>> = {
  'photo-outing:solo': alley,
  'photo-outing:group': alley,
  'photo-return:shoot': alley,
  'photo-closing:shoot': alley,
  'photo-last-commute:shoot': alley,
  'photo-old-place:revisit': alley,
  'lease-visit:visit': { label: '둘러본 집', scene: 'placeEmptyHome' },
  'dinner-later:meet': { label: '식당', scene: 'placeRestaurant' },
  'shareholder-meeting:attend': { label: '주주총회장', scene: 'placeMeeting' },
  'returned-again:go': park,
  'neighbor-meeting:meet': park,
  'returned-rain-ex:hold': { label: '공원 입구', scene: 'placeParkRainNight' },
  'returned-rain-ex:let': { label: '공원 입구', scene: 'placeParkRainNight' },
  'returned-rain-partner:hold': { label: '버스 정류장', scene: 'placeBusStopRainNight' },
  'returned-rain-partner:let': { label: '버스 정류장', scene: 'placeBusStopRainNight' },
  'returned-rain-ex-45:hold': cafe,
  'returned-rain-ex-45:let': cafe,
  'returned-again-45:go': cafe,
  'family-hospital-visit:accompany': { label: '병원', scene: 'placeClinic' },
};

export function storyChoiceResultPlace(cardId: string, choiceId: string, placeLabel?: string): ResultPlace | undefined {
  if (cardId === 'returned-confess' && (choiceId === 'break' || choiceId === 'stay'))
    return placeLabel === '카페' ? cafe : { label: '식당', scene: 'placeRestaurant' };
  if (/^three-days-call2-(29|35|45|55)$/.test(cardId) && (choiceId === 'again' || choiceId === 'unsure')) return restaurant;
  if (/^three-days-clothes2-(35|45|55)$/.test(cardId) && (choiceId === 'honest' || choiceId === 'smile'))
    return { label: '역 앞', scene: 'placeStationNight' };
  return STORY_RESULT_PLACES[`${cardId}:${choiceId}`];
}

export function blindDateChoiceResultPlace(step: BlindDateStep, choice: BlindDateChoice): ResultPlace | undefined {
  if (choice === true && ['weekend', 'tea', 'reunion', 'closing-visit'].includes(step)) return cafe;
  if (choice === 'walk' && ['tea', 'reunion', 'weekend-walk', 'reunion-weekend', 'retirement-walk', 'closing-visit'].includes(step)) return alley;
  return undefined;
}
