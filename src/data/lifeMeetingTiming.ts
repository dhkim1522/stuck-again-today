export const LIFE_MEETING_TIMING = {
  introduction: { weeks: 4, omitChance: 1 / 8, teaTradingDaysAfterContact: 2 },
  reunion: { weeks: 6, omitChance: 1 / 10 },
  /**
   * 35세 06-15 「지안의 안부」에서 교제를 정리한 새 판: 소개팅 상대의 재회를 3주 넘게 지난 7월 첫 평일 아침으로 옮긴다.
   * 연락 날(첫 거래일), 차는 그 두 거래일 뒤 저녁, 「앞으로도 만날까요」는 받은 날을 0일로 세어 11일째(07-30 금)까지 답한다.
   * docs/game-2.0/revamp/stories/8-bridge-scenes.md 10절·13절
   */
  reunionAfterRunningEnd: { date: '07-12', teaTradingDaysAfterReconnect: 2, replyDays: 11 },
} as const;
