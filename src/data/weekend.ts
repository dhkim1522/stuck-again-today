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
} as const;

export type WeekendPlace = keyof typeof WEEKEND_PLACES;
