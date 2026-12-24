// life-v3 수익 인증방. 29세 장(1장)의 05-18(월)에 동료가 초대하고, 방장이 찍은 종목이 05-19부터 정해 둔 길로 움직인다.
// 대본: docs/game-2.0/revamp/stories/4-proof-room.md(1절 종목, 2절 시세와 공개 기사). 종목 후보와 기사의 날짜·분·단계·꼬리표·방향은 대본의 확정 표 그대로다.
// 시세는 초대를 받든 거절하든 같다. 수치를 바꾸면 v3 시세가 바뀐다(이미 시작한 v3 판이 있으면 새 버전을 만든다).
// 공개 기사 글은 copy.ts의 PROOF_ROOM_COPY에 있다.
import type { StageTag } from '../events.ts';
import { PROOF_ROOM_COPY, PROOF_ROOM_SUPPLIER } from './copy.ts';

export const PROOF_ROOM_ID = 'proof-room';
export type ProofRoomKind = 'scam' | 'plain';

/**
 * 하루의 길. points는 [분, 전날 종가 대비 변화]. 마지막 점(15:29)이 그날 정규장 종가다.
 * 점 사이는 몇 분마다 이어 맞춘다(proofRoomEvents.ts). 첫날은 08:00부터 잡아서 방장 공지(08:10) 전에 움직임이 없다.
 * steady까지의 점에는 판마다의 흔들림을 넣지 않는다. 기사에 적힌 수(예: 「아침에 8% 오르다」)를 지키는 날에 쓴다
 */
export interface ProofRoomDay { date: string; points: readonly (readonly [number, number])[]; steady?: number }

export interface ProofRoomNews { stage: string; date: string; minute: number; tag: StageTag; direction: number }

const at = (h: number, m: number) => h * 60 + m;
const CLOSE = at(15, 29);

export const PROOF_ROOM_RULES = {
  chapter: 1,
  /** 동료가 초대하는 날. 방장 공지는 다음 날 08:10 */
  invite: '2026-05-18',
  notice: { date: '2026-05-19', minute: at(8, 10) },
  /** 이날까지 퇴출·작전주 사건 대상에서 뺀다 */
  through: '2026-06-15',
  /** 이날까지 다른 기업 사건이 이 종목에 붙지 않는다 */
  quietUntil: '2026-05-28',
  /** 초대일 몇 거래일 앞부터 이 종목에 새 기업 사건을 시작하지 않는다. 가장 긴 기업 사건(26거래일)보다 길게 */
  storyLead: 30,
  /** 초대일 몇 거래일 앞부터 새 세력이 붙지 않는다. 세력이 모으고 띄우고 던지는 데 많아야 13거래일 */
  pumpLead: 15,
  /** 사기인 판의 몫. 나머지는 평범한 방 */
  scamShare: 2 / 3,
  /** 판 시드로 하나를 고른다. 넷 다 동전주라 종목만으로 정체가 드러나지 않는다. 납품처는 copy.ts의 PROOF_ROOM_SUPPLIER */
  stocks: ['gabot-ind', 'gabang-nara', 'geongangjeup-nara', 'battery-recycle'],
  /** 하루 종가 목표에 판마다 더하는 흔들림 (±) */
  jitter: 0.01,
  days: {
    // 사기: 나흘 오르고, 05-26 장 초반 +8% 뒤 10:40부터 무너진다. 05-25는 대체공휴일로 쉰다.
    scam: [
      { date: '2026-05-19', points: [[at(8, 0), 0], [at(8, 30), 0.01], [at(9, 0), 0.03], [at(9, 20), 0.07], [at(11, 0), 0.06], [at(13, 30), 0.08], [CLOSE, 0.09]] },
      { date: '2026-05-20', points: [[at(9, 0), 0.04], [at(10, 0), 0.09], [at(13, 0), 0.11], [CLOSE, 0.13]] },
      { date: '2026-05-21', points: [[at(9, 0), 0.05], [at(10, 30), 0.12], [at(14, 0), 0.14], [CLOSE, 0.16]] },
      { date: '2026-05-22', points: [[at(9, 0), 0.06], [at(11, 0), 0.1], [at(14, 0), 0.06], [CLOSE, 0.07]] },
      // 10:50 기사가 「아침에 8% 오르다 꺾였다」고 쓴다. 아침 고점은 흔들지 않는다
      { date: '2026-05-26', steady: at(10, 40), points: [[at(9, 0), 0.04], [at(9, 30), 0.07], [at(10, 0), 0.08], [at(10, 40), 0.08], [at(10, 44), 0.03],
        [at(10, 50), -0.02], [at(11, 0), -0.09], [at(11, 30), -0.16], [at(12, 30), -0.2], [at(13, 30), -0.23], [at(14, 30), -0.25], [CLOSE, -0.27]] },
      { date: '2026-05-27', points: [[at(8, 40), -0.05], [at(9, 0), -0.12], [at(10, 30), -0.16], [CLOSE, -0.18]] },
      { date: '2026-05-28', points: [[at(9, 0), -0.02], [at(11, 0), 0.03], [CLOSE, 0.04]] },
    ],
    // 평범: 조금씩 오르다 쉬고, 05-26 납품 계약 공시(10:30)로 오른다. 05-28은 평소대로.
    plain: [
      { date: '2026-05-19', points: [[at(8, 0), 0], [at(9, 0), 0.02], [at(11, 0), 0.04], [CLOSE, 0.06]] },
      { date: '2026-05-20', points: [[at(9, 0), 0.01], [at(12, 0), 0.03], [CLOSE, 0.05]] },
      { date: '2026-05-21', points: [[at(9, 0), 0.01], [at(13, 0), 0.04], [CLOSE, 0.03]] },
      { date: '2026-05-22', points: [[at(9, 0), 0], [at(12, 0), -0.01], [CLOSE, -0.02]] },
      { date: '2026-05-26', points: [[at(9, 0), 0.01], [at(10, 29), 0.01], [at(10, 30), 0.07], [at(11, 30), 0.1], [at(13, 30), 0.09], [CLOSE, 0.08]] },
      { date: '2026-05-27', points: [[at(9, 0), 0.01], [at(11, 0), -0.02], [CLOSE, -0.03]] },
    ],
  } satisfies Record<ProofRoomKind, ProofRoomDay[]>,
  /** 공개 기사(대본 2절 「공개 기사(확정)」). 폭락 당일은 이유 모를 매물까지만, 운영자 잠적은 다음 날 아침. 첫 기사는 05-19 10:30 */
  news: {
    scam: [
      { stage: 'volume', date: '2026-05-19', minute: at(10, 30), tag: '소문', direction: 1 },
      { stage: 'inquiry', date: '2026-05-21', minute: at(13, 20), tag: '공식 발표', direction: 0 },
      { stage: 'dump', date: '2026-05-26', minute: at(10, 50), tag: '소문', direction: -1 },
      { stage: 'vanish', date: '2026-05-27', minute: at(8, 20), tag: '소문', direction: -1 },
      { stage: 'arrest', date: '2026-06-15', minute: at(8, 10), tag: '공식 발표', direction: 0 },
    ],
    plain: [
      { stage: 'rumor', date: '2026-05-19', minute: at(10, 30), tag: '소문', direction: 1 },
      { stage: 'wait', date: '2026-05-22', minute: at(15, 0), tag: '소문', direction: -1 },
      { stage: 'contract', date: '2026-05-26', minute: at(10, 30), tag: '공식 발표', direction: 1 },
    ],
  } satisfies Record<ProofRoomKind, ProofRoomNews[]>,
} as const;

/** 기사 글. {납품처}는 종목별 값으로 채운다. {stock}은 그대로 두고 기사를 만들 때 채운다. 없는 단계나 종목이면 멈춘다 */
export function proofRoomCopy(kind: ProofRoomKind, stage: string, stock: string) {
  const copy = PROOF_ROOM_COPY[kind + ':' + stage];
  if (!copy) throw new Error('인증방 글이 없다: ' + kind + ':' + stage);
  const supplier = PROOF_ROOM_SUPPLIER[stock];
  if (!supplier) throw new Error('인증방 납품처가 없다: ' + stock);
  const fill = (text: string) => text.replaceAll('{납품처}', supplier);
  return { title: fill(copy.title), body: fill(copy.body) };
}
