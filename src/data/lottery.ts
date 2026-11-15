// 초대 복권 (V3-3, 기획서 7장 "초대"). 초대장을 공유하면 긁는 즉석 복권 한 장. 화면은 src/ui/Lottery.tsx.
// 글의 규칙은 CONTENT_RULES.md.
//
// - daily: 하루에 받을 수 있는 장 수
// - prizes: 금액(원, 0은 꽝)과 그 확률. 확률의 합은 1
// - lose: 꽝일 때 한 줄 (여럿이면 하나를 고른다)
// - win: 당첨 금액마다 한 줄 (여럿이면 하나를 고른다)
// - name·max: 복권 표에 찍힌 이름과 "최고" 딱지

export const LOTTERY = {
  daily: 5,
  name: '물렸다 복권',
  max: '최고 100만 원',
  prizes: [
    { amount: 0, chance: 0.5 },
    { amount: 5_000, chance: 0.25 },
    { amount: 10_000, chance: 0.15 },
    { amount: 50_000, chance: 0.07 },
    { amount: 100_000, chance: 0.025 },
    { amount: 1_000_000, chance: 0.005 },
  ],
  lose: ['꽝. 복권도 물렸다.', '꽝. 손톱만 은색이 됐다.', '꽝. 오늘 운은 장중에 다 썼다.', '꽝. 이건 손절도 안 된다.', '꽝. 기대한 만큼 떨어졌다.', '꽝. 그래도 친구는 남았다.'],
  win: {
    5_000: ['5천 원. 커피 한 잔은 건졌다.'],
    10_000: ['만 원. 점심은 복권이 샀다.'],
    50_000: ['5만 원. 치킨이 공짜가 됐다.'],
    100_000: ['10만 원. 손이 떨려서 한 번 더 긁었다.'],
    1_000_000: ['100만 원. 주식보다 낫다.'],
  } as Record<number, string[]>,
};

/** 0 이상 1 미만의 수 r로 금액을 뽑는다 (확률표를 차례로 더해 r이 들어가는 칸) */
export function drawPrize(r: number): number {
  let s = 0;
  for (const p of LOTTERY.prizes) {
    s += p.chance;
    if (r < s) return p.amount;
  }
  return 0;
}

/** 그 금액의 한 줄 (k번째, 넘치면 돌려 쓴다) */
export function prizeLine(amount: number, k: number): string {
  const lines = amount ? (LOTTERY.win[amount] ?? []) : LOTTERY.lose;
  return lines.length ? lines[Math.abs(k) % lines.length]! : '';
}
