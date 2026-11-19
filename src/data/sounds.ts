// 효과음. 모두 코드로 만드는 8비트 소리라 소리 파일이 없다. 사용자가 전적으로 맡김(2026-11-14).
// 한 소리는 음(tone) 몇 개로 이루어진다. freq는 Hz, at·dur는 소리 시작부터 센 초, vol은 0~1(전체 음량에 곱함).
// to를 주면 그 음 동안 높이가 to까지 미끄러진다. noise는 높이가 없는 쉬익 소리(freq는 무시).
// 사각파(square)는 귀에 세게 들리므로 vol을 작게 둔다. 낮은 음은 귀에 작게 들려 vol을 크게 둔다.
// vol은 귀로 맞춘 게 아니라 잰 값이다: npx tsx src/tools/soundcheck.ts 로 모든 소리가 비슷한 크기(-33dB 안팎)인지 본다.

export type Wave = 'square' | 'triangle' | 'sine' | 'noise';

export interface Tone {
  wave: Wave;
  freq: number;
  to?: number;
  at: number;
  dur: number;
  vol: number;
  /** 올리는 시간(초). 없으면 길이의 1/10(4~15ms). 배경음의 음은 더 부드럽게 올린다 */
  attack?: number;
}

export interface SoundDef {
  tones: Tone[];
  /** 되풀이하는 소리(알람)의 한 바퀴 길이 (초) */
  period?: number;
}

/** 전체 음량. 회사·지하철에서 몰래 하는 게임이라 작게 */
export const MASTER_VOLUME = 0.22;
export const BROADCAST_STATIC_SECONDS = 0.14;

const beep = (at: number, freq: number, dur = 0.07, vol = 0.4): Tone => ({ wave: 'square', freq, at, dur, vol });
const soft = (at: number, freq: number, dur: number, vol = 0.6, to?: number): Tone => ({ wave: 'triangle', freq, at, dur, vol, to });
const officialHiss: Tone = { wave: 'noise', freq: 0, at: 0, dur: 0.18, vol: 0.4 };
const officialRumble: Tone = { wave: 'square', freq: 147, to: 98, at: 0, dur: 0.3, vol: 0.32 };
const officialBell = beep(0.32, 1175, 0.18, 0.2);

export const SOUNDS = {
  /** 07:00 폰 알람: 삐삐삐삐, 1초마다 */
  alarm: { tones: [beep(0, 1760), beep(0.12, 1760), beep(0.24, 1760), beep(0.36, 1760)], period: 1 },
  /** 잠들 때: 낮게 내려가는 세 음 */
  sleep: { tones: [soft(0, 523, 0.5, 0.4), soft(0.35, 392, 0.5, 0.36), soft(0.7, 330, 0.9, 0.32)] },
  /** 새벽빛이 번질 때: 천천히 올라가는 네 음 */
  dawn: { tones: [soft(0, 392, 0.4, 0.27), soft(0.3, 523, 0.4, 0.27), soft(0.6, 659, 0.4, 0.27), soft(0.9, 784, 0.8, 0.27)] },
  /** 매수 체결: 짧게 올라감 */
  buy: { tones: [beep(0, 660, 0.06, 0.3), beep(0.07, 990, 0.1, 0.3)] },
  /** 매도 체결: 짧게 내려감 */
  sell: { tones: [beep(0, 990, 0.06, 0.3), beep(0.07, 660, 0.1, 0.3)] },
  /** 소문: 낮게 웅성이는 두 음 */
  rumor: { tones: [soft(0, 294, 0.25, 0.68, 311), soft(0.28, 277, 0.45, 0.68, 262)] },
  /** 공식 발표: 쾅(쉬익 + 낮은 음) 뒤에 땡 */
  official: { tones: [officialHiss, officialRumble, officialBell] },
  /** 큰 속보: 화면이 접힐 때 저음, 화면이 지지직할 때 잡음, 방송 띠 직전에 땡 */
  broadcast: { tones: [officialRumble, { ...officialHiss, at: BROADCAST_STATIC_SECONDS }, officialBell] },
  /** 생활 카드 */
  life: { tones: [soft(0, 587, 0.15, 0.45), soft(0.14, 784, 0.25, 0.45)] },
  /** 20시 결산: 짧은 마무리 화음 */
  settle: { tones: [soft(0, 523, 0.2, 0.27), soft(0.12, 659, 0.2, 0.27), soft(0.24, 784, 0.2, 0.27), soft(0.36, 1047, 0.6, 0.27)] },
} satisfies Record<string, SoundDef>;

export type SoundId = keyof typeof SOUNDS;
