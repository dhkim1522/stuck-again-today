/**
 * 「판 종목을 동기가 산다」. 기획은 `docs/game-2.0/sold-stock-story.md`이고 문구는 이 파일에만 둔다.
 *
 * 29세에 처음 가진 종목을 전부 판 날, 동기가 그 종목을 한 주 산다. 12:20에 점심 줄에서 알리고(선택 둘),
 * 15:40에 그날 성적을 말한다(등락 세 갈래). 기록(LifeFact) 대신 계좌의 `soldStockMates`에 한 줄을 남긴다.
 * 시각과 등락은 체결가와 시세로만 정해지므로 클라이언트와 서버 재생이 같은 값을 얻는다.
 * 일부 매도는 적지 않고, 장면이 하나도 나오지 않고 지나간 기록은 다음 날부터의 전량 매도가 대신한다(한 판에 한 번).
 * 돈·보상·가상 손익은 없다. 그 뒤의 매도(두 번째부터)는 아직 없고, 붙일 때 `SOLD_STOCK_MATE_RULES.ages`와
 * 기록 조건(`src/engine/soldStockMate.ts` `noteSoldStock`)을 넓힌다.
 *
 * 그림을 읽지 않는다. 서버 재생도 이 파일을 읽는다.
 */

export const SOLD_STOCK_MATE_STORY = 'sold-stock-mate';

export const SOLD_STOCK_MATE_RULES = {
  /** 첫 매도 장면이 나오는 나이 */
  ages: [29] as const,
  /** 12:20 「네가 판 거, 내가 샀다」 */
  lunchMinute: 12 * 60 + 20,
  /** 15:40 「동기의 성적」 */
  reportMinute: 15 * 60 + 40,
  /** 이 시각부터 판 종목은 점심 장면 없이 15:40 한 장으로 합친다 */
  mergeFrom: 12 * 60,
  /** 이 시각부터 판 종목은 다음 거래일 12:20에 시작한다 */
  nextDayFrom: 15 * 60 + 20,
  /** 같은 시각 근처의 다른 이야기와 이만큼(분) 안에 겹치면 그날은 쉰다 */
  storyGap: 60,
  /** 등락률이 이 값 이상이면 오름, 음수로 이하면 내림, 그 사이는 그대로 */
  moveRate: 0.03,
} as const;

export type SoldMateChoice = 'why' | 'stop';
export type SoldMateMove = 'up' | 'down' | 'flat';

export const SOLD_MATE_COPY = {
  lunch: {
    title: '네가 판 거, 내가 샀다',
    /** `{종목}`은 판 종목 이름 */
    text: '점심 줄에서 동기가 휴대폰을 내민다. “{종목} 한 주 샀어. 네가 파는 거 보고.”',
    choices: {
      why: { label: '왜 샀냐고 묻는다', reply: '파는 사람이 있어야 사는 사람도 있다고 했다. 틀린 말은 아니다.' },
      stop: { label: '말린다', reply: '이미 샀다고 했다. 말릴 거면 아침에 말렸어야 한다고 했다.' },
    },
  },
  report: {
    title: '동기의 성적',
    /** `{등락}`은 체결가에서 15:40 시세까지의 등락률(+3.2%처럼) */
    text: {
      up: '동기가 커피를 두 잔 들고 왔다. “{등락}. 이건 네가 사는 거나 마찬가지야.”',
      down: '동기가 자판기 앞에 오래 서 있다. “{등락}. 너 뭐 알고 판 거지?”',
      flat: '동기가 휴대폰을 흔들어 본다. “사고 나서 그대로야. 이거 켜져 있는 거 맞지?”',
    },
    /** 12:00 이후에 팔아 점심 장면이 없던 날. 점심 장면의 대사를 성적 대사 앞에 잇는다(선택지 없음) */
    merged: {
      up: '동기가 커피를 두 잔 들고 왔다. “{종목} 한 주 샀어. 네가 파는 거 보고. {등락}. 이건 네가 사는 거나 마찬가지야.”',
      down: '동기가 자판기 앞에 오래 서 있다. “{종목} 한 주 샀어. 네가 파는 거 보고. {등락}. 너 뭐 알고 판 거지?”',
      flat: '동기가 휴대폰을 흔들어 본다. “{종목} 한 주 샀어. 네가 파는 거 보고. 사고 나서 그대로야. 이거 켜져 있는 거 맞지?”',
    },
  },
} as const satisfies {
  lunch: { title: string; text: string; choices: Record<SoldMateChoice, { label: string; reply: string }> };
  report: { title: string; text: Record<SoldMateMove, string>; merged: Record<SoldMateMove, string> };
};

export function soldMateMove(rate: number): SoldMateMove {
  // 나눗셈 끝자리 오차로 딱 3%가 갈래를 못 넘는 일을 막는다
  const r = Math.round(rate * 1e6) / 1e6;
  if (r >= SOLD_STOCK_MATE_RULES.moveRate) return 'up';
  if (r <= -SOLD_STOCK_MATE_RULES.moveRate) return 'down';
  return 'flat';
}
