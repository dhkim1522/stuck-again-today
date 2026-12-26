// life-v3에서 시간이 걸리는 선택을 고른 뒤 결과를 읽는 장소.
// 장면 그림은 src/assets/redesign/scenes/<scene>.png 이고, 날씨·계절 변형이 있는 장소는
// src/ui/placeScenes.ts 의 placeSceneName이 그날에 맞는 그림을 고른다.

export const PLACE_SCENES = [
  'placeBloodBus', 'placeBlossom', 'placeCafe', 'placeClinic', 'placeContest', 'placeCrossing',
  'placeDiner', 'placeEmptyHome', 'placeExit', 'placeFuneral', 'placeGym', 'placeHallway',
  'placeLaundry', 'placeLibrary', 'placeMeeting', 'placeMoving', 'placePark', 'placePromo',
  'placeRestaurant', 'placeWedding',
] as const;
export type PlaceSceneBase = typeof PLACE_SCENES[number];

/** 시계 옆에 보일 장소 이름과 그 장소 그림. */
export type ResultPlace = { label: string; scene: PlaceSceneBase };

/** 생활 카드 선택(v3)의 결과 장소. 키는 `카드id` 또는 `카드id:선택번호`. */
export const LIFE_RESULT_PLACES: Readonly<Record<string, ResultPlace>> = {};

export function lifeChoiceResultPlace(cardId: string, pick: number): ResultPlace | undefined {
  return LIFE_RESULT_PLACES[`${cardId}:${pick}`] ?? LIFE_RESULT_PLACES[cardId];
}
