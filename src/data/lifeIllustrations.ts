/** 생활 사건에 맞는 수채화 장면. scene은 src/assets/events/의 파일 이름이다. */
export const lifeIllustrations: Record<string, { scene: string; alt: string }> = {
  wedding: { scene: 'lifeWedding', alt: '작은 방 책상 위에 놓인 청첩장과 축의금 봉투' },
  meetup: { scene: 'coworkerDinner', alt: '식당에서 저녁을 함께 먹는 사람들' },
  festival: { scene: 'lifeGift', alt: '책상 위에 놓인 봉투와 작은 선물' },
  tip: { scene: 'lifeMessages', alt: '책상 위 휴대폰에 열린 대화 화면' },
  phone: { scene: 'lifePhoneRepair', alt: '지하철 바닥에 떨어져 금이 간 휴대폰' },
  kickboard: { scene: 'lifeAccident', alt: '턱 옆에 쓰러진 공유 킥보드와 가방' },
  bonus: { scene: 'lifeFinance', alt: '책상 위에 놓인 서류와 지폐' },
  'tax-refund': { scene: 'lifeFinance', alt: '책상 위에 놓인 서류와 돈' },
  chicken: { scene: 'lifeChicken', alt: '방 안 책상에 놓인 치킨과 반찬' },
  beef: { scene: 'coworkerDinner', alt: '식당 식탁 위의 고기와 반찬' },
  'gas-bill': { scene: 'lifeBills', alt: '온도 조절기 옆 책상에 놓인 공과금 고지서' },
  'electric-bill': { scene: 'lifeBills', alt: '방 안 책상에 놓인 공과금 고지서' },
  subscriptions: { scene: 'lifeBills', alt: '책상 위에 펼쳐진 고지서 두 장과 계산기' },
  umbrella: { scene: 'lifeCommute', alt: '비 오는 정류장 벤치에 놓인 우산' },
  lotto: { scene: 'lifeLotto', alt: '책상 위 복권과 지폐 한 장' },
  'boss-birthday': { scene: 'lifeGift', alt: '책상 위에 놓인 작은 선물과 봉투' },
  secondhand: { scene: 'lifeSecondhand', alt: '포장 상자 곁에 놓인 중고 모니터' },
  'secondhand-monitor': { scene: 'lifeSecondhand', alt: '포장 상자 곁에 놓인 중고 모니터' },
  'bus-fare': { scene: 'lifeCommute', alt: '정류장 벤치에 놓인 교통카드와 우산' },
  'dinner-canceled': { scene: 'lifeMessages', alt: '책상 위 휴대폰에 열린 대화 화면' },
  'coworker-dinner': { scene: 'coworkerDinner', alt: '퇴근 뒤 작은 식당에서 저녁을 먹는 동기들' },
};

/**
 * 연 때와 곳에 따라 바뀌는 그림의 설명 (src/ui/phoneArt.ts의 financeSceneAt). 명세서 그림(lifeFinance) 카드가
 * 사무실 낮(해 뜬 뒤~17:30)에 열리면 사무실 책상(2.1 그림 O2), 집에서 해 뜬 뒤~노을 전에 열리면 햇빛 드는 방 책상(O3)이다. 두 그림 모두 지폐 없이 봉투와 명세서다
 */
export const timedIllustrations = {
  lifeFinanceOffice: '사무실 책상 위에 놓인 봉투와 명세서',
  lifeFinanceMorning: '햇빛이 드는 방 책상 위에 놓인 봉투와 명세서',
} as const;
