// 종목 목록. 여기에 한 줄 더하면 종목이 늘어난다.
// 지금은 임시 종목 5개. 가상 회사 이름과 설정은 나중에 사용자와 정한다.
//
// 칸 설명
// - price: 게임 첫날 아침 가격(원)
// - size: 회사 크기. large(대형주, 덜 흔들림) / mid / small(소형주, 크게 흔들리고 세력이 붙을 수 있음)
// - marketBeta: 시장 전체 분위기를 얼마나 따라가나 (1 = 보통)
// - sectorBeta: 업종 분위기를 얼마나 따라가나 (1 = 보통)
// - volatility: 크기별 기본 흔들림에 곱하는 값 (1 = 보통, 1.5 = 1.5배)
// - growth: 1년 동안 회사 가치가 평균적으로 커지는 정도 (0.08 = 8%)
// - pumpable: 세력이 붙을 수 있는 종목인가
import type { SectorId } from './sectors.ts';

export type StockSize = 'large' | 'mid' | 'small';

export interface StockDef {
  id: string;
  name: string;
  sector: SectorId;
  price: number;
  size: StockSize;
  marketBeta: number;
  sectorBeta: number;
  volatility: number;
  growth: number;
  pumpable: boolean;
}

export const STOCKS: StockDef[] = [
  {
    id: 'hanbit-semi',
    name: '한빛반도체',
    sector: 'semi',
    price: 72000,
    size: 'large',
    marketBeta: 1.15,
    sectorBeta: 1.0,
    volatility: 1.0,
    growth: 0.08,
    pumpable: false,
  },
  {
    id: 'dundeun-bank',
    name: '든든금융',
    sector: 'finance',
    price: 52000,
    size: 'large',
    marketBeta: 0.8,
    sectorBeta: 1.0,
    volatility: 0.7,
    growth: 0.04,
    pumpable: false,
  },
  {
    id: 'blue-sky-air',
    name: '푸른하늘항공',
    sector: 'travel',
    price: 18400,
    size: 'mid',
    marketBeta: 1.0,
    sectorBeta: 1.2,
    volatility: 1.0,
    growth: 0.03,
    pumpable: false,
  },
  {
    id: 'byeolbit-ent',
    name: '별빛엔터',
    sector: 'ent',
    price: 27800,
    size: 'mid',
    marketBeta: 1.1,
    sectorBeta: 1.0,
    volatility: 1.3,
    growth: 0.06,
    pumpable: true,
  },
  {
    id: 'saessak-bio',
    name: '새싹바이오',
    sector: 'bio',
    price: 6820,
    size: 'small',
    marketBeta: 1.3,
    sectorBeta: 1.2,
    volatility: 1.0,
    growth: 0.0,
    pumpable: true,
  },
];
