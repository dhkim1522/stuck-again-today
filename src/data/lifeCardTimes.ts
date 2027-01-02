// 새 판(life-v3) 생활 카드가 뜰 수 있는 때. 글이 장소나 때를 말하는 카드만 적는다. 적지 않은 카드(문자·고지서·입금처럼
// 어디서 받아도 되는 소식)는 언제나 뜬다. 기존 판(life-v1·v2)은 읽지 않는다.
// 추첨은 src/engine/account/lifeCardsV3Draw.ts, 판정은 src/engine/account/lifeCardTime.ts.
// 결정 기록: handoff/features/v2-1-playthrough-fixes.md 「생활 카드 시각 창」

/**
 * office: 회사에서 일어나는 일. lunch: 점심시간. commute: 출퇴근 지하철·버스. home: 집에서. out: 밖에서(근무 중이 아닐 때).
 * meal: 밖에서 먹는 끼니. dinner: 고르면 바로 나가는 저녁 약속. idleLunch: 일하지 않는 사람의 늦은 점심(「평일 낮 한 시 반」).
 * daytime: 해가 떠 있는 낮에 밖에서 하는 일(놀이터·정자·벤치). 재직 판에는 그런 때가 없다.
 * shopHours: 문 닫는 시각이 있는 곳(치과·안경점·미용실·정비소·도서관·주민센터·세탁소) 안에서 일어나거나 막 마치고 나온 일.
 */
export type LifeCardTime = 'office' | 'lunch' | 'commute' | 'home' | 'out' | 'meal' | 'dinner' | 'idleLunch' | 'daytime' | 'shopHours';

type Window = readonly [from: number, to: number];

const h = (hour: number, minute = 0) => hour * 60 + minute;

/**
 * 때마다 카드가 뜰 수 있는 시각 [from, to) (그날 0시부터 센 분). 재직 중이면 평일 시간표(data/conditions.ts PLACES)를 따른다:
 * 07:00 집, 07:30 출근길, 08:00~18:00 회사(12:00~13:00 점심), 18:00 퇴근길, 19:00 집. 재직하지 않으면 하루 내내 집이 기준이고,
 * 밖에 나가는 일은 09:00~22:00에 있다.
 * 재직 판의 밖(out)에는 점심 12:00~13:00을 넣지 않는다. 시계 옆이 「회사」인 때에 빨래방·미용실에 있으면 어긋난다(#50).
 * 낮(daytime)의 끝 16:30은 40분짜리 장기 한 판이 11월의 해 지는 때(17시 15분쯤)보다 먼저 끝나게 잡은 것이다.
 * 영업시간(shopHours)은 재직이면 퇴근 뒤 18:00~19:30, 재직하지 않으면 10:00~17:30이다. 밖(out)·집(home)을 쓰면 출근길
 * 07:30이나 밤 9시 뒤에 진료·염색·점검을 받게 된다. 실제 후보 시각(money.ts CHAPTER_LIFE_CARD_MINUTES)으로는 재직 18:20·19:20,
 * 재직하지 않으면 11:00~17:00과 12:20이 들어간다. 창은 뜨는 시각만 보므로 가장 긴 선택(헌혈 40분)은 20:00쯤 끝난다.
 * 생활 카드는 거래일에만 떠서 주말 규칙은 따로 두지 않는다.
 */
export const LIFE_CARD_TIME_WINDOWS: Record<LifeCardTime, { employed: readonly Window[]; jobless: readonly Window[] }> = {
  office: { employed: [[h(8), h(18)]], jobless: [] },
  lunch: { employed: [[h(12), h(13)]], jobless: [[h(11, 30), h(14)]] },
  commute: { employed: [[h(7, 30), h(8)], [h(18), h(19)]], jobless: [[h(9), h(22)]] },
  home: { employed: [[h(7), h(7, 30)], [h(19), h(26)]], jobless: [[h(7), h(26)]] },
  out: { employed: [[h(7, 30), h(8)], [h(18), h(22)]], jobless: [[h(9), h(22)]] },
  meal: { employed: [[h(12), h(13)], [h(18), h(21)]], jobless: [[h(11, 30), h(14)], [h(18), h(21)]] },
  dinner: { employed: [[h(18), h(21)]], jobless: [[h(17), h(21)]] },
  idleLunch: { employed: [], jobless: [[h(13), h(14)]] },
  daytime: { employed: [], jobless: [[h(10), h(16, 30)]] },
  shopHours: { employed: [[h(18), h(19, 30)]], jobless: [[h(10), h(17, 30)]] },
};

/** 카드 id → 뜰 수 있는 때와 그 이유(글의 어느 부분 때문인지) */
export const LIFE_CARD_TIMES: Record<string, { time: LifeCardTime; why: string }> = {
  // 기존 카드 (LEGACY_CARD_RANGES)
  meetup: { time: 'dinner', why: '"금요일 저녁, 고깃집". 「나간다」를 고르면 바로 90분을 쓴다' },
  tip: { time: 'office', why: '"동료가 종목을 찍어 줬다". 회사에서 듣는다' },
  phone: { time: 'commute', why: '"퇴근길 지하철에서 졸다가". 저녁 후보 시각(18:20)이 퇴근길이다' },
  kickboard: { time: 'out', why: '공유 킥보드를 타다 넘어졌다. 근무 중에는 타지 않는다' },
  chicken: { time: 'home', why: '"치킨을 시켰다". 집에서 시켜 먹는다' },
  'gas-bill': { time: 'home', why: '종이 고지서 그림(밤의 집 책상). 집에서 우편함의 고지서를 본다' },
  'electric-bill': { time: 'home', why: '종이 고지서 그림(밤의 집 책상). 집에서 우편함의 고지서를 본다' },
  beef: { time: 'meal', why: '"소고기를 사 먹었다". 밖에서 먹는 끼니' },
  umbrella: { time: 'out', why: '"지금 손에는 없다". 비 오는 길에서 산다' },
  'bus-fare': { time: 'commute', why: '정류장 벤치 그림(lifeCommute). 오른 버스 요금은 타면서 안다. 근무 중 회사에서 뜨지 않는다' },
  'boss-birthday': { time: 'office', why: '"팀에서 선물 값을 모은다". 사무실의 봉투' },
  'dinner-canceled': { time: 'office', why: '회식 취소는 회사에서 듣는다' },
  // 새 카드 (LIFE_CARDS_V3)
  'friend-moving': { time: 'commute', why: '「간다」를 고르면 바로 90분 짐을 나른다. 재직 판은 근무 중이 아닌 퇴근길(18:20)에 받는다' },
  'empty-kimchi-box': { time: 'home', why: '"싱크대 밑에서 다섯 개가 나왔다"' },
  'gym-pass': { time: 'out', why: '"집 앞 헬스장"을 지나며 본다. "지나간다"를 고른다' },
  'landlord-boiler': { time: 'home', why: '집 보일러가 멈춘 것을 집에서 안다' },
  'laundromat-sock': { time: 'out', why: '빨래방 건조기 앞' },
  'snow-slip-young': { time: 'out', why: '"골목에서 크게 미끄러졌다"' },
  'cafe-regular': { time: 'out', why: '단골 카페 계산대 앞' },
  'basil-pot': { time: 'out', why: '"마트 계산대 옆"' },
  'basil-after': { time: 'home', why: '집에서 키운 바질을 본다' },
  'laptop-coffee': { time: 'home', why: '내 노트북에 커피를 쏟는다. 회사 자리가 아니다' },
  'gray-hair': { time: 'home', why: '"거울 앞에서"' },
  'robot-delivery': { time: 'home', why: '배달 로봇이 집 1층에 와 있다' },
  'new-hire-mistake': { time: 'office', why: '신입의 전 직원 메일' },
  'new-hire-thanks': { time: 'office', why: '"책상에 비타민 음료가 놓여 있다"' },
  'new-hire-cat': { time: 'office', why: '"사내 게시판 인기 글"' },
  'envelope-round': { time: 'office', why: '"사내 게시판에 경조사 알림"' },
  'hair-dye': { time: 'shopHours', why: '"미용실에서 염색을 권한다"' },
  'reading-glasses': { time: 'meal', why: '"식당 메뉴판"' },
  'auto-taxi': { time: 'out', why: '비가 와서 택시를 불렀다. 근무 중에는 타지 않는다' },
  'washer-broke': { time: 'home', why: '집 세탁기와 기사님' },
  'used-washer-walks': { time: 'home', why: '세탁기가 "문 앞까지 왔다"' },
  'new-washer-song': { time: 'home', why: '빨래 끝날 때마다 노래하는 세탁기' },
  'guitar-flyer': { time: 'home', why: '"우편함에 기타 교실 전단"' },
  'acronym-meeting': { time: 'office', why: '"신입이 회의에서"' },
  'molar-crack': { time: 'shopHours', why: '"오징어를 씹다가" 금이 간 어금니를 고르는 자리가 치과 진료 의자(결과 장소 dentist)' },
  'implant-done': { time: 'shopHours', why: '"치과를 나와서"' },
  'house-robot-trial': { time: 'home', why: '집에 온 전단' },
  'robot-fridge': { time: 'home', why: '"냉장고에 물과 로봇의 쪽지만"' },
  'seat-offer': { time: 'commute', why: '"지하철에서 학생이 일어나"' },
  'snow-slip-old': { time: 'out', why: '"골목에서 미끄러졌다"' },
  'potato-box': { time: 'home', why: '집에 온 감자 상자' },
  'center-timetable': { time: 'home', why: '"우편함에 복지관 안내문"' },
  'senior-gate': { time: 'commute', why: '"개찰구에서"' },
  'pill-box': { time: 'home', why: '요일 약통을 집에서 채운다' },
  'kid-wedding': { time: 'daytime', why: '축가를 듣고 두 시간 머무는 낮 예식이다' },
  'housewarming-carried': { time: 'dinner', why: '친구 집에서 저녁을 함께 먹는다' },
  'housewarming-sent': { time: 'dinner', why: '친구 집에 가서 젓가락을 든다' },
  'wrist-band': { time: 'lunch', why: '건물 밖을 한 바퀴 걸을 수 있는 낮 시간이다' },
  'park-exercise': { time: 'daytime', why: '공원의 체조 모임' },
  'exercise-youngest': { time: 'daytime', why: '체조 모임에서 듣는다' },
  'driverless-bus': { time: 'out', why: '마을버스로 뛰어간다' },
  'fridge-quiet': { time: 'home', why: '집 냉장고' },
  'fridge-still-runs': { time: 'home', why: '집 냉장고' },
  'talking-fridge': { time: 'home', why: '집 냉장고' },
  'old-phone': { time: 'home', why: '"짐 상자에서"' },
  'friend-grandkids': { time: 'out', why: '친구가 마주 앉아 사진을 넘겨 보여 준다' },
  'tv-volume': { time: 'home', why: '집 텔레비전' },
  'weekday-lunch': { time: 'idleLunch', why: '"평일 낮 한 시 반에 점심을". 일하지 않는 날의 늦은 점심' },
  'library-card': { time: 'shopHours', why: '"동네 도서관에서"' },
  'two-servings': { time: 'meal', why: '"전골집 앞에서"' },
  'christmas-cake': { time: 'dinner', why: '"빵집 앞에 줄이 길다". 케이크 줄은 저녁에 선다. 출근길 07:30에는 뜨지 않는다' },
  'ginkgo-shoes': { time: 'out', why: '"은행나무 길"을 걷고 가게에 들어선다' },
  'spring-one-tree': { time: 'lunch', why: '"점심시간이면 그 앞에 줄을 서서"' },
  'partner-blue-number': { time: 'dinner', why: '"그럼 저녁은 자기가 사겠다고 했다". 저녁에 만나 있을 때 묻고, 고르면 바로 식당에서 60분을 쓴다' },
  'partner-toothbrush': { time: 'shopHours', why: '"마트에서 칫솔을", "계산하고 나오는데". 마트가 문을 연 시간에 그 자리에서 겪는다' },
  'partner-one-glasses': { time: 'dinner', why: '"식당 메뉴판 앞에서 만나는 사람과". 일을 마친 저녁에 만나 식당 안에 있다' },
  'partner-bench': { time: 'daytime', why: '"공원 벤치에", "그림자가 발끝까지". 해가 있는 낮에 밖에서 겪는다' },
  'blood-donation': { time: 'shopHours', why: '"건물 앞에 헌혈 버스". 근무 중이 아니라 퇴근길에 지나간다. 버스가 접수를 받는 때라 출근길·밤에는 뜨지 않는다' },
  'desk-chocolate': { time: 'office', why: '"자리에 초콜릿이 놓여 있다"' },
  // 늦은 나이 카드 (docs/game-2.0/revamp/stories/11-late-life-cards.md 7절)
  'tasting-robot': { time: 'out', why: '"마트 시식 로봇". 장을 보러 나간 자리다' },
  'sleep-order': { time: 'home', why: '"졸다 깨니 텔레비전에". 집 안의 일이다' },
  'song-contest': { time: 'shopHours', why: '"주민센터 강당에서". 고르면 그 자리에서 40분·20분을 쓴다' },
  'flyer-face': { time: 'out', why: '"반찬 가게 사장님이". 가게 앞에서 받는 부탁이다' },
  'job-blank': { time: 'out', why: '"역 앞에서 설문 조사에". 길에서 겪는 일이다' },
  'jump-rope-note': { time: 'home', why: '"현관문에 쪽지가". 집에서 본다' },
  'doorstep-cat': { time: 'home', why: '"문 앞 택배 상자 위에". 집 현관 앞이다' },
  'friend-cast': { time: 'out', why: '「가 본다」를 고르면 바로 친구 집에 가서 60분을 쓴다' },
  'paper-plane': { time: 'daytime', why: '"놀이터에서 아이가". 해가 있는 낮에 놀이터에서 겪는다' },
  'janggi-coffee': { time: 'daytime', why: '"정자에서 장기 두던". 해가 있는 낮에 그 자리에서 40분·20분을 쓴다' },
  'free-tissue': { time: 'out', why: '"상가 2층에서". 길에서 본 줄이다' },
  'crossing-flag': { time: 'idleLunch', why: '"하굣길 한 시간". 낮 한 시쯤에 뜨고 고르면 바로 60분을 쓴다' },
  'short-two-thousand': { time: 'out', why: '"계산대 앞사람". 가게에서 줄을 서 있다' },
  'vending-two': { time: 'daytime', why: '"자판기에서", "옆 벤치에". 해가 있는 낮에 밖에서 겪는다' },
  'retro-menu': { time: 'meal', why: '"식당에". 끼니때 밖에서 본다' },
  'wave-stranger': { time: 'out', why: '"길에서 누가". 밖에서 마주친다' },
  'alumni-talk': { time: 'lunch', why: '"화상으로 30분". 고르면 점심시간에 바로 30분을 쓴다' },
  'young-man': { time: 'meal', why: '"시장 국숫집". 끼니때 밖에서 겪는다' },
  'exit-three': { time: 'lunch', why: '친구와 점심 약속을 잡고 역 출구에서 만난다' },
  'phone-face-down': { time: 'out', why: '"커피를 산다". 친구와 카페에 앉아 있다' },
  'moving-rice-cake': { time: 'home', why: '"옆집에서 가져왔다". 집에서 받는다' },
  'photo-booth': { time: 'out', why: '"사진 기계가 묻는다". 밖의 무인 사진 기계 앞이다' },
  // 45세 가을·연말 카드 (docs/game-2.0/revamp/stories/13-midlife-cards.md 6절)
  'leaf-robot': { time: 'out', why: '"낙엽 청소 로봇이 내 앞에서". 길에서 겪는 일이다' },
  'laundry-coat': { time: 'shopHours', why: '"찾으러 간다"가 그 자리에서 20분을 쓴다. 세탁소가 문을 연 때. 근무 중에는 뜨지 않는다' },
  'fish-bread': { time: 'out', why: '"골목에 붕어빵 트럭이". 길에서 사는 간식이다' },
  'self-review': { time: 'office', why: '"적어 내라고 한다". 자리에서 쓰는 서류다' },
  'wish-tree': { time: 'office', why: '"회사 로비에 트리가". 일터 안이다' },
  'fire-alarm': { time: 'home', why: '"복도에 나와 보니". 집에서 겪는 일이다' },
  // 글은 어디서 받아도 되지만 그림이 집·식탁·가게인 카드. 재직 판 근무 중에 뜨면 시계 옆 「회사」와 그림이 어긋난다
  'mom-sidedish': { time: 'home', why: '그림이 원룸 현관 바닥의 반찬 상자. "냉장고에는 지난달에 온 김치가"' },
  mosquito: { time: 'home', why: '그림이 밤, 불 켠 방의 흰 벽에 앉은 모기. 집에서 떠올린다' },
  'friends-mother': { time: 'home', why: '그림이 탁자 위 스피커 전화기와 식어 가는 밥 한 공기. 집에서 저녁을 먹다 받는다' },
  'three-glasses': { time: 'home', why: '"거실에 하나". 그림이 식탁 위 돋보기안경' },
  'font-max': { time: 'shopHours', why: '그림이 식탁 위 돋보기안경 옆의 전화기지만 고르는 결과가 안경점(결과 장소)이라 안경점이 연 때' },
  'bp-pills': { time: 'home', why: '그림이 식탁 위의 약 봉투와 물 한 컵. 받아 온 약을 집에서 처음 먹는다' },
  'coin-jar': { time: 'home', why: '"장롱 위에서 돼지 저금통이 나왔다"' },
  'old-me-mail': { time: 'home', why: '그림이 거실 소파 앞 탁자 위의 전화기와 봉투' },
  'friend-medal': { time: 'home', why: '그림이 집 식탁 위 찻잔 옆의 전화기' },
  'year-spending': { time: 'home', why: '그림이 부엌 식탁 위의 전화기와 삼각김밥' },
  'first-checkup': { time: 'office', why: '"회사 건강검진 결과". 그림이 사무실 책상 위의 결과지' },
  // 35세에 이어 받는 결과지도 first-checkup과 같은 사무실 책상 그림이다. 무직 판에는 맞는 그림이 없어 재직 판에만 뜬다(employedOnly)
  'checkup-clean': { time: 'office', why: '그림이 first-checkup과 같은 사무실 책상 위의 결과지(별표 없음)' },
  'checkup-two-stars': { time: 'office', why: '그림이 first-checkup과 같은 사무실 책상 위의 결과지(별표 둘)' },
  'molar-again': { time: 'shopHours', why: '"깍두기 앞에서 무너졌다"는 지난 일이고 고르는 일이 지금 받는 치과 진료라 치과가 연 때' },
  'dye-cycle': { time: 'shopHours', why: '"미용실 적립 도장". 그림이 미용실 계산대' },
  // 결과가 가게 안에서 이어지는 카드. 재직 판의 out·dinner는 퇴근 뒤 저녁에만 맞아 근무 중에 가게에 가지 않는다
  'silver-hair': { time: 'shopHours', why: '"미용사가 이 색은". 결과가 미용실 의자' },
  'car-inspection': { time: 'shopHours', why: '"정비소에서는 타이어도". 결과가 정비소' },
  'lost-wallet': { time: 'out', why: '"파출소에서 전화가 왔다". 지갑을 찾으러 파출소에 간다' },
  'first-birthday-party': { time: 'dinner', why: '"뷔페를 두 접시". 돌잔치 저녁 자리' },
  'kid-twenty-one': { time: 'dinner', why: '"학교 앞 공연장에서 노래한다". 저녁 공연' },
  // 35세 생활 카드 20장(#356). docs/game-2.0/life-cards-35.ts의 LIFE_CARD_TIMES_35 그대로
  'stock-candles': { time: 'shopHours', why: '빵집에서 생일 초를 고른다' },
  'junior-speech': { time: 'office', why: '회사에서 후배와 대화한다' },
  'old-suit': { time: 'shopHours', why: '양복점에서 수선을 맡긴다' },
  'chart-privacy': { time: 'shopHours', why: '휴대폰 가게에서 필름을 붙인다' },
  'name-card': { time: 'lunch', why: '점심 자리에서 친구와 명함을 교환한다. 퇴근길 배경과 겹치지 않는다' },
  'meeting-chart': { time: 'office', why: '회사에서 회의 자료를 만든다' },
  'futsal-age': { time: 'out', why: '동네 풋살장에서 경기를 앞두고 팀을 나눈다' },
  'photo-restoration': { time: 'shopHours', why: '사진관에서 필름 현상 결과를 확인한다' },
  'golf-screen': { time: 'out', why: '스크린 골프장에서 한 게임 더 칠 수 있는 때다' },
};
