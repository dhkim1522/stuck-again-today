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
 * 연 때와 곳에 따라 바뀌는 그림의 설명 (src/ui/phoneArt.ts의 phoneSceneAt). 휴대폰(lifeMessages)·고지서(lifeBills)·명세서(lifeFinance)를
 * 빌려 쓰는 카드가 지금 그림이 아닌 판으로 열리면 그 판의 설명을 쓴다. 지금 그림 그대로면 카드의 설명 그대로다.
 * 설명은 그림에 보이는 것만 적는다. 명세서의 집 판(O3·O4·O5)에는 지폐·서류 묶음·봉투·도장이 있다.
 * 낮 판은 해 뜬 뒤부터 노을 끝 전까지, 날씨와 상관없이 나오므로 「낮빛」이라 쓰고, 밤 판은 노을 끝 뒤와 해 뜨기 전에도 나오므로 창밖의 불 켜진 집들(길의 판은 켜진 전구)로 쓴다. 아침·저녁·밤이나 햇빛처럼 시각·날씨를 못 박는 말은 쓰지 않는다
 */
export const timedIllustrations: Record<string, string> = {
  lifeMessagesMorning: '낮빛이 드는 부엌 식탁 위 휴대폰에 열린 대화 화면과 김이 나는 머그',
  lifeMessagesMorningWinter: '잎 진 나무가 보이는 낮빛 드는 부엌 식탁 위 휴대폰에 열린 대화 화면과 김이 나는 머그',
  lifeMessagesOffice: '사무실 책상 위 휴대폰에 열린 대화 화면과 출입증',
  lifeMessagesHomeNight: '창밖에 불 켜진 집들이 보이는 부엌 식탁 위 휴대폰에 열린 대화 화면과 김이 나는 머그',
  lifeMessagesHomeNightWinter: '잎 진 나무 너머 불 켜진 집들이 보이는 부엌 식탁 위 휴대폰에 열린 대화 화면과 김이 나는 머그',
  lifeMessagesWayDay: '낮빛이 드는 골목 가게 앞 벤치에 놓인 가죽 서류 가방과 대화 화면이 열린 휴대폰',
  lifeMessagesWayNight: '처마 전구가 켜진 골목 가게 앞 벤치에 놓인 가죽 서류 가방과 대화 화면이 열린 휴대폰',
  lifeBillsWinter: '잎 진 나무 너머 불 켜진 집들이 보이는 창가 책상 위에 펼쳐진 고지서 두 장과 계산기',
  lifeBillsMorningWarm: '낮빛이 드는 창가 책상 위에 펼쳐진 고지서 두 장과 계산기',
  lifeBillsMorningWinter: '잎 진 나무가 보이는 낮빛 드는 창가 책상 위에 펼쳐진 고지서 두 장과 계산기',
  lifeSheetsOffice: '사무실 책상 위에 놓인 표 두 장과 연필, 계산기',
  lifeFinanceOffice: '사무실 책상 위에 놓인 봉투와 명세서',
  lifeFinanceMorning: '낮빛이 드는 방 책상 위에 놓인 지폐와 서류 묶음, 봉투, 도장',
  lifeFinanceMorningWinter: '잎 진 나무가 보이는 낮빛 드는 방 책상 위의 지폐와 서류 묶음, 봉투, 도장',
  lifeFinanceWinter: '잎 진 나무 너머 불 켜진 집들이 보이는 창가 책상 위의 지폐와 서류 묶음, 봉투, 도장',
};
