// 이벤트 한 컷 (수채화, docs/watercolor/scene-event-*.js). 이벤트 이름(events.ts의 id)마다 그림 하나.
// 그림을 새로 그리면 여기에 한 줄 더한다. 그림이 없는 이벤트는 그림 없이 글만 뜬다.
// 전용 그림이 없는 이벤트는 종류별 대표 그림을 쓴다: 숫자가 움직인 사건은 시세판(BOARD), 물건을 만들고 파는 사건은 공장(FACTORY),
// 회사가 사고를 친 사건은 사과 기자회견(PRESS), 떠나거나 못 떠나는 사건은 공항(AIR), 스타가 주인공인 사건은 무대(STAGE),
// 모두가 그 앱을 쓰는 사건은 손안의 화면(APP). 전용 그림이 생기면 그 이벤트의 줄만 바꾼다.
// alt는 그림을 볼 수 없는 사람에게 읽어 주는 설명.

export interface EventArt {
  /** WCScenes 열쇠 */
  scene: string;
  alt: string;
}

const ROMANCE: EventArt = {
  scene: 'rumorWin',
  alt: '밤 골목에서 본 카페 창. 창가에 모자와 마스크를 쓴 사람과 머리가 긴 사람이 마주 앉아 있다. 앞쪽 구석에서 누군가 사진기를 들고 플래시를 터뜨린다.',
};
const OIL: EventArt = {
  scene: 'oilSign',
  alt: '노을 진 주유소. 가격판의 숫자가 치솟고, 값이 더 오르기 전에 넣으려는 차들이 줄을 섰다. 기름통을 든 사람이 가격판을 올려다본다.',
};
const DRUG: EventArt = {
  scene: 'drugVial',
  alt: '장갑 낀 손이 작은 약병을 빛에 비춰 든다. 뒤에서 보안경을 쓴 연구원이 들여다보고, 모니터에는 오르는 그래프가 떠 있다.',
};

const BOARD: EventArt = {
  scene: 'marketBoard',
  alt: '증권사 시세판. 빨간 숫자와 파란 숫자가 섞여 흔들린다. 그 앞에 뒷짐 진 어르신, 머리를 감싸 쥔 사람, 전화를 거는 사람, 만세를 부르는 사람이 나란히 서 있다.',
};
const FACTORY: EventArt = {
  scene: 'factoryLine',
  alt: '공장 안. 컨베이어를 따라 상자가 줄줄이 나오고 맨 앞 상자에 출하 도장이 찍힌다. 노란 로봇 팔이 상자를 집고, 안전모를 쓴 사람이 점검판을 본다.',
};
const PRESS: EventArt = {
  scene: 'pressBow',
  alt: '기자회견장. 회사 이름이 줄줄이 찍힌 벽 앞에서 대표가 마이크 다발을 앞에 두고 고개를 깊이 숙였다. 기자들이 사진기를 치켜들고 플래시를 터뜨린다.',
};
const AIR: EventArt = {
  scene: 'airGate',
  alt: '공항 출발 대합실. 안내판의 줄마다 탑승 중, 지연, 결항이 섞여 깜빡인다. 노란 겉옷에 빨간 여행 가방을 든 사람이 안내판을 올려다보고, 창밖에는 비행기가 서 있다.',
};
const STAGE: EventArt = {
  scene: 'stageLight',
  alt: '공연장. 조명 세 줄기가 무대 위의 세 사람에게 꽂히고 색종이가 날린다. 어두운 객석에서는 응원봉이 물결친다.',
};
const APP: EventArt = {
  scene: 'appScreen',
  alt: '지하철에서 손에 든 폰. 화면 속 도우미가 "그걸 알면 제가 여기 있겠어요?"라고 대답하고, 쓰는 사람 수가 치솟는다. 뒤의 승객들도 모두 폰을 보고 있다.',
};

export const EVENT_ART: Record<string, EventArt> = {
  'idol-dating': ROMANCE,
  'opec-cut': OIL,
  'strait-tension': OIL,
  clinical: DRUG,
  'drug-approval': DRUG,
  'drug-fasttrack': DRUG,
  'hairloss-trial': DRUG, 'stemcell-approval': DRUG, 'gene-export': DRUG, 'epidemic-order': DRUG, 'cdmo-order': DRUG, 'generic-first': DRUG,
  // 숫자가 움직인 사건
  'rate-cut': BOARD, 'rate-hike': BOARD, 'fx-surge': BOARD, 'value-up': BOARD, 'global-crash': BOARD, 'trading-frenzy': BOARD, tariff: BOARD, 'windfall-tax': BOARD,
  earnings: BOARD, 'earnings-shock': BOARD, buyback: BOARD, 'rights-offering': BOARD, 'dividend-up': BOARD, 'stock-split': BOARD, 'block-sale': BOARD,
  delisting: BOARD, 'celeb-buy': BOARD, 'ma-target': BOARD, 'political-theme': BOARD, 'youtuber-pick': BOARD,
  'crypto-rally': BOARD, 'vc-ipo': BOARD, 'gas-price-up': BOARD, 'lithium-stake': BOARD, 'patent-suit': BOARD,
  // 물건을 만들고 파는 사건
  'cost-spike': FACTORY, 'kfood-boom': FACTORY, 'chip-glut': FACTORY, 'lithium-crash': FACTORY, 'defense-export': FACTORY, 'ev-subsidy': FACTORY,
  'memory-supply': FACTORY, 'ai-chip-launch': FACTORY, 'chip-localize': FACTORY, 'robot-order': FACTORY, 'tank-export': FACTORY, 'warship-order': FACTORY,
  'ammo-order': FACTORY, 'crude-deal': FACTORY, 'solar-record': FACTORY, 'plastic-recycle': FACTORY, 'battery-supply': FACTORY, 'ramen-viral': FACTORY,
  'snack-craze': FACTORY, 'retail-hit': FACTORY, 'cloud-deal': FACTORY, 'makgeolli-boom': FACTORY, 'kbeauty-star': FACTORY, 'solid-state-demo': FACTORY,
  // 회사가 사고를 친 사건
  embezzle: PRESS, 'ceo-gaffe': PRESS, 'data-leak': PRESS, outage: PRESS, 'mis-selling': PRESS, contamination: PRESS,
  'battery-fire': PRESS, 'crypto-hack': PRESS, 'fee-hike': PRESS, 'audition-rigging': PRESS, 'health-food-fine': PRESS, 'contract-renewal': PRESS,
  // 떠나거나 못 떠나는 사건
  'air-incident': AIR, 'tourist-boom': AIR, 'new-route': AIR, 'group-tour': AIR, 'airline-merger': AIR,
  // 스타가 주인공인 사건
  'idol-debut': STAGE, comeback: STAGE, 'world-tour': STAGE, 'virtual-concert': STAGE, 'ott-hit': STAGE, 'ott-original': STAGE, 'movie-hit': STAGE,
  // 모두가 그 앱을 쓰는 사건
  'ai-model': APP, 'ai-assistant': APP, 'sns-challenge': APP, 'game-launch': APP, 'netbank-users': APP,
};
