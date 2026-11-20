// 자산 단계와 갈림길 (V2-1·V2-6, 기획서 6장 "자산 단계와 갈림길"). 목록에 하나 더하면 갈림길이 늘어난다.
// 글의 규칙은 CONTENT_RULES.md.
//
// - id: 이름표(한 번 정하면 바꾸지 않는다. 계좌에 "고른 것"으로 남는다)
// - at: 총자산(현금 + 보유 평가 금액)이 처음 이 금액 이상이 된 날 아침에 갈림길 카드가 뜬다
// - name: 단계 이름(내 정보 탭에 보인다)
// - title, body: 갈림길 카드의 제목과 본문("~다" 서술)
// - yes / no: 두 선택지. label 버튼 글, after 고른 뒤 결과 한 줄
//   - cash: 고르는 순간 한 번 나가는 돈(음수). 현금이 모자라면 마이너스 통장으로
//   - rent: 달마다 나가는 월세·관리비가 바뀌는 폭(원)
//   - livingPerDay: 하루 생활비가 바뀌는 폭(원)
//   - scene: 장면 바꾸기. 'home' = 집 장면이 이 판으로, 'commute' = 출퇴근 장면이 이 판으로(디자이너가 그린다. 그림이 없으면 지금 장면 그대로)
// - askAgainDays: "아직"을 고르면 며칠(게임 날짜, 주말 포함) 뒤 아침에 다시 묻나. 그날 총자산이 at보다 적으면 넘어섰을 때 다시

export interface MilestoneChoice {
  label: string;
  after: string;
  cash?: number;
  minutes?: number;
  rent?: number;
  livingPerDay?: number;
  scene?: { home?: string; commute?: string };
}

export interface Milestone {
  id: string;
  at: number;
  name: string;
  title: string;
  body: string;
  art: { scene: string; alt: string };
  yes: MilestoneChoice;
  no: MilestoneChoice;
  askAgainDays: number;
  /** 이 버전에서 켠다. 아직 그림이 없는 갈림길은 false로 두면 뜨지 않는다 */
  on: boolean;
}

export const MILESTONES: Milestone[] = [
  {
    id: 'move-tworoom',
    at: 10_000_000,
    name: '천만 원',
    title: '통장에 0이 일곱 개다',
    body: '처음으로 천만 원을 넘겼다. 부동산 앱에서 투룸 사진을 넘겨 본다. 창문이 두 개다.',
    art: { scene: 'lifeForkApartment', alt: '열쇠와 이삿짐이 놓인 투룸' },
    yes: {
      label: '투룸으로 이사한다',
      minutes: 120,
      after: '이사 업체 아저씨가 "짐이 별로 없네요" 했다. 방이 하나 더 생겼고, 채울 것은 없다.',
      cash: -1_500_000,
      rent: 200_000,
      scene: { home: 'tworoom' },
    },
    no: {
      label: '아직은 원룸',
      after: '원룸도 정들었다. 침대에서 냉장고까지 두 걸음이다.',
    },
    askAgainDays: 30,
    on: true,
  },
  {
    id: 'buy-car',
    at: 50_000_000,
    name: '오천만 원',
    title: '지하철 손잡이가 무겁다',
    body: '자산이 오천만 원을 넘었다. 출근길에 옆 차선의 새 차를 오래 쳐다봤다.',
    art: { scene: 'lifeForkCar', alt: '비 내린 거리의 은색 승용차' },
    yes: {
      label: '차를 산다',
      after: '새 차 냄새가 난다. 주차장 자리를 찾다가 지각했다.',
      cash: -20_000_000,
      livingPerDay: 5_000,
      scene: { commute: 'car' },
    },
    no: {
      label: '지하철이 낫다',
      after: '지하철에서는 주식 앱을 볼 수 있다. 운전하면서는 못 본다.',
    },
    askAgainDays: 30,
    on: true,
  },
  // 이후(V5 큰 갈림길 후보): 3억 원 "퇴사할까?", 결혼, 내 집 마련. ROADMAP.md
];
