/**
 * 시계 첫 줄의 장소는 4자까지 (아이콘이 셋이라 시계가 좁다, 시안 friends.src.html #hud-long).
 * 이름을 중간에서 자르지 않는다. 4자를 넘으면 띄어쓰기를 빼 보고(한빛 유통 → 한빛유통), 그래도 길면 아래 짧은 이름을 쓴다.
 */
export const HUD_PLACE_MAX = 4;

/** 띄어쓰기를 빼도 4자를 넘거나, 빼면 어색한 이름의 짧은 이름 */
export const SHORT_PLACE: Readonly<Record<string, string>> = {
  '출근길 지하철': '출근길',
  '퇴근길 지하철': '퇴근길',
  '불 꺼진 방': '방',
  '주민센터 강당': '강당',
  '친구 이삿집': '이삿집',
  '버스 정류장': '정류장',
  '주주총회장': '주주총회',
  '나림 서비스': '나림',
  '나드리 물류': '나드리',
};

const length = (text: string) => [...text].length;

/** 4자 안에 들어가는 이름. 표에도 없고 띄어쓰기를 빼도 길면 undefined */
export function fittedPlace(place: string): string | undefined {
  const short = SHORT_PLACE[place];
  if (short) return short;
  if (length(place) <= HUD_PLACE_MAX) return place;
  const joined = place.replace(/\s+/g, '');
  return length(joined) <= HUD_PLACE_MAX ? joined : undefined;
}

/** 시계 옆 장소 글. 표에 없는 긴 이름은 자르지 않고 첫 낱말을, 그것도 길면 이름 그대로 둔다. */
export function shortPlace(place: string): string {
  const fitted = fittedPlace(place);
  if (fitted) return fitted;
  const first = place.split(/\s+/)[0] ?? place;
  return length(first) <= HUD_PLACE_MAX ? first : place;
}
