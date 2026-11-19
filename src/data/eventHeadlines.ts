// 속보 창의 한 줄 제목. 여러 벌의 글은 원본의 기본·변형 순서를 따른다.
type StageHeadline = string | readonly string[];

export const EVENT_HEADLINES: Readonly<Record<string, Readonly<Record<string, StageHeadline | undefined>> | undefined>> = {
  'strait-tension': {
    rumor: '먼바다 해협 군함 집결설',
    clash: '해협 무력 충돌 발생',
    calm: '각국 정부 “훈련일 뿐”',
    worse: '충돌 장기화, 유조선 중단',
    truce: '해협 휴전 합의',
    end: '해협 뱃길 다시 열려',
  },
  'rate-cut': {
    rumor: '다음 달 금리 인하 관측',
    cut: '기준금리 0.25%p 인하',
    hold: '기준금리 동결',
  },
  'new-flu': {
    sign: '해외 원인 불명 폐렴 확산',
    arrive: '국내 첫 확진자 발생',
    fizzle: '당국 “계절 독감 수준”',
    spread: '확진자 급증, 모임 자제',
    contain: '확산세 꺾여',
    end: '거리 두기 해제',
  },
  tariff: {
    announce: '큰나라, 관세 25% 예고',
    deal: '관세 협상 타결',
    escalate: '관세 전쟁 확전',
  },
  'fx-surge': {
    announce: '환율 1,500원 돌파',
    calm: '외환 당국 개입, 환율 진정',
    worse: '환율 1,600원 돌파',
  },
  'value-up': {
    rumor: '정부 증시 부양책 준비설',
    announce: '배당 세금 감면책 발표',
    empty: '증시 부양책 “알맹이 없다”',
  },
  'global-crash': {
    crash: '큰나라 증시 7% 폭락',
    panic: '공포 확산, 이틀째 급락',
    rebound: '저가 매수세에 증시 반등',
  },
  'ai-model': {
    launch: '새 AI 공개, 칩 수요 전망',
    bubble: '“AI 거품” 경고 보고서',
  },
  'ott-hit': {
    hit: '국산 드라마 세계 1위',
  },
  'drug-fasttrack': {
    rumor: '신약 허가 기간 단축설',
    pass: '신약 빠른 허가 제도 확정',
    drop: '정부 “단축 검토 안 해”',
  },
  'opec-cut': {
    announce: '산유국 감산 합의',
  },
  'ev-subsidy': {
    rumor: '전기차 보조금 개편설',
    up: '전기차 보조금 확대',
    down: '전기차 보조금 축소',
  },
  'tourist-boom': {
    announce: '외국인 관광객 역대 최다',
  },
  'chip-glut': {
    report: '반도체 재고 과잉 보고서',
    confirm: '반도체 가격 석 달째 하락',
    deny: '업계 “재고 걱정 과장”',
  },
  'game-regulation': {
    announce: '확률형 아이템 규제 예고',
    soften: '게임 규제안 완화',
  },
  'air-incident': {
    announce: '공항 관제 마비, 대거 결항',
  },
  'windfall-tax': {
    rumor: '은행·정유 횡재세 검토설',
    pass: '횡재세 법안 통과',
    drop: '횡재세 논의 철회',
  },
  'cost-spike': {
    announce: '밀가루·설탕값 급등',
  },
  'rate-hike': {
    rumor: '금리 인상 필요 발언',
    hike: '기준금리 0.25%p 인상',
    hold: '기준금리 동결',
  },
  'defense-export': {
    rumor: '먼나라 전차 수백 대 검토',
    signed: '최대 방산 수출 계약',
    lost: '방산 수출 경쟁국에 밀려',
  },
  'kfood-boom': {
    announce: '해외서 라면·김밥 품절',
  },
  'trading-frenzy': {
    announce: '하루 거래 대금 역대 최고',
    overheat: '종목 추천 열풍, 과열 경고',
  },
  'lithium-crash': {
    announce: '리튬값 1년 새 반 토막',
    bottom: '리튬값 바닥 관측',
  },
  earnings: {
    rumor: [
      '실적 호조 소문',
      '주말 공장 주차장 만차',
      '직원들 성과급 기대',
      '실적 앞두고 목표가 상향',
      '대리점 재고 소진설',
    ],
    beat: [
      '영업이익 예상보다 30%↑',
      '분기 최대 실적',
      '영업이익 두 배',
      '시장 예상 웃돈 실적',
      '흑자 폭 확대',
    ],
    miss: [
      '실적 기대 밑돌아',
      '깜짝 실적 없었다',
      '영업이익 예상의 절반',
      '실적 후 목표가 줄하향',
      '매출 늘고 이익 줄어',
    ],
  },
  'earnings-shock': {
    announce: [
      '영업이익 반 토막',
      '분기 적자 전환',
      '영업이익 80% 감소',
      '재고 쌓여 이익 급감',
      '실적 충격에 개장 직후 급락',
    ],
  },
  embezzle: {
    announce: [
      '경영진 횡령 혐의',
      '재무 임원 회삿돈 들고 잠적',
      '회장 일가 회삿돈 유용 혐의',
    ],
    more: [
      '추가 횡령 정황',
      '사라진 돈 다시 세니 두 배',
      '별장 이어 차도 나왔다',
    ],
    clear: [
      '“일부 오해” 해명',
      '“돈은 해외 계좌에 있다”',
      '“별장은 직원 연수원”',
    ],
  },
  buyback: {
    announce: [
      '자사주 3천억 매입·소각',
      '사들인 자사주 소각',
      '첫 주주 환원 발표',
      '남는 현금으로 자사주 매입',
    ],
  },
  'rights-offering': {
    announce: [
      '주식 30% 유상증자',
      '유상증자로 2천억 마련',
      '주가 오르자 유상증자',
      '주주에 새 주식 청약 요청',
    ],
    cancel: '유상증자 철회',
  },
  'dividend-up': {
    announce: [
      '배당 두 배',
      '배당금 역대 최대',
      '“번 돈 절반은 주주에게”',
    ],
  },
  'stock-split': {
    announce: [
      '주식 10분의 1로 분할',
      '1주를 5주로 분할',
      '액면 분할 결정',
    ],
  },
  'block-sale': {
    announce: [
      '대주주 장 마감 후 대량 매각',
      '대표 가족 밤사이 대량 매도',
      '2대 주주 지분 할인 매각',
      '회장 “세금 내려고 매도”',
    ],
  },
  delisting: {
    late: [
      '감사 보고서 제출 지연',
      '감사인 “자료 못 받았다”',
      '감사 보고서 마감 연장 신청',
    ],
    reject: [
      '감사의견 거절, 상폐 위기',
      '감사 판단 불가, 거래 정지',
      '감사의견 거절, 관리 종목',
    ],
    revive: [
      '이의 신청 수용, 기사회생',
      '개선 기간 1년 확보',
    ],
    fine: [
      '지연 끝 감사 보고서 제출',
      '밀린 서류 제출, 적정 의견',
      '늦은 감사 보고서 “적정”',
    ],
  },
  'celeb-buy': {
    rumor: [
      '유명 큰손 매수설',
      '큰손 계좌에 찍혔다는 말',
      '슈퍼개미 매수설에 거래 급증',
      '유명 투자자 강연에 로고?',
    ],
    filed: [
      '큰손 지분 5% 공시',
      '슈퍼개미 지분 공시',
      '유명 큰손 정체 공개',
      '큰손 5% 보유 공시',
    ],
    nope: [
      '“그런 투자자 모른다”',
      '큰손 매수설 사실무근',
      '큰손 “처음 듣는 종목”',
      '“로고는 다른 회사 것”',
    ],
  },
  'ma-target': {
    rumor: [
      '대기업 인수설',
      '사옥 카페에 대기업 전략실',
      '외국계 펀드 인수 관심설',
    ],
    deal: [
      '대기업 인수, 웃돈 40%',
      '경쟁사 인수, 웃돈 35%',
      '외국계 펀드에 매각',
    ],
    deny: [
      '“매각 검토한 적 없다”',
      '인수설 사실무근',
      '매각 협상 결렬',
    ],
  },
  'political-theme': {
    rumor: [
      '대표·대선 후보 동창설',
      '회장·대선 후보 동향설',
      '대선 후보 공약 수혜설',
      '사외이사 후보 캠프 출신설',
    ],
    deny: [
      '“대표와 후보 일면식 없다”',
      '“회장님은 옆 마을 출신”',
      '후보 측 “업종 지원 안 해”',
      '“사외이사 캠프와 무관”',
    ],
    real: [
      '대표·후보 동창 사실로',
      '회장·후보 한동네 사실로',
      '후보 유세에 업종 언급',
      '사외이사 캠프 자문 합류',
    ],
    elected: [
      '테마 후보 당선 후 하한가',
      '후보 당선에도 주가 하락',
    ],
    dropout: [
      '테마 후보 경선 탈락',
      '테마 후보 지지율 3위',
    ],
  },
  'youtuber-pick': {
    rumor: [
      '주식 유튜버 “무조건 간다”',
      '유튜버 “안 사면 평생 후회”',
      '유튜버 썸네일 “10배 간다”',
      '유튜버 “전 재산 걸었다”',
    ],
    dump: [
      '추천한 유튜버 미리 팔았다',
      '유튜버 라이브 뒤 전량 매도',
      '추천 유튜버 영상 삭제',
      '“전 재산” 걸고 이튿날 매도',
    ],
    real: [
      '유튜버 추천 뒤 큰 계약',
      '대형 공급 계약, 유튜버 성지',
    ],
  },
  'factory-fire': {
    announce: [
      '공장 화재로 생산 중단',
      '물류 창고 불, 출하 중단',
      '보일러실 화재로 라인 정지',
    ],
    resume: [
      '공장 일주일 만에 재가동',
      '임시 창고에서 출하 재개',
      '보일러 교체, 라인 재가동',
    ],
  },
  'ceo-gaffe': {
    announce: [
      '회장 새벽 SNS 폭탄 발언',
      '회장 “주주는 손님일 뿐”',
      '회장 SNS로 경쟁사 저격',
    ],
    sorry: [
      '회장 “새벽 감성” 사과',
      '회장 “주주님 사랑합니다”',
      '회장 “계정 해킹당했다”',
    ],
  },
  'patent-suit': {
    sued: [
      '해외 경쟁사에 특허 피소',
      '먼나라 회사에 특허 피소',
      '특허 괴물에 소송당해',
    ],
    win: '특허 소송 승소',
    lose: [
      '특허 패소, 배상 4천억',
      '특허 패소, 제품 판매 금지',
      '특허 패소, 사용료 수천억',
    ],
  },
  'force-pump': {
    pump: [
      '이유 없는 주가 상승',
      '회사도 모르는 상승 이유',
      '소식 없이 거래량 30배',
      '갑자기 오른 주가',
    ],
    against: [
      '나쁜 소식에도 주가 상승',
      '악재에도 주가 급등',
      '악재에도 거꾸로 간 주가',
    ],
    dump: [
      '오른 만큼 내린 주가',
      '세력 이탈설에 급락',
      '사흘 천하 끝난 주가',
      '아침부터 매도 폭탄',
    ],
  },
  'saga-cure': {
    clue: [
      '학회 초록에 “완치” 한 단어',
      '연구소 사흘째 밤샘',
      '큰나라 제약사 방문설',
    ],
    partial: [
      '중간 결과 10명 중 3명 호전',
      '동물 실험 학술지 표지에',
      '대표 “결과는 숫자로”',
    ],
    frenzy: [
      '한 달 새 주가 5배',
      '주주 카페 회원 10만 돌파',
      '시총 대형 제약사 넘었다',
    ],
    boom: [
      '큰나라 제약사에 5조 수출',
      '임상 성공, 치료법 바뀌나',
    ],
    half: '“일부 환자에게만 효과”',
    bust: [
      '임상 결과 가짜 약과 비슷',
      '중간 결과 집계 오류',
    ],
  },
  'saga-stone': {
    clue: [
      '연구소 “공중에 뜬 돌” 영상',
      '연구소 “상온 전기 저항 0”',
    ],
    partial: [
      '먼나라 대학 “일부 재현”',
      '연구팀 “비슷한 현상 봤다”',
    ],
    frenzy: [
      '3주 만에 주가 5배',
      '투자 경고에도 또 상한가',
      '자석 품절, 주주들 실험',
    ],
    boom: [
      '“공중에 뜬 돌” 검증 통과',
      '신소재 양산 공장 건설',
    ],
    half: '신소재 영하 200도서만',
    bust: [
      '검증위 “그냥 자석이었다”',
      '“공중에 뜬 돌” 재현 실패',
    ],
  },
  'memory-supply': {
    rumor: 'AI 회사 메모리 공급 협상설',
    signed: 'AI 회사에 메모리 5년 독점',
    lost: '차세대 메모리 품질 탈락',
  },
  'ai-chip-launch': {
    leak: 'AI 칩 “전력 반 속도 2배”',
    hit: 'AI 칩 공개, 빅테크 줄 서',
    meh: 'AI 칩 성능 광고의 절반',
  },
  'chip-localize': {
    rumor: '수출 규제설, 국산화 기대',
    ban: '규제에 반도체 납품 두 배',
    nothing: '“수출 규제 없다” 기대 꺾여',
  },
  'ai-assistant': {
    announce: 'AI 비서, 대학 수학 만점',
    cheat: 'AI 시험 문제 미리 외웠다',
  },
  'robot-order': {
    rumor: '대형 물류센터 로봇 수주설',
    signed: '새벽배송 로봇 500대 공급',
    test: '“시범 운행, 계약은 아직”',
  },
  'quantum-demo': {
    teaser: '“상온 양자 칩” 시연 예고',
    success: '상온 양자 칩 시연 성공',
    fail: '양자 칩 시연회 30분 로딩',
  },
  'tank-export': {
    rumor: '먼나라 전차 400대 검토',
    signed: '전차 400대 9조 원 수출',
    lost: '전차 수출 경쟁국에 밀려',
  },
  'missile-test': {
    set: '요격 미사일 시험 발사 예고',
    hit: '요격 미사일 표적 명중',
    miss: '요격 미사일 표적 빗나가',
  },
  'warship-order': {
    rumor: '먼나라 잠수함 3척 최종 후보',
    signed: '잠수함 3척 4조 원 수주',
    lost: '잠수함 수주 불발',
  },
  'ammo-order': {
    announce: '유럽 군대에 1조 원 납품',
  },
  'drone-deploy': {
    clip: '국경 영상에 자사 드론?',
    confirm: '정찰 드론 2천 대 추가 주문',
    other: '“영상 드론은 우리 것 아냐”',
  },
  'space-launch': {
    countdown: '위성 내일 새벽 발사',
    orbit: '초소형 위성 궤도 진입',
    lost: '위성 발사 73초 만에 두절',
  },
  'peace-hotline': {
    rumor: '남북 핫라인 복원설',
    yes: '남북 통신선 복원, 장비 납품',
    no: '북쪽 응답 없어 기대 무산',
  },
  'crude-deal': {
    announce: '원유 10년 할인 계약',
  },
  'oil-discovery': {
    rumor: '동해 가스전 발표 임박',
    found: '동해서 30년 치 가스 발견',
    dry: '가스전 시추서 물만 나와',
  },
  'solar-record': {
    announce: '태양전지 효율 세계 최고',
    order: '사막 태양광 단지 수주',
  },
  'hydrogen-plan': {
    rumor: '수소 충전소 천 곳 계획',
    yes: '수소 충전소 300곳 수주',
    cut: '수소 예산 반 토막',
  },
  'gas-price-up': {
    announce: '도시가스 요금 15% 인상',
  },
  'plastic-recycle': {
    announce: '폐페트병 재활용 공장 착공',
  },
  clinical: {
    leak: '췌장암약 초록 유출',
    success: '췌장암약 임상 3상 성공',
    fail: '항암제 임상 목표 미달',
    delay: '항암제 임상 발표 연기',
  },
  'drug-approval': {
    rumor: '비만약 임상 후기 화제',
    ok: '먹는 비만약 판매 허가',
    no: '비만약 부작용에 허가 보류',
  },
  'hairloss-trial': {
    rumor: '탈모약 쓴 상무 모자 벗어',
    success: '탈모약 임상 3상 성공',
    fail: '탈모약보다 가짜 약 효과',
  },
  'stemcell-approval': {
    rumor: '무릎 연골 재생 소문',
    ok: '무릎 줄기세포 치료제 허가',
    probe: '임상 자료 조작 의혹 조사',
  },
  'gene-export': {
    rumor: '유전자 편집 기술 수출 협상',
    deal: '유전자 편집 기술 3조 수출',
    off: '기술 수출 협상 결렬',
  },
  'epidemic-order': {
    announce: '신종 독감 긴급 공급 계약',
    shrink: '독감 납품 물량 절반으로',
  },
  'cdmo-order': {
    announce: '비만약 위탁 생산 2조 수주',
  },
  'generic-first': {
    announce: '혈압약 복제약 1호 출시',
  },
  'game-launch': {
    preorder: '용사왕국 2 사전 예약 500만',
    hit: '용사왕국 2 첫날 매출 1위',
    flop: '신작 게임 혹평, 평점 1.2',
  },
  'ott-original': {
    release: '주식왕 첫 화 반응 폭발',
    hit: '주식왕 190개국 시청 1위',
    drop: '주식왕 시청자 반 토막',
  },
  'sns-challenge': {
    announce: '물렸다 챌린지 하루 천만',
    fade: '물렸다 챌린지 열풍 시들',
  },
  outage: {
    announce: '데이터센터 화재로 먹통',
    compensate: '먹통 보상은 커피 쿠폰',
  },
  'fee-hike': {
    announce: '수수료 인상에 탈퇴 운동',
    back: '수수료 인상 일주일 만에 철회',
  },
  'cloud-deal': {
    announce: '정부 전산망 클라우드 수주',
  },
  'virtual-concert': {
    teaser: '가상 아이돌 첫 공연 예고',
    hit: '가상 공연 동시 접속 100만',
    flop: '가상 공연 동시 접속 37명',
  },
  'crypto-rally': {
    announce: '비트코인 1억 5천만 돌파',
    crash: '비트코인 하루 새 20% 급락',
  },
  'crypto-hack': {
    announce: '코인 지갑 해킹, 300억 증발',
  },
  'idol-debut': {
    rumor: '신인 연습 영상 천만 뷰',
    hit: '신인 첫 주 50만 장 판매',
    flop: '신인 데뷔 성적 부진',
  },
  comeback: {
    preorder: '컴백 선주문 300만 장',
    hit: '간판 그룹 큰나라 차트 1위',
    lip: '컴백 무대 립싱크 논란',
  },
  'idol-dating': {
    rumor: '간판 그룹 멤버 열애설',
    admit: '열애설에 “좋은 감정”',
    deny: '열애설에 “친한 동료”',
  },
  'contract-renewal': {
    rumor: '간판 그룹 재계약 불투명',
    renew: '간판 그룹 전원 재계약',
    leave: '간판 그룹 소속사 떠나',
  },
  'world-tour': {
    announce: '월드투어 40회 전석 매진',
  },
  'movie-hit': {
    open: '물린 자들 시사회 호평',
    hit: '물린 자들 관객 천만 돌파',
    flop: '여름 대작 손익분기점 미달',
  },
  'webtoon-drama': {
    announce: '인기 웹툰 드라마화',
  },
  'audition-rigging': {
    rumor: '오디션 문자 투표 조작 의혹',
    rigged: '오디션 PD 투표 조작 시인',
    cleared: '투표 조작 의혹 무혐의',
  },
  'ad-award': {
    announce: '라면 광고 세계 광고제 대상',
  },
  'new-route': {
    announce: '몰디브 직항 노선 확보',
  },
  'airline-merger': {
    rumor: '경쟁 항공사와 합병설',
    ok: '합병 승인, 국내 최대 항공사',
    block: '공정위 항공사 합병 불허',
  },
  'group-tour': {
    rumor: '먼나라 단체 관광 재개설',
    yes: '먼나라 단체 관광 재개',
    no: '먼나라 관광 재개 부인',
  },
  'air-taxi-flight': {
    set: '하늘 택시 첫 유인 비행 예고',
    ok: '하늘 택시 첫 유인 비행 성공',
    bad: '하늘 택시 3분 만에 불시착',
  },
  'cruise-reopen': {
    announce: '부산~먼나라 크루즈 재개',
  },
  'ev-preorder': {
    reveal: '전기차 번개 사전 사진 유출',
    hit: '전기차 번개 하루 4만 대',
    pricey: '전기차 번개 가격 공개',
  },
  'battery-supply': {
    rumor: '완성차 배터리 공급 협상',
    signed: '완성차 배터리 30조 공급',
    lost: '배터리 공급 경쟁사에 밀려',
  },
  'battery-fire': {
    announce: '전기차 지하 주차장 화재',
    recall: '전기차 10만 대 리콜 비용',
    cleared: '전기차 화재 원인은 충전기',
  },
  'solid-state-demo': {
    rumor: '전고체 배터리 시제품 완성설',
    ok: '10분 충전 800km 시연',
    smoke: '전고체 배터리 시연 중 연기',
  },
  robotaxi: {
    permit: '도심 무인 택시 시범 운행',
    crash: '무인 택시 화단 돌진',
  },
  'lithium-stake': {
    rumor: '남미 리튬 광산 인수설',
    deal: '남미 리튬 광산 20% 확보',
    trip: '리튬 광산설은 단체 여행',
  },
  'charger-mandate': {
    rumor: '아파트 충전기 의무화 검토',
    yes: '아파트 충전기 의무화 확정',
    later: '충전기 의무화 3년 연기',
  },
  'mis-selling': {
    announce: '원금 보장 상품 1조 손실',
    pay: '상품 손실 절반 배상 명령',
  },
  'netbank-users': {
    announce: '은행 가입자 2천만 돌파',
  },
  'data-leak': {
    announce: '고객 정보 1,200만 건 유출',
    fine: '개인정보 과징금 1,500억',
  },
  'vc-ipo': {
    rumor: '투자한 AI 회사 상장 추진',
    ipo: '투자사 상장 첫날 두 배',
    delay: '투자사 상장 무기한 연기',
  },
  'ramen-viral': {
    announce: '불지옥면 해외 먹방에 품절',
    factory: '불지옥면 해외 공장 건설',
  },
  'chicken-overseas': {
    open: '큰나라 치킨점 8시간 줄',
    more: '큰나라 치킨점 100곳 추가',
  },
  'snack-craze': {
    announce: '과자 구름바 품절 대란',
    fade: '구름바 열풍 한 달 만에 식어',
  },
  'makgeolli-boom': {
    announce: '큰나라에 막걸리 열풍',
  },
  'kbeauty-star': {
    spotted: '팝스타 화장대에 쿠션 포착',
    yes: '쿠션 큰나라 온라인몰 1위',
    no: '팝스타 쿠션은 다른 회사 것',
  },
  contamination: {
    announce: '냉동만두에서 이물질 발견',
    clear: '만두 이물질 제조 과정 무관',
  },
  'retail-hit': {
    announce: '반값 도시락 한 달 500만 개',
  },
  'health-food-fine': {
    announce: '키 크는 음료 과장 광고 제재',
  },
};

/** 변형 여러 벌은 뉴스 본문을 고른 순서대로 읽는다. */
export function eventHeadline(template: string, stage: string, variant: number): string | undefined {
  const value = EVENT_HEADLINES[template]?.[stage];
  return typeof value === 'string' ? value : value?.[variant];
}
