// 주총 이야기의 카드와 소식 문구. 자격 안내는 확정된 조건을 인자로 넣는다.
export const shareholderStoryCopy = {
  announcement: {
    title: '영화공장, 할인 상영 관객 증가',
    text: '영화공장은 잠정 집계에서 할인 상영 관객이 늘었다고 밝혔다. 주주총회 일정도 공개했다.',
  },
  reservation: {
    title: '주총에 가는 날',
    text: '잠정 집계에서 영화공장 할인 상영 관객이 늘었다. 주주총회에 갈까?',
    dateLabel: '주총 일시',
    conditionLabel: '참석 조건',
    ineligible: '참석 조건 미충족',
    /** life-v3에서 예약할 수 없는 판의 제목과 본문(대본 9 나5). 「참석 조건 미충족」 줄이 이유를 보여 준다 */
    closed: {
      title: '영화공장 주총 소식',
      text: '잠정 집계에서 영화공장 할인 상영 관객이 늘었다. 주주총회 날짜도 나왔다. 공개 자료는 누구에게나 열려 있다.',
    },
    choices: { reserve: '주총 참석 예약', skip: '넘기기' },
    reserved: '주총 참석을 예약했다.',
    skipped: '이번 주총은 예약하지 않았다.',
    condition: (date: string) => `${date} 직전에 영화공장 1주 이상 보유`,
  },
  meeting: {
    title: '주총 접수대 앞에서',
    appointmentTitle: '영화공장 주주총회',
    text: '할인 상영의 행사 비용이 이익에 어떤 영향을 주는지 물어볼까?',
    choices: { attend: '반차 내고 참석', skip: '가지 않기' },
    attended: '주총에 참석해 행사당 비용이 이익에 미치는 영향을 물었다.',
    answer: '회사는 공개 자료에서 할인 상영의 행사 비용이 영업비용에 포함된다고 설명했다.',
    skipped: '예약한 주총에 가지 않았다.',
  },
  reading: {
    title: '공개 자료를 볼까',
    text: '영화공장의 공개 자료에서 할인 상영 비용을 살펴볼 수 있다.',
    choices: { read: '자료 읽기', skip: '넘기기' },
    read: '공개 자료에는 할인 상영 행사 비용이 영업비용에 포함된다고 적혀 있다.',
    skipped: '공개 자료를 읽지 않고 넘겼다.',
  },
  earningsNews: {
    title: '영화공장, 관객 늘었지만 이익 감소',
    acknowledge: '확인',
    text: '할인 상영 관객은 28% 늘었지만 행사 비용 증가로 영업이익은 12% 줄었다.',
    questioned: '주총에서 행사당 비용과 이익의 관계를 물었다.',
    read: '공개 자료에서 할인 상영 비용과 수익을 살펴봤다.',
  },
  comparison: {
    newsTitle: '한소리뮤직, 공연 관객 수 신기록',
    newsText: '한소리뮤직은 공연 관객 5만 명으로 신기록을 세웠다. 공연 수익은 12억 원, 대관비는 4억 원이다.',
    title: '또 다른 관객 수 신기록',
    text: '한소리뮤직의 공연 수익과 원가 자료를 영화공장의 할인 상영과 함께 살펴볼까?',
    choices: { compare: '비교해 보기', skip: '넘기기' },
    compared: '공연 수익 12억 원과 대관비 4억 원을 확인했다. 할인 상영의 행사 비용은 영업비용에 포함됐다.',
    skipped: '이번 공시는 넘겼다.',
  },
  retrospect: {
    attended: '반차를 내고 주총에 가서 행사 비용이 이익에 미치는 영향을 물었다.',
    read: '영화공장의 공개 자료에서 할인 상영 비용과 수익을 읽었다.',
    compared: '한소리뮤직의 공연 수익과 원가를 할인 상영 자료와 함께 살펴봤다.',
    trade: (stock: string, quantity: number, side: 'buy' | 'sell') => `${stock} ${quantity}주를 ${side === 'buy' ? '매수' : '매도'}했다.`,
  },
  notices: {
    meetingMissed: '예약한 주총에 참석하지 못했다. 공개 자료는 읽을 수 있다.',
    comparisonMissed: '공시를 비교할 기회를 놓쳤다.',
  },
} as const;
