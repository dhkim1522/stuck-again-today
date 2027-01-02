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
  /** 끝에서 줄이는 시간(초). 없으면 attack 뒤부터 바로 줄인다 */
  release?: number;
  /** 저음 타격의 첫 진동이 끊기지 않게 감쇠 초반을 완만하게 한다 */
  softDecay?: boolean;
  /** 셔터·빗소리 같은 잡음에서 남기는 주파수 대역 */
  noiseFilter?: { type: 'lowpass' | 'bandpass'; freq: number; q: number };
}

export interface SoundDef {
  tones: Tone[];
  /** 되풀이하는 소리(알람)의 한 바퀴 길이 (초) */
  period?: number;
}

/** 전체 음량. 회사·지하철에서 몰래 하는 게임이라 작게 */
export const MASTER_VOLUME = 0.22;

const beep = (at: number, freq: number, dur = 0.07, vol = 0.4): Tone => ({ wave: 'square', freq, at, dur, vol });
const soft = (at: number, freq: number, dur: number, vol = 0.6, to?: number): Tone => ({ wave: 'triangle', freq, at, dur, vol, to });
const band = (at: number, dur: number, vol: number, freq: number, q = 0.8): Tone => ({
  wave: 'noise', freq: 0, at, dur, vol, noiseFilter: { type: 'bandpass', freq, q },
});
const attenuate = (tones: Tone[], gain: number): Tone[] => tones.map(tone => ({ ...tone, vol: tone.vol * gain }));
const settle: SoundDef = { tones: [{ wave: 'noise', freq: 0, at: 0, dur: 0.06, vol: 0.28 }, beep(0.015, 330, 0.12, 0.45)] };

const rainDrops = [
  [0.12, 1130], [0.28, 840], [0.56, 1450], [0.73, 680], [0.97, 1720], [1.19, 1110],
  [1.24, 1380], [1.52, 970], [1.7, 1250], [1.91, 760], [2.15, 1530], [2.37, 1130], [2.57, 840], [2.71, 1230],
] as const;

/** 발굽은 두 가벼운 타격 뒤 낮은 타격이 오는 묶음으로 달린다. */
const gallop = Array.from({ length: 12 }, (_, i) => {
  const at = i * 0.33;
  const accents = i % 2 ? 0.83 : 1;
  return [
    { ...soft(at, 158, 0.10, 0.36 * accents, 71), attack: 0.038, softDecay: true },
    { ...band(at + 0.007, 0.055, 0.18 * accents, 830), attack: 0.023 },
    { ...soft(at + 0.072, 195, 0.065, 0.25 * accents, 108), attack: 0.027, softDecay: true },
    { ...soft(at + 0.185, 137, 0.13, 0.40 * accents, 62), attack: 0.042, softDecay: true },
    { ...band(at + 0.189, 0.09, 0.15 * accents, 610), attack: 0.032 },
  ];
}).flat();

export const SOUNDS = {
  /** 07:00 폰 알람: 삐삐삐삐, 1초마다 */
  alarm: { tones: [beep(0, 1760), beep(0.12, 1760), beep(0.24, 1760), beep(0.36, 1760)], period: 1 },
  /** 잠들 때: 낮게 내려가는 세 음 */
  sleep: { tones: [soft(0, 523, 0.5, 0.4), soft(0.35, 392, 0.5, 0.36), soft(0.7, 330, 0.9, 0.32)] },
  /** 새벽빛이 번질 때: 천천히 올라가는 네 음 */
  dawn: { tones: [soft(0, 392, 0.4, 0.27), soft(0.3, 523, 0.4, 0.27), soft(0.6, 659, 0.4, 0.27), soft(0.9, 784, 0.8, 0.27)] },
  /** 매수 체결: 짧게 올라감 */
  buy: { tones: [beep(0, 660, 0.05, 0.3), beep(0.06, 880, 0.08, 0.3)] },
  /** 매도 체결: 짧게 내려감 */
  sell: { tones: [beep(0, 880, 0.05, 0.3), beep(0.06, 660, 0.08, 0.3)] },
  /** 크게 번 매도: 세 음이 높게 올라간다 */
  bigGain: { tones: [beep(0, 660, 0.06, 0.3), beep(0.07, 880, 0.06, 0.3), beep(0.14, 1320, 0.12, 0.3)] },
  /** 크게 잃은 매도: 한 옥타브 아래로 떨어진다 */
  bigLoss: { tones: [beep(0, 330, 0.1, 0.5), beep(0.12, 165, 0.18, 0.55)] },
  /** 소문: 낮게 웅성이는 두 음 */
  rumor: { tones: [beep(0, 294, 0.16, 0.38), beep(0.18, 277, 0.22, 0.38)] },
  /** 공식 발표: 방향을 암시하지 않는 또렷한 한 음 */
  official: { tones: [beep(0, 880, 0.16, 0.3)] },
  /** 큰 속보: 잡음 뒤 방송 신호 */
  breaking: { tones: [{ wave: 'noise', freq: 0, at: 0, dur: 0.1, vol: 0.3 }, beep(0.11, 784, 0.07, 0.3), beep(0.2, 784, 0.14, 0.3)] },
  /** 반대매매: 낮은 단음 경고 */
  marginCall: { tones: [beep(0, 220, 0.3, 0.45)] },
  /** 실제 입금: 월급 한 소절이 재생되는 경우 호출하지 않는다 */
  income: { tones: [soft(0, 1047, 0.16, 0.44)] },
  /** 선택적 장면 단발음 */
  raceStart: { tones: [beep(0, 660, 0.12, 0.3)] },
  turnSignal: { tones: [beep(0, 520, 0.08, 0.5)] },
  payment: { tones: [soft(0, 880, 0.08, 0.4), soft(0.08, 1175, 0.13, 0.4)] },
  /** 종이 첫 장, 얕은 탭, 셔터와 계산대, 연필과 동전. */
  notebookOpen: { tones: [band(0, 0.17, 0.58, 1570), soft(0.025, 290, 0.14, 0.30, 210), band(0.09, 0.18, 0.43, 1050)] },
  lifeTab: { tones: [soft(0, 730, 0.105, 0.46, 620), soft(0.022, 465, 0.072, 0.21)] },
  shopClose: { tones: [
    { ...band(0, 0.43, 0.46, 430), attack: 0.055, release: 0.23 },
    soft(0.18, 180, 0.24, 0.56, 65),
    band(0.34, 0.10, 0.34, 930),
    soft(0.39, 527, 0.142, 0.41, 460),
    soft(0.414, 705, 0.104, 0.24),
  ] },
  savingPlan: { tones: [
    band(0, 0.17, 0.46, 1380), band(0.085, 0.12, 0.34, 1780),
    soft(0.185, 988, 0.105, 0.43), soft(0.216, 1319, 0.15, 0.26),
  ] },
  /** 엔진이 붙고 닫힌 차 안에서 들리는 짧은 심야 신스. */
  driveStart: { tones: attenuate([
    { ...soft(0, 112, 0.66, 0.54, 174), attack: 0.052, release: 0.32 },
    { ...band(0.018, 0.53, 0.60, 320), attack: 0.062, release: 0.33 },
    { ...soft(0.28, 174.61, 0.79, 0.36), attack: 0.16 },
    { ...soft(0.55, 523.25, 0.52, 0.44), attack: 0.065 },
    soft(0.91, 392, 0.43, 0.39),
    { ...soft(1.12, 130.81, 0.87, 0.45), attack: 0.13 },
    soft(1.24, 466.16, 0.64, 0.44),
    soft(1.70, 349.23, 0.51, 0.37),
    { ...soft(1.88, 146.83, 1.12, 0.42), attack: 0.10, release: 1.0 },
    { ...soft(2.09, 440, 0.91, 0.37), attack: 0.09, release: 0.81 },
    { ...soft(2.38, 659.25, 0.62, 0.19), attack: 0.09 },
  ], 0.29) },
  driveRain: { tones: attenuate([
    { wave: 'noise', freq: 0, at: 0, dur: 3, vol: 0.42, attack: 0.26, release: 0.52, noiseFilter: { type: 'lowpass', freq: 1350, q: 0.55 } },
    ...rainDrops.map(([at, freq]) => ({ ...band(at, 0.19, 0.14, freq, 1.4), attack: 0.042 })),
  ], 0.20) },
  raceCrowd: { tones: attenuate([
    { ...band(0, 1.43, 0.46, 760), attack: 0.28, release: 0.54 },
    { ...soft(0.13, 339, 0.81, 0.22, 310), attack: 0.17, release: 0.51 },
    { ...soft(0.29, 286, 0.85, 0.16, 312), wave: 'sine', attack: 0.21 },
    { ...band(0.45, 1.06, 0.35, 1280), attack: 0.23, release: 0.55 },
  ], 0.32) },
  gallop: { tones: attenuate([...gallop, { ...soft(3.89, 145, 0.11, 0.33, 69), attack: 0.04, softDecay: true }], 0.66) },
  raceFinish: { tones: attenuate([
    soft(0, 587, 0.135, 0.41), soft(0.109, 784, 0.17, 0.41), soft(0.235, 988, 0.29, 0.43),
    soft(0.24, 494, 0.25, 0.24),
  ], 0.82) },
  hanger: { tones: [soft(0, 1396, 0.105, 0.4, 1320), soft(0.014, 1670, 0.11, 0.19), band(0.036, 0.13, 0.34, 1110)] },
  fitting: { tones: [
    band(0, 0.27, 0.43, 960), soft(0.11, 440, 0.16, 0.44, 480), soft(0.22, 588, 0.25, 0.47),
  ] },
  shopPaid: { tones: attenuate([
    soft(0, 622, 0.17, 0.45), soft(0.094, 831, 0.18, 0.44), soft(0.20, 1245, 0.29, 0.44),
    soft(0.2, 415.3, 0.30, 0.28),
  ], 0.795) },
  /** 생활 카드 */
  life: { tones: [soft(0, 587, 0.15, 0.45), soft(0.14, 784, 0.25, 0.45)] },
  /** 20시 결산: 손익과 무관한 영수증 도장 */
  settle,
  recoverySettle: { tones: settle.tones.map(tone => ({ ...tone, vol: tone.vol * 0.65 })) },
} satisfies Record<string, SoundDef>;

export type SoundId = keyof typeof SOUNDS;
