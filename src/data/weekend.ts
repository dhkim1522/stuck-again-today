/** 주말 장소 카드와 요약에서 쓰는 활동. */
export const WEEKEND_PLACES = {
  'weekend-work': {
    title: '주말 출근',
    description: '회사에서 밀린 일 마치기',
    result: '조용한 사무실에서 밀린 일을 끝냈다.',
  },
  racecourse: {
    title: '경마장 가기',
    description: '한 경주에 베팅하거나 관전하기',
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
  'running-first-run': {
    title: '동네에서 함께 달리기',
    description: '주말 아침 동네 모임에 가 보기',
    result: '동네 달리기 모임에서 지안을 만났다. 지안과 나란히 달리고, 끝나고 나서 함께 물을 마셨다.',
  },
  'running-second-run': {
    title: '지안과 다시 달리기',
    description: '지난번 함께 달린 지안과 공원 한 바퀴',
    result: '다시 만난 지안과 달렸다. 뛰고 나서도 벤치에 앉아 한참 이야기했다.',
  },
  'running-walk': {
    title: '지안과 천천히 걷기',
    description: '달리기 대신 시간을 맞춰 동네 걷기',
    result: '시간을 맞춰 지안과 동네를 걸었다. 달리기보다 느리게 걸으니 지난번에는 못 들은 이야기가 들렸다.',
  },
  'running-old-walk': {
    title: '지안과 예전 공원 걷기',
    description: '함께 달리던 공원 길을 천천히 걷기',
    result: '지안과 예전 공원 길을 걸었다. 쉬어 가고 싶은 벤치를 둘 다 먼저 알아봤다.',
  },
  'reunion-wedding': {
    title: '동기의 결혼식에 가기',
    description: '오랜만에 동기들을 만나는 자리',
    result: '동기를 축하하고 나오다 예전에 함께 수업을 들었던 해원을 만났다. 번호가 그대로냐며 서로 웃었다.',
  },
  'reunion-walk': {
    title: '오랜 친구 해원과 걷기',
    description: '결혼식에서 다시 만난 해원과 동네 걷기',
    result: '해원과 동네를 걸었다. 옛날 이야기를 하다가 요즘의 서로가 더 궁금해졌다.',
  },
  'reunion-old-photos': {
    title: '해원과 오래된 사진 보기',
    description: '오래전 결혼식 사진 속 이름 맞혀 보기',
    result: '해원과 오래된 사진을 함께 봤다. 서로 기억하는 이름을 하나씩 맞춰 봤다.',
  },
  // 이야기 3 「돌아온 사람」의 결혼식. 다녀온 결과는 결말마다 `src/data/stories/returned.ts`의 변형이 고른다.
  'returned-wedding': {
    title: '모임 결혼식에 가기',
    description: '달리기 모임에서 만난 두 사람의 결혼식',
    result: '식장에서 지안이 우산은 잘 쓰느냐고 물었다. 두 번 잃어버렸다 찾았다고 하자 너답다며 웃었다.',
  },
  'returned-wedding-late': {
    title: '동기 부부의 식에 가기',
    description: '소개팅을 주선한 동기 부부의 두 번째 결혼식',
    result: '그 사람과 한 탁자에 앉았다. 동기가 그때 괜한 일을 했느냐고 묻자 둘 다 아니라고 답했다.',
  },
  // 이야기 5 「아버지의 통장」. 엄마의 전화에서 간다고 한 판의 45세 10-11(토)에만 나온다.
  'passbook-home': {
    title: '본가에 다녀오기',
    description: '내 방 짐을 정리하러 가기',
    result: '내 방 서랍 맨 아래 칸에서 아버지 이름의 통장이 나왔다. 아버지는 저녁까지 돌아오지 않았다.',
  },
} as const;

export type WeekendPlace = keyof typeof WEEKEND_PLACES;
