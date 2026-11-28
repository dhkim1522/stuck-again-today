/** 주말 장소 카드와 요약에서 쓰는 활동. */
export const WEEKEND_PLACES = {
  home: {
    title: '집에서 쉬기',
    description: '느긋하게 주말 보내기',
    result: '집에서 푹 쉬며 주말을 보냈다.',
  },
  park: {
    title: '공원 가기',
    description: '가까운 동네 산책하기',
    result: '가까운 공원을 천천히 걸었다.',
  },
  'blind-date': {
    title: '소개팅 나가기',
    description: '동기가 소개해 준 사람과 만나기',
    result: '약속 장소에 먼저 도착했다. 메뉴판을 세 번 읽고 나서야 상대가 들어왔다. 상대에게 메뉴판을 세 번 읽었다고 하자, 둘이 웃었다.',
  },
  'blind-date-walk': {
    title: '같이 걷는다',
    description: '다시 만나 동네를 한 바퀴 걷기',
    result: '소개로 만난 사람과 주말에 동네를 걸었다.',
  },
} as const;

export type WeekendPlace = keyof typeof WEEKEND_PLACES;
