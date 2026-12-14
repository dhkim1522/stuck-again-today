// 배경음 곡(src/data/music.ts)을 마디마다 음(Tone)으로 늘어놓는다. 소리를 내지 않는 순수한 계산이라 시험과 soundcheck에서도 쓴다.
// 내는 쪽은 music.ts: 0.5초마다 다음 한 마디를 미리 걸어 둔다.

import { isPlaceTheme, midi, REST_BARS, SONGS, STINGERS, type Part, type Song, type SongId, type StingerId } from '../data/music.ts';
import type { Tone, Wave } from '../data/sounds.ts';
import { TIME } from '../data/time.ts';

/** 마디를 늘어놓을 때 보는 지금 모습 */
export interface ScoreCtx {
  /** 거래일 (멜로디가 나오는 바퀴를 정한다) */
  day: number;
  /** 0시부터 센 분 (자정 넘으면 24*60 넘음). 점심·밤늦게 북과 멜로디를 뺀다 */
  minute: number;
  /** 차를 타고 출퇴근 (아침 곡: 철길 대신 깜빡이) */
  car?: boolean;
  rain?: boolean;
  snow?: boolean;
  /** 물린 날 (퇴근길·밤의 집: 멜로디 없이) */
  bad?: boolean;
  opening?: boolean;
  settling?: boolean;
  /** 멜로디를 바퀴와 상관없이 늘 넣거나 뺀다 (검사용) */
  melody?: 'on' | 'off';
}

/** 시간대마다 곡: 아침 출근길 07~08, 회사 08~18, 퇴근길 18~19, 밤의 집 19~02 */
export function songAt(minute: number): SongId {
  if (minute >= 7 * 60 && minute < 8 * 60) return 'morning';
  if (minute >= 8 * 60 && minute < 18 * 60) return 'office';
  if (minute >= 18 * 60 && minute < 19 * 60) return 'evening';
  return 'home';
}

export const beatSec = (s: Song) => 60 / s.bpm;
export const barSec = (s: Song) => 4 * beatSec(s);
/** 한 바퀴의 마디 수 (구역 8마디씩 + 쉼) */
export const loopBars = (s: Song) => s.form.length * 8 + (s.restBars ?? REST_BARS);

/** 0~1 사이의 정해진 난수 (같은 값이면 같은 수) */
function rand(...xs: (number | string)[]): number {
  let h = 2166136261;
  for (const ch of xs.join('|')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const QUALITY: [string, number[]][] = [
  ['maj7', [0, 4, 7, 11]],
  ['m9', [0, 3, 7, 10, 14]],
  ['m7', [0, 3, 7, 10]],
  ['7sus4', [0, 5, 7, 10]],
  ['9', [0, 4, 7, 10, 14]],
  ['7', [0, 4, 7, 10]],
  ['6', [0, 4, 7, 9]],
  ['m', [0, 3, 7]],
  ['', [0, 4, 7]],
];

/** 화음 이름 → 근음(0~11)과 근음에서 센 반음들 */
export function chord(name: string): { root: number; tones: number[] } {
  const m = /^([A-G])(#|b)?(.*)$/.exec(name);
  const q = m && QUALITY.find(([k]) => k === m[3]);
  if (!m || !q) throw new Error(`화음 이름이 이상함: ${name}`);
  return { root: (midi(`${m[1]}${m[2] ?? ''}4`) - 60 + 12) % 12, tones: q[1] };
}

const freqOf = (n: number) => 440 * 2 ** ((n - 69) / 12);

interface Ev {
  beat: number;
  wave: Wave;
  /** MIDI 번호 (noise면 무시) */
  note: number;
  to?: number;
  /** 길이: 박 또는 (sec가 있으면) 초 */
  len: number;
  sec?: boolean;
  vol: number;
  /** 높이를 흔들지 않는 것 (북·잡음·메아리) */
  plain?: boolean;
  /** 주파수를 직접 (깜빡이) */
  hz?: number;
  /** 소리가 올라오는 시간(초) */
  attack?: number;
  softDecay?: boolean;
  rain?: boolean;
}

export type ScoreTone = Tone & { rain?: boolean };

/** 멜로디 글 → [박, 음, 길이(박)] */
export function parseMelody(text: string): { bar: number; beat: number; note: number; len: number }[] {
  const out: { bar: number; beat: number; note: number; len: number }[] = [];
  text.split('|').forEach((group, bar) => {
    const slots = group.trim().split(/\s+/);
    const step = 4 / slots.length;
    slots.forEach((s, i) => {
      if (s === '-') {
        const last = out.at(-1);
        if (last && last.bar === bar) last.len += step;
      } else if (s !== '.') out.push({ bar, beat: i * step, note: midi(s), len: step });
    });
  });
  return out;
}

/** 구역과 그 안의 마디 (쉼이면 null) */
function where(s: Song, bar: number, loop: number): { name: string; index: number; inBar: number } | null {
  const k = Math.floor(bar / 8);
  if (k >= s.form.length) return null;
  // 회사는 두 번째 바퀴부터 같은 화음의 구역도 서로 다른 자리에서 만난다.
  const index = s === SONGS.office ? (k + loop % s.form.length) % s.form.length : k;
  return { name: s.form[index]!, index: k, inBar: bar % 8 };
}

/** 그 박에 울리는 화음 */
function chordAt(chords: string[], inBar: number, beat: number) {
  const names = chords[inBar % chords.length]!.split(/\s+/);
  return chord(names.length > 1 && beat >= 2 ? names[1]! : names[0]!);
}

/**
 * 한 마디의 음. at은 마디 시작부터 센 초.
 * bar는 바퀴 안의 마디(0부터), loop는 몇 번째 바퀴(멜로디가 나오는 바퀴를 정한다).
 */
export function barTones(id: SongId, bar: number, loop: number, c: ScoreCtx): ScoreTone[] {
  const s = SONGS[id];
  const beat = beatSec(s);
  const ev: Ev[] = [];
  const w = where(s, bar, loop);
  const r = (...k: (number | string)[]) => rand(id, c.day, loop, bar, ...k);
  const crackles = s.crackle[0] + Math.floor(r('crackle') * (s.crackle[1] - s.crackle[0] + 1));
  for (let i = 0; i < crackles; i++) ev.push({ beat: r('crackle', i) * 4, wave: 'noise', note: 0, len: 0.004, sec: true, vol: 0.04, plain: true });

  if (w) {
    const sec = s.sections[w.name]!;
    const mute = new Set<Part>(sec.mute ?? []);
    const office = id === 'office';
    const lunch = office && c.minute >= 12 * 60 && c.minute < 13 * 60;
    const afterMarket = office && c.minute >= TIME.regularClose;
    const eveningAtHome = id === 'home' && (c.settling || c.minute >= TIME.afterClose);
    if (lunch || afterMarket || (id === 'evening' && (c.rain || c.snow)) || eveningAtHome || c.opening) mute.add('drums');
    if ((eveningAtHome && (c.settling || c.minute >= 22 * 60)) || c.opening) mute.add('arp');
    const noMelody = c.melody === 'off' || ((id === 'evening' || id === 'home') && c.bad) ||
      (id === 'home' && c.minute >= 25 * 60);
    const theme = isPlaceTheme(id) || (loop === 0 && w.index === 0 && (id === 'lobby' || id === 'home' || id === 'weekend'));
    const melodyOn = !noMelody && (c.melody === 'on' || theme || rand(id, c.day, loop, w.index, 'melody') < 0.5);
    if (!melodyOn) mute.add('melody');

    const bassRoot = (b: number) => 36 + chordAt(sec.chords, w.inBar, b).root;
    const fifth = (b: number) => bassRoot(b) + 7;

    // 베이스 (triangle, 2옥타브)
    if (!mute.has('bass')) {
      const v = s.bass.vol;
      const add = (b: number, n: number, len: number) => ev.push({ beat: b, wave: 'triangle', note: n, len, vol: v });
      if (afterMarket) add(0, bassRoot(0), 4);
      else if (s.bass.style === 'pulse') {
        add(0, bassRoot(0), 1.5);
        add(1.5, fifth(1.5), 1.5);
        add(3, bassRoot(3) + 12, 1);
      } else if (s.bass.style === 'half') {
        add(0, bassRoot(0), 2);
        add(2, fifth(2), 2);
      } else if (s.bass.style === 'whole') add(0, bassRoot(0), 4);
      else {
        // 걷는 베이스: 근음·3음·5음·다음 근음 반음 아래 (한 마디에 화음이 둘이면 근음·5음·근음·다음)
        const split = sec.chords[w.inBar % sec.chords.length]!.includes(' ');
        const a = chordAt(sec.chords, w.inBar, 0);
        const nextBar = bar + 1;
        const nw = where(s, nextBar, loop);
        const nextRoot = 36 + (nw ? chordAt(s.sections[nw.name]!.chords, nw.inBar, 0).root : a.root);
        add(0, 36 + a.root, 1);
        if (split) {
          add(1, 36 + a.root + 7, 1);
          add(2, bassRoot(2), 1);
        } else {
          add(1, 36 + a.root + a.tones[1]!, 1);
          add(2, 36 + a.root + 7, 1);
        }
        add(3, nextRoot - 1, 1);
      }
    }

    // 아르페지오 (triangle 8분 위아래, 4옥타브)
    if (s.arp && !mute.has('arp')) {
      for (let i = 0; i < 8; i++) {
        const b = i / 2;
        const k = chordAt(sec.chords, w.inBar, b);
        const t = [...k.tones.slice(0, 4), 12];
        while (t.length < 5) t.splice(t.length - 1, 0, 12);
        const order = [0, 1, 2, 3, 4, 3, 2, 1];
        const base = 60 + k.root - (k.root > 6 ? 12 : 0);
        ev.push({ beat: b, wave: 'triangle', note: base + t[order[i]!]!, len: 0.55, vol: s.arp.vol });
      }
    }

    // 건반 (세 음)
    if (s.keys && !mute.has('keys')) {
      const keysAt = afterMarket || c.opening ? s.keys.at.slice(0, 1) : s.keys.at;
      for (const b of keysAt) {
        const k = chordAt(sec.chords, w.inBar, b);
        const base = (office && c.minute < 12 * 60 ? 48 : 60) + k.root - (k.root > 6 ? 12 : 0);
        for (const iv of k.tones.slice(1, 4)) ev.push({ beat: b, wave: 'triangle', note: base + iv, len: s.keys.dur, sec: true, vol: s.keys.vol });
      }
    }

    // 멜로디 (4마디 글이면 5~8마디에 한 번 더)
    if (sec.melody && !mute.has('melody')) {
      const notes = parseMelody(sec.melody);
      const span = Math.max(...notes.map((n) => n.bar)) + 1;
      const m = s.melody;
      for (const n of notes.filter((x) => x.bar === w.inBar % span)) {
        const len = m.staccato ?? n.len * beat * 0.92;
        ev.push({ beat: n.beat, wave: m.wave, note: n.note, len, sec: true, vol: m.vol });
        if (m.echo) ev.push({ beat: n.beat + m.echo.delay, wave: m.echo.wave, note: n.note, len: m.echo.dur ?? len, sec: true, vol: m.echo.vol, plain: true });
        if (id === 'ending') {
          // 건반을 눌렀을 때만 높은 배음이 잠깐 섞인다.
          ev.push({ beat: n.beat, wave: 'sine', note: n.note + 12, len: 0.23, sec: true, vol: m.vol * 0.34, attack: 0.016 });
          ev.push({ beat: n.beat, wave: 'sine', note: n.note + 19, len: 0.13, sec: true, vol: m.vol * 0.12, attack: 0.012 });
        }
      }
    }

    // 북
    if (!mute.has('drums')) {
      for (const [b, v] of s.drums.kick ?? []) {
        ev.push({ beat: b, wave: 'triangle', note: 0, hz: 110, to: 45, len: 0.12, sec: true, vol: v, plain: true, ...s.drums.kickVoice });
      }
      for (const [b, v] of s.drums.snare ?? []) ev.push({ beat: b, wave: 'noise', note: 0, len: 0.12, sec: true, vol: v });
      for (const [b, v] of s.drums.hat ?? []) ev.push({ beat: b, wave: 'noise', note: 0, len: 0.03, sec: true, vol: v });
    }

    // 곡마다 덧붙는 소리
    if (s.extra === 'rail' && w.inBar % 4 === 3) {
      if (c.car) for (let i = 0; i < 4; i++) ev.push({ beat: i, wave: 'square', note: 0, hz: 1200, len: 0.02, sec: true, vol: 0.06, plain: true });
      else for (const d of [0, 0.15]) ev.push({ beat: 2 + d / beat, wave: 'noise', note: 0, len: 0.05, sec: true, vol: 0.08, plain: true });
    }
    if (s.extra === 'typing' && !lunch && !afterMarket) {
      const n = Math.floor(r('typing') * 4);
      for (let i = 0; i < n; i++) ev.push({ beat: Math.floor(r('typing', i) * 16) / 4, wave: 'noise', note: 0, len: 0.01, sec: true, vol: 0.03, plain: true });
    }
    if (c.rain && (id === 'evening' || id === 'lobby')) {
      const vol = id === 'lobby' ? 0.018 : 0.025;
      // 로비에서는 악기 박자와 떨어진 곳에서 소리가 서서히 번진다.
      const offset = id === 'lobby' ? 0.19 : 0;
      const attack = id === 'lobby' ? 0.06 : undefined;
      for (let i = 0; i < 8; i++) ev.push({ beat: (i * 0.5 + offset) / beat, wave: 'noise', note: 0, len: 0.5, sec: true, vol, attack, plain: true, rain: true });
    }
    if (id === 'evening' && c.snow && w.inBar % 2 === 0) {
      ev.push({ beat: Math.floor(r('snow') * 8) / 2, wave: 'triangle', note: midi(r('snowNote') < 0.5 ? 'E6' : 'B6'), len: 0.3, sec: true, vol: 0.05 });
    }
  }

  const barLen = barSec(s);
  const swing = s.swing ?? (id !== 'office' || (c.minute >= 13 * 60 && c.minute < TIME.regularClose) ? 1 / 6 : 0);
  return ev
    .map((e, i) => {
      // 스윙: 8분음표 뒷박은 1/6박 늦게. 흔들림: 음마다 ±3센트
      const swung = Math.abs((e.beat % 1) - 0.5) < 1e-6 ? e.beat + swing : e.beat;
      const cents = e.wave === 'noise' || e.plain ? 0 : (r('wow', i) * 2 - 1) * 3;
      const f = (e.hz ?? (e.wave === 'noise' ? 0 : freqOf(e.note))) * 2 ** (cents / 1200);
      const dur = e.sec ? e.len : e.len * beat * 0.95;
      const tonal = e.wave !== 'noise' && !e.hz;
      // 사람이 치듯 음마다 0~10ms 늦게 (한 박에 여러 음이 한꺼번에 시작해도 튀지 않게)
      const late = tonal ? r('late', i) * 0.01 : 0;
      const tone: ScoreTone = { wave: e.wave, freq: f, at: swung * beat + late, dur, vol: e.vol * s.gain };
      // 음은 부드럽게 올린다. 북·잡음은 짧게 그대로
      if (e.attack != null) tone.attack = e.attack;
      else if (tonal) tone.attack = Math.min(0.08, dur / 4);
      else if (e.to) tone.attack = 0.02; // 킥
      if (e.softDecay) tone.softDecay = true;
      if (e.rain) tone.rain = true;
      if (e.to) tone.to = e.hz ? e.to : freqOf(e.to);
      return tone;
    })
    .filter((x) => x.at < barLen + beat);
}

/** 특별 장면의 한 소절 (길이는 초) */
export function stinger(id: StingerId): { tones: Tone[]; length: number } {
  // 음은 조금 부드럽게 올린다(북·잡음·미끄러지는 음은 그대로)
  const tones = STINGERS[id].map((x) => (x.wave === 'noise' || x.to ? x : { ...x, attack: Math.min(0.05, x.dur / 4) }));
  return { tones, length: Math.max(...tones.map((x) => x.at + x.dur)) };
}
