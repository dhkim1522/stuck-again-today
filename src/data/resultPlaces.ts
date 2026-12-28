// life-v3에서 시간이 걸리는 선택을 고른 뒤 결과를 읽는 장소.
// 장면 그림은 src/assets/redesign/scenes/<scene>.png 이고, 날씨·계절 변형이 있는 장소는
// src/ui/placeScenes.ts 의 placeSceneName이 그날·그 시각에 맞는 그림을 고른다.

import type { BlindDateChoice, BlindDateStep } from '../engine/blindDateWindows.ts';

export const PLACE_SCENES = [
  'placeBloodBus', 'placeBlossom', 'placeCafe', 'placeClinic', 'placeContest', 'placeCrossing',
  'placeDiner', 'placeEmptyHome', 'placeExit', 'placeFuneral', 'placeGym', 'placeHallway',
  'placeLaundry', 'placeLibrary', 'placeMeeting', 'placeMoving', 'placePark', 'placePromo',
  'placeRestaurant', 'placeWedding', 'placeFriendRoom', 'placeTeaHouse', 'placeParkRainNight',
  'placeBusStopRainNight', 'placeStationNight', 'dayAlley',
  'placeHairSalon', 'placeBirthdayHall', 'placeOptician', 'placeDentist', 'placeCarInspection',
  'placePoliceBox', 'placeHotpotDiner', 'placeNoodleStall', 'placeMalaDiner', 'placeMart',
  'placeBakery', 'placeSubway', 'placeStationDay', 'placeSmallStage',
] as const;
export type PlaceSceneBase = typeof PLACE_SCENES[number];

/** 시계 옆에 보일 장소 이름과 그 장소 그림. */
export type ResultPlace = { label: string; scene: PlaceSceneBase };

const alley: ResultPlace = { label: '동네 골목', scene: 'dayAlley' };
const cafe: ResultPlace = { label: '카페', scene: 'placeCafe' };
const friendHome: ResultPlace = { label: '친구 집', scene: 'placeFriendRoom' };
const park: ResultPlace = { label: '공원', scene: 'placePark' };
const restaurant: ResultPlace = { label: '고깃집', scene: 'placeRestaurant' };
const salon: ResultPlace = { label: '미용실', scene: 'placeHairSalon' };
const dentist: ResultPlace = { label: '치과', scene: 'placeDentist' };
const garage: ResultPlace = { label: '정비소', scene: 'placeCarInspection' };
const policeBox: ResultPlace = { label: '파출소', scene: 'placePoliceBox' };
const birthdayHall: ResultPlace = { label: '돌잔치', scene: 'placeBirthdayHall' };
const noodles: ResultPlace = { label: '국숫집', scene: 'placeNoodleStall' };
const mart: ResultPlace = { label: '마트', scene: 'placeMart' };
const subway: ResultPlace = { label: '지하철', scene: 'placeSubway' };
const station: ResultPlace = { label: '역 앞', scene: 'placeStationDay' };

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
  // 카드 글이 이미 가게 안의 말이면 고르지 않는 선택도 그 가게에서 결과를 읽는다
  'hair-dye:0': salon,
  'hair-dye:1': salon,
  'dye-cycle:0': salon,
  'dye-cycle:1': salon,
  'silver-hair:0': salon,
  'silver-hair:1': salon,
  'font-max:0': { label: '안경점', scene: 'placeOptician' },
  'molar-crack:0': dentist,
  'molar-crack:1': dentist,
  'car-inspection:0': garage,
  'car-inspection:1': garage,
  'lost-wallet:0': policeBox,
  'lost-wallet:1': policeBox,
  'first-birthday-party:0': birthdayHall,
  'first-birthday-party:1': birthdayHall,
  'two-servings:0': { label: '전골집', scene: 'placeHotpotDiner' },
  'two-servings:1': noodles,
  'young-man:0': noodles,
  'retro-menu:0': { label: '마라탕집', scene: 'placeMalaDiner' },
  'short-two-thousand:0': mart,
  'short-two-thousand:1': mart,
  'basil-pot:1': mart,
  'christmas-cake:0': { label: '빵집', scene: 'placeBakery' },
  'seat-offer:0': subway,
  'seat-offer:1': subway,
  'job-blank:0': station,
  'job-blank:1': station,
  'kid-twenty-one:0': { label: '공연장', scene: 'placeSmallStage' },
  'partner-blue-number:1': { label: '식당', scene: 'placeDiner' },
  'partner-toothbrush:0': mart,
  'partner-toothbrush:1': mart,
  'partner-one-glasses:0': { label: '식당', scene: 'placeDiner' },
  'partner-one-glasses:1': { label: '식당', scene: 'placeDiner' },
  'partner-bench:0': park,
  'partner-bench:1': park,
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
