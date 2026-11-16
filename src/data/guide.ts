// 처음 안내 (V1-3, ROADMAP.md). 한꺼번에 설명하지 않고, 그 상황이 처음 왔을 때 한 줄씩 한 번만 보여 준다.
// 글의 규칙은 CONTENT_RULES.md, 화면 안내의 말투("~요")는 docs/pixel/UI_RULES.md.
//
// - GUIDE: 처음 한 번만 뜨는 안내 한 줄
//   - id: 이름표(한 번 정하면 바꾸지 않는다. 계좌에 "본 안내"로 남는다)
//   - when: 언제 뜨나. 개발자가 이 설명대로 조건을 잇는다
//   - text: 안내 한 줄(폭 44 이하, content.test.ts가 본다)
//   - order: 같은 때에 둘이 겹치면 작은 것부터 하나씩
//   - tag: 딱지 글(없으면 "처음")
//   첫날 따라 하기(FIRST_DAY)와 겹치는 넷(폰·출근, 종목 매수, 산 뒤, 결산 뒤 잠자기)은 따라 하기가 맡는다(2026-11-17)

export interface GuideLine {
  id: string;
  when: string;
  text: string;
  order: number;
  tag?: string;
}

export const GUIDE: GuideLine[] = [
  // ── 세상이 새로 열렸을 때 (2026-11-17, 예전 세상에서 하던 사람이 처음 열 때 한 번) ──
  { id: 'new-world', order: 0, tag: '새 세상', when: '예전 세상(2026년 11월 시작)의 저장으로 처음 열었을 때. 돈·종목·날짜는 새로 시작한다', text: '세상이 새로 열렸다. 2026년 1월, 첫 출근.' },

  // ── 처음 30초 ──
  { id: 'first-rumor', order: 3, when: '소문 딱지가 붙은 소식이 처음 떴을 때', text: '소문은 틀릴 때가 많아요. 믿을지는 내 몫이에요.' },
  { id: 'first-speed', order: 4, when: '따라 하기의 배속 단계를 못 본 사람(건너뛰었거나 예전부터 하던 사람)이 처음 장면을 볼 때', text: '왼쪽 위 1배·2배·4배로 빠르게, ▶▶|로 다음 소식까지 감아요.' },
  { id: 'first-ff', order: 7, when: '▶▶|(다음 소식까지 감기)가 생기기 전에 배속 안내(따라 하기의 배속 단계나 first-speed)를 본 사람에게, ▶▶| 단추가 보일 때 한 번', text: '▶▶|를 누르면 다음 소식이 올 때까지 시간을 감아요.' },
  { id: 'first-icons', order: 5, when: '따라 하기가 끝난(건너뛴) 다음 날 아침. 예전부터 하던 사람은 다음에 열 때 한 번', text: '오른쪽 위 수첩엔 가계부·목표·일기·도감이, 톱니엔 설정이 있어요.' },
  { id: 'first-friends', order: 6, when: 'first-icons 다음(예전부터 하던 사람도 한 번)', text: '가운데 친구 아이콘에서 친구를 더하고 메시지를 보낼 수 있어요.' },

  // ── 그 순간이 처음 왔을 때 ──
  { id: 'first-official', order: 11, when: '공식 발표 딱지가 붙은 소식이 처음 떴을 때', text: '이미 소문에 오른 종목은 발표 날 오히려 내릴 수 있어요.' },
  { id: 'first-limit', order: 12, when: '보유·관심 종목이 처음 상한가나 하한가에 닿았을 때', text: '하루에 ±30%까지만 움직여요. 상한가에선 매수, 하한가에선 매도가 안 돼요.' },
  { id: 'first-life', order: 13, when: '생활 카드가 처음 떴을 때', text: '생활은 주식과 상관없이 돈을 가져가요. 가끔은 주기도 해요.' },
  { id: 'first-late', order: 15, when: '처음으로 자정을 넘겨 깨어 있을 때', text: '새벽 2시가 되면 저절로 잠들어요. 내일 아침은 7시예요.' },
  { id: 'first-back', order: 16, when: '처음으로 창을 닫았다가 돌아온 요약 화면을 닫았을 때', text: '창을 닫아 둔 사이에도 세상은 흘렀어요. 지난 소식은 뉴스 탭에 있어요.' },
  { id: 'first-payday', order: 17, when: '처음 월급이 들어온 날 아침', text: '월급날이에요. 무엇을 살지, 아껴 둘지는 내 몫이에요.' },
  { id: 'first-credit', order: 19, when: '주문 화면에서 신용을 처음 골랐을 때', text: '신용은 빌린 돈으로 사요. 이자가 붙고, 담보가 모자라면 강제로 팔려요.' },
  { id: 'first-minus', order: 18, when: '현금이 처음 0원 아래로 내려갔을 때', text: '현금이 마이너스예요. 팔거나 월급을 기다리는 동안은 매수할 수 없어요.' },
];

// - OPENING: 처음 시작에서 이름을 넣고 시작하면 나오는 오프닝 컷. 화면을 누르면 다음 컷, 건너뛰기로 끝. 마지막 컷 뒤 07:00 아침
//   - id: 이름표
//   - scene: 도트 장면 이름(docs/pixel/scene-*.js의 PXScenes)
//   - lines: 컷 글(줄마다 폭 14 이하, 두 줄까지). {name}은 처음 시작에서 넣은 이름
//   - at: 줄마다 나타나는 때(컷이 시작하고 몇 초 뒤). 없으면 [0.4, 1.4]
//   - y: 글 상자 위쪽 자리(px, 화면 390×844 기준)
//   - title: 있으면 게임 제목을 그 높이(px)에 찍는다(at의 첫 때보다 0.8초 앞서)
//
// - FIRST_DAY: 첫날 따라 하기. 한 번에 한 단계, 누를 곳의 테두리를 빛내고 말풍선 한 줄. 끝나면 다시 안 나온다
//   - id: 이름표(한 번 정하면 바꾸지 않는다)
//   - stage: 말풍선의 점 일곱 개 중 몇째(1 출근 · 2 폰 · 3 종목 · 4 매수 · 5 기다리기 · 6 결산 · 7 잠자기)
//   - when: 언제 보이나. 개발자가 이 설명대로 잇는다
//   - target: 빛낼 곳
//   - text: 말풍선 한 줄(폭 44 이하)
//   - until: 다음 단계로 넘어가는 조건
//   - tap: 누를 곳이 없는 단계(아무 데나 누르거나 8초 뒤 넘어간다)
//   단계는 화면 상태로 고른다(src/ui/firstDay.ts). 개발자가 단계를 더하면 그 파일의 StepId와 고르는 규칙도 함께 고친다

export interface OpeningCut {
  id: string;
  scene: string;
  lines: string[];
  at?: number[];
  y: number;
  title?: number;
}

export const OPENING: OpeningCut[] = [
  { id: 'commute', scene: 'morningSubway', lines: ['{name}, 입사 1년 차.', '오늘도 같은 칸에 낀다.'], y: 722 },
  { id: 'payday', scene: 'specialPayday', lines: ['25일, 월급이 들어왔다.', '그리고 줄줄이 나갔다.'], at: [0.7, 3.4], y: 64 },
  { id: 'sneak', scene: 'deskSneak', lines: ['그래서 주식을 시작했다.', '장은 근무 시간에 열린다.'], y: 288 },
  { id: 'stuck', scene: 'specialBigLoss', lines: ['사면 내리고,', '팔면 오른다.'], at: [0.5, 1.8], y: 722 },
  { id: 'title', scene: 'nightRainBad', lines: ['그래도 내일은', '오를지도 모른다.'], at: [1.6, 2.6], y: 722, title: 88 },
];

export interface FirstDayStep {
  id: string;
  stage: number;
  when: string;
  target: string;
  text: string;
  until: string;
  tap?: boolean;
}

export const FIRST_DAY: FirstDayStep[] = [
  { id: 'work', stage: 1, when: '오프닝 뒤 처음 아침 연출이 끝나고 출근하기 단추가 보일 때(07:00~08:00)', target: '출근하기 단추', text: '출근하기를 누르면 장이 열리는 8시로 가요.', until: '출근하기를 누름. 누르지 않고 08:00이 지나도 다음으로' },
  { id: 'phone', stage: 2, when: '장이 열려 있고 폰이 닫혀 있을 때', target: '아래 띠(총 자산 · 오늘)', text: '여기를 누르면 폰이 열려요. 주식 앱 개미증권이에요.', until: '폰이 열림(장면 속 폰을 눌러 열어도)' },
  { id: 'discover', stage: 3, when: '폰이 열렸고 발견 탭이 아닐 때', target: '아래 탭의 발견', text: '발견에 종목 100개가 모여 있어요.', until: '발견 탭을 엶' },
  { id: 'pick', stage: 3, when: '발견 탭의 목록', target: '목록 맨 위 세 줄', text: '끌리는 종목을 하나 눌러요. 이름만 보고 골라도 돼요.', until: '종목 화면이 열림(찾기로 연 종목도)' },
  { id: 'buy', stage: 4, when: '종목 화면, 첫 매수 전', target: '매수 단추', text: '매수를 눌러요. 생애 첫 매수예요.', until: '주문 화면이 열림' },
  { id: 'qty', stage: 4, when: '주문 화면, 수량 0주', target: '10% · 25% · 50% · 최대 줄', text: '몇 주 살지 골라요. 처음엔 10%쯤이 마음 편해요.', until: '수량이 1주 이상(숫자 판으로 넣어도)' },
  { id: 'confirm', stage: 4, when: '주문 화면, 수량 1주 이상', target: '아래 "N주 매수" 단추', text: '누르면 바로 체결돼요.', until: '체결(체결 화면의 확인은 따라 하기 없이 그대로)' },
  { id: 'wait', stage: 5, when: '체결 화면을 닫고 돌아온 종목 화면', target: '내 보유 카드', text: '샀어요. 이제 기다리면 돼요.', until: '아무 데나 누름, 또는 8초', tap: true },
  { id: 'clock', stage: 5, when: 'wait 바로 다음', target: '왼쪽 위 시계', text: '저녁 8시가 되면 오늘 하루를 결산해 줘요.', until: '아무 데나 누름, 또는 8초', tap: true },
  { id: 'close', stage: 5, when: '배속 단계 차례인데 폰이 열려 있을 때(배속 단추는 폰을 닫아야 보인다)', target: '폰 맨 윗줄 손잡이', text: '폰을 닫으면 시간을 빠르게 할 수 있어요. 여기를 눌러요.', until: '폰을 닫음. 그러면 배속 단계' },
  { id: 'speed', stage: 5, when: 'clock 다음, 폰·수첩·설정·친구 창이 닫혀 배속 단추가 보일 때(결산을 먼저 봤으면 잠자기 전에)', target: '시계 아래 배속 단추(1배·2배·4배·▶▶|)', text: '시간을 2배, 4배로 빠르게 하거나 ▶▶|로 다음 소식까지 감아요.', until: '아무 데나 누름(배속을 눌러도), 또는 8초. 그 뒤 결산까지 말풍선 없음', tap: true },
  { id: 'settle', stage: 6, when: '첫 매수 뒤 처음 뜬 20:00 결산', target: '오늘의 한 줄 칸', text: '오늘의 한 줄은 게임이 써 줘요. 다 보면 닫아요.', until: '결산을 닫음' },
  { id: 'closeSleep', stage: 7, when: '결산을 닫았는데 폰이 열려 있어 잠자기 단추가 안 보일 때', target: '폰 맨 윗줄 손잡이', text: '폰을 닫으면 잠자기 단추가 보여요. 여기를 눌러요.', until: '폰을 닫음. 그러면 잠자기 단계' },
  { id: 'sleep', stage: 7, when: '결산을 닫은 뒤 잠자기 단추가 보일 때(알림 받을까요 창이 뜨면 그 뒤)', target: '잠자기 단추', text: '자고 싶을 때 누르면 내일 아침 7시예요.', until: '잠자기를 누름, 또는 02:00에 저절로 잠듦. 여기서 따라 하기 끝' },
];
