// 배경음 악보가 말이 되는지 본다. 실제 크기·딸깍은 src/tools/soundcheck.ts로 잰다.
import { describe, expect, it } from 'vitest';
import { SONGS, STINGERS, hz, isPlaceTheme, midi, type SongId } from '../data/music.ts';
import { barSec, barTones, chord, loopBars, parseMelody, songAt, stinger } from './score.ts';

const IDS = Object.keys(SONGS) as SongId[];
const at = (id: SongId) => ({
  lobby: 7 * 60, morning: 7 * 60 + 30, office: 15 * 60, evening: 18 * 60 + 20,
  home: 20 * 60, ending: 20 * 60, weekend: 11 * 60, interlude: 20 * 60, racecourse: 11 * 60, boutique: 20 * 60,
})[id];
const kick = (xs: ReturnType<typeof barTones>) => xs.some(x => x.to === 45 || x.to === 62);
const pitch = (xs: ReturnType<typeof barTones>, note: string) =>
  xs.some(x => x.at < 0.02 && Math.abs(x.freq - hz(note)) < hz(note) * 0.002);

describe('배경음 악보', () => {
  it('시간대마다 곡: 아침 07~08, 회사 08~18, 퇴근길 18~19, 밤의 집 19~02', () => {
    expect(songAt(7 * 60)).toBe('morning');
    expect(songAt(7 * 60 + 59)).toBe('morning');
    expect(songAt(8 * 60)).toBe('office');
    expect(songAt(17 * 60 + 59)).toBe('office');
    expect(songAt(18 * 60)).toBe('evening');
    expect(songAt(19 * 60)).toBe('home');
    expect(songAt(25 * 60 + 30)).toBe('home');
  });

  it('음 이름과 화음', () => {
    expect(midi('C4')).toBe(60);
    expect(midi('F#5')).toBe(78);
    expect(midi('Bb4')).toBe(70);
    expect(chord('Am9')).toEqual({ root: 9, tones: [0, 3, 7, 10, 14] });
    expect(chord('Ebmaj7').root).toBe(3);
    expect(chord('F#m7').root).toBe(6);
    expect(() => chord('Xm7')).toThrow();
  });

  it('멜로디 글: - 는 늘이고 . 은 쉰다', () => {
    const n = parseMelody('E5 - - . | D5 C5 A4 .');
    expect(n[0]).toEqual({ bar: 0, beat: 0, note: midi('E5'), len: 3 });
    expect(n.length).toBe(4);
    expect(n[3]).toMatchObject({ bar: 1, beat: 2, note: midi('A4') });
  });

  it('긴 곡과 회고 곡의 모든 마디에서 음과 길이가 말이 된다', () => {
    for (const id of IDS) {
      const s = SONGS[id];
      const loop = loopBars(s) * barSec(s);
      expect(loop, id).toBeGreaterThanOrEqual(isPlaceTheme(id) ? 55 : id === 'interlude' ? 80 : 85);
      expect(loop, id).toBeLessThan(135);
      for (let b = 0; b < loopBars(s); b++) {
        for (const x of barTones(id, b, 0, { day: 5, minute: at(id), melody: 'on' })) {
          expect(Number.isFinite(x.freq) && Number.isFinite(x.at) && x.dur > 0, `${id} ${b}`).toBe(true);
          expect(x.at).toBeGreaterThanOrEqual(0);
          expect(x.at).toBeLessThan(barSec(s) + 0.2);
          expect(x.vol).toBeLessThanOrEqual(0.6);
          if (x.wave === 'square') expect(x.vol, `${id} 사각파는 작게`).toBeLessThanOrEqual(0.14);
        }
      }
    }
  });

  it('경마장과 옷장 상점은 첫 선율과 리듬을 날씨·깊은 밤에도 유지하고 쉼 없이 돈다', () => {
    for (const [id, lead] of [['racecourse', 'D5'], ['boutique', 'C5']] as const) {
      const ctx = { day: 8, minute: 15 * 60 };
      const badWeather = { ...ctx, minute: 25 * 60, bad: true, rain: true, snow: true, settling: true };
      for (const loop of [0, 1]) {
        const theme = barTones(id, 0, loop, ctx);
        expect(pitch(theme, lead), id).toBe(true);
        expect(kick(theme), id).toBe(true);
        for (let bar = 0; bar < loopBars(SONGS[id]); bar++) {
          const tones = barTones(id, bar, loop, ctx);
          expect(tones.some(tone => tone.wave !== 'noise'), `${id} ${bar}`).toBe(true);
          expect(barTones(id, bar, loop, badWeather), `${id} ${bar}`).toEqual(tones);
        }
      }
    }
  });

  it('같은 날·같은 바퀴면 같은 음, 멜로디는 바퀴마다 절반쯤', () => {
    const c = { day: 9, minute: 20 * 60 };
    expect(barTones('home', 3, 1, c)).toEqual(barTones('home', 3, 1, c));
    const melodySecs = (loop: number) =>
      [0, 8, 16, 24].filter(b => pitch(barTones('home', b, loop, c), b === 16 ? 'Eb4' : 'G4')).length;
    const counts = Array.from({ length: 40 }, (_, i) => melodySecs(i));
    const avg = counts.reduce((a, b) => a + b, 0) / counts.length;
    expect(avg).toBeGreaterThan(1.2);
    expect(avg).toBeLessThan(2.8);
  });

  it('회사 곡은 오전·점심·오후·정규장 마감 뒤 악기와 박자를 달리한다', () => {
    const office = (minute: number, loop = 0) => barTones('office', 0, loop, { day: 1, minute, melody: 'on' });
    const morning = office(10 * 60);
    const lunch = office(12 * 60 + 30);
    const afternoon = office(14 * 60);
    const close = office(15 * 60 + 30);
    expect(kick(morning)).toBe(true);
    expect(kick(lunch)).toBe(false);
    expect(kick(afternoon)).toBe(true);
    expect(kick(close)).toBe(false);
    expect(Math.max(...morning.map(x => x.freq))).toBeLessThan(Math.max(...afternoon.map(x => x.freq)));
    expect(close).toHaveLength(close.filter(x => x.freq < 200 || x.freq === 0).length + 3);
    expect(close.length).toBeLessThan(lunch.length);
    expect(pitch(office(14 * 60, 1), 'E5')).toBe(true);
    expect(pitch(afternoon, 'E5')).toBe(false);
  });

  it('로비와 집에서는 첫 선율이 나고 결산과 깊은 밤에는 음악이 엷어진다', () => {
    const home = (minute: number, options = {}) => barTones('home', 0, 0, { day: 5, minute, ...options });
    expect(pitch(barTones('lobby', 0, 0, { day: 1, minute: 7 * 60 }), 'G5')).toBe(true);
    expect(pitch(home(19 * 60), 'G4')).toBe(true);
    expect(kick(home(19 * 60))).toBe(true);
    expect(kick(home(20 * 60, { settling: true }))).toBe(false);
    expect(pitch(home(19 * 60, { bad: true }), 'G4')).toBe(false);
    expect(pitch(home(25 * 60 + 10, { melody: 'on' }), 'G4')).toBe(false);
  });

  it('비 오는 퇴근길은 북 대신 빗소리, 물린 날은 멜로디 없이', () => {
    const rain = barTones('evening', 0, 0, { day: 1, minute: 18 * 60 + 10, rain: true, melody: 'on' });
    expect(rain.some((x) => x.to === 45)).toBe(false);
    expect(rain.filter((x) => x.wave === 'noise' && x.dur === 0.5).length).toBe(8);
    const bad = barTones('evening', 0, 0, { day: 1, minute: 18 * 60 + 10, bad: true, melody: 'on' });
    expect(bad.some((x) => x.wave === 'triangle' && x.vol > 0.15 && x.freq > 300)).toBe(false);
  });

  it('비 오는 로비에서는 마디에 옅은 빗소리만 더한다', () => {
    const ctx = { day: 1, minute: 7 * 60 };
    const dry = barTones('lobby', 0, 0, ctx);
    const rainy = barTones('lobby', 0, 0, { ...ctx, rain: true });
    const rain = rainy.filter(tone => tone.rain);
    expect(rainy.filter(tone => !tone.rain)).toEqual(dry);
    expect(rain).toHaveLength(8);
    const opening = barTones('lobby', 0, 0, { ...ctx, opening: true });
    expect(opening.length).toBeLessThan(dry.length);
    expect(pitch(opening, 'G5')).toBe(true);
    const evening = barTones('evening', 0, 0, { ...ctx, rain: true }).filter((tone) => tone.wave === 'noise' && tone.dur === 0.5);
    expect(rain.every((tone) => tone.wave === 'noise' && tone.dur === 0.5 && tone.vol < evening[0]!.vol)).toBe(true);
  });

  it('특별 장면의 한 소절은 짧다 (3~8초)', () => {
    for (const id of Object.keys(STINGERS) as (keyof typeof STINGERS)[]) {
      const { length } = stinger(id);
      expect(length, id).toBeGreaterThan(3);
      expect(length, id).toBeLessThan(8);
    }
  });
});
