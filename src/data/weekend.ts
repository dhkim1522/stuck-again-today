/** 주말 장소 카드와 요약에서 쓰는 활동. */
export const WEEKEND_PLACES = {
  racecourse: {
    title: '경마장 가기',
    description: '한 경주에 참여하거나 관전하기',
    result: '경마장에서 한 경주를 보고 돌아왔다.',
  },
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
  'photo-solo': {
    title: '혼자 찍으러 간다',
    description: '동네 풍경을 휴대폰에 담기',
    result: '휴대폰으로 동네의 첫 사진을 찍었다.',
  },
  'photo-group': {
    title: '사진 모임에 나간다',
    description: '같은 골목을 다른 눈으로 보기',
    result: '사진 모임에 나가 함께 동네를 찍었다.',
  },
  'photo-rest': {
    title: '이번에는 쉬기로 한다',
    description: '사진을 찍으러 가지 않고 집에서 쉬기',
    result: '사진을 찍으러 가지 않고 집에서 쉬었다.',
  },
  'lease-visit': {
    title: '다른 집을 보러 간다',
    description: '집 안을 둘러보고 월세 조건을 살펴보기',
    result: '다른 집을 직접 살펴보고 월세 조건을 알아봤다.',
  },
  'lease-rest': {
    title: '집에서 쉬기',
    description: '집을 보러 가지 않고 느긋하게 보내기',
    result: '집을 둘러보러 가지 않고 그 주말은 집에서 쉬었다.',
  },
} as const;

export type WeekendPlace = keyof typeof WEEKEND_PLACES;
