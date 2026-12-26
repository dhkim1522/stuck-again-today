// 소개팅 상대와 동네를 걷는 장면의 그림을 카드가 열린 시각으로 고른다 (2.1 셋째 묶음, 기록 docs/art/v2-1/story-cards-third.md).
// 같은 골목 벤치의 낮빛 판(walk-day)과 밤 판(walk-evening-2)이다. 바뀌는 때는 휴대폰 그림과 같이 노을 끝이다(src/ui/phoneArt.ts).
import walkDayArt from '../assets/events/blindDateWalkDay.webp';
import walkEveningArt from '../assets/events/blindDateWalkEvening.webp';
import type { SeasonId } from '../data/conditions.ts';
import { DUSK, SUNRISE } from '../data/scenes.ts';

export { walkDayArt, walkEveningArt };

/** 산책 그림인가. 카드가 열린 채 시계가 가도 같은 갈래면 연 때의 그림을 둔다 */
export function isWalkArt(url: string | undefined): boolean {
  return url === walkDayArt || url === walkEveningArt;
}

/** 해 뜬 뒤~노을 끝 전은 낮빛 판, 그 밖(노을 끝 뒤, 해 뜨기 전, 자정 뒤)은 밤 판. 벤치 그림은 계절을 가르지 않는다 */
export function walkArtAt(minute: number, season: SeasonId): string {
  return minute >= SUNRISE[season] && minute < 24 * 60 && minute < DUSK[season][1] ? walkDayArt : walkEveningArt;
}

/** 이야기 카드의 그림 주소로 고른다. 산책 그림이 아니면 그대로 돌려준다 */
export function walkArtFor(url: string, minute: number, season: SeasonId): string {
  return isWalkArt(url) ? walkArtAt(minute, season) : url;
}
