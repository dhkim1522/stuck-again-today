/** 발표 결과별 마감 기사. {stock}에는 발표한 종목 이름을 넣는다. */
export const MARKET_CLOSE_COPY: Readonly<Record<string, Readonly<Record<string, { title: string; lead: string }>>>> = {
  'memory-supply': {
    signed: {
      title: '{stock}, 메모리 공급 계약 발표 뒤 마감',
      lead: '큰나라 AI 회사에 차세대 메모리를 5년간 독점 공급한다고 발표했다.',
    },
    lost: {
      title: '{stock}, 발열 시험 탈락 발표 뒤 마감',
      lead: '차세대 메모리 시험용 모듈이 발열 기준을 넘겨 품질 시험에서 탈락했다.',
    },
  },
  'robot-order': {
    signed: {
      title: '{stock}, 로봇 500대 수주한 날 마감',
      lead: '새벽배송 물류센터에 로봇 500대를 공급한다고 발표했다.',
    },
    test: {
      title: '{stock}, 시범 운행 해명 뒤 마감',
      lead: '영상에 나온 로봇은 시범 운행용 한 대였고 아직 계약은 없다고 밝혔다.',
    },
  },
};

export const MARKET_CLOSE_MOVE_COPY = {
  up: '종가는 {close}원으로 전 거래일보다 {delta}원({change}) 올랐다.',
  flat: '종가는 {close}원으로 전 거래일 대비 보합({change})이었다.',
  down: '종가는 {close}원으로 전 거래일보다 {delta}원({change}) 내렸다.',
} as const;
