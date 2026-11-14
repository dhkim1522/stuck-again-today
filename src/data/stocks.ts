// 종목 목록 (초안: 업종 10개 × 10개 = 100개). 한 줄 더하면 종목이 늘어난다.
// 모두 가상의 회사다. 이름·설정은 사용자 검토 대기.
//
// 칸 설명
// - id: 영문 이름표. 한 번 정하면 바꾸지 않는다 (바꾸면 그 종목의 주가 흐름이 달라진다)
// - name: 화면에 나오는 이름
// - character: 성격 (characters.ts). 움직임의 크기와 버릇을 정한다
// - price: 게임 첫날 가격(원). 호가 단위에 맞아야 한다
// - note: 한 줄 설명
// - since: (선택) 게임 날짜 'YYYY-MM-DD'. 이 날부터 상장된다. 게임을 공개한 뒤에 더하는 종목에는 꼭 붙인다.
//   붙이지 않으면 첫날부터 있던 것으로 계산되어, 이미 지난 날짜의 주가와 뉴스까지 바뀐다.
// - tags: (선택) 주력 사업 꼬리표. 이벤트가 이 꼬리표로 종목을 고른다(events.ts의 pick.tags).
//   새싹바이오(cancer)에는 항암제 이야기만, 늘봄제약(obesity)에는 비만약 이야기만 뜬다. 꼬리표가 없으면 회사 일반 이벤트만 뜬다.
//   'cameo'는 사업이 아니라 숨은 이름 회사 표시다(CONTENT_RULES.md). 종목 이름·설정을 고치기 전에 그 문서를 읽는다.
import type { CharacterId } from './characters.ts';
import type { SectorId } from './sectors.ts';

export interface StockDef {
  id: string;
  name: string;
  sector: SectorId;
  character: CharacterId;
  price: number;
  note: string;
  since?: string;
  tags?: string[];
}

type Row = Omit<StockDef, 'sector'>;
const inSector = (sector: SectorId, rows: Row[]): StockDef[] => rows.map((r) => ({ ...r, sector }));

export const STOCKS: StockDef[] = [
  ...inSector('semi', [
    { id: 'hanbit-semi', name: '한빛반도체', character: 'bluechip', price: 72000, note: '메모리 반도체 세계 2위. 국장의 얼굴', tags: ['memory'] },
    { id: 'woozu-elec', name: '우주전자', character: 'bluechip', price: 158000, note: '가전부터 반도체 장비까지 만드는 대기업', tags: ['memory'] },
    { id: 'mirae-chips', name: '미래칩스', character: 'growth', price: 43500, note: 'AI 서버용 고속 메모리 부품', tags: ['memory', 'ai-chip'] },
    { id: 'saenggak-circuit', name: '생각회로', character: 'growth', price: 88200, note: 'AI 가속 칩 설계', tags: ['ai-chip'] },
    { id: 'banjjak-material', name: '반짝소재', character: 'cyclical', price: 21350, note: '반도체 웨이퍼·특수가스 소재', tags: ['chip-supply'] },
    { id: 'dadeumi-equip', name: '다듬이장비', character: 'cyclical', price: 34800, note: '반도체 식각·세정 장비', tags: ['chip-supply'] },
    { id: 'kkaebi-ai', name: '깨비AI', character: 'theme', price: 9870, note: '말하는 AI 비서 앱. AI 뉴스만 나오면 들썩', tags: ['ai-app'] },
    { id: 'robot-chingu', name: '로봇친구', character: 'theme', price: 15420, note: '물류 로봇. AI·로봇 테마의 단골', tags: ['robot'] },
    { id: 'quantum-leap', name: '양자도약', character: 'dream', price: 6240, note: '양자컴퓨터 개발 중. 매출은 아직 없음', tags: ['quantum'] },
    { id: 'chip-nara', name: '칩나라', character: 'penny', price: 1135, note: '중고 반도체 유통. 이름만 반도체' },
  ]),
  ...inSector('defense', [
    { id: 'cheolbyeok-def', name: '철벽방산', character: 'bluechip', price: 186000, note: '전차·자주포 수출 1위', tags: ['arms'] },
    { id: 'haneul-shield', name: '하늘방패', character: 'growth', price: 94600, note: '미사일 방어 체계', tags: ['missile'] },
    { id: 'badajiki-ship', name: '바다지기조선', character: 'cyclical', price: 27950, note: '군함·잠수함 조선소', tags: ['warship'] },
    { id: 'gangcheol-precision', name: '강철정밀', character: 'cyclical', price: 41300, note: '포탄·탄약 부품', tags: ['ammo'] },
    { id: 'maenun-drone', name: '매눈드론', character: 'theme', price: 12880, note: '정찰 드론. 전쟁 뉴스에 가장 먼저 뜀', tags: ['drone'] },
    { id: 'eunbit-aero', name: '은빛항공우주', character: 'growth', price: 63700, note: '전투기 날개와 위성 부품', tags: ['space'] },
    { id: 'dundeun-armor', name: '든든방탄', character: 'defensive', price: 18200, note: '방탄복·군복. 조용히 꾸준함', tags: ['ammo'] },
    { id: 'byeolttong-sat', name: '별똥위성', character: 'dream', price: 8430, note: '초소형 위성 발사 준비 중', tags: ['space'] },
    { id: 'pyeonghwa-tech', name: '평화테크', character: 'theme', price: 4615, note: '통신 암호 장비. 남북 뉴스에 출렁', tags: ['peace'] },
    { id: 'gabot-ind', name: '갑옷산업', character: 'penny', price: 1742, note: '군납 철모 하청. 거래량은 세력이 만든다' },
  ]),
  ...inSector('oil', [
    { id: 'keunbada-oil', name: '큰바다정유', character: 'bluechip', price: 128500, note: '국내 최대 정유사', tags: ['refinery'] },
    { id: 'black-gold', name: '검은황금에너지', character: 'cyclical', price: 67400, note: '원유 수입·정제', tags: ['refinery'] },
    { id: 'gireumgil-oil', name: '기름길석유', character: 'cyclical', price: 23750, note: '주유소 체인과 정유', tags: ['refinery'] },
    { id: 'pureun-gas', name: '푸른가스', character: 'defensive', price: 36900, note: '도시가스 공급. 겨울에 조금 웃음', tags: ['gas'] },
    { id: 'baram-haetbit', name: '바람햇빛에너지', character: 'growth', price: 31250, note: '태양광·풍력 발전', tags: ['renewable'] },
    { id: 'suso-mirae', name: '수소미래', character: 'theme', price: 11560, note: '수소 충전소. 친환경 정책 테마', tags: ['hydrogen'] },
    { id: 'dasom-chem', name: '다솜화학', character: 'cyclical', price: 52300, note: '플라스틱 원료 화학', tags: ['chemical'] },
    { id: 'simhae-drill', name: '심해시추', character: 'dream', price: 5980, note: '동해 가스전 탐사 중. 나오면 대박', tags: ['drilling'] },
    { id: 'yunhwal-myeongga', name: '윤활유명가', character: 'defensive', price: 14920, note: '엔진오일 40년' },
    { id: 'ttangsok-resource', name: '땅속자원', character: 'penny', price: 893, note: '해외 광산 지분. 공시가 자주 바뀜', tags: ['drilling'] },
  ]),
  ...inSector('bio', [
    { id: 'baeknyeon-pharm', name: '백년제약', character: 'defensive', price: 61800, note: '감기약·소화제. 100년 된 약국 단골', tags: ['otc', 'hairloss'] },
    { id: 'hangyeol-bio', name: '한결바이오로직스', character: 'bluechip', price: 412000, note: '바이오의약품 위탁 생산', tags: ['cdmo'] },
    { id: 'saessak-bio', name: '새싹바이오', character: 'dream', price: 6820, note: '항암 신약 임상 2상 진행 중', tags: ['cancer'] },
    { id: 'neulbom-pharm', name: '늘봄제약', character: 'growth', price: 48350, note: '비만 치료제 개발', tags: ['obesity'] },
    { id: 'teunteun-vaccine', name: '튼튼백신', character: 'theme', price: 17640, note: '백신 개발. 전염병 뉴스에 급등', tags: ['vaccine'] },
    { id: 'maeum-pharm', name: '마음약품', character: 'defensive', price: 9210, note: '복제약 전문', tags: ['generic'] },
    { id: 'gijeok-cell', name: '기적의세포', character: 'dream', price: 13450, note: '줄기세포 치료제. 임상 결과 발표 대기', tags: ['stemcell'] },
    { id: 'kit-nara', name: '진단키트나라', character: 'theme', price: 7380, note: '진단키트. 전염병 때 반짝', tags: ['diagnostic'] },
    { id: 'gene-scissors', name: '유전자가위', character: 'dream', price: 22700, note: '유전자 편집 신약. 기술 수출 기대', tags: ['gene'] },
    { id: 'manbyeong-bio', name: '만병통치바이오', character: 'penny', price: 1420, note: '건강식품과 "신약" 사이', tags: ['hairloss'] },
  ]),
  ...inSector('platform', [
    { id: 'onnuri-portal', name: '온누리포털', character: 'bluechip', price: 214000, note: '국민 검색 포털', tags: ['portal', 'ai-app'] },
    { id: 'toktok-msg', name: '톡톡메신저', character: 'growth', price: 51200, note: '국민 메신저. 안 쓰는 사람이 없다', tags: ['messenger'] },
    { id: 'molabogi-ott', name: '몰아보기OTT', character: 'growth', price: 26850, note: '드라마 몰아보기 OTT', tags: ['ott'] },
    { id: 'jjal-sns', name: '짤방SNS', character: 'theme', price: 8940, note: '짧은 영상 SNS. 유행 타면 폭등', tags: ['sns'] },
    { id: 'baedal-iyo', name: '배달이요', character: 'growth', price: 38600, note: '배달 앱', tags: ['delivery-app'] },
    { id: 'junggo-madang', name: '중고마당', character: 'cyclical', price: 19330, note: '동네 중고 거래 앱', tags: ['secondhand'] },
    { id: 'game-kingdom', name: '게임왕국', character: 'growth', price: 167500, note: '모바일 게임. 신작 성패에 운명', tags: ['game'] },
    { id: 'gureum-storage', name: '구름저장소', character: 'bluechip', price: 95800, note: '클라우드 서버 임대', tags: ['cloud'] },
    { id: 'metaverse-land', name: '메타버스랜드', character: 'dream', price: 3875, note: '가상 세계 플랫폼. 사용자는 별로 없음', tags: ['metaverse'] },
    { id: 'coin-madang', name: '코인거래마당', character: 'penny', price: 1960, note: '가상화폐 거래소 지분. 코인 따라 춤춤', tags: ['crypto'] },
  ]),
  ...inSector('ent', [
    { id: 'byeolbit-ent', name: '별빛엔터', character: 'growth', price: 27800, note: '아이돌 그룹 3팀. 컴백마다 들썩', tags: ['idol'] },
    { id: 'keunbyeol-ent', name: '큰별엔터테인먼트', character: 'bluechip', price: 236000, note: '세계적인 보이그룹 소속사', tags: ['idol', 'concert'] },
    { id: 'hansori-music', name: '한소리뮤직', character: 'cyclical', price: 45900, note: '음반·공연 기획', tags: ['concert'] },
    { id: 'banjjak-idol', name: '반짝아이돌', character: 'theme', price: 12650, note: '데뷔 앞둔 걸그룹 소속사', tags: ['idol'] },
    { id: 'movie-factory', name: '영화공장', character: 'cyclical', price: 8120, note: '영화 배급·극장 체인', tags: ['movie'] },
    { id: 'webtoon-maeul', name: '웹툰마을', character: 'growth', price: 33400, note: '웹툰·웹소설 플랫폼', tags: ['webtoon'] },
    { id: 'drama-house', name: '드라마하우스', character: 'cyclical', price: 21950, note: '드라마 제작사', tags: ['drama'] },
    { id: 'virtual-star', name: '버추얼스타', character: 'dream', price: 4930, note: '가상 아이돌. 실험 중', tags: ['metaverse'] },
    { id: 'gwanggo-genius', name: '광고천재', character: 'defensive', price: 16450, note: '광고 대행사', tags: ['ad'] },
    { id: 'audition-king', name: '오디션왕', character: 'penny', price: 1284, note: '오디션 프로 외주 제작', tags: ['audition'] },
  ]),
  ...inSector('travel', [
    { id: 'blue-sky-air', name: '푸른하늘항공', character: 'cyclical', price: 18400, note: '중견 항공사. 유가에 약하다', tags: ['airline'] },
    { id: 'hannuri-air', name: '한누리항공', character: 'bluechip', price: 24650, note: '국적 대형 항공사', tags: ['airline'] },
    { id: 'jebi-air', name: '제비항공', character: 'cyclical', price: 9870, note: '저가 항공사', tags: ['airline'] },
    { id: 'tteonayo-tour', name: '떠나요투어', character: 'cyclical', price: 41200, note: '패키지 여행사', tags: ['tour'] },
    { id: 'swimpyo-hotel', name: '쉼표호텔', character: 'defensive', price: 57300, note: '도심 호텔 체인', tags: ['tour'] },
    { id: 'myeonse-kingdom', name: '면세왕국', character: 'cyclical', price: 68900, note: '공항 면세점', tags: ['dutyfree'] },
    { id: 'bada-cruise', name: '바다크루즈', character: 'theme', price: 6350, note: '크루즈 여행', tags: ['cruise'] },
    { id: 'haengun-casino', name: '행운카지노', character: 'cyclical', price: 13780, note: '외국인 전용 카지노', tags: ['casino'] },
    { id: 'haneul-taxi', name: '하늘택시', character: 'dream', price: 9120, note: '도심 항공 택시. 시험 비행 중', tags: ['air-taxi'] },
    { id: 'gabang-nara', name: '여행가방나라', character: 'penny', price: 1587, note: '캐리어 제조. 여행 테마에 휩쓸림' },
  ]),
  ...inSector('battery', [
    { id: 'himchan-motor', name: '힘찬자동차', character: 'bluechip', price: 205000, note: '국내 1위 완성차', tags: ['car'] },
    { id: 'beongae-battery', name: '번개배터리', character: 'growth', price: 386000, note: '전기차 배터리 세계 3위', tags: ['battery'] },
    { id: 'yanggeuk-material', name: '양극소재', character: 'growth', price: 142300, note: '배터리 양극재', tags: ['battery'] },
    { id: 'gulleoga-parts', name: '굴러가부품', character: 'cyclical', price: 28450, note: '자동차 부품', tags: ['car'] },
    { id: 'lithium-mine', name: '리튬광산', character: 'theme', price: 23800, note: '리튬 광산 투자. 배터리 테마 대장주', tags: ['lithium'] },
    { id: 'jayul-lab', name: '자율주행랩', character: 'dream', price: 11240, note: '자율주행 소프트웨어', tags: ['autonomous'] },
    { id: 'tire-gulim', name: '타이어굴림', character: 'defensive', price: 37150, note: '타이어 제조', tags: ['car'] },
    { id: 'chungjeon-eodi', name: '충전소어디', character: 'theme', price: 5670, note: '전기차 충전기', tags: ['charger'] },
    { id: 'jeongoche-lab', name: '전고체연구소', character: 'dream', price: 31600, note: '꿈의 전고체 배터리 개발 중', tags: ['solid-state'] },
    { id: 'battery-recycle', name: '폐배터리재활용', character: 'penny', price: 1876, note: '폐배터리 재활용. 테마만 있으면 세력이 온다', tags: ['lithium'] },
  ]),
  ...inSector('finance', [
    { id: 'dundeun-bank', name: '든든금융', character: 'defensive', price: 52000, note: '시중은행 지주. 배당이 쏠쏠', tags: ['bank'] },
    { id: 'eutteum-bank', name: '으뜸은행', character: 'bluechip', price: 63400, note: '국내 최대 은행지주', tags: ['bank'] },
    { id: 'hanmaeum-sec', name: '동현증권', character: 'cyclical', price: 11350, note: '증권사. 거래 많으면 웃는다', tags: ['securities', 'cameo'] },
    { id: 'ansim-insure', name: '안심보험', character: 'defensive', price: 87600, note: '생명보험', tags: ['insurance'] },
    { id: 'miso-card', name: '미소카드', character: 'defensive', price: 34250, note: '신용카드사', tags: ['card'] },
    { id: 'geumgo-savings', name: '금고저축은행', character: 'cyclical', price: 6780, note: '저축은행. 금리에 민감', tags: ['bank'] },
    { id: 'sonan-bank', name: '손안의은행', character: 'growth', price: 24900, note: '앱으로만 하는 은행', tags: ['netbank'] },
    { id: 'ppik-pay', name: '삑결제', character: 'growth', price: 42750, note: '간편결제', tags: ['netbank'] },
    { id: 'moheom-invest', name: '모험투자', character: 'theme', price: 4385, note: '벤처 투자사. 투자한 회사 상장 때 들썩', tags: ['vc'] },
    { id: 'daebak-coin', name: '대박코인금융', character: 'penny', price: 978, note: '가상화폐 펀드 운용. 이름부터 수상', tags: ['crypto'] },
  ]),
  ...inSector('consumer', [
    { id: 'maeil-ramen', name: '매일라면', character: 'defensive', price: 412000, note: '국민 라면. 불황에도 팔린다', tags: ['ramen'] },
    { id: 'hankki-food', name: '한끼식품', character: 'defensive', price: 78900, note: '즉석밥·냉동만두', tags: ['food'] },
    { id: 'keun-mart', name: '큰마트', character: 'cyclical', price: 69200, note: '대형마트 체인', tags: ['retail'] },
    { id: 'pyeonuijeom-24', name: '편의점24', character: 'bluechip', price: 98700, note: '편의점 1위', tags: ['retail'] },
    { id: 'basak-chicken', name: '건우치킨', character: 'growth', price: 15860, note: '치킨 프랜차이즈. 해외 진출 중', tags: ['chicken'] },
    { id: 'dalkom-confect', name: '은빈제과', character: 'defensive', price: 124500, note: '과자·아이스크림', tags: ['snack', 'cameo'] },
    { id: 'saebyeok-delivery', name: '새벽배송', character: 'growth', price: 21450, note: '새벽 신선식품 배송', tags: ['retail'] },
    { id: 'mulgwang-cosmetic', name: '물광코스메틱', character: 'theme', price: 38200, note: 'K-뷰티. 수출 뉴스에 출렁', tags: ['cosmetic'] },
    { id: 'makgeolli-myeongga', name: '막걸리명가', character: 'theme', price: 7640, note: '막걸리. 유행 타면 품절 대란', tags: ['liquor'] },
    { id: 'geongangjeup-nara', name: '건강즙나라', character: 'penny', price: 1153, note: '건강즙 홈쇼핑', tags: ['health-food'] },
  ]),
];
