type ArticleRevision = {
  originalTitle?: string;
  title?: string;
  body?: string;
};

// 표시 문구는 저장된 시장 규격이 사용하는 원문과 별도로 읽는다.
export const MARKET_ARTICLE_COPY: Readonly<Record<string, ArticleRevision>> = {
  'ev-subsidy:rumor': {
    body: '예산안 초안이 나왔다. 전기차 보조금이 늘었다는 말도, 줄었다는 말도 돈다.',
  },
  'saga-stone:clue': {
    originalTitle: '{stock} 투자한 연구소, "공중에 뜨는 돌" 영상',
    title: '{stock}{이/가} 투자한 연구소, "공중에 뜨는 돌" 영상',
  },
  'vc-ipo:rumor': {
    title: '{stock}{이/가} 투자한 AI 회사, 큰나라 증시 상장 추진',
  },
  'vc-ipo:ipo': {
    title: '{stock}{이/가} 투자한 AI 회사, 큰나라 상장 첫날 두 배',
  },
  'vc-ipo:delay': {
    title: '{stock}{이/가} 투자한 AI 회사, 상장 무기한 연기',
  },
  'travel-reopening:easing': {
    body: '이동 제한이 일부 풀리면서 여행·공연 업체들이 영업 재개를 준비하고 있다. 예약이 얼마나 늘지는 아직 알 수 없다.',
  },
  'emergency-market-reopen:reopen': {
    body: '거래소가 설비 점검을 마치고 오늘 장을 다시 연다. 투자자들은 여행·유통업체와 복구 관련 업체가 각각 어떤 영향을 받을지 살피고 있다.',
  },
};
