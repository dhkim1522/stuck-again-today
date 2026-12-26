// 새 판(life-v3) 생활 카드가 이 시각에 뜰 수 있는지. 표와 이유는 src/data/lifeCardTimes.ts.
import { LIFE_CARD_TIMES, LIFE_CARD_TIME_WINDOWS } from '../../data/lifeCardTimes.ts';
import { OFFICE_STALL_MINUTES } from '../../data/scenes.ts';

/**
 * 이 카드가 이 시각(그날 0시부터 센 분)에 뜰 수 있나. 때가 적히지 않은 카드는 언제나 뜬다.
 * 다만 재직 중 화장실 칸 장면(OFFICE_STALL_MINUTES, 14:10~14:30 등)에는 어떤 카드도 열지 않고 다음 후보 시각을 기다린다.
 * 카드가 열리면 배경이 책상으로 바뀌므로, 칸 안에서 카드가 뜨면 자리가 한 번 튄다(55세 「친구 어머니의 목소리」 14:16)
 */
export function lifeCardTimeFits(cardId: string, minute: number, employed: boolean): boolean {
  if (employed && OFFICE_STALL_MINUTES.some(([from, to]) => minute >= from && minute < to)) return false;
  const time = LIFE_CARD_TIMES[cardId]?.time;
  if (!time) return true;
  const windows = LIFE_CARD_TIME_WINDOWS[time][employed ? 'employed' : 'jobless'];
  return windows.some(([from, to]) => minute >= from && minute < to);
}

/** 이 카드가 뜰 수 있는 때가 그날 하루에 하나라도 있나 (재직 판에 창이 비어 있는 갈래가 있다) */
export function lifeCardTimeOpen(cardId: string, employed: boolean): boolean {
  const time = LIFE_CARD_TIMES[cardId]?.time;
  return !time || LIFE_CARD_TIME_WINDOWS[time][employed ? 'employed' : 'jobless'].length > 0;
}
