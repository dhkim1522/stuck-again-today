// 처음 안내 (V1-3, ROADMAP.md). 한꺼번에 설명하지 않고, 그 상황이 처음 왔을 때 한 줄씩 한 번만 보여 준다.
// 글의 규칙은 CONTENT_RULES.md, 화면 안내의 말투("~요")는 docs/pixel/UI_RULES.md.
//
// - START_NOTE: 처음 시작 화면(이름 입력) 아래의 설명 줄
// - GUIDE: 처음 한 번만 뜨는 안내 한 줄
//   - id: 이름표(한 번 정하면 바꾸지 않는다. 계좌에 "본 안내"로 남는다)
//   - when: 언제 뜨나. 개발자가 이 설명대로 조건을 잇는다
//   - text: 안내 한 줄(폭 44 이하, content.test.ts가 본다)
//   - order: 같은 때에 둘이 겹치면 작은 것부터 하나씩

export interface GuideLine {
  id: string;
  when: string;
  text: string;
  order: number;
}

export const START_NOTE = '첫날 아침. 통장에는 500만 원이 있고, 월급날은 25일이에요. 게임 속 1분은 현실의 1분이고, 창을 닫아도 시간은 흘러요.';

export const GUIDE: GuideLine[] = [
  // ── 처음 30초 ──
  { id: 'first-morning', order: 1, when: '처음 시작한 날, 아침 알람이 멎은 뒤', text: '폰을 누르면 투스증권이 열려요. 장은 08:00에 열려요.' },
  { id: 'first-phone', order: 2, when: '폰을 처음 열었을 때', text: '종목을 눌러 매수해 보세요. 마음에 드는 건 관심에 담아 둘 수 있어요.' },
  { id: 'first-rumor', order: 3, when: '소문 딱지가 붙은 소식이 처음 떴을 때', text: '소문은 틀릴 때가 많아요. 믿을지는 내 몫이에요.' },

  // ── 그 순간이 처음 왔을 때 ──
  { id: 'first-buy', order: 10, when: '처음 매수했을 때(체결 화면 뒤)', text: '샀어요. 이제 기다리는 일만 남았어요.' },
  { id: 'first-official', order: 11, when: '공식 발표 딱지가 붙은 소식이 처음 떴을 때', text: '이미 소문에 오른 종목은 발표 날 오히려 내릴 수 있어요.' },
  { id: 'first-limit', order: 12, when: '보유·관심 종목이 처음 상한가나 하한가에 닿았을 때', text: '하루에 ±30%까지만 움직여요. 상한가에선 매수, 하한가에선 매도가 안 돼요.' },
  { id: 'first-life', order: 13, when: '생활 카드가 처음 떴을 때', text: '생활은 주식과 상관없이 돈을 가져가요. 가끔은 주기도 해요.' },
  { id: 'first-close', order: 14, when: '처음 20:00 결산을 닫았을 때', text: '장이 끝났어요. 자고 싶을 때 잠자기를 누르면 내일 아침으로 넘어가요.' },
  { id: 'first-late', order: 15, when: '처음으로 자정을 넘겨 깨어 있을 때', text: '새벽 2시가 되면 저절로 잠들어요. 내일 아침은 7시예요.' },
  { id: 'first-back', order: 16, when: '처음으로 창을 닫았다가 돌아온 요약 화면을 닫았을 때', text: '창을 닫아 둔 사이에도 세상은 흘렀어요. 지난 소식은 뉴스 탭에 있어요.' },
  { id: 'first-payday', order: 17, when: '처음 월급이 들어온 날 아침', text: '월급날이에요. 무엇을 살지, 아껴 둘지는 내 몫이에요.' },
  { id: 'first-minus', order: 18, when: '현금이 처음 0원 아래로 내려갔을 때', text: '현금이 마이너스예요. 팔거나 월급을 기다리는 동안은 매수할 수 없어요.' },
  { id: 'first-bigmode', order: 19, when: '폰을 세 번째로 열었을 때(폰 모드를 아직 안 써 봤다면)', text: '크게를 누르면 투스증권만 화면 가득 볼 수 있어요.' },
];
