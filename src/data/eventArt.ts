// 이벤트 한 컷 (수채화, docs/watercolor/scene-event-*.js). 이벤트 이름(events.ts의 id)마다 그림 하나.
// 그림을 새로 그리면 여기에 한 줄 더한다. 그림이 없는 이벤트는 그림 없이 글만 뜬다.
// 전용 그림이 없는 이벤트는 종류별 대표 그림을 쓴다: 숫자가 움직인 사건은 시세판(BOARD), 물건을 만들고 파는 사건은 공장(FACTORY),
// 회사가 사고를 친 사건은 사과 기자회견(PRESS). 전용 그림이 생기면 그 이벤트의 줄만 바꾼다.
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

export const EVENT_ART: Record<string, EventArt> = {
  'idol-dating': ROMANCE,
  'opec-cut': OIL,
  'strait-tension': OIL,
  clinical: DRUG,
  'drug-approval': DRUG,
  'drug-fasttrack': DRUG,
  // 숫자가 움직인 사건
  'rate-cut': BOARD, 'rate-hike': BOARD, 'fx-surge': BOARD, 'value-up': BOARD, 'global-crash': BOARD, 'trading-frenzy': BOARD, tariff: BOARD, 'windfall-tax': BOARD,
  earnings: BOARD, 'earnings-shock': BOARD, buyback: BOARD, 'rights-offering': BOARD, 'dividend-up': BOARD, 'stock-split': BOARD, 'block-sale': BOARD,
  delisting: BOARD, 'celeb-buy': BOARD, 'ma-target': BOARD, 'political-theme': BOARD, 'youtuber-pick': BOARD,
  // 물건을 만들고 파는 사건
  'big-order': FACTORY, 'hit-product': FACTORY, 'tech-export': FACTORY, 'cost-spike': FACTORY, 'kfood-boom': FACTORY, 'chip-glut': FACTORY,
  'lithium-crash': FACTORY, 'defense-export': FACTORY, 'ev-subsidy': FACTORY,
  // 회사가 사고를 친 사건
  embezzle: PRESS, 'ceo-gaffe': PRESS, 'data-leak': PRESS, outage: PRESS, 'mis-selling': PRESS, recall: PRESS, contamination: PRESS,
};
