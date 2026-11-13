// 업종 10개 (기획서 4장). 이름은 화면에 그대로 나온다.
export const SECTORS = [
  { id: 'semi', name: '반도체·AI' },
  { id: 'defense', name: '방산' },
  { id: 'oil', name: '정유' },
  { id: 'bio', name: '제약·바이오' },
  { id: 'platform', name: '플랫폼' },
  { id: 'ent', name: '엔터' },
  { id: 'travel', name: '항공·여행' },
  { id: 'battery', name: '2차전지·자동차' },
  { id: 'finance', name: '금융' },
  { id: 'consumer', name: '식품·유통' },
] as const;

export type SectorId = (typeof SECTORS)[number]['id'];
