// 새 세상 알림, 오프닝과 첫날 따라 하기.
// 글의 규칙은 CONTENT_RULES.md, 화면 안내의 말투("~요")는 docs/pixel/UI_RULES.md.
//
// - GUIDE: 예전 저장을 새 세상으로 옮겼을 때 보여 주는 알림.
//   - id: 이름표(한 번 정하면 바꾸지 않는다. 계좌에 "본 안내"로 남는다)
//   - when: 언제 뜨나. 개발자가 이 설명대로 조건을 잇는다
//   - text: 안내 한 줄(폭 44 이하, content.test.ts가 본다)
//   - order: 같은 때에 둘이 겹치면 작은 것부터 하나씩
//   - tag: 구분이 필요한 안내의 딱지 글. 일반 안내는 정보 아이콘을 쓴다.
//   첫날 따라 하기(FIRST_DAY)와 겹치는 넷(폰·출근, 종목 매수, 산 뒤, 결산 뒤 잠자기)은 따라 하기가 맡는다(2026-11-17)

export interface GuideLine {
  id: string;
  when: string;
  text: string;
  tag?: string;
}

export const WORLD_NOTICE: GuideLine = {
  id: 'new-world',
  tag: '새 세상',
  when: '예전 세상(2026년 11월 시작)의 저장으로 처음 열었을 때. 돈·종목·날짜는 새로 시작한다',
  text: '세상이 새로 열렸다. 2026년 1월, 첫 출근.',
};

export const GUIDE = [WORLD_NOTICE];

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
//   - tap: 다음 버튼으로 넘어가는 설명 단계
//   단계는 화면 상태로 고른다(src/ui/firstDay.ts). 개발자가 단계를 더하면 그 파일의 StepId와 고르는 규칙도 함께 고친다

export interface OpeningCut {
  id: string;
  scene: string;
  lines: string[];
  at?: number[];
  y: number;
  title?: number;
}

/** 크게 물린 장면에서 계좌 화면을 먼저 보여 주는 시간. */
export const LOSS_SUMMARY_MS = 3200;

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
  { id: 'phone', stage: 2, when: '장이 열려 있고 주식이 닫혀 있을 때', target: '화면 아래 총 자산 영역', text: '화면 아래 총 자산을 누르면 주식이 열려요.', until: '주식이 열림' },
  { id: 'discover', stage: 3, when: '폰이 열렸고 발견 탭이 아닐 때', target: '아래 탭의 발견', text: '발견에 종목 100개가 모여 있어요.', until: '발견 탭을 엶' },
  { id: 'pick', stage: 3, when: '발견 탭의 목록', target: '목록 맨 위 세 줄', text: '끌리는 종목을 하나 눌러요. 이름만 보고 골라도 돼요.', until: '종목 화면이 열림(찾기로 연 종목도)' },
  { id: 'buy', stage: 4, when: '종목 화면, 첫 매수 전', target: '매수 단추', text: '매수를 눌러요. 생애 첫 매수예요.', until: '주문 화면이 열림' },
  { id: 'qty', stage: 4, when: '주문 화면, 살 수량이 비어 있거나 주문할 수 없을 때', target: '수량 입력과 10% · 25% · 50% · 최대 줄', text: '몇 주 살지 입력해요. 10%처럼 빠른 수량을 골라도 돼요.', until: '매수할 수 있는 수량을 고름' },
  { id: 'confirm', stage: 4, when: '주문 화면, 수량 1주 이상', target: '아래 "N주 매수" 단추', text: '누르면 바로 체결돼요.', until: '체결(체결 화면의 확인은 따라 하기 없이 그대로)' },
  { id: 'wait', stage: 5, when: '체결 화면을 닫고 돌아온 종목 화면', target: '내 보유 카드', text: '샀어요. 이제 기다리면 돼요.', until: '다음 버튼을 누름', tap: true },
  { id: 'clock', stage: 5, when: 'wait 바로 다음', target: '왼쪽 위 시계', text: '저녁 8시가 되면 오늘 하루를 결산해 줘요.', until: '다음 버튼을 누름', tap: true },
  { id: 'close', stage: 5, when: '배속 단계 차례인데 주식이 열려 있을 때', target: '주식 닫기', text: '주식을 닫으면 배속 버튼이 보여요.', until: '주식을 닫음. 그러면 배속 단계' },
  { id: 'speed', stage: 5, when: 'clock 다음, 장면에서 배속 단추가 보일 때', target: '시계 아래 배속 단추', text: '이 버튼을 누르면 x1 → x2 → x4로 바뀌어요.', until: '다음 버튼을 누름. 그 뒤 결산까지 말풍선 없음', tap: true },
  { id: 'settle', stage: 6, when: '첫 매수 뒤 처음 뜬 20:00 결산', target: '오늘의 한 줄 칸', text: '오늘의 한 줄은 게임이 써 줘요. 다 보면 닫아요.', until: '결산을 닫음' },
  { id: 'closeSleep', stage: 7, when: '결산을 닫았는데 주식이 열려 있어 잠자기 단추가 안 보일 때', target: '주식 닫기', text: '주식을 닫으면 잠자기 버튼이 보여요.', until: '주식을 닫음. 그러면 잠자기 단계' },
  { id: 'sleep', stage: 7, when: '결산을 닫은 뒤 잠자기 단추가 보일 때(알림 받을까요 창이 뜨면 그 뒤)', target: '잠자기 단추', text: '자고 싶을 때 누르면 내일 아침 7시예요.', until: '잠자기를 누름, 또는 02:00에 저절로 잠듦. 여기서 따라 하기 끝' },
];

export const CHAPTER_SPEED_GUIDE = '오른쪽 위 버튼을 누르면 1배부터 5배까지 바뀌어요.';
