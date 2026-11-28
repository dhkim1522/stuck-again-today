const asset = (still, alt, motion) => ({ still, alt, ...(motion ? { motion } : {}) });
const crafted = (name, alt) => asset(name + '.webp', alt, name + '-motion.webp');
const existing = (name, alt) => asset('../../../../../src/assets/redesign/scenes/' + name, alt);

export const art = {
  office: existing('dayOffice.png', '내 자리에서 보는 사무실'),
  desk: existing('deskSneak.png', '책상 밑과 저녁까지 이어지는 일'),
  subway: existing('morningSubway.png', '승객 사이에서 바라본 아침 전철'),
  rain: existing('nightRain.png', '눈앞의 비 오는 퇴근길'),
  grip: existing('subwayGrip.png', '눈앞의 전철 손잡이'),
  alley: existing('dayAlley.webp', '내 앞의 골목'),
  morning: existing('wakeMorning.png', '이불 속에서 보는 방과 아침빛'),
  coworker: asset('../chronicle/early/office.webp', '내 책상 건너편의 동료', '../chronicle/early/office-motion.webp'),
  emptyCafe: asset('../chronicle/early/emptyCafe.webp', '빈 카페 테이블과 창밖 빗길', '../chronicle/early/emptyCafe-motion.webp'),
  doors: asset('../chronicle/late/doors.webp', '각자의 집 현관 두 곳'),
  missedWork: asset('../chronicle/late/missed.webp', '비어 있는 내 책상 너머에서 일하는 팀'),
  retire: crafted('late/retire', '은퇴한 아침의 창과 이불'),
  cafe: crafted('early/cafe', '내 잔 너머 맞은편에 앉은 상대'),
  invitation: crafted('early/invitation', '내가 보는 약속 알림'),
  walk: crafted('early/walk', '밤 골목을 걸을 때 눈앞과 옆에 보이는 상대'),
  weekend: crafted('early/weekend', '낮에 함께 걷는 상대와 골목'),
  platform: crafted('early/platform', '내 눈앞의 승강장과 열차'),
  message: crafted('early/message', '내 자리에서 보는 연락'),
  separate: crafted('early/separate', '내가 보고 있는 거리에서 멀어지는 상대'),
  housing: crafted('late/housing', '집 이야기를 나누는 맞은편 상대'),
  listing: crafted('late/listing', '옆의 상대와 함께 보는 매물 화면'),
  demonstrate: crafted('late/demonstrate', '같은 화면을 보며 검산하는 담당자'),
  share: crafted('late/share', '담당자가 함께 열어 본 팀 폴더'),
  hospital: crafted('late/hospital', '내 자리에서 보이는 병원 대기실'),
  ledger: crafted('late/ledger', '내 앞의 장부와 투자 계좌'),
};

export const clips = [
  { id: 'early-meeting', age: 29, area: '관계', priority: 22, story: 'blind-date',
    outcome: 'blind-date-weekend-yes', copy: '스물아홉에 소개팅으로 한 사람을 만났다.', asset: 'cafe' },
  { id: 'early-missed', age: 29, area: '관계', priority: 27, story: 'blind-date',
    requires: ['blind-date-weekend-yes'], outcome: 'blind-date-tea-missed', supersedes: ['early-meeting'],
    copy: '첫 만남 뒤 다시 보기로 했지만 두 번째 약속은 이루어지지 않았다.', asset: 'emptyCafe' },
  { id: 'early-goodbye', age: 29, area: '관계', priority: 28, story: 'blind-date',
    requires: ['blind-date-weekend-yes'], outcome: 'blind-date-contact-no', supersedes: ['early-meeting'],
    copy: '소개팅으로 한 사람을 만났고, 첫 만남 뒤 인사를 건네고 연락을 마쳤다.', asset: 'message' },
  { id: 'first-rent', age: 29, area: '살림', priority: 21, story: 'first-pay',
    outcome: 'household-first-pay:plan', copy: '첫 월급을 받고 다음 달 월세를 장부에 적었다.', asset: 'ledger' },
  { id: 'first-checklist', age: 29, area: '직장', priority: 23, story: 'monthly-checks',
    outcome: 'career-month-end-documented', copy: '회사에서 월말 검산 순서를 정리해 팀에 공유했다.', asset: 'coworker' },
  { id: 'reunion', age: 35, area: '관계', priority: 29, story: 'blind-date',
    requires: ['blind-date-weekend-yes'], outcome: 'blind-date-reunion-yes',
    copy: '스물아홉에 소개로 만난 사람과 서른다섯에 다시 만났다.', asset: 'cafe' },
  { id: 'reunion-missed', age: 35, area: '관계', priority: 24, story: 'blind-date',
    requires: ['blind-date-weekend-yes'], outcome: 'blind-date-reunion-missed',
    copy: '오랜만에 다시 만나기로 했지만 그날 약속은 이루어지지 않았다.', asset: 'invitation' },
  { id: 'reunion-dating', age: 35, area: '관계', priority: 37, story: 'blind-date',
    requires: ['blind-date-weekend-yes', 'blind-date-reunion-weekend-walk'], outcome: 'blind-date-relationship-dating',
    supersedes: ['reunion'], copy: '소개팅으로 만났던 사람과 다시 만났다. 주말에도 함께 걸었고, 우리는 연인이 됐다.', asset: 'walk' },
  { id: 'reunion-ended', age: 35, area: '관계', priority: 38, story: 'blind-date',
    requires: ['blind-date-weekend-yes'], outcome: 'blind-date-reunion-follow-up-end', supersedes: ['reunion'],
    copy: '오랜만에 다시 만났지만, 이야기를 나눈 끝에 그만 만나기로 했다.', asset: 'separate' },
  { id: 'check-with-coworker', age: 35, area: '직장', priority: 24, story: 'monthly-checks',
    outcome: 'career-coworker-checked', copy: '회사에서는 후배와 월말 표를 한 줄씩 검산했다. 월말은 다음 달에도 돌아왔다.', asset: 'demonstrate' },
  { id: 'april-stay-apart', age: 45, area: '관계', priority: 31, story: 'blind-date',
    requires: ['blind-date-april-yes', 'blind-date-relationship-dating'], outcome: 'blind-date-housing-apart',
    copy: '교제를 이어가기로 했다. 각자의 집을 유지하기로 했고, 지금도 만나고 있다.', asset: 'doors' },
  { id: 'april-plan', age: 45, area: '살림', priority: 29, story: 'blind-date',
    requires: ['blind-date-april-yes'], outcome: 'blind-date-housing-view',
    copy: '계속 만나면서 함께 살 집을 알아보기로 했다.', asset: 'housing' },
  { id: 'april-quote', age: 45, area: '살림', priority: 36, story: 'blind-date',
    requires: ['blind-date-april-yes', 'blind-date-housing-view'], outcome: 'blind-date-housing-follow-up-quote',
    supersedes: ['april-plan'], copy: '함께 살 집을 알아보고 보증금과 월세 견적을 확인했다.', asset: 'listing' },
  { id: 'april-deferred', age: 45, area: '살림', priority: 36, story: 'blind-date',
    requires: ['blind-date-april-yes', 'blind-date-housing-view'], outcome: 'blind-date-housing-follow-up-defer',
    supersedes: ['april-plan'], copy: '함께 살 집을 알아보기로 했다가, 집에 대한 결정은 일단 미뤘다.', asset: 'housing' },
  { id: 'family-visit', age: 45, area: '돌봄', priority: 32, story: 'family-hospital',
    outcome: 'family-hospital-visit:accompany', copy: '마흔다섯에 가족과 병원에 다녀왔다.', asset: 'hospital' },
  { id: 'family-shared', age: 45, area: '돌봄', priority: 32, story: 'family-hospital',
    outcome: 'family-hospital-visit:share', copy: '가족과 통화해 병원에 함께 갈 사람을 정했다.', asset: 'message' },
  { id: 'revised-checks', age: 45, area: '직장', priority: 25, story: 'monthly-checks',
    outcome: 'career-revise-together', copy: '회사에서는 후배와 월말 검산 순서를 고쳤다.', asset: 'demonstrate' },
  { id: 'retirement-walk', age: 55, area: '관계', priority: 24, story: 'retirement-contact',
    outcome: 'blind-date-retirement-walk-walk', copy: '은퇴를 앞두고 오랫동안 만난 사람과 평일 오전에 동네를 걸었다.', asset: 'weekend' },
  { id: 'retirement-message', age: 55, area: '관계', priority: 22, story: 'retirement-contact',
    outcome: 'blind-date-retirement-message', copy: '은퇴 소식을 전한 뒤 짧게 안부를 주고받았다.', asset: 'message' },
  { id: 'retirement-missed-walk', age: 55, area: '관계', priority: 18, story: 'retirement-contact',
    outcome: 'blind-date-retirement-walk-missed', copy: '은퇴를 앞두고 함께 걷기로 했지만 약속은 이루어지지 않았다.', asset: 'invitation' },
  { id: 'retirement-plan', age: 55, area: '살림', priority: 26, story: 'last-pay',
    outcome: 'household-last-pay:plan', copy: '마지막 월급을 확인하고 은퇴 뒤에 쓸 돈을 계획했다.', asset: 'ledger' },
  { id: 'handover-demo', age: 55, area: '직장', priority: 40, story: 'last-handover',
    outcome: 'career-handover-demonstrate', copy: '마지막 출근 날, 다음 담당자에게 월말 검산을 직접 보여 줬다.', asset: 'demonstrate' },
  { id: 'handover-share', age: 55, area: '직장', priority: 40, story: 'last-handover',
    outcome: 'career-handover-share', copy: '마지막 출근 날, 월말 파일을 팀 폴더에 올렸다. 다음 담당자와 파일을 함께 열어 봤다.', asset: 'share' },
  { id: 'handover-missed', age: 55, area: '직장', priority: 40, story: 'last-handover',
    outcome: 'career-handover-missed', copy: '약속한 인계를 하지 못했다. 팀이 기존 자료로 마감을 끝냈다.', asset: 'missedWork' },
];

export const fallbacks = {
  29: [{asset:'office',text:'스물아홉에는 일하고 월급으로 살림을 꾸렸다.'}, {asset:'platform',text:'시간은 흘렀고, 아침 전철은 여전히 붐볐다.'}],
  35: [{asset:'office',text:'같은 직장에 다니며 서른다섯의 한 해를 보냈다.'}, {asset:'rain',text:'일하는 날과 집으로 돌아오는 저녁이 이어졌다.'}],
  45: [{asset:'coworker',text:'마흔다섯에도 같은 회사에서 일을 이어갔다.'}, {asset:'alley',text:'일을 끝내고 집에 돌아오는 날들이 이어졌다.'}],
  55: [{asset:'platform',text:'오래 다닌 회사에서 마지막 출근을 앞두고 있었다.'}, {asset:'office',text:'마지막 근무를 마치고 그해에 은퇴했다.'}],
};

export const arrivals = {
  29: {asset:'morning',age:35,date:'2032-01-12',text:'몇 해가 지나 서른다섯의 아침을 맞았다.',arrival:true},
  35: {asset:'morning',age:45,date:'2042-01-13',text:'시간이 흘러 마흔다섯의 아침이 왔다.',arrival:true},
  45: {asset:'morning',age:55,date:'2052-01-08',text:'몇 해가 더 지나 쉰다섯의 아침을 맞았다.',arrival:true},
  55: {asset:'retire',age:67,date:'2064-01-14',text:'예순일곱의 아침이다. 이제 평일 아침이 내 시간이다.',arrival:true},
};

const base = {
  29: ['퇴근을 앞둔 사무실에서 서류의 마지막 장을 덮는다. 옆자리의 키보드 소리가 아직 이어진다.', '월말이면 책상에 서류가 다시 쌓인다. 식어 버린 커피 옆에서 빠진 줄을 하나씩 살핀다.', '몇 해가 흐른 뒤에도 아침 전철은 붐빈다. 나는 빈자리를 찾는 대신 창에 비친 바깥을 본다.'],
  35: ['사무실 창밖이 어두워질 때까지 서류를 넘긴다. 마감한 종이를 가지런히 모아 책상에 둔다.', '계절이 바뀔 때마다 책상 위 물건을 조금씩 옮긴다. 쓰던 펜은 손에 익어 그대로 남는다.', '비가 오는 퇴근길, 창에 맺힌 물방울 너머로 불빛이 번진다. 나는 젖은 소매를 가만히 턴다.'],
  45: ['저녁의 창문에 내 얼굴이 비친다. 책상 위를 정리하고 불을 끄자 유리 너머의 불빛이 또렷해진다.', '책상 옆에 놓인 검산표에는 손때가 묻었다. 바뀐 숫자를 확인하며 익숙한 순서대로 칸을 채운다.', '겨울이 몇 번 지나고도 전철 손잡이의 차가운 감촉은 같다. 나는 흔들리는 몸을 고쳐 세운다.'],
  55: ['마지막으로 책상을 정리한다. 오래 쓰던 펜을 가방에 넣고 빈 서랍을 한 번 더 들여다본다.', '이튿날 골목에서 시계를 본다. 걸음을 재촉하려다 오늘은 그럴 일이 없다는 걸 떠올린다.', '그 봄엔 찻물이 끓는 동안에도 자꾸 시계를 봤다. 몇 번의 겨울이 지나고 찻잎이 펴지는 걸 끝까지 본다.'],
};
const currentArt = {29:['office','desk','subway'],35:['office','desk','rain'],45:['office','desk','grip'],55:['office','alley','morning']};
const changes = {
  dating: ['다시 만난 자리에서 앞으로의 시간을 함께하기로 한다. 돌아가는 길이 조금 다르게 느껴진다.', '바쁜 날 사이로 안부를 건네는 시간이 생긴다. 짧은 인사에도 서로의 하루가 묻어난다.', '몇 번의 계절이 지나도 익숙한 이름은 연락처에 남아 있다. 나는 안부를 묻는 말을 적는다.'],
  missed: ['달력에 적어 둔 약속을 다시 본다. 함께 보내기로 한 시간은 이미 지나가 있다.', '지나친 날짜 위에 손가락을 얹는다. 한동안 그 달력을 넘기지 못한 채 책상 곁에 둔다.', '몇 해 뒤 오래된 달력을 정리하다 그 동그라미를 발견한다. 나는 잠시 손을 멈춘다.'],
  ended: ['오랜만에 마주 앉았던 사람에게 마지막 인사를 건넨다. 식어 가는 잔을 한동안 바라본다.', '돌아오는 길에 가로등이 하나씩 켜진다. 각자의 방향으로 걷던 발걸음이 생각난다.', '몇 해가 흘러도 그날의 대화는 가끔 떠오른다. 나는 컵을 씻어 제자리에 놓는다.'],
  apartment: ['집 계약 갱신을 앞두고 서로 앞으로 어떻게 지낼지 이야기한다.', '그날 우리는 계속 만나기로 했다.', '몇 해 뒤 봄이 오면 그날 나눈 이야기가 떠오른다.'],
};
const fact = (id, age, date) => ({id,age,date});
const met = fact('blind-date-weekend-yes',29,'2026-01-17');
const dated = fact('blind-date-relationship-dating',35,'2032-02-02');
const april = fact('blind-date-april-yes',45,'2042-04-02');
const view = fact('blind-date-housing-view',45,'2042-04-03');
const attempt = fact('career-handover-accepted',55,'2052-12-03');
const fixture = (label, age, facts, current = base[age]) => ({
  label,age,facts,original:currentArt[age].map((asset,index)=>({asset,text:current[index]})),
});
const replace = (age,index,line)=>base[age].map((current,i)=>i===index?line:current);

export const fixtures = [
  fixture('45 → 55세 · 가족 진료 동행과 회사 검산',45,[
    fact('career-coworker-checked',35,'2032-03-02'),
    fact('family-hospital-visit:accompany',45,'2042-06-10'),
    fact('career-revise-together',45,'2042-07-08'),
  ],replace(45,1,'가족과 병원에 다녀왔다.')),
  fixture('29 → 35세 · 소개팅 사양, 월세와 월말 업무',29,[
    fact('blind-date-offer-no',29,'2026-01-13'),
    fact('household-first-pay:plan',29,'2026-01-25'),
    fact('career-month-end-documented',29,'2026-02-05'),
  ],replace(29,1,'월말 표의 검산 순서를 적어 팀 폴더에 공유했다.')),
  fixture('29 → 35세 · 첫 만남과 다음 달 월세 계획',29,[met,fact('household-first-pay:plan',29,'2026-01-25')],
    ['소개로 만난 사람과 메뉴판을 사이에 두고 웃는다. 집에 돌아와서도 그 장면이 떠오른다.',
      '일상으로 돌아온 뒤에도 가끔 카페 앞을 지나친다. 창가에는 늘 다른 빛이 들어온다.',
      '몇 해 뒤에도 그날의 웃음은 문득 생각난다. 나는 따뜻한 컵을 두 손으로 감싼다.']),
  fixture('29 → 35세 · 두 번째 약속을 놓침',29,[
    met,fact('blind-date-contact-yes',29,'2026-01-19'),fact('blind-date-tea-missed',29,'2026-01-21'),
  ],changes.missed),
  fixture('35 → 45세 · 재회 후 교제와 회사에서의 검산',35,[
    met,fact('blind-date-reunion-yes',35,'2032-01-19'),fact('blind-date-reunion-weekend-walk',35,'2032-02-01'),
    dated,fact('career-coworker-checked',35,'2032-03-02'),
  ],changes.dating),
  fixture('35 → 45세 · 재회 뒤 관계를 마침',35,[
    met,fact('blind-date-reunion-yes',35,'2032-01-19'),fact('blind-date-reunion-follow-up-end',35,'2032-01-20'),
  ],changes.ended),
  fixture('45 → 55세 · 교제를 이어가며 각자의 집 유지',45,[
    met,dated,april,fact('blind-date-housing-apart',45,'2042-04-03'),
  ],changes.apartment),
  fixture('45 → 55세 · 집 견적 확인과 가족 진료 역할 분담',45,[
    met,dated,april,view,fact('blind-date-housing-follow-up-quote',45,'2042-04-04'),
    fact('family-hospital-visit:share',45,'2042-06-10'),
  ],[changes.apartment[0],'가족과 통화해 병원에 함께 갈 사람을 정했다.',changes.apartment[2]]),
  fixture('45 → 55세 · 집 결정 보류',45,[
    met,dated,april,view,fact('blind-date-housing-follow-up-defer',45,'2042-04-04'),
  ],changes.apartment),
  fixture('55 → 67세 · 함께 산책하고 직접 인계',55,[
    dated,april,attempt,fact('blind-date-retirement-walk-walk',55,'2052-12-26'),
    fact('career-handover-demonstrate',55,'2053-01-06'),
  ],['마지막 날, 후배가 옆자리에서 검산을 해 봤다.','나란히 걷던 골목을 다시 지나다가 시계를 본다. 이제는 걸음을 재촉하지 않아도 된다.',base[55][2]]),
  fixture('55 → 67세 · 지출 계획과 파일 공유',55,[
    attempt,fact('household-last-pay:plan',55,'2052-12-25'),fact('career-handover-share',55,'2053-01-06'),
  ],['마지막 날, 월말 파일을 올리고 후배와 함께 열어 봤다.','마지막 월급을 확인하고 은퇴 뒤의 지출 계획을 적었다.',base[55][2]]),
  fixture('55 → 67세 · 인계를 놓치고 은퇴',55,[
    attempt,fact('career-handover-missed',55,'2053-01-06'),
  ],replace(55,0,'마지막 날의 인계는 놓쳤고, 팀이 기존 자료로 마무리했다.')),
  fixture('55 → 67세 · 별도 선택 기록이 없는 판',55,[]),
];
