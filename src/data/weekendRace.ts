export const RACE_HORSES = [
  { number: 1, name: '바람결', form: '최근 2위 · 1위 · 3위', odds: 2.4 },
  { number: 2, name: '노을빛', form: '최근 1위 · 3위 · 2위', odds: 3.2 },
  { number: 3, name: '푸른별', form: '최근 3위 · 2위 · 1위', odds: 4.1 },
  { number: 4, name: '달려라 밤', form: '최근 4위 · 4위 · 2위', odds: 6.5 },
] as const;
export const RACE_STAKES = [5000, 10000, 20000] as const;
export type RaceHorseNumber = typeof RACE_HORSES[number]['number'];
export type RaceStake = typeof RACE_STAKES[number];
export type RaceChoice = { horse: RaceHorseNumber; stake: RaceStake } | { horse: null; stake: 0 };
export interface RaceResult {
  choice: RaceChoice;
  order: RaceHorseNumber[];
  payout: number;
  net: number;
}
