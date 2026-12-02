// 이벤트 한 컷 (수채화, docs/watercolor/scene-event-*.js). 이벤트 이름(events.ts의 id)마다 그림 하나.
// 그림을 새로 그리면 여기에 한 줄 더한다. 그림이 없는 이벤트는 그림 없이 글만 뜬다.
// 전용 그림이 없는 이벤트는 종류별 대표 그림을 쓴다: 숫자가 움직인 사건은 시세판(BOARD), 물건을 만들고 파는 사건은 공장(FACTORY),
// 회사가 사고를 친 사건은 사과 기자회견(PRESS), 떠나거나 못 떠나는 사건은 공항(AIR), 스타가 주인공인 사건은 무대(STAGE),
// 모두가 그 앱을 쓰는 사건은 손안의 화면(APP), 정부가 무언가를 내놓은 사건은 정부 발표(GOV), 사람들이 사려고 줄을 서는 사건은 줄 선 가게(QUEUE),
// 그 밖에 발사(ROCKET), 새로운 탈것(RIDE), 바다(SEA), 금리·환율(BANK), 실적·배당(EARN), 반도체(CHIP), 방산 수출(TANK).
// 전용 그림이 생기면 그 이벤트의 줄만 바꾼다.
// alt는 그림을 볼 수 없는 사람에게 읽어 주는 설명.
//
// ── 단계별 그림 (stages, V2-7) ──
// 같은 사건이라도 소문·발표·결말 단계마다 다른 그림을 보여 줄 수 있다. stages의 열쇠는 events.ts의 stages 열쇠(rumor, beat, deny …).
// 적지 않은 단계는 바깥의 대표 그림(scene)을 쓴다. 대표 그림은 사건 도감의 칸에도 보인다.
// 화면에서는 eventArtFor(template, stage)로 고른다.

export interface EventArt {
  /** WCScenes 열쇠 */
  scene: string;
  alt: string;
  /** 단계별 그림. 열쇠는 events.ts의 단계 이름 */
  stages?: Record<string, { scene: string; alt: string }>;
}

/** 이 사건의 이 단계에 보여 줄 그림. 단계 그림이 없으면 대표 그림, 그림이 아예 없으면 undefined */
export function eventArtFor(template: string, stage?: string): { scene: string; alt: string } | undefined {
  const art = EVENT_ART[template];
  if (!art) return undefined;
  const s = stage ? art.stages?.[stage] : undefined;
  return s ?? { scene: art.scene, alt: art.alt };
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

// 시세판 대표 그림: 세력 소식(이유 없는 급등)과 "공중에 뜬 돌"의 검증 통과에 쓴다(2026-11-16)
export const BOARD: EventArt = {
  scene: 'marketBoard',
  alt: '증권사 시세판. 빨간 숫자와 파란 숫자가 섞여 흔들린다. 그 앞에 뒷짐 진 어르신, 머리를 감싸 쥔 사람, 전화를 거는 사람, 만세를 부르는 사람이 나란히 서 있다.',
};
// 공장 대표 그림: 2026-11-16부터 쓰는 사건이 없다(모두 전용 그림). 새 사건이 생기면 다시 쓴다
export const FACTORY: EventArt = {
  scene: 'factoryLine',
  alt: '공장 안. 컨베이어를 따라 상자가 줄줄이 나오고 맨 앞 상자에 출하 도장이 찍힌다. 노란 로봇 팔이 상자를 집고, 안전모를 쓴 사람이 점검판을 본다.',
};
// 사과 기자회견 대표 그림: 2026-11-16부터 쓰는 사건이 없다(횡령 해명도 전용 그림). 새 사건이 생기면 다시 쓴다
export const PRESS: EventArt = {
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
// 국산 드라마 세계 1위 전용 그림 (2026-11-17): 겨울밤 모니터 속 세계 순위 화면
const DRAMA_TOP: EventArt = {
  scene: 'dramaTop',
  alt: '겨울밤 내 방. 모니터에 영상 앱의 세계 순위 화면: 어두운 세계 지도 위에 비 오는 노을 속 한 우산의 두 사람 포스터와 커다란 금빛 "1위", 한반도에서 퍼지는 빛의 고리와 대륙마다 뜨는 하트. 앞에는 빨간 헤드폰을 쓴 주인공의 뒤통수와 책상 위 고양이, 귤 그릇.',
};
const APP: EventArt = {
  scene: 'appScreen',
  alt: '지하철에서 손에 든 폰. 화면 속 도우미가 "그걸 알면 제가 여기 있겠어요?"라고 대답하고, 쓰는 사람 수가 치솟는다. 뒤의 승객들도 모두 폰을 보고 있다.',
};

const ROCKET: EventArt = {
  scene: 'rocketLaunch',
  alt: '새벽 바닷가 발사대에서 로켓이 불기둥을 뿜으며 막 떠오른다. 언덕 위에서 사람들이 숨죽이고 지켜본다.',
};
const FIRE: EventArt = {
  scene: 'factoryFire',
  alt: '밤, 공장 지붕에서 불길과 검은 연기가 솟는다. 소방차가 사다리를 뻗고 두 사람이 호스로 물을 쏜다.',
  stages: {
    resume: { scene: 'factoryResume', alt: '맑은 아침, 같은 공장. 무너졌던 지붕 자리에 새 은빛 판이 덧대어졌고 굴뚝에서 다시 흰 김이 오른다. 정문의 빨간 현수막 "재가동" 앞에서 안전모를 쓴 직원들이 손뼉을 친다.' },
  },
};
const RIDE: EventArt = {
  scene: 'futureRide',
  alt: '운전석이 빈 무인 택시가 도심을 달린다. 뒷자리 손님은 창에 손을 붙이고 두리번거린다. 빌딩 사이로 하늘 택시가 날아간다.',
};
const SEA: EventArt = {
  scene: 'seaRig',
  alt: '먼바다의 시추선에서 불꽃이 오르고, 큰 여객선이 그 옆을 지나간다. 갈매기가 날고 물결이 반짝인다.',
};
const GOV: EventArt = {
  scene: 'govBrief',
  alt: '정부 브리핑실. 연단의 관료가 지시봉으로 발표 판의 막대 그림을 가리키고, 옆에서 수어 통역사가 손으로 옮긴다. 기자들이 노트북으로 받아 적는다.',
};
const QUEUE: EventArt = {
  scene: 'queueShop',
  alt: '가게 앞에서 시작한 줄이 화면 앞까지 구불구불 이어진다. 유리문에는 품절 쪽지가 붙었고, 줄 끝 팻말에는 3시간이라고 적혀 있다.',
};
const BANK: EventArt = {
  scene: 'centralBank',
  alt: '중앙은행 회의장. 총재가 의사봉을 치켜들었고, 뒤의 판에서 기준금리 숫자 옆 화살표가 위아래로 깜빡인다. 기자들이 숨죽이고 지켜본다.',
};
const EARN: EventArt = {
  scene: 'earningsDesk',
  alt: '밤의 책상. 계산기에서 숫자가 찍힌 종이 띠가 끝없이 풀려 나오고, 분기 실적 보고서에 도장이 찍힌다. 옆에는 식어 가는 커피.',
};
const CHIP: EventArt = {
  scene: 'cleanRoom',
  alt: '반도체 공장의 깨끗한 방. 온몸을 감싼 흰 옷을 입은 사람이 무지갯빛으로 반짝이는 둥근 판을 들어 살펴본다.',
};
const TANK: EventArt = {
  scene: 'tankDock',
  alt: '아침 부두. 기중기에 매달린 전차가 화물선으로 옮겨지고, 그 앞에서 양복 입은 사람과 군복 입은 사람이 악수한다.',
};

// ── 단계별·전용 그림 (V2-7, 자주 뜨는 사건부터) ──
const EARN_RUMOR = {
  scene: 'earningsRumor',
  alt: '밤, 이불 속에서 본 폰. 증권가 단톡방에 "거기 이번 분기 깜짝 실적이래"라는 글이 올라오고 "출처는?" 하는 사이 사람들이 몰려든다.',
};
const EARN_BEAT = {
  scene: 'earningsBeat',
  alt: '따뜻한 스탠드 불빛 아래 책상. 계산기에서 숫자 띠가 풀려 나오고, 분기 실적 보고서의 막대가 계단처럼 올라 빨간 "흑자" 도장이 찍혔다.',
};
const EARN_MISS = {
  scene: 'earningsMiss',
  alt: '식은 푸른 불빛 아래 책상. 계산기 창은 마이너스, 띠의 숫자는 거의 다 빨갛고, 보고서의 마지막 막대가 주저앉아 파란 "적자" 도장이 찍혔다. 옆에 구겨 버린 종이.',
};
const EARNINGS: EventArt = { ...EARN_BEAT, stages: { rumor: EARN_RUMOR, beat: EARN_BEAT, miss: EARN_MISS } };
const EARNINGS_SHOCK: EventArt = { ...EARN_MISS };
const ELEVATOR = {
  scene: 'elevatorDown',
  alt: '엘리베이터 안. 주황 겉옷에 빨간 헤드폰을 목에 건 주인공이 어깨를 늘어뜨리고 폰을 내려다본다. 머리 위 층 표시는 쉬지 않고 내려가고, 폰에는 하한가 -29.8%.',
};
const POLITICAL: EventArt = {
  scene: 'rallyCrowd',
  alt: '맑은 날 유세장. 유세 트럭 위에서 기호 7 후보가 두 팔을 들어 손을 흔들고, 몰려든 사람들이 "달빛고 총동문회" 현수막을 들었다. 앞사람이 치켜든 폰에는 회사와 상관없는 종목이 +29.9%로 치솟는다.',
  stages: {
    deny: ELEVATOR,
    // 진짜였어도 결말(당선·탈락)에서는 기대감이 걷힌다 (2026-11-16)
    elected: ELEVATOR,
    dropout: ELEVATOR,
  },
};
const BLOCK_SALE: EventArt = {
  scene: 'chairmanDusk',
  alt: '장이 끝난 저녁, 노을 진 큰 창 앞에 회장이 뒷모습으로 서서 전화를 받는다. 책상에는 서명한 "주식 매매 계약서"와 도장, 옆에는 ICN 꼬리표를 단 여행 가방.',
};
const BUYBACK: EventArt = {
  scene: 'burnDrum',
  alt: '저녁 사옥 마당. "소각"이라 적힌 드럼통 속 불길에 주권 종이가 타들어 가고, 양복 소매의 손이 한 장을 더 던져 넣는다. 창 안에서 직원 둘이 내다보며 "우리 성과급은?" 하고 묻는다.',
};
const RIGHTS: EventArt = {
  scene: 'printPress',
  alt: '인쇄소의 윤전기에서 "신주" 증서가 띠처럼 줄줄이 찍혀 나와 바닥에 쌓인다. 벽의 "발행 주식 수" 계수기가 +30%를 달고 계속 오른다.',
  stages: {
    cancel: {
      scene: 'emptySafe',
      alt: '활짝 열린 회사 금고. 안은 텅 비어 거미줄과 동전 하나뿐이다. 문에 붙은 유상증자 결정 공시에 빨간 "철회" 도장이 찍힌다.',
    },
  },
};
const MA: EventArt = {
  scene: 'handshakeDeal',
  alt: '"인수 계약 체결식" 현수막 앞에서 두 대표가 악수한다. 왼쪽 회색 양복은 식은땀을 흘리고 오른쪽 남색 양복은 웃는다. 색종이가 날리고 플래시가 터진다.',
  stages: {
    rumor: {
      scene: 'maRumor',
      alt: '밤, 이불 속에서 본 폰. 회사 익명 단톡방에 "7층 회의실에 회계사들 또 옴", "회사 팔린다는 말 있던데" 하는 글이 올라온다.',
    },
    deny: {
      scene: 'taxAudit',
      alt: '7층 회의실. 유리벽 너머로 "세무조사" 조끼를 입은 사람들이 서류 상자를 쌓고 있다. 앞에서 주인공과 동료가 커피를 든 채 들여다본다. "회계사가 아니었어… 우리 안 팔리는 거야?"',
    },
  },
};
const CELEB: EventArt = {
  scene: 'celebRumor',
  alt: '밤, 이불 속에서 본 폰. 단톡방에 "그분이 담았다더라", "그분 누구" 하는 글이 오가고, 거래량이 벌써 열 배라는 말이 올라온다.',
  stages: {
    filed: { scene: 'filingScreen', alt: '밤, 모니터에 뜬 "주식등의 대량보유상황보고서". 회사 이름과 보고자 이름 자리는 흐리고, 보유 비율 5.02%. 돋보기를 든 손이 그 숫자를 들여다본다.' },
    nope: { scene: 'frontDesk', alt: '회사 안내 데스크. 수화기를 든 직원이 두 손을 들어 어깨를 으쓱한다. "그런 투자자… 모르는데요?" 전화기의 불이 계속 깜빡이고 책상에는 문의 쪽지가 수북하다.' },
  },
};
// 유튜버 추천주: 방송 화면 → 구독 취소
const YOUTUBER: EventArt = {
  scene: 'youtubePick',
  alt: '밤, 방송 화면. 헤드셋을 쓴 노랑머리 유튜버가 치솟는 차트를 가리키며 입을 크게 벌렸다. 자막 "무조건 간다!!", LIVE, 시청자 수가 늘고 채팅이 쏟아진다.',
  stages: {
    dump: { scene: 'unsubscribe', alt: '같은 채널 화면. 영상은 지워졌고 "구독을 취소할까요?" 창에 주인공의 손가락이 닿아 있다. 구독자 수가 줄줄이 떨어지고 댓글은 "영상 올리기 전에 샀다며".' },
    // 진짜였다 (2026-11-16): 큰 계약 체결식 그림을 빌려 쓴다
    real: { scene: MA.scene, alt: MA.alt },
  },
};
// 새벽 SNS 막말: 새벽의 폰 → 지워진 글과 캡처
const GAFFE: EventArt = {
  scene: 'dawnPost',
  alt: '새벽 4시 12분, 어두운 침실. 비단 잠옷 소매에 금시계를 찬 회장의 손이 폰을 들었다. 화면의 글 "요즘 직원들은 너무 편하다." 반응 수가 미친 듯 는다.',
  stages: {
    sorry: { scene: 'deletedPost', alt: '아침, 폰 화면. 그 자리에는 "이 게시물은 삭제되었습니다"와 사과 한 줄뿐인데, 아래 답글마다 그 글의 캡처가 붙어 있다. "캡처는 영원하다."' },
  },
};
// 경영진 횡령: 압수 상자 행렬 → 주차장의 차 세 대 → 해명은 "일부 오해" 기자회견 (전용, 2026-11-16)
const EMBEZZLE: EventArt = {
  scene: 'seizedBoxes',
  alt: '아침 사옥 로비. "압수"라 적힌 상자를 안은 수사관들이 줄지어 회전문으로 나가고, 유리 밖에서 기자들의 플래시가 터진다. 안내 데스크 직원은 입을 가렸다.',
  stages: {
    more: { scene: 'garageCars', alt: '회장 집 지하 주차장. 덮개를 씌운 차 세 대. 수사관이 덮개 하나를 들추고 손전등을 비추자 반짝이는 검은 보닛이 드러난다. "3대째".' },
    clear: { scene: 'halfBelieved', alt: '해명 기자회견. 큰 화면에 "해명 자료"와 거의 다 파란 원그래프 "오해 92%". 대표는 고개를 숙이지 않고 연단에 서서 손바닥을 펴 보이는데 눈은 옆을 본다. 앞줄 기자들은 왼쪽 둘이 받아 적고, 가운데는 폰을 치켜들었고, 오른쪽 둘은 고개를 갸웃하거나 팔짱을 꼈다.' },
  },
};

// ── 공장 대표 그림을 쓰던 다섯 사건의 전용 그림 (2026-11-16). 모두 회사·사람 이름 없음, 단계가 여럿이어도 한 그림 ──
// 물류 로봇 수주: 소문은 물류센터 영상, 결과는 계약과 해명에 따라 달라진다.
const ROBOT: EventArt = {
  scene: 'robotNight',
  alt: '새벽 물류센터 통로를 찍은 영상 한 장면(모서리 틀, ● REC, 03:42:17). 사람은 없고 납작한 주황 로봇들이 상자를 이고 다닌다. 맨 앞 로봇이 크고 파란 불빛이 바닥에 깔렸으며, 뒤로 작은 로봇들이 선반 사이로 멀어진다. 통로 끝 벽시계는 3시 40분, 기둥의 안내판 "로봇 구역 / 사람 출입 금지".',
  stages: {
    signed: { scene: 'robotFleet', alt: '새벽 물류센터 통로에서 주황색 운반 로봇 여러 대가 상자를 나른다.' },
    test: { scene: 'robotTrialReturn', alt: '빈 통로에 주황색 운반 로봇 한 대와 열어 놓은 반환 상자가 있다.' },
  },
};
// 태양전지 신기록: 등불 아래 든 전지 판과 33.1% (발표·사막 단지 수주)
const SOLAR: EventArt = {
  scene: 'solarCell',
  alt: '연구실 측정대. 장갑 낀 손이 짙은 남색 태양전지 판을 인공 태양등 아래 들어 올렸다. 옆 측정기 화면에 "변환 효율 33.1%"와 이전 25.4보다 쑥 올라간 막대, "세계 최고". 아래 핀으로 꽂은 종이는 "사막 단지 배치도 / 축구장 3,000개".',
};
// 페트병 원료 공장 착공: 기울인 페트병에서 손바닥으로 쏟아지는 흰 알갱이
const RECYCLE: EventArt = {
  scene: 'bottlePellets',
  alt: '맑은 날 공사장. 뒤에는 압축한 페트병 덩어리가 벽처럼 쌓였고 크레인과 현수막 "착공 / 재생 원료 공장"(이름 자리는 흐린 띠). 앞에서 초록 고무장갑 낀 손이 찌그러진 투명 페트병을 기울이자 병 입에서 흰 알갱이가 쏟아져 맨손 손바닥에 쌓인다.',
};
// 정부 클라우드 수주: 문서고의 서류철이 구름 표시 서버로 날아간다
const CLOUD: EventArt = {
  scene: 'cloudMove',
  alt: '밤의 관공서 문서고. 천장까지 닿는 회색 캐비닛의 서랍이 열렸고, "대외비" 띠를 두른 누런 서류철이 줄지어 날아올라 오른쪽 서버 랙(문에 구름 표시, "공공 클라우드 / 문서 1,000,000건", 파란 불)의 투입구로 빨려 들어간다. 빈 캐비닛 앞에서 팔토시를 낀 공무원이 뒤통수를 긁고, 옆 손수레에 "문서" 상자 둘.',
};
// 꿈의 배터리 시연: 불꽃 위의 전고체 배터리와 지켜보는 보안경들 (소문·성공·연기)
const SOLID: EventArt = {
  scene: 'torchCell',
  alt: '어두운 시연실. 집게에 물린 은빛 파우치 배터리("전고체") 아래에서 토치의 파란 불꽃이 올라오고, 유리 보호벽("화기 시험 중") 너머로 보안경을 쓴 세 사람이 숨죽이고 본다. 보안경에 불꽃이 비친다. 오른쪽 전압계는 "3.7 V 정상 / 불 넣고 00:03:12". 배터리 귀퉁이에서 가는 흰 김 한 줄이 오른다.',
};

// 상장폐지 위기: 셔터 앞의 밤(발표) → 같은 자리의 아침(기사회생). 그림 속 회사 이름 자리는 비워 두었다(2026-11-15)
const DELIST: EventArt = {
  scene: 'shutterNotice',
  alt: '밤, 셔터가 내려진 회사 정문. 셔터에 붙은 "거래 정지 안내 / 감사의견: 거절" 공고문에 가로등 빛이 떨어지고, 간판은 불이 꺼져 글자가 안 읽힌다. 주인공이 뒷모습으로 서서 어깨를 떨군 채 폰을 본다.',
  stages: {
    late: { scene: 'deadlineCalendar', alt: '저녁 스탠드 불빛 아래 벽걸이 달력. 3월 13일에 빨간 동그라미와 "제출 마감", 그 뒤 날마다 빨간 X가 그어졌고 주인공의 손이 오늘 칸에 또 X를 긋는다. 옆 벽의 포스트잇 "아직 소식 없음…".' },
    revive: { scene: 'shutterOpen', alt: '같은 정문의 아침. 셔터가 반쯤 올라가 로비 불빛이 새어 나오고 공고문은 반쯤 뜯겨 "거래 재개" 쪽지가 붙었다. 살아남은 주주 둘이 어깨를 감싸고 주인공은 그 옆에 서 있다.' },
    fine: { scene: 'shutterOpen', alt: '아침, 셔터가 올라간 회사 정문. 뜯긴 공고문 자리에 "거래 재개" 쪽지. 앞에 선 사람들이 서로 어깨를 감싼다.' },
  },
};
// 비트코인 1억 5천: 친구의 새 차(발표) → 급매 종이(급락)
const CRYPTO: EventArt = {
  scene: 'coinCar',
  alt: '맑은 낮, 길가에 번쩍이는 노란 새 차. 선글라스를 낀 친구가 차 키를 치켜들고 폰을 내민다(₿ 1억 5천). 주인공은 옆에서 어깨가 처진 채 파란 제 폰을 내려다본다.',
  stages: {
    crash: { scene: 'coinSale', alt: '비 오는 밤, 같은 자리의 같은 노란 차. 유리에 "급매" 종이가 붙었고 차 안은 어둡다. 주인공이 전화를 걸지만 신호음만 간다. 왼쪽 위 알림에 ₿ -20%.' },
  },
};
// 코인 지갑 해킹: 새벽 3시의 모니터 셋
const HACK: EventArt = {
  scene: 'hackerDawn',
  alt: '새벽, 불 꺼진 방. 모니터 셋 앞에 후드를 뒤집어쓴 뒷모습. 가운데 화면의 전송 막대가 3초 만에 차오르고 오른쪽 지갑의 ₿가 0이 된다. 책상 시계는 03:03.',
};
// 데이터센터 먹통: 연기 나는 서버실 복도
const OUTAGE: EventArt = {
  scene: 'serverSmoke',
  alt: '데이터센터 복도. 양쪽으로 서버 랙이 멀어지고 불빛은 거의 꺼졌다. 복도 끝에서 연기가 천장을 타고 번지고 빨간 경고등이 돈다. 노트북을 안은 기술자가 입을 벌린 채 서 있다.',
  stages: {
    compensate: { scene: 'coffeeCoupon', alt: '회사 책상 위에서 손에 든 폰. "고객님께 사과드립니다" 아래 화면의 절반을 차지한 보상 쿠폰 한 장: 아메리카노 (R) 1잔, 바코드, 유효기간 7일. 댓글 만 개 중 맨 위는 "한 장요…?". 옆에는 빈 종이컵.' },
  },
};

// 고객 정보 유출: 새벽 협탁 위에서 멈추지 않고 울리는 폰 (2026-11-15). 보낸 쪽은 모르는 번호뿐, 회사 이름 없음
const DATA_LEAK: EventArt = {
  scene: 'spamFlood',
  alt: '새벽 2시 13분, 어두운 방의 협탁 위에 놓인 폰이 혼자 환하다. 잠금 화면에 모르는 번호의 문자가 쌓인다. 대출 광고, 레플리카 할인, 시키지 않은 인증번호, 택배 주소 확인 링크. 오른쪽에서 들어온 손가락이 폰을 집을까 말까 멈춰 있다.',
};
// 전기차 배터리 화재: 지하 주차장 (2026-11-15)
const BATTERY: EventArt = {
  scene: 'garageSmoke',
  alt: '아파트 지하 주차장. 충전기에 꽂힌 흰 전기차 밑에서 주황 불빛과 함께 흰 연기가 쏟아져 낮은 천장을 타고 번진다. 앞의 기둥에는 테이프로 붙인 종이 "전기차 지하 주차 금지". 멀리 출구 경사로로 사람 둘이 뛰고, 천장의 빨간 경보등이 돈다.',
};
// 글로벌 증시 폭락: 조용한 출근길 전철 (2026-11-15)
const CRASH: EventArt = {
  scene: 'quietSubway',
  alt: '아침 출근길 전철 안. 맞은편 자리에 앉은 여섯 사람이 하나같이 고개를 숙여 폰을 보고, 폰은 전부 파랗다. 파란 빛이 턱에 어린다. 왼쪽 앞에 손잡이를 잡고 선 주인공의 폰에도 -8.7%와 떨어지는 선. 아무도 말이 없고 창밖은 터널의 어둠이다.',
};

// 거래 대금 폭발: 점심시간 국밥집 (2026-11-16). 사람 이름·종목 이름 없음
const FRENZY: EventArt = {
  scene: 'gukbapTalk',
  alt: '점심시간 국밥집. 맞은편의 대리가 국밥을 먹다 상한가를 맞아 숟가락을 든 채 입을 딱 벌리고 "상한가 +30.0%" 폰을 이쪽으로 내민다. 뒤 테이블 사람들도 폰을 보며 "그거 샀어?" "지금이라도?". 벽의 TV는 빨간 시세판, 뚝배기에서 김이 오른다. 앞에 주황 후드의 주인공 뒷모습.',
};
// 배달앱 수수료 인상: 가게 유리문의 손글씨 쪽지 (2026-11-16). 앱 이름 없음
const FEE: EventArt = {
  scene: 'shopNote',
  alt: '저녁 골목의 분식집 유리문. 안쪽에서 머릿수건을 쓴 사장님이 손글씨 쪽지의 테이프를 누르고 있다. "다른 앱으로 주문해 주세요! 수수료가 또 올랐어요 ㅠㅠ 전화 주문은 2천 원 할인 - 사장 올림". 양옆 가게 유리에도 같은 쪽지가 붙어 있다.',
};

// 리튬 광산 인수설: 현지 신문의 소금 호수 단체 사진 (2026-11-16). 소문(답사?)과 해명(워크숍이었다)에 같은 사진을 쓴다. 회사 이름 자리는 흐린 띠
const LITHIUM: EventArt = {
  scene: 'saltLakePhoto',
  alt: '현지 신문에 실린 사진. 눈부신 하얀 소금밭과 새파란 하늘, 먼 갈색 산맥과 옥빛 염수 웅덩이 앞에 같은 남색 바람막이를 입은 일곱 사람이 단체 사진을 찍는다. 손가락 V, 셀카봉, 아이스박스, 점프하는 사람. 광산 답사인지 직원 워크숍인지 사진만으로는 모른다. 신문 제목 자리는 흐린 띠.',
};
// 특허 소송: 밤의 연구실, 두꺼운 소장과 똑같은 칩 둘 (2026-11-16). 보낸 법원·회사 이름 자리는 흐린 띠
const PATENT: EventArt = {
  scene: 'patentPapers',
  alt: '밤의 연구실 책상. 오른쪽에서 들어온 손이 방금 뜯은 국제 우편 봉투에서 꺼낸 두꺼운 소장을 받쳐 들었다. 겉장에 큰 글씨 "소장"과 빨간 법원 인장, 옆면에 색색의 색인 탭. 왼쪽 책상에는 돋보기 아래 똑같이 생긴 칩 둘이 나란히 놓였고 포스트잇 "우리 것" "경쟁사 것". 스탠드 불빛 하나, 창밖은 파란 밤.',
};

// 만두 이물질: 점심 식탁의 폰과 손도 안 댄 만두 (2026-11-16). 제품·회사 이름 자리는 흐린 띠. 해명 단계도 같은 그림
const CONTAMINATION: EventArt = {
  scene: 'dumplingPhoto',
  alt: '점심시간 식당 식탁. 오른손에 든 폰에 하루 종일 돌고 있는 사진이 떠 있다. 반으로 가른 냉동만두 단면, 속에서 나온 것은 빨간 테두리 안에 모자이크. 제목의 회사 이름 자리는 흐린 띠, 공유 수가 계속 오른다. 왼쪽 찜기의 만두 여섯 개는 손도 대지 않았고 젓가락은 받침에 가지런히 놓였다. 댓글 "오늘 점심은 딴 거".',
};
// 원금 보장 상품 손실: 은행 본사 앞에 모인 고객들 (2026-11-16). 은행 이름 자리는 빈 판. 배상 명령 단계도 같은 그림
const MIS_SELLING: EventArt = {
  scene: 'bankProtest',
  alt: '흐린 아침, 은행 본사 유리 로비 앞. 흰머리와 모자의 뒷모습 수십이 모였고 손글씨 피켓이 올라왔다. "원금 보장이라더니", "내 퇴직금 돌려줘!", "은행 말 믿었다". 회전문에는 "영업 중단" 종이가 붙었고 유리 안에서 정장 셋이 팔짱을 낀 채 블라인드 틈으로 내다본다. 왼쪽 가장자리에서 기자의 플래시가 터지고 가는 비가 내린다.',
};

// ── 전용 그림 아홉 (2026-11-16). 모두 회사·사람 이름 없음, 단계가 여럿인 사건도 한 그림 ──
// 재계약 불투명: 밤의 빈 연습실 (소문·재계약·탈퇴)
const CONTRACT: EventArt = {
  scene: 'emptyPractice',
  alt: '밤, 불 꺼진 기획사 연습실. 거울 앞 바닥에 이름표를 단 물병 다섯이 줄지어 있고 의자에는 반짝이는 무대 재킷이 걸려 있다. 왼쪽 화이트보드의 "우리는 가족"은 뒷글자가 반쯤 지워졌다. 오른쪽 앞에 "재계약" 서류철을 옆구리에 낀 매니저의 뒷모습. 거울에는 창의 도시 불빛과 복도의 따뜻한 빛이 비친다.',
};
// 원유 할인 계약: 사막의 드럼통 책상
const CRUDE: EventArt = {
  scene: 'desertSign',
  alt: '노을 진 사막의 유전. 드럼통을 책상 삼아 놓인 계약서 "원유 공급 계약 / 10년 / 할인"에 양복 차림의 회사원이 땀을 흘리며 서명하고, 맞은편에 흰 옷과 두건 차림의 사람이 두 손을 모으고 서 있다. 지평선에 펌프잭 셋과 커다란 해, 플레어 불꽃, 낙타 한 마리.',
};
// 밀가루·설탕값 급등: 마트 진열대의 새 가격표
const COST: EventArt = {
  scene: 'priceTagSwap',
  alt: '마트 라면 진열대. 초록 조끼의 직원 손이 라벨기로 새 가격표 1,650원을 옛 가격표 1,250원 위에 붙이고 있다. 위 선반은 과자, 아래 선반은 밀가루·설탕 포대이고 가격표마다 옛값에 빨간 줄. 선반 위 종이 "가격 인상 안내", 왼쪽 아래 손님 카트에는 라면 묶음.',
};
// 리튬값 반 토막: 팔리지 않은 포대 창고 (발표·바닥)
const LITHIUM_CRASH: EventArt = {
  scene: 'lithiumStock',
  alt: '어둑한 창고. 흰 톤백 포대 "탄산리튬 1,000kg"이 천장까지 쌓였고 지게차는 "휴업" 종이를 단 채 멈춰 있다. 오른쪽 앞 포대에 걸터앉은 작업자가 안전모를 무릎에 두고 폰의 -52%와 주저앉은 선을 본다. 반쯤 내린 셔터 틈으로 잿빛 낮과 빈 덤프트럭.',
};
// 배터리 공급 협상: 부지에 꽂힌 깃발 사진 (소문·계약·불발)
const BATTERY_SUPPLY: EventArt = {
  scene: 'flagSite',
  alt: '큰나라의 붉은 흙 공장 부지. 파란 띠 두 줄의 흰 깃발(이름 자리는 흐린 띠)이 바람에 펄럭이고, 멀리 완성차 공장의 상자 건물과 굴뚝, 가운데 노란 불도저와 빨간 리본을 단 측량 말뚝. 오른쪽 앞에서 안전모 쓴 사람이 그 깃발을 폰으로 찍는다. 네 귀퉁이에 카메라 초점 틀.',
};
// 도시가스 요금 인상: 보일러 온도를 한 칸 내리는 손
const GAS: EventArt = {
  scene: 'boilerDial',
  alt: '겨울 저녁의 집 벽. 보일러 조절기 화면에 설정 21.0도, 실내 18.5도. 주황 후드 소매의 손가락이 ▼ 단추를 누른다. 왼쪽 창에는 성에와 눈, 맞은편 동의 불 켜진 창들, 창턱에 "도시가스 요금 고지서 148,300원, 지난달보다 ▲19,800". 벽의 포스트잇 "외출 모드 꼭!!".',
};
// 투자사 상장: 서랍의 100배 계산기 (소문·상장·연기)
const VC_IPO: EventArt = {
  scene: 'calc100x',
  alt: '밤 사무실 책상을 위에서 본 그림. 반쯤 열린 서랍에서 주황 후드 소매의 손이 계산기를 쥐었고 화면에는 "1,200억". 책상 위 메모지에 손글씨 "10억 × 100 = 1,000억?! 우리 회사 지분 10억… 내 주식은 얼마?", 옆의 폰에는 외신 기사(제목은 흐린 띠) "큰나라 증시 상장 추진". 커피 머그와 연필.',
};
// 오디션 투표 조작: TV 순위판과 7의 배수 (소문·시인·해명)
const AUDITION: EventArt = {
  scene: 'voteBoard',
  alt: '불 끈 거실의 TV. 오디션 최종 순위 발표 화면에 조명 다섯 줄기와 실루엣 다섯, 순위판에 1위 175,490부터 5위 120,071까지 득표수(이름 자리는 흐린 띠). 오른쪽 아래 주인공의 폰에는 게시판 글 "득표수 전부 7의 배수인 거 눈치챈 사람?"과 ÷7 계산 다섯 줄이 모두 나누어떨어진다. "우연일 확률 0.006%".',
};
// 키 크는 음료 과장 광고: 홈쇼핑 화면 위의 제재 도장
const HEIGHT_AD: EventArt = {
  scene: 'heightAd',
  alt: '홈쇼핑 방송 화면. 200cm까지 그려진 키 눈금판 앞에 아주 키 큰 모델이 활짝 웃으며 노란 음료병을 내밀고, 분홍 옷의 쇼호스트가 옆에서 가리킨다. 노란 자막 "마시면 키가 쑥쑥!", 가격 "3박스 + 1박스 99,000", 아래 띠 "매진 임박". 화면 위로 비스듬히 찍힌 빨간 도장 "과장 광고 제재", 구석의 작은 글 "※ 모델은 원래 컸습니다".',
};

// ── 묶음 그림(무대·공항·줄 선 가게·반도체)에서 자주 뜨는 다섯을 전용으로 (2026-11-16). 모두 회사·사람 이름 없음, 단계가 여럿이어도 한 그림 ──
// 간판 그룹 컴백: 방바닥의 앨범 열 장과 방금 뽑은 포토카드 (선주문·1위·립싱크)
const COMEBACK: EventArt = {
  scene: 'albumStack',
  alt: '방바닥에 뜯어 놓은 똑같은 앨범 열 장과 흩어진 포토카드. 오른쪽 아래에서 주황 소매의 손이 방금 뽑은 포토카드 한 장을 들어 올렸는데 바닥의 카드와 같은 얼굴이다. 위에 늘어진 영수증 "25,000 × 10 / 합계 250,000", 밑에 손글씨 "또 걔네". 그룹 이름 자리는 흐린 띠, 표지의 멤버는 실루엣.',
};
// 몰디브 직항: 사무실 달력의 휴가 포스트잇과 매진된 항공권
const NEW_ROUTE: EventArt = {
  scene: 'vacationCalendar',
  alt: '회색 사무실 벽의 7월 달력. 색색의 포스트잇 "휴가!!" "연차 5일" "나도 감" "부장님도 몰디브…" "표 샀음 10분 컷" "대기 중 ㅠㅠ"가 붙었고 야자수 낙서와 빨간 펜 동그라미. 오른쪽 아래 주황 소매의 손에 든 폰에는 항공권 앱 ICN → MLE 직항, 큰 글씨 "매진 · 10분 만에 완판", 빈자리 알림 대기 1,204명.',
};
// 단체 관광 재개: 항구에 줄 선 관광버스 (소문·재개·해명)
const GROUP_TOUR: EventArt = {
  scene: 'busPier',
  alt: '아침 항구. 큰 흰 여객선의 트랩으로 내려온 모자 쓴 관광객들이 "1조" 노란 깃발을 든 가이드 둘레에 모이고, 부두에는 앞 유리에 46, 47, 48, 49, 50 번호를 붙인 관광버스가 끝없이 줄을 섰다. 갈매기가 날고 굴뚝에서 김이 오른다.',
};
// 반값 도시락: 냉장 진열대의 마지막 하나와 손 셋
const RETAIL_HIT: EventArt = {
  scene: 'lastLunchbox',
  alt: '아침 7시 59분 편의점 냉장 진열대. 칸마다 "품절" 딱지만 남았고 가운데 도시락 하나가 마지막이다. 왼쪽에서 사원증 줄을 늘어뜨린 양복 소매의 손, 오른쪽에서 주황 후드 소매의 손, 위에서 분홍 블라우스 소매의 손이 그것을 향해 뻗는다. 가격표 7,800에 빨간 줄과 3,900, 선반 위 종이 "1인 1개".',
};
// AI 메모리 공급: 소문은 열화상 시험 화면, 결과는 출하와 시험용 모듈 반송으로 갈린다.
const MEMORY_SUPPLY: EventArt = {
  scene: 'heatCam',
  alt: '어두운 시험실의 큰 모니터. 열화상 화면 속 메모리 모듈이 노랑과 빨강으로 달아올랐고 가운데 칩 둘은 흰 열점, "MAX 87.4 °C", "허용 85.0 °C", "시험 #7 · 48:12:33". 왼쪽 앞에 양복 뒷모습 둘(한 사람은 손수건으로 목을 닦는다)과 ICN 꼬리표를 단 캐리어, 오른쪽에서 흰 가운의 시험관이 펜으로 열점을 가리킨다.',
  stages: {
    signed: { scene: 'memoryShipment', alt: '작업자가 메모리 모듈 트레이를 출하 상자에 넣는다.' },
    lost: { scene: 'memoryReturn', alt: '붉은 꼬리표와 반송 화살표가 붙은 트레이 위에 메모리 모듈이 놓여 있다.' },
  },
};

// ── 묶음 그림을 나눠 쓰던 사건 가운데 자주 뜨는 일곱을 전용으로 + 컴백의 립싱크 단계 (2026-11-16). 모두 회사·사람 이름 없음 ──
// 해외 라면·김밥 품절: 외국 마트의 텅 빈 KOREAN FOOD 진열대
const KFOOD: EventArt = {
  scene: 'emptyAisle',
  alt: '외국 마트의 진열대. 천장에 매달린 파란 간판 "KOREAN FOOD", 선반 넷은 가격표($5.99, $3.49)와 물건이 있던 자리의 흔적만 남고 텅 비었다. 둘째 선반에 골판지 쪽지 "SOLD OUT! sorry :( next delivery FRI"와 옆으로 누운 마지막 라면 한 봉지, 노란 딱지 "LIMIT 2". 오른쪽 앞에서 붉은 곱슬머리 손님이 장바구니(우유 한 팩)를 들고 뒤통수를 긁는다.',
};
// 구름바 대란: 편의점 선반 앞에서 든 폰의 중고 장터 글 (발표·열풍 식음)
const SNACK: EventArt = {
  scene: 'resaleBar',
  alt: '편의점 과자 선반 앞에서 오른손에 든 폰. 중고 장터 앱에 하늘색 봉지의 "구름바 1개 (미개봉)"이 4,500원(옆에 작게 정가 1,500)에 올라왔고 "편의점 세 군데 돌아서 겨우 한 개 구했어요. 네고 X", 관심 수가 계속 오른다. 왼쪽 뒤 선반의 구름바 자리는 비었고 손글씨 쪽지 "구름바 품절 ㅠㅠ 입고 미정", 그 아래 가격표 1,500.',
};
// 신인 걸그룹: 재생 중인 연습실 영상과 조회수 천만 (소문·대박·실망)
const IDOL_DEBUT: EventArt = {
  scene: 'practiceVideo',
  alt: '화면 가득 재생 중인 연습실 영상. 회색 벽에 발레 바와 화이트보드 "데뷔 D-30", 나무 바닥에서 검정 크롭 티와 회색 트레이닝 바지를 똑같이 입은 다섯이 한 팔을 높이 들어 같은 동작을 한다(가운데가 가장 크고 밝다). 아래 재생 칸에 제목 "[연습실] 데뷔 전 안무 연습 영상", 조회수 10,000,000회가 계속 오르고, 채널 이름 자리는 흐린 띠, 댓글 "who are they??" "center girl is CRAZY".',
};
// 게임 규제: 가로로 쥔 폰의 뽑기 화면과 확률 공개 창 (발표·한발 물러섬)
const GAME_REG: EventArt = {
  scene: 'gachaOdds',
  alt: '밤 이불 위에서 두 손으로 가로로 쥔 폰. 보라색 뽑기 화면의 반짝이는 보물 상자 위로 흰 창 "확률 공개 (법정 의무)": 전설 0.003%, 영웅 0.8%, 희귀 9.2%, 일반 89.997%, 비스듬한 빨간 도장 "정부 고시", 아래 작은 글 "10연차 모두 일반일 확률 34.8%". 오른쪽 아래 노란 단추 "10연차 뽑기 33,000원" 끝에 오른쪽 엄지가 멈춰 있고, 위에 작은 띠 "플랫폼 수수료 30% → 15% (규제)".',
};
// 반도체 창고 가득: 보고서에 붙은 창고 사진 (소문·확인·해명)
const CHIP_GLUT: EventArt = {
  scene: 'chipWarehouse',
  alt: '보고서에 붙은 창고 사진. "DRAM" "MODULE"이라 적힌 누런 상자가 파란 팔레트 위에 천장의 형광등까지 쌓였고, 맨 위 상자 하나는 기울어 등에 닿을 듯하다. 바닥에 안전모 쓴 작은 작업자가 점검판을 들고 입을 벌린 채 올려다본다. 사진 위에 빨간 펜 동그라미와 "천장까지!!", 오른쪽 아래 주황 날짜 도장 \'25 03 14. 사진 아래 글 "[사진 1] 모 반도체 회사 물류 창고 내부 — 출처: 익명 제보 (촬영일 미확인)".',
};
// 관제 마비: 새벽 3시 공항 대합실에서 가방을 베고 자는 주인공
const AIR_INCIDENT: EventArt = {
  scene: 'terminalNight',
  alt: '새벽 3시 10분의 공항 대합실. 왼쪽 위 안내판은 다섯 줄 모두 빨간 "결항", 기둥의 종이 "관제 시스템 장애 / 복구 시각: 미정", 창밖에는 불 꺼진 비행기. 앞의 긴 의자에 주황 겉옷에 빨간 헤드폰을 낀 주인공이 ICN 꼬리표를 단 빨간 여행 가방을 베고 남색 기내 담요를 덮은 채 입을 벌리고 잔다(침 한 줄). 뒤 의자에도 고개를 젖힌 아저씨, 서로 기대 자는 둘, 가방 위에 엎드린 아이와 엄마. 바닥의 폰에 "결항 안내 (3)".',
};
// 말 잘하는 AI: 창마다 말풍선이 올라가는 밤의 도시와 달아오른 구름 (공개·거품 경고)
const AI_MODEL: EventArt = {
  scene: 'cityChat',
  alt: '밤의 도시. 아파트 창마다 작은 말풍선("숙제 해줘", "저녁 뭐 먹지", "Hello?", "주식 언제 팔아", "こんにちは", "보고서 요약해")이 떠올라 하늘의 커다란 구름 모양 AI에게 간다. 구름은 두 눈과 웃는 입에 땀 한 방울, 아래쪽은 벌겋게 달아올라 김이 나고 꼬리표 "답변 중… 대기 1,284,113건". 오른쪽 아래 가까운 창에서 주황 겉옷에 빨간 헤드폰의 주인공이 폰을 들고 "내일 뭐 오를까?" 풍선을 올려 보낸다.',
};
// 컴백 무대 립싱크: 바닥에 떨어진 마이크 (comeback의 lip 단계)
const DROPPED_MIC = {
  scene: 'droppedMic',
  alt: '무대 바닥. 조명 한 줄기가 비스듬히 떨어진 무선 마이크(전원 불은 켜진 채, 그물망 머리에 충격 선)에 꽂혔고, 왼쪽 위에서 반짝이 소매의 손이 굳은 채 내려온다. 그런데 오른쪽 스피커에서는 음표가 계속 흘러나오고 아래 자막 띠에는 가사 "♪ 너와 나의 밤은 끝나지 않아 ♪"가 흐른다. 무대 아래 객석의 폰 일곱 대가 빨간 녹화 점을 켠 채 이쪽을 찍고, 말풍선 "?" 둘.',
};
COMEBACK.stages = { lip: DROPPED_MIC };

// ── 세력 소식과 대박 연재 (2026-11-16, 있는 그림을 빌려 씀. 전용 그림은 디자인 부탁) ──
// 이유 없는 급등: 시세판 → 던지는 날은 내려가는 엘리베이터
const PUMP: EventArt = { ...BOARD, stages: { dump: ELEVATOR } };
// 기적의 물질: 약병 → 과열은 국밥집 → 기술 수출은 체결식 악수 / 붕괴는 엘리베이터
const SAGA_CURE: EventArt = { ...DRUG, stages: { frenzy: FRENZY, boom: { scene: MA.scene, alt: MA.alt }, bust: ELEVATOR } };
// 공중에 뜬 돌: 깨끗한 방 → 과열은 국밥집 → 검증 통과는 시세판 / 붕괴는 엘리베이터
const SAGA_STONE: EventArt = { ...CHIP, stages: { frenzy: FRENZY, boom: BOARD, bust: ELEVATOR } };

export const EVENT_ART: Record<string, EventArt> = {
  'shareholder-disclosure': {
    scene: 'lifeShareholderCinema', alt: '극장 매표대에서 할인권을 건네는 손.', stages: { comparison: STAGE },
  },
  // 열애설 (전용 그림)
  'idol-dating': ROMANCE,
  // 유가 (전용 그림)
  'strait-tension': OIL, 'opec-cut': OIL,
  // 약병: 신약·바이오
  'drug-fasttrack': DRUG, clinical: DRUG, 'drug-approval': DRUG, 'hairloss-trial': DRUG, 'stemcell-approval': DRUG, 'gene-export': DRUG,
  'epidemic-order': DRUG, 'cdmo-order': DRUG, 'generic-first': DRUG,
  // 발사: 우주·시험 발사
  'missile-test': ROCKET, 'drone-deploy': ROCKET, 'space-launch': ROCKET,
  // 공장 화재 (전용 그림)
  'factory-fire': FIRE,
  // 새로운 탈것
  'air-taxi-flight': RIDE, 'ev-preorder': RIDE, robotaxi: RIDE,
  // 바다: 시추·뱃길
  'oil-discovery': SEA, 'cruise-reopen': SEA,
  // 단계별·전용 그림 (V2-7): 실적(소문 단톡방 → 흑자 책상 / 적자 책상), 대선 테마주(유세장 → 내려가는 엘리베이터), 대주주 매각(노을 창의 회장),
  // 자사주 소각(드럼통), 유상증자(윤전기 → 빈 금고), 인수합병설(익명방 → 체결식 악수 / 세무 조사 회의실), 큰손 매수설(단톡방 → 공시 돋보기 / 안내 데스크),
  // 유튜버 추천주(방송 화면 → 구독 취소), 새벽 SNS 막말(새벽의 폰 → 지워진 글과 캡처), 횡령(압수 상자 → 주차장의 차 세 대 → 기자회견), 공장 화재(불 → 재가동)
  earnings: EARNINGS, 'earnings-shock': EARNINGS_SHOCK, 'political-theme': POLITICAL, 'block-sale': BLOCK_SALE, buyback: BUYBACK,
  'rights-offering': RIGHTS, 'ma-target': MA, 'celeb-buy': CELEB, 'youtuber-pick': YOUTUBER, 'ceo-gaffe': GAFFE, embezzle: EMBEZZLE,
  // 전용 그림 (2026-11-16): 거래 대금 폭발(국밥집)
  'trading-frenzy': FRENZY,
  // 시세판: 숫자가 움직인 사건
  // 전용 그림 (2026-11-15): 폭락(조용한 전철), 정보 유출(스팸 문자), 배터리 화재(지하 주차장)
  'global-crash': CRASH, 'data-leak': DATA_LEAK, 'battery-fire': BATTERY,
  // 전용 그림 (2026-11-16): 특허 소송(소장과 똑같은 칩 둘), 리튬 광산 인수설(소금 호수 단체 사진)
  'patent-suit': PATENT, 'lithium-stake': LITHIUM,
  // 전용 그림 (2026-11-16): 가스 요금(보일러 조절기), 투자사 상장(서랍의 계산기)
  'gas-price-up': GAS, 'vc-ipo': VC_IPO,
  // 전용 그림 (2026-11-15): 상장폐지, 가상화폐
  delisting: DELIST, 'crypto-rally': CRYPTO,
  // 금리·환율: 중앙은행
  'rate-cut': BANK, 'rate-hike': BANK, 'fx-surge': BANK,
  // 실적·배당: 회사가 내놓은 숫자 (방향이 하나인 사건은 도장이 번갈아 찍히는 대표 책상)
  'dividend-up': EARN, 'stock-split': EARN,
  // 반도체: 깨끗한 방 (AI 메모리 공급은 열화상 시험실, 반도체 창고 가득은 보고서의 창고 사진 — 전용 그림, 2026-11-16)
  'ai-chip-launch': CHIP, 'chip-localize': CHIP, 'quantum-demo': CHIP,
  'memory-supply': MEMORY_SUPPLY, 'chip-glut': CHIP_GLUT,
  // 방산 수출: 부두의 전차
  'defense-export': TANK, 'tank-export': TANK, 'warship-order': TANK, 'ammo-order': TANK,
  // 전용 그림 (2026-11-16, 공장 대표 그림을 쓰던 다섯): 물류 로봇(새벽 물류센터 영상), 태양전지(등불 아래 전지 판과 33.1%), 페트병 원료(병에서 쏟아지는 알갱이),
  // 정부 클라우드(문서고에서 날아가는 서류철), 꿈의 배터리(불꽃 위의 배터리). 공장 대표 그림(FACTORY)은 이제 쓰는 사건이 없다
  'robot-order': ROBOT, 'solar-record': SOLAR, 'plastic-recycle': RECYCLE, 'cloud-deal': CLOUD, 'solid-state-demo': SOLID,
  // 전용 그림 (2026-11-16): 밀가루값(마트 가격표), 리튬 반 토막(포대 창고), 원유 할인(사막의 드럼통), 배터리 공급(부지의 깃발)
  'cost-spike': COST, 'lithium-crash': LITHIUM_CRASH, 'crude-deal': CRUDE, 'battery-supply': BATTERY_SUPPLY,
  // 줄 선 가게: 품절·유행 (전용 그림, 2026-11-16: 반값 도시락은 진열대의 마지막 하나, 해외 라면·김밥은 외국 마트의 빈 진열대, 구름바는 중고 장터 글)
  'ramen-viral': QUEUE, 'chicken-overseas': QUEUE, 'makgeolli-boom': QUEUE, 'kbeauty-star': QUEUE,
  'retail-hit': RETAIL_HIT, 'kfood-boom': KFOOD, 'snack-craze': SNACK,
  // 전용 그림 (2026-11-16): 재계약 불투명(빈 연습실). 사과 기자회견(PRESS)은 이제 횡령의 해명 단계에만 쓴다
  'contract-renewal': CONTRACT,
  // 전용 그림 (2026-11-16): 수수료 인상(가게 유리문의 쪽지)
  'fee-hike': FEE,
  // 전용 그림 (2026-11-15): 먹통, 해킹
  outage: OUTAGE, 'crypto-hack': HACK,
  // 전용 그림 (2026-11-16): 만두 이물질(식탁의 폰과 손 안 댄 만두), 원금 보장 상품(본사 앞 피켓)
  contamination: CONTAMINATION, 'mis-selling': MIS_SELLING,
  // 전용 그림 (2026-11-16): 투표 조작(TV 순위판과 7의 배수), 키 크는 음료(홈쇼핑 화면의 제재 도장)
  'audition-rigging': AUDITION, 'health-food-fine': HEIGHT_AD,
  // 정부 발표: 규제·대책·방역 (게임 규제는 전용 그림, 2026-11-16: 뽑기 화면의 확률 공개 창)
  'new-flu': GOV, tariff: GOV, 'value-up': GOV, 'ev-subsidy': GOV, 'windfall-tax': GOV,
  'peace-hotline': GOV, 'hydrogen-plan': GOV, 'charger-mandate': GOV,
  'game-regulation': GAME_REG,
  // 공항: 떠나거나 못 떠나는 사건 (전용 그림, 2026-11-16: 몰디브 직항은 휴가 달력, 단체 관광은 항구의 버스 행렬, 관제 마비는 새벽 대합실에서 자는 주인공)
  'tourist-boom': AIR, 'airline-merger': AIR,
  'new-route': NEW_ROUTE, 'group-tour': GROUP_TOUR, 'air-incident': AIR_INCIDENT,
  // 무대: 스타가 주인공인 사건 (전용 그림, 2026-11-16: 간판 그룹 컴백은 앨범 열 장(립싱크 단계는 떨어진 마이크), 신인 걸그룹은 연습실 영상. 2026-11-17: 드라마 세계 1위는 모니터 속 세계 순위)
  'ott-hit': DRAMA_TOP, 'ott-original': STAGE, 'virtual-concert': STAGE, 'world-tour': STAGE,
  'movie-hit': STAGE, 'webtoon-drama': STAGE, 'ad-award': STAGE,
  comeback: COMEBACK, 'idol-debut': IDOL_DEBUT,
  // 손안의 화면: 모두가 그 앱을 쓰는 사건 (말 잘하는 AI는 전용 그림, 2026-11-16: 말풍선이 올라가는 밤의 도시)
  'ai-assistant': APP, 'game-launch': APP, 'sns-challenge': APP, 'netbank-users': APP,
  'ai-model': AI_MODEL,
  // 세력 소식, 대박 연재 (2026-11-16)
  'force-pump': PUMP, 'saga-cure': SAGA_CURE, 'saga-stone': SAGA_STONE,
};
