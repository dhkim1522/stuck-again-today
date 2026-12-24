// life-v3 시장에서만 쓰는 기사 글. 글만 바꾸면 시세와 기사 순서는 그대로다(시장 버전은 글을 뺀 구조로 정한다).
// 칸 채우는 법
// - 열쇠는 '사건 이름표:단계'. 사건과 상관없이 쓰는 글은 '*:단계'.
//   같은 열쇠에 글을 더하면 그 단계의 다른 글이 된다. 첫 글이 기본 글이다.
// - v3-cut·v3-snap·v3-late·v3-big에 사건 전용 글이 없으면 그 사건의 기존 해명·발표 글을 함께 쓴다.
// - 나이별 글은 LIFE_V3_ERAS에 { age, versions }로 더한다. 그 나이의 장부터 이 글만 쓴다.
// - 단서 글은 LIFE_V3_CLUES에. 소문 본문 대신 나오며, 실제 결말 쪽 글이 나올 확률은 rules.ts의 clueRate다.
// 무엇을 어떤 말투로 쓸지는 CONTENT_RULES.md를 따른다.

export interface StageCopy { title: string; body: string }

export const LIFE_V3_COPY: Record<string, StageCopy[]> = {
  // 바로 들통나는 헛소문. 소문이 돈 그날(밤 11시 넘은 소문은 다음 날) 회사가 직접 아니라고 한다.
  '*:v3-cut': [
    { title: '{stock}, 소문 돌자마자 "사실무근"', body: '소문 듣고 산 사람이 먼저 판다. 회사 답변은 두 줄이었다.' },
    { title: '{stock}, 회사 "검토한 적도 없다"', body: '해명은 짧았다. 오른 만큼 그대로 내려간다.' },
    { title: '{stock}, 소문 낸 계정 사라져', body: '회사는 "처음 듣는 이야기"라고 했다. 글쓴이는 탈퇴했다.' },
  ],
  // 바로 공시로 확인되는 소문. 시각은 그날 또는 다음 날이라 '장중', '오후' 같은 말은 쓰지 않는다.
  '*:v3-snap': [
    { title: '{stock}, 소문 돌자마자 공시로 확인', body: '회사가 바로 공시를 냈다. 기다린 사람보다 먼저 산 사람이 웃는다.' },
  ],
  // 바로 나오는 의심. 회사는 아니라고 하지 않는다.
  '*:v3-doubt': [
    { title: '{stock}에 거래소 조회공시 요구', body: '회사는 "확정된 바 없다"고만 답했다. 산 사람들 손이 떨린다.' },
    { title: '{stock}, 증권가 "소문 근거 약하다"', body: '보고서 한 줄에 오른 만큼 반납한다. 회사는 아무 말이 없다.' },
  ],
  // 며칠 뒤의 반전.
  '*:v3-late': [
    { title: '{stock}, 소문이 결국 공시로', body: '며칠 전 판 사람은 오늘 차트를 보지 않기로 했다.' },
    { title: '{stock}, 잠잠하던 소문이 사실로', body: '다들 잊을 때쯤 공시가 떴다. 출근길 지하철은 어제와 같다.' },
  ],
  // 소문보다 큰 발표. 며칠 이어 오른다.
  '*:v3-big': [
    { title: '{stock}, 소문보다 큰 규모로 공시', body: '소문의 두 배짜리 발표다. 이미 오른 주가가 한 번 더 뛴다.' },
    { title: '{stock}, "시장 예상 넘었다"', body: '증권사 전화기가 아침부터 울린다. 다들 같은 걸 묻는다.' },
  ],
  '*:v3-run': [
    { title: '{stock}, 목표주가 줄줄이 상향', body: '보고서 다섯 개가 같은 날 나왔다. 어제 판 사람은 다섯 개를 다 읽었다.' },
    { title: '{stock}, 사흘째 외국인 순매수', body: '점심시간 식당에서 들리는 종목 이름이 하나로 모인다.' },
  ],
  '*:v3-run2': [
    { title: '{stock}, 신고가 행진', body: '더 간다는 사람과 이제 끝이라는 사람이 같은 단톡방에 있다.' },
    { title: '{stock}, "아직 안 늦었다"는 방송', body: '썸네일에 빨간 화살표가 세 개 달렸다.' },
  ],
  '*:v3-top': [
    { title: '{stock}, 차익 실현 매물 쏟아져', body: '오른 이유는 그대로인데 산 사람들 마음이 바뀌었다.' },
    { title: '{stock}, 급등 뒤 숨 고르기', body: '어제 산 사람만 오늘 주가가 낯설다.' },
  ],

  // 악재 소문 세 가지. 소문, 그날 해명, 며칠 뒤 해명, 사실 확인 순서다.
  'recall-rumor:rumor': [
    { title: '{stock}, 대규모 리콜 들어간다는 소문', body: '서비스센터 앞 긴 줄 사진이 돈다. 왜 섰는지는 아무도 모른다.' },
    { title: '{stock}, "부품 결함 숨겼다"는 글', body: '협력사 직원이라는 사람의 글이다. 회사 이름은 초성으로만 적혔다.' },
  ],
  'recall-rumor:v3-bad-cut': [
    { title: '{stock}, "리콜 아니라 사은 행사"', body: '긴 줄의 정체는 커피 쿠폰이었다. 오전에 판 사람만 억울하다.' },
  ],
  'recall-rumor:v3-bad-clear': [
    { title: '{stock}, 리콜설에 "검토한 적 없다"', body: '하루 늦은 해명에 주가가 제자리를 찾는다. 그새 판 사람은 못 돌아온다.' },
  ],
  'recall-rumor:v3-bad-true': [
    { title: '{stock}, 30만 대 자발적 리콜 발표', body: '소문이 맞았다. 부품값보다 믿음값이 더 든다.' },
  ],
  'loan-call-rumor:rumor': [
    { title: '{stock}, 은행이 대출 회수한다는 소문', body: '"부도 난다더라"는 글이 종목 게시판 맨 위에 걸렸다.' },
    { title: '{stock}, 월급 밀렸다는 직원 글', body: '익명 앱에 올라온 한 줄이 캡처로 돈다. 댓글이 더 무섭다.' },
  ],
  'loan-call-rumor:v3-bad-cut': [
    { title: '{stock}, "대출 만기 연장 끝났다"', body: '회사가 은행 확인서를 공개했다. 게시판 글은 지워졌다.' },
  ],
  'loan-call-rumor:v3-bad-clear': [
    { title: '{stock}, 자금난설 "사실무근"', body: '회사가 현금 잔고를 공시했다. 생각보다 두둑하다.' },
  ],
  'loan-call-rumor:v3-bad-true': [
    { title: '{stock}, 운영자금 마련하려 사옥 매각', body: '부도는 아니었다. 다만 사옥이 없어졌다.' },
  ],
  'ceo-exit-rumor:rumor': [
    { title: '{stock}, 대표가 물러난다는 소문', body: '대표 집무실 짐이 빠졌다는 목격담. 상자는 다섯 개였단다.' },
    { title: '{stock}, 대표 "마지막 회식" 사진?', body: '꽃다발을 든 사진이 돈다. 누구 생일인지는 안 적혀 있다.' },
  ],
  'ceo-exit-rumor:v3-bad-cut': [
    { title: '{stock}, "집무실 이사일 뿐"', body: '대표는 한 층 위로 옮겼다. 창밖 전망이 더 좋은 방이다.' },
  ],
  'ceo-exit-rumor:v3-bad-clear': [
    { title: '{stock} 대표 "그만둘 생각 없다"', body: '주주 편지 첫 줄이었다. 둘째 줄은 자사주 매입이다.' },
  ],
  'ceo-exit-rumor:v3-bad-true': [
    { title: '{stock}, 대표 전격 사임', body: '상자 다섯 개가 맞았다. 뒤를 이을 사람은 아직 없다.' },
  ],
  // 임시 글. 정식 글은 designer가 쓴다
  '*:v3-fade': [
    { title: '{stock}, "재료 다 나왔다" 차익 매물', body: '증권사들이 목표주가를 그대로 뒀다. 어제 산 사람들이 먼저 문을 나선다.' },
  ],
  '*:v3-break': [
    { title: '{stock}, 증권가 "과열" 보고서에 꺾여', body: '하루 만에 분위기가 바뀌었다. 어제 산 사람이 마지막 손님이었다.' },
  ],
};

/**
 * 수익 인증방(proofRoom.ts)의 공개 기사. 대본은 docs/game-2.0/revamp/stories/4-proof-room.md.
 * 사기인 판(scam)과 평범한 판(plain)이 따로 쓴다. 글만 바꾸면 시세와 기사 시각은 그대로다.
 * 05-19 08:10 방장 공지 전에는 종목 이름이 나오는 기사가 없다.
 */
export const PROOF_ROOM_COPY: Record<string, StageCopy> = {
  'scam:volume': { title: '{stock}, 아침부터 거래량이 열 배', body: '공시도 기사도 없다. 토론방은 누가 사는지 서로 묻는다.' },
  'scam:inquiry': { title: '{stock}, 급등 사유 묻자 “없음”', body: '거래소가 묻자 회사가 답했다. 알릴 만한 일이 없다고 한다.' },
  'scam:dump': { title: '{stock}, 장중 급락… 이유 모를 매물', body: '아침에 8% 오르다 꺾였다. 회사는 아는 바가 없다고 했다.' },
  'scam:vanish': { title: '{stock} 찍은 인증방, 운영자 잠적', body: '회원 천여 명의 방에서 방장이 사라졌다. 신고가 이어진다.' },
  'scam:arrest': { title: '{stock} 띄운 인증방 일당 검거', body: '방은 아홉 개였다. 회원이 살 때 자기들은 팔았다고 한다.' },
  'plain:rumor': { title: '{stock}, 납품 계약설에 오름세', body: '큰 계약이 곧 나온다는 말이 돈다. 회사는 답하지 않았다.' },
  'plain:wait': { title: '{stock}, 연휴 앞두고 나흘 만에 내려', body: '계약 공시는 아직 없다. 사흘 쉬는 동안 못 판다는 말이 돈다.' },
  'plain:contract': { title: '{stock}, 납품 계약 공시', body: '{납품처}에 물건을 대기로 했다. 작년 매출의 삼분의 일이다.' },
};

/** 인증방 종목별 납품처. 평범한 판의 납품 계약 공시에 들어간다 */
export const PROOF_ROOM_SUPPLIER: Record<string, string> = {
  'gabot-ind': '군',
  'gabang-nara': '면세점',
  'geongangjeup-nara': '편의점',
  'battery-recycle': '배터리 공장',
};

/** 소문 본문 대신 나오는 단서 글. to는 이 글이 가리키는 결말 쪽 */
export const LIFE_V3_CLUES: Record<'good' | 'cut' | 'doubt' | 'badCut' | 'badTrue', string[]> = {
  good: [
    'IR 담당자는 "곧 말씀드릴 게 있다"고만 했다.',
    '협력사 직원들 단톡방이 오늘따라 조용하다.',
    '회사 주차장에 낯선 정장 차림이 늘었다는 목격담이다.',
  ],
  cut: [
    '출처는 익명 게시판 글 하나다. 글쓴이는 어제 가입했다.',
    '캡처마다 날짜가 다르다. 같은 말이 사흘째 돈다.',
    '회사 대표번호는 오전 내내 통화 중이다.',
  ],
  doubt: [
    '거래소가 이 종목 거래를 지켜본다는 말이 함께 돈다.',
    '증권사 보고서는 아직 한 장도 없다. 말만 앞서 간다.',
  ],
  badCut: [
    '사진 속 간판이 흐리다. 같은 동네 다른 가게일 수도 있다.',
    '처음 쓴 글이 지워졌다. 캡처만 남아 돈다.',
  ],
  badTrue: [
    '회사 홍보팀이 점심시간에도 자리를 비우지 않았다.',
    '오늘 잡힌 회사 설명회가 갑자기 미뤄졌다.',
  ],
};

/** 나이별로 다시 쓴 글. 그 나이의 장에 나오는 기사부터 이 글만 쓴다. 열쇠는 LIFE_V3_COPY와 같다. */
export const LIFE_V3_ERAS: Record<string, { age: 35 | 45 | 55 | 67; versions: StageCopy[] }[]> = {};
