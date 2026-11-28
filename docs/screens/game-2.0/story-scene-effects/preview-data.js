const effectPhotos = {
  office: '../../../../src/assets/redesign/scenes/dayOffice.png',
  desk: '../../../../src/assets/redesign/scenes/deskSneak.png',
  subway: '../../../../src/assets/redesign/scenes/morningSubway.png',
  rain: '../../../../src/assets/redesign/scenes/nightRain.png',
  alley: '../../../../src/assets/redesign/scenes/dayAlley.webp',
  grip: '../../../../src/assets/redesign/scenes/subwayGrip.png',
  morning: '../../../../src/assets/redesign/scenes/wakeMorning.png',
  ending: '../../../../src/assets/ending/freeMorning.webp',
  robot: '../../../../src/assets/events/robotNight.jpg',
};

const effectGroups = [
  { label: '29 → 35세', date: '2032-01-12', elapsed: 5, backgrounds: ['office', 'desk', 'subway'], paths: [
    { label: '함께 산책했다', cuts: { 1: 'alley' }, focus: 1, lines: [
      '나란히 걷던 길에서 작은 가게를 지나친다. 별것 아닌 이야기에 발걸음이 느려진다.',
      '혼자 그 골목을 지날 때면 함께 보았던 간판이 눈에 들어온다. 어느 날 간판이 새것으로 바뀐다.',
      '몇 해가 흐른 뒤에도 골목을 지날 때면 그날의 걸음이 생각난다. 나는 잠깐 속도를 늦춘다.',
    ] },
    { label: '약속을 놓쳤다', cuts: { 2: 'calendar' }, focus: 2, lines: [
      '달력에 적어 둔 약속을 다시 본다. 함께 보내기로 한 시간은 이미 지나가 있다.',
      '지나친 날짜 위에 손가락을 얹는다. 한동안 그 달력을 넘기지 못한 채 책상 곁에 둔다.',
      '몇 해 뒤 오래된 달력을 정리하다 그 동그라미를 발견한다. 나는 잠시 손을 멈춘다.',
    ] },
  ] },
  { label: '35 → 45세', date: '2042-01-13', elapsed: 9, backgrounds: ['office', 'desk', 'rain'], paths: [
    { label: '관계를 이어 갔다', cuts: { 2: 'phone' }, focus: 2, lines: [
      '다시 만난 자리에서 앞으로의 시간을 함께하기로 한다. 돌아가는 길이 조금 다르게 느껴진다.',
      '바쁜 날 사이로 안부를 건네는 시간이 생긴다. 짧은 인사에도 서로의 하루가 묻어난다.',
      '몇 번의 계절이 지나도 익숙한 이름은 연락처에 남아 있다. 나는 안부를 묻는 말을 적는다.',
    ] },
    { label: '마지막 인사를 건넸다', cuts: { 2: 'cup' }, focus: 2, lines: [
      '오랜만에 마주 앉았던 사람에게 마지막 인사를 건넨다. 식어 가는 잔을 한동안 바라본다.',
      '돌아오는 길에 가로등이 하나씩 켜진다. 각자의 방향으로 걷던 발걸음이 생각난다.',
      '몇 해가 흘러도 그날의 대화는 가끔 떠오른다. 나는 컵을 씻어 제자리에 놓는다.',
    ] },
  ] },
  { label: '45 → 55세', date: '2052-01-08', elapsed: 9, backgrounds: ['office', 'desk', 'grip'], paths: [
    { label: '4월에 계속 만나기로 했다', cuts: { 2: 'curtain' }, focus: 2, lines: [
      '집 계약 갱신을 앞두고 서로 앞으로 어떻게 지낼지 이야기한다.',
      '그날 우리는 계속 만나기로 했다.',
      '몇 해 뒤 봄이 오면 그날 나눈 이야기가 떠오른다.',
    ] },
    { label: '평소의 일상을 보냈다', cuts: { 1: 'ledger' }, focus: 1, lines: [
      '저녁의 창문에 내 얼굴이 비친다. 책상 위를 정리하고 불을 끄자 유리 너머의 불빛이 또렷해진다.',
      '책상 옆에 놓인 검산표에는 손때가 묻었다. 바뀐 숫자를 확인하며 익숙한 순서대로 칸을 채운다.',
      '겨울이 몇 번 지나고도 전철 손잡이의 차가운 감촉은 같다. 나는 흔들리는 몸을 고쳐 세운다.',
    ] },
  ] },
  { label: '55 → 67세', date: '2064-01-14', elapsed: 11, backgrounds: ['office', 'alley', 'morning'], paths: [
    { label: '마지막 출근과 새 아침', cuts: { 0: 'pen', 2: 'tea' }, focus: 0, lines: [
      '마지막으로 책상을 정리한다. 오래 쓰던 펜을 가방에 넣고 빈 서랍을 한 번 더 들여다본다.',
      '이튿날 골목에서 시계를 본다. 걸음을 재촉하려다 오늘은 그럴 일이 없다는 걸 떠올린다.',
      '그 봄엔 찻물이 끓는 동안에도 자꾸 시계를 봤다. 몇 번의 겨울이 지나고 찻잎이 펴지는 걸 끝까지 본다.',
    ] },
    { label: '은퇴한 아침 07:00', cuts: {}, focus: 3, lines: [
      '마지막으로 책상을 정리한다. 오래 쓰던 펜을 가방에 넣고 빈 서랍을 한 번 더 들여다본다.',
      '이튿날 골목에서 시계를 본다. 걸음을 재촉하려다 오늘은 그럴 일이 없다는 걸 떠올린다.',
      '그 봄엔 찻물이 끓는 동안에도 자꾸 시계를 봤다. 몇 번의 겨울이 지나고 찻잎이 펴지는 걸 끝까지 본다.',
    ] },
  ] },
  { label: '67세 · 카페 폐점', kind: 'ending', paths: [
    { label: '함께 방문했다', image: 'cafe-together', memory: '문 닫기 전, 함께 메뉴판을 다시 펼쳤다.' },
    { label: '혼자 방문했다', image: 'cafe-alone', memory: '문 닫기 전, 혼자 차를 마시며 첫날을 떠올렸다.' },
    { label: '가게 앞을 함께 걸었다', image: 'cafe-walk', light: 'cafe-walk-light', memory: '문 닫기 전, 함께 가게 앞까지 걸었다.' },
  ] },
  { label: '시장 속보 · 물류 로봇 수주', kind: 'news', paths: [
    { label: '소문', image: 'robot-rumor', title: '로봇친구, 대형 물류센터 로봇 수주설', body: '물류센터 안에서 로봇친구 로봇이 시범 운행하는 영상이 돈다.' },
    { label: '공식 발표', image: 'robot-signed', seal: 'robot-seal', title: '로봇친구, 새벽배송 물류센터에 로봇 500대 공급', body: '사람 대신 밤새 상자를 나른다. 로봇은 야근 수당이 없다.' },
  ] },
];

const effectDescriptions = {
  alley: '골목의 벽돌 가게 앞에 새로 걸린 초록색 간판',
  calendar: '지난 약속 날짜를 붉은 원으로 표시한 탁상 달력',
  phone: '안부를 적고 있는 휴대폰',
  cup: '씻어서 내려놓은 컵과 물방울',
  curtain: '커튼 사이로 들어오는 봄빛',
  ledger: '손때 묻은 검산표와 펜',
  pen: '마지막으로 서랍에서 챙기는 펜',
  tea: '일곱 시 아침 햇살 아래 찻잔',
  'cafe-together': '오래된 메뉴판 양옆의 찻잔 두 개',
  'cafe-alone': '오래된 메뉴판 옆의 찻잔 한 개',
  'cafe-walk': '폐점하는 카페의 어두워진 유리문',
  'robot-rumor': '물류센터에서 전달된 봉투와 읽기 어려운 서류',
  'robot-signed': '물류 로봇 공급 계약서에 찍힌 붉은 도장',
};
