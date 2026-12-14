// 배경음. 효과음(sounds.ts)처럼 모두 코드로 만드는 8비트 로파이라 소리 파일이 없다. 사용자 결정(2026-11-15), 곡의 모양은 디자이너(handoff/engine.md 받은 부탁 "배경음").
// 곡을 마디로 늘어놓는 코드는 src/ui/score.ts, 내는 코드는 src/ui/music.ts. 크기는 귀가 아니라 npx tsx src/tools/soundcheck.ts 로 잰다.
//
// 곡(Song)
// - bpm: 빠르기. 한 박 = 60 / bpm 초, 한 마디 = 네 박
// - form: 한 바퀴의 차례(구역 이름). 구역은 8마디. 한 바퀴 뒤에는 restBars(기본 REST_BARS)마디 쉰다
// - sections: 구역마다
//   - chords: 마디마다 화음. 한 마디에 둘이면 'Em7 A7'(앞 두 박, 뒤 두 박). 8개보다 짧으면 처음부터 되풀이
//   - melody: 멜로디. 마디는 |, 칸은 빈칸으로 나눈다(마디의 칸 수로 박을 나눔). 음 이름(F#5, Bb4, C4 = 가운데 도), - 앞 음을 늘림, . 쉼.
//     4마디면 5~8마디에 한 번 더. 없으면 그 구역엔 멜로디가 없다
//   - mute: 그 구역에서 빼는 목소리
// - gain: 곡끼리 크기를 맞추는 배수(잰 값)
// - bass: style은 pulse(1박 점4분 근음, 2.5박 5음, 4박 옥타브) / half(2분음 근음–5음) / walk(4분 근음·3음·5음·다음 근음 반음 아래) / whole(온음표)
// - arp: 8분 위아래 아르페지오(4옥타브, triangle)
// - keys: 화음 세 음(3·5·7음)을 at 박에 dur초씩(triangle)
// - melody: 멜로디 악기. staccato면 음마다 그 초만큼 짧게 끊는다. echo면 delay박 늦게 같은 음을 한 번 더
// - drums: [박(0부터), vol]. kick = triangle 110→45Hz 0.12초(attack 기본 0.02초), snare = noise 0.12초, hat = noise 0.03초
// - crackle: 레코드 지글거림(noise 0.004초)을 한 마디에 [최소, 최대]번
// - extra: rail(4마디마다 철길 덜컹, 차를 탔으면 깜빡이 똑딱) / typing(키보드 타닥, 한 마디에 0~3번)
//
// 박은 0부터 센다(악보의 "1박"이 0). 8분음표 뒷박은 swing(기본 1/6)만큼 늦게, 음 높이는 ±3센트 흔든다.
// vol은 효과음과 같은 뜻(0~1, sounds.ts의 MASTER_VOLUME을 곱함). 사각파는 늘 작게.

import type { Tone, Wave } from './sounds.ts';

export type SongId = 'lobby' | 'morning' | 'office' | 'evening' | 'home' | 'ending' | 'weekend' | 'interlude' | 'racecourse' | 'boutique';
export type StingerId = 'upperDay' | 'marginCall' | 'bigLoss' | 'bigWin' | 'payday';
export type Part = 'bass' | 'arp' | 'keys' | 'melody' | 'drums';
type Hit = [beat: number, vol: number];

export interface Section {
  chords: string[];
  melody?: string;
  mute?: Part[];
}

export interface Song {
  name: string;
  bpm: number;
  form: string[];
  sections: Record<string, Section>;
  restBars?: number;
  swing?: number;
  gain: number;
  bass: { style: 'pulse' | 'half' | 'walk' | 'whole'; vol: number };
  arp?: { vol: number };
  keys?: { vol: number; at: number[]; dur: number };
  melody: { wave: Wave; vol: number; staccato?: number; echo?: { delay: number; wave: Wave; vol: number; dur?: number } };
  drums: { kick?: Hit[]; kickVoice?: { hz: number; to: number; attack: number; softDecay: boolean }; snare?: Hit[]; hat?: Hit[] };
  crackle: [min: number, max: number];
  extra?: 'rail' | 'typing';
}

/** 배경음 전체 크기 (효과음보다 12dB쯤 작게, soundcheck로 잰 값) */
export const MUSIC_VOLUME = 0.32;
/** 한 바퀴 뒤 쉬는 마디 */
export const REST_BARS = 4;

export const isPlaceTheme = (id: SongId | null): boolean => id === 'racecourse' || id === 'boutique';

const eighths = (on: number, off: number): Hit[] => [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((b) => [b, b % 1 ? off : on]);

const homeSections: Song['sections'] = {
  A: { chords: ['Ebmaj7', 'Cm7', 'Abmaj7', 'Bb7sus4'], melody: 'G5 - - - | F5 Eb5 - - | C5 - - - | D5 - - -' },
  B: { chords: ['Abmaj7', 'Gm7', 'Fm7', 'Bb7'], melody: 'Eb5 - C5 - | Bb4 - - - | Ab4 - C5 - | Bb4 - - -' },
};

export const SONGS: Record<SongId, Song> = {
  /** 처음 시작 화면 "출근 전 골목" (이름을 묻는 화면): 잔잔하고 평화롭게. 느린 건반 아르페지오와 옅은 패드, 북은 거의 없이 */
  lobby: {
    name: '출근 전 골목',
    bpm: 66,
    form: ['A', 'A', 'B', 'A'],
    sections: {
      A: { chords: ['Ebmaj7', 'Cm7', 'Abmaj7', 'Bb7sus4'], melody: 'G5 - - - | F5 Eb5 - - | C5 - - - | D5 - - -' },
      B: { chords: ['Abmaj7', 'Gm7', 'Fm7', 'Bb7'], melody: 'Eb5 - C5 - | Bb4 - - - | Ab4 - C5 - | Bb4 - - -' },
    },
    gain: 0.64,
    bass: { style: 'whole', vol: 0.45 },
    arp: { vol: 0.2 },
    keys: { vol: 0.07, at: [0], dur: 3.4 },
    melody: { wave: 'triangle', vol: 0.22 },
    drums: { hat: [[2, 0.04]] },
    crackle: [2, 4],
  },
  /** 아침 출근길 "첫차의 졸음" (07:00~08:00, 지하철·차): 졸리지만 맑게 */
  morning: {
    name: '첫차의 졸음',
    bpm: 92,
    form: ['A', 'A', 'B', 'A'],
    sections: {
      A: { chords: ['Dmaj7', 'Bm7', 'Gmaj7', 'A6'], melody: 'F#5 . A5 . | B5 A5 F#5 . | E5 . D5 . | E5 . . .' },
      B: { chords: ['Em7', 'F#m7', 'Gmaj7', 'A7sus4'], melody: 'D5 E5 F#5 . | A5 . F#5 E5 | D5 . B4 . | C#5 . . .' },
    },
    gain: 0.66,
    bass: { style: 'pulse', vol: 0.55 },
    arp: { vol: 0.25 },
    melody: { wave: 'square', vol: 0.12, staccato: 0.18 },
    drums: { kick: [[0, 0.5], [2.5, 0.5]], snare: [[1, 0.12], [3, 0.12]], hat: eighths(0.06, 0.1) },
    crackle: [1, 2],
    extra: 'rail',
  },
  /** 회사 장중 "엑셀 칸 사이" (08:00~18:00, 회사·화장실): 가장 오래 듣는 곡이라 가장 비운다. 12:00~13:00은 북을 뺀다 */
  office: {
    name: '엑셀 칸 사이',
    bpm: 76,
    form: ['A', 'A2', 'B', 'R'],
    sections: {
      A: { chords: ['Am9', 'D9', 'Fmaj7', 'E7sus4 E7'], mute: ['melody'] },
      A2: { chords: ['Am9', 'D9', 'Fmaj7', 'E7sus4 E7'], melody: 'E5 - - . | D5 C5 A4 . | C5 - - . | B4 - . .' },
      B: { chords: ['Fmaj7', 'G6', 'Em7', 'Am7'], melody: 'E5 - - . | D5 C5 - . | A4 - - . | B4 - - .' },
      R: { chords: ['Am9', 'D9', 'Fmaj7', 'E7sus4 E7'], mute: ['drums', 'melody'] },
    },
    gain: 0.9,
    bass: { style: 'half', vol: 0.55 },
    keys: { vol: 0.18, at: [1.5, 3], dur: 0.4 },
    melody: { wave: 'square', vol: 0.08 },
    drums: { kick: [[0, 0.3]], hat: [[1, 0.06], [3, 0.06]] },
    crackle: [0, 1],
    extra: 'typing',
  },
  /** 퇴근길 "노을 신호등" (18:00~19:00): 느슨한 베이스. 비·눈 오는 날은 북을 빼고, 물린 날은 멜로디를 뺀다 */
  evening: {
    name: '노을 신호등',
    bpm: 84,
    form: ['A', 'A', 'B', 'A'],
    sections: {
      A: { chords: ['Fmaj7', 'Em7 A7', 'Dm7', 'Gm7 C7'], melody: 'A4 - C5 - | E5 - D5 C5 | D5 - - A4 | Bb4 - A4 G4' },
      B: { chords: ['Bbmaj7', 'Am7', 'Gm7', 'C7sus4'], melody: 'F5 - E5 D5 | C5 - - A4 | Bb4 A4 G4 - | E4 - - -' },
    },
    gain: 0.62,
    bass: { style: 'half', vol: 0.55 },
    melody: { wave: 'triangle', vol: 0.3, echo: { delay: 3 / 8, wave: 'square', vol: 0.05 } },
    drums: { kick: [[0, 0.5]], snare: [[2, 0.08]], hat: eighths(0.06, 0.08) },
    crackle: [1, 2],
  },
  /** 밤의 집 "컵라면 불 끄고" (19:00~02:00, 집·돌아옴 요약): 자장가 같은 로파이. 22:00부터 북, 01:00부터 멜로디를 뺀다 */
  home: {
    name: '컵라면 불 끄고',
    bpm: 68,
    form: ['A', 'A', 'B', 'A'],
    sections: {
      A: { ...homeSections.A!, melody: 'G4 - - - | F4 Eb4 - - | C4 - - - | D4 - - -' },
      B: { ...homeSections.B!, melody: 'Eb4 - C4 - | Bb3 - - - | Ab3 - C4 - | Bb3 - - -' },
    },
    gain: 0.7,
    bass: { style: 'whole', vol: 0.55 },
    keys: { vol: 0.08, at: [1.5, 3], dur: 0.6 },
    melody: { wave: 'sine', vol: 0.22 },
    drums: { kick: [[0, 0.3]], hat: [[2, 0.06]] },
    crackle: [3, 6],
  },
  /** 주말 집·공원 공용: 집 선율을 성긴 건반으로. */
  weekend: {
    name: '느린 주말', bpm: 72, form: ['A', 'B', 'A', 'B'], sections: homeSections,
    gain: 0.59, bass: { style: 'whole', vol: 0.5 },
    keys: { vol: 0.12, at: [0, 2.5], dur: 1.4 },
    melody: { wave: 'triangle', vol: 0.2 }, drums: { hat: [[2, 0.04]] }, crackle: [1, 3],
  },
  /** 출전표와 경주: 짧은 단조 선율과 말발굽을 닮은 당김음. */
  racecourse: {
    name: '출발선의 모래', bpm: 132, form: ['A', 'B', 'A', 'C'], restBars: 0, swing: 0.04,
    sections: {
      A: {
        chords: ['Dm7', 'Bb6', 'Gm7', 'A7', 'Dm7', 'F6', 'Gm7', 'A7'],
        melody: 'D5 . A4 D5 . F5 E5 . | D5 . F5 . G5 F5 D5 . | Bb4 D5 G5 . F5 . D5 . | E5 . C#5 E5 . G5 A5 . | D5 . A4 D5 . F5 A5 . | C6 . A5 G5 F5 . E5 . | D5 . Bb4 D5 G5 . F5 . | E5 . C#5 . A4 . C#5 .',
      },
      B: {
        chords: ['Bbmaj7', 'C6', 'Dm7', 'Am7', 'Bbmaj7', 'C6', 'Gm7', 'A7'],
        melody: 'F5 . Bb5 . A5 G5 F5 . | E5 G5 C6 . G5 . E5 . | F5 . A5 . D6 C6 A5 . | G5 E5 A5 . C6 . A5 . | Bb5 . A5 G5 F5 . D5 . | E5 . G5 A5 C6 . G5 . | Bb5 . G5 . D5 F5 G5 . | A5 . E5 C#5 E5 . A4 .',
      },
      C: {
        chords: ['Gm7', 'Dm7', 'Bb6', 'A7', 'Gm7', 'F6', 'A7', 'Dm7'],
        melody: 'G4 . Bb4 . D5 . F5 . | A4 . D5 F5 . A5 F5 . | D5 . F5 Bb5 . A5 F5 . | E5 C#5 . G5 A5 . E5 . | G4 . Bb4 D5 . G5 F5 . | A5 . G5 F5 C5 . A4 . | C#5 . E5 G5 A5 . C#5 . | D5 - A4 . F5 . D5 .',
      },
    },
    gain: 0.63,
    bass: { style: 'pulse', vol: 0.53 },
    arp: { vol: 0.12 },
    melody: { wave: 'square', vol: 0.14, staccato: 0.14 },
    drums: {
      kick: [[0, 0.14], [0.75, 0.07], [2, 0.126], [2.75, 0.07]], kickVoice: { hz: 147, to: 62, attack: 0.05, softDecay: true },
      snare: [[1, 0.12], [3, 0.14]], hat: eighths(0.04, 0.08),
    },
    crackle: [0, 1],
  },
  /** 옷장 상점: 메이저7 건반과 걷는 베이스가 붙는 작은 시티팝. */
  boutique: {
    name: '유리문 너머', bpm: 102, form: ['A', 'B', 'A', 'C'], restBars: 0, swing: 0.1,
    sections: {
      A: {
        chords: ['Fmaj7', 'Em7 A7', 'Dm9', 'Gm7 C9', 'Fmaj7', 'Em7 A7', 'Dm9', 'Gm7 C9'],
        melody: 'C5 - A4 . G4 A4 C5 . | B4 - G4 . C#5 . E5 . | F5 - E5 . D5 - A4 . | Bb4 . D5 . E5 . G5 . | A5 - G5 . E5 - C5 . | B4 . D5 . C#5 . A4 . | F5 - E5 D5 C5 - A4 . | G4 . Bb4 D5 E5 - . .',
      },
      B: {
        chords: ['Bbmaj7', 'Am7', 'Gm7', 'C9', 'Am7', 'D7', 'Gm7', 'C9'],
        melody: 'D5 - F5 . A5 - F5 . | E5 - C5 . A4 . G4 . | Bb4 - D5 . F5 - D5 . | E5 . G5 . Bb5 - G5 . | A5 - G5 . E5 . C5 . | F#5 - E5 . D5 . C5 . | Bb4 - A4 . G4 . D5 . | E5 - G5 . C5 - . .',
      },
      C: {
        chords: ['Dm9', 'Am7', 'Bbmaj7', 'C9', 'Dm9', 'Gm7', 'C9', 'Fmaj7'],
        melody: 'F5 . E5 D5 A4 - . . | C5 - E5 . G5 . E5 . | D5 . F5 A5 F5 - D5 . | E5 - D5 . Bb4 . G4 . | A4 . C5 E5 F5 - E5 . | D5 - Bb4 . A4 - G4 . | G4 . Bb4 D5 E5 - G5 . | A5 - G5 . E5 - . .',
      },
    },
    gain: 0.72,
    bass: { style: 'walk', vol: 0.46 },
    keys: { vol: 0.15, at: [0.5, 1.5, 2.75, 3.5], dur: 0.32 },
    melody: { wave: 'triangle', vol: 0.30, echo: { delay: 0.75, wave: 'sine', vol: 0.07, dur: 0.23 } },
    drums: { kick: [[0, 0.36], [2, 0.34], [2.75, 0.22]], snare: [[1, 0.10], [3, 0.10]], hat: eighths(0.05, 0.075) },
    crackle: [1, 2],
  },
  /** 나이 전환 첫 두 컷 회고. 세 번째 아침 컷 전에 재생 측에서 끊는다. */
  interlude: {
    name: '돌아보는 창', bpm: 56, form: ['A', 'B'], sections: homeSections,
    gain: 0.43, bass: { style: 'whole', vol: 0.42 },
    keys: { vol: 0.12, at: [0], dur: 2.1 },
    melody: { wave: 'sine', vol: 0.25 }, drums: {}, crackle: [0, 0],
  },
  /** 집의 멜로디를 느린 건반과 짧은 사각파 잔향으로 연주한다. */
  ending: {
    name: '창가의 아침',
    bpm: 52,
    form: ['A', 'B'],
    sections: homeSections,
    gain: 0.43,
    bass: { style: 'whole', vol: 0.42 },
    keys: { vol: 0.15, at: [0, 2.5], dur: 2.1 },
    melody: { wave: 'sine', vol: 0.27, echo: { delay: 0.5, wave: 'square', vol: 0.045, dur: 0.16 } },
    drums: {},
    crackle: [0, 0],
  },
};

// ───────── 특별 장면의 한 소절 (그 장면이 처음 나올 때 하루 한 번) ─────────

/** 음 이름 → Hz (C4 = 가운데 도 = 261.6Hz) */
export function hz(name: string): number {
  return 440 * 2 ** ((midi(name) - 69) / 12);
}

/** 음 이름 → MIDI 번호 (C4 = 60) */
export function midi(name: string): number {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
  if (!m) throw new Error(`음 이름이 이상함: ${name}`);
  const pc = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1] as 'C'];
  return 12 * (Number(m[3]) + 1) + pc + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}

const sq = (at: number, n: string | number, dur: number, vol: number, to?: string): Tone => ({ wave: 'square', freq: typeof n === 'number' ? n : hz(n), to: to ? hz(to) : undefined, at, dur, vol });
const tri = (at: number, n: string, dur: number, vol: number): Tone => ({ wave: 'triangle', freq: hz(n), at, dur, vol });
const hiss = (at: number, dur: number, vol: number): Tone => ({ wave: 'noise', freq: 0, at, dur, vol });
const kick = (at: number, vol: number): Tone => ({ wave: 'triangle', freq: 110, to: 45, at, dur: 0.12, vol });

/** 상한가 날 "점상 팡파르" (약 4초, 132 BPM, C장조) */
function upperDay(): Tone[] {
  const b = 60 / 132;
  const up = ['C5', 'E5', 'G5', 'C6', 'E5', 'G5', 'C6', 'E6'].map((n, i) => sq(i * 0.5 * b, n, 0.45 * b, 0.14));
  const roll = Array.from({ length: 8 }, (_, i) => hiss((2 + i * 0.25) * b, 0.06, 0.05 + (0.1 * i) / 7));
  return [
    ...up,
    ...roll,
    sq(4 * b, 'G6', 2 * b, 0.14),
    ...['C4', 'E4', 'G4'].map((n) => tri(4 * b, n, 2 * b, 0.25)),
    sq(6 * b, 'D6', 0.45 * b, 0.14),
    sq(6.5 * b, 'E6', 1.5 * b, 0.14),
    tri(0, 'C3', 2 * b, 0.5),
    tri(2 * b, 'G2', 2 * b, 0.5),
    tri(4 * b, 'C2', 4 * b, 0.55),
  ];
}

/** 크게 물린 날 "천장 보기" (약 8초, 60 BPM, D단조): 자조적인 "뿌우우" 트롬본 */
function bigLoss(): Tone[] {
  const trill = Array.from({ length: 8 }, (_, i) => sq(3 + i * 0.2, i % 2 ? 'A#3' : 'B3', 0.2, 0.12));
  return [
    sq(0, 'D4', 0.6, 0.12, 'C#4'),
    sq(0.7, 'C#4', 0.6, 0.12, 'C4'),
    sq(1.4, 'C4', 1.6, 0.12, 'B3'),
    ...trill,
    ...['D3', 'F3', 'A3'].map((n) => tri(0, n, 2, 0.28)),
    ...['Bb2', 'D3', 'F3'].map((n) => tri(2, n, 2.4, 0.28)),
    tri(4.6, 'D2', 2.6, 0.55),
  ];
}

/** 대박 날 "치킨 왔다" (약 4초, 120 BPM, G장조): 통통 튀게, 동전 띠링 */
function bigWin(): Tone[] {
  const b = 60 / 120;
  const s16 = b / 4;
  const groups = [
    ['G4', 'B4', 'D5', 'G5'],
    ['C5', 'E5', 'G5', 'C6'],
    ['D5', 'F#5', 'A5', 'D6'],
  ];
  const arp = groups.flatMap((g, gi) => [...g, ...g].map((n, i) => sq(gi * 2 * b + i * s16, n, s16 * 0.85, 0.12)));
  const coin = (at: number) => [sq(at, 'B5', 0.06, 0.1), sq(at + 0.06, 'E6', 0.2, 0.1)];
  return [
    ...arp,
    sq(6 * b, 'G5', 2 * b, 0.12),
    ...[6, 6.5, 7].flatMap((x) => coin(x * b)),
    ...['G2', 'C3', 'D3', 'G2'].map((n, i) => tri(i * 2 * b, n, 2 * b, 0.5)),
    ...Array.from({ length: 8 }, (_, i) => kick(i * b, 0.4)),
  ];
}

/** 월급날 "들어왔다 나갔다" (약 5초, 100 BPM, B♭장조): 띵 → 기쁘게 한 마디 → 세 번 빠져나감 → 덜 끝난 IV 화음 */
function payday(): Tone[] {
  const b = 60 / 100;
  const t1 = 0.5;
  const t2 = t1 + 4 * b;
  return [
    sq(0, 1568, 0.05, 0.14),
    sq(0.05, 2093, 0.25, 0.14),
    ...['Bb4', 'D5', 'F5', 'Bb5', 'Bb4', 'D5', 'F5', 'Bb5'].map((n, i) => tri(t1 + i * 0.5 * b, n, 0.45 * b, 0.3)),
    tri(t1, 'Bb2', 4 * b, 0.5),
    sq(t2, 'F5', 0.08, 0.1, 'D5'),
    sq(t2 + 0.5 * b, 'D5', 0.08, 0.1, 'Bb4'),
    sq(t2 + b, 'Bb4', 0.08, 0.1, 'F4'),
    ...['Eb4', 'G4', 'Bb4'].map((n) => tri(t2 + 2 * b, n, 2 * b, 0.25)),
    tri(t2 + 2 * b, 'Eb2', 2 * b, 0.5),
  ];
}

/** 음마다 vol에 곱한다 (한 소절끼리, 곡과 크기를 맞춘 잰 값) */
const scaled = (tones: Tone[], gain: number): Tone[] => tones.map((x) => ({ ...x, vol: x.vol * gain }));

export const STINGERS: Record<StingerId, Tone[]> = {
  upperDay: scaled(upperDay(), 0.6),
  bigLoss: bigLoss(),
  marginCall: bigLoss(), // 반대매매 날은 크게 물린 날 소절을 같이 쓴다
  bigWin: bigWin(),
  payday: scaled(payday(), 0.68),
};
