// 이벤트 한 컷 (수채화, docs/watercolor/scene-event-*.js). 이벤트 이름(events.ts의 id)마다 그림 하나.
// 그림을 새로 그리면 여기에 한 줄 더한다. 그림이 없는 이벤트는 그림 없이 글만 뜬다.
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

export const EVENT_ART: Record<string, EventArt> = {
  'idol-dating': ROMANCE,
  'opec-cut': OIL,
  'strait-tension': OIL,
  clinical: DRUG,
  'drug-approval': DRUG,
  'drug-fasttrack': DRUG,
};
