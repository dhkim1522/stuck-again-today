export const recoveryStoryCopy = {
  arrival: '이어받은 잔액으로 다시 생활비를 계산한다.',
  interlude: {
    designatedDrive: '퇴근 뒤 운전하던 저녁도 있었다.',
    grace: '밀린 생활비 옆에 결산을 다시 볼 날짜를 적었다.',
    cleared: '밀린 생활비를 다시 살펴볼 여유가 생겼다.',
    bankrupt: '밀린 생활비를 감당하지 못했다. 장부에 남은 채무를 적었다.',
    recovered: '밀린 돈을 갚고 다시 매수할 수 있게 됐다.',
    rebuy: '다시 매수할 수 있게 된 뒤, 주식을 한 번 더 샀다.',
    budgetWeek: '지출을 줄여 보기로 했다.',
    saving: '하루씩 지출을 줄이자 생활비가 조금씩 내려갔다.',
  },
  timeline: {
    designatedDrive: (count: number, total?: string) => total
      ? `퇴근 뒤 대리운전을 ${count}번 마치고 ${total}을 받았다.`
      : `퇴근 뒤 대리운전을 ${count}번 마쳤다.`,
    shopShift: (count: number, total?: string) => total
      ? `동네 가게 마감을 ${count}번 마치고 ${total}을 받았다.`
      : `동네 가게 마감을 ${count}번 마쳤다.`,
    saving: (total: string) => `지출을 줄여 생활비 ${total}을 아꼈다.`,
    budgetWeek: '지출을 줄여 보기로 했다.',
    grace: '밀린 생활비가 남아 결산을 더 지켜보기로 했다.',
    cleared: '밀린 생활비를 정리하고 다시 일상을 이어 갔다.',
    assetsCleared: '밀린 생활비가 남았지만 순자산이 회복돼 유예가 끝났다.',
    bankrupt: '밀린 생활비를 감당하지 못해 파산했다.',
    adjustment: (amount: string) => `채무 중 ${amount}이 줄었다.`,
    outstanding: (amount: string) => `갚을 돈 ${amount}이 남았다.`,
    recovered: '남은 채무를 갚고 다시 매수할 수 있게 됐다.',
    rebuy: '다시 매수할 수 있게 된 뒤, 주식을 한 번 더 샀다.',
  },
  ending: {
    normal: '생활비를 살피며 하루를 이어 갔다.',
    shortfall: '마지막 장부에도 밀린 생활비가 남아 있다.',
    grace: '밀린 생활비가 남아 결산을 더 지켜보고 있다.',
    graceCleared: '지급 유예 중 맞은 마지막 정산에서 미납이 해소됐다.',
    repaying: '파산 뒤 남은 채무를 갚아 나가고 있다.',
    /** 새 판(life-v3): 지난 결산보다 빚이 줄지 않았다 */
    repayingStalled: '파산 뒤 남은 빚을 아직 다 갚지 못했다.',
    /** 새 판(life-v3): 마지막 장부의 빚이 파산 때 금액보다 크다 */
    debtGrew: '파산한 뒤로도 생활비가 밀려 빚이 더 늘었다.',
    repaidPending: '남은 채무는 갚았다. 매수 자격을 되찾기까지 정상 결산을 기다린다.',
    recovered: '남은 채무를 갚고 다시 매수할 수 있게 됐다.',
    rebuy: '빚을 갚고 다시 주식을 샀던 날이 떠오른다.',
  },
} as const;
