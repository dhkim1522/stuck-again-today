// 배경음 내기 (Web Audio, 효과음과 같은 컨텍스트). 곡은 src/data/music.ts, 마디로 늘어놓기는 score.ts.
//
// - 화면이 setMusic으로 "지금 무슨 곡을, 어떤 모습으로"를 알려 주면, 0.5초마다 다음 한 마디를 미리 걸어 둔다(앞서 걸기 한 마디).
// - 곡이 바뀌면 옛 곡은 1.5초에 걸쳐 줄이고(잠들 때는 2초), 새 곡은 2초에 걸쳐 올린다. 같은 곡이면 장면이 바뀌어도 그대로.
// - 장소 전용 곡으로 오갈 때는 이전 곡이 닫힌 직후 짧게 새 곡을 올린다.
// - 모달(소식·생활 카드·결산·갈림길)이 떠 있으면 절반, 특별 장면의 한 소절이 나오는 동안 곡은 30%.
// - 화면을 처음 누른 뒤(sound.ts unlock)부터 나고, 창이 숨으면 멈춘다. 끄고 켜기는 이 브라우저에 기억(기본 켬).
//
// 소리 사슬: 곡마다 bus → songs(한 소절 동안 30%) → master(켬·끔, 모달 절반, MUSIC_VOLUME) → 스피커. 한 소절은 master로 바로.

import { useLayoutEffect } from 'react';
import { preferenceKey } from '../edition.ts';
import { isPlaceTheme, MUSIC_VOLUME, SONGS, type SongId, type StingerId } from '../data/music.ts';
import { barSec, barTones, loopBars, stinger, type ScoreCtx } from './score.ts';
import { audio, currentWarningEnd, duckForWarning, onAudioReady, onWarning, schedule } from './sound.ts';

const KEY = preferenceKey('bgm');
const PLAYED_KEY = preferenceKey('stinger');

let on = (() => {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
})();
const listeners = new Set<() => void>();

export function isBgmOn(): boolean {
  return on;
}

export function setBgmOn(v: boolean): void {
  on = v;
  try {
    localStorage.setItem(KEY, v ? 'on' : 'off');
  } catch {
    // 기억하지 못해도 이번 판에는 적용된다
  }
  listeners.forEach((f) => f());
  step();
}

export function onBgmChange(f: () => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}

export interface MusicScene {
  /** 지금 곡 (null이면 조용히: 잠드는 연출 중 등) */
  song: SongId | null;
  ctx: ScoreCtx;
  /** 모달이 떠 있다 (절반으로) */
  duck: boolean;
  /** 07:00 도착처럼 다음 장면 소리를 위해 바로 음악을 비운다. */
  quietNow?: boolean;
  /** 특별 장면이 나와 있다: 그 한 소절과 하루 한 번을 가리는 열쇠(예 'payday:123') */
  stinger?: { id: StingerId; key: string };
}

let want: MusicScene = { song: null, ctx: { day: 0, minute: 0 }, duck: false };
let owner: object | undefined;
let timer: ReturnType<typeof setInterval> | undefined;
let unlistenAudio: (() => void) | undefined;
let unlistenWarning: (() => void) | undefined;

/** 같은 화면의 다음 렌더와 화면 사이를 오갈 때는 곡을 재시작하지 않는다. */
export function useMusic(s: MusicScene): void {
  useLayoutEffect(() => setMusic(s));
}

function setMusic(s: MusicScene): () => void {
  const lease = {};
  owner = lease;
  want = s;
  if (!timer) {
    timer = setInterval(step, 500);
    document.addEventListener('visibilitychange', visibilityChanged);
    unlistenAudio = onAudioReady(step);
    unlistenWarning = onWarning((from, until) => {
      if (warningBus) duckForWarning(warningBus.gain, from, until);
    });
  }
  step();
  return () => queueMicrotask(() => {
    if (owner !== lease) return;
    owner = undefined;
    want = { song: null, ctx: s.ctx, duck: false };
    step();
    clearInterval(timer);
    timer = undefined;
    document.removeEventListener('visibilitychange', visibilityChanged);
    unlistenAudio?.();
    unlistenWarning?.();
  });
}

interface Playing {
  id: SongId;
  bus: GainNode;
  rain: GainNode;
  rainOn: boolean;
  nodes: Set<AudioScheduledSourceNode>;
  bar: number;
  loop: number;
  /** 다음 마디를 걸 컨텍스트 시각 */
  next: number;
}

let master: GainNode | null = null;
let songs: GainNode | null = null;
let warningBus: GainNode | null = null;
const fading = new Map<Playing, ReturnType<typeof setTimeout>>();
const placeFadeOut = 0.14;
const placeFadeIn = 0.28;
let cur: Playing | null = null;
let masterTarget = -1;
let stingerNodes: AudioScheduledSourceNode[] = [];
let stingerKey: string | undefined;
let stingerBus: GainNode | undefined;

function played(): string[] {
  try {
    return JSON.parse(localStorage.getItem(PLAYED_KEY) ?? '[]') as string[];
  } catch {
    return [];
  }
}
const playedNow: string[] = played();

function stopNodes(nodes: Iterable<AudioScheduledSourceNode>, at?: number): void {
  for (const n of nodes) {
    try {
      n.stop(at);
    } catch {
      // 이미 멈춘 소리
    }
  }
}

function ramp(p: AudioParam, c: BaseAudioContext, to: number, sec: number, from = c.currentTime): void {
  if (typeof p.cancelAndHoldAtTime === 'function') p.cancelAndHoldAtTime(from);
  else {
    const value = p.value;
    p.cancelScheduledValues(from);
    p.setValueAtTime(value, from);
  }
  p.linearRampToValueAtTime(to, from + sec);
}

function updateMasterVolume(c: AudioContext, live: boolean, sec: number): void {
  if (!master) return;
  const target = live ? MUSIC_VOLUME * (want.duck ? 0.5 : 1) : 0;
  if (target === masterTarget) return;
  ramp(master.gain, c, target, sec);
  masterTarget = target;
}

function stopSong(p: Playing, c?: AudioContext): void {
  clearTimeout(fading.get(p));
  fading.delete(p);
  const disconnect = () => {
    p.rain.disconnect();
    p.bus.disconnect();
  };
  if (!c) {
    stopNodes(p.nodes);
    disconnect();
    return;
  }
  // 설정을 끄거나 새 아침에 이르면 다음 마디까지 기다리지 않고 파형만 부드럽게 닫는다.
  ramp(p.bus.gain, c, 0, 0.02);
  stopNodes(p.nodes, c.currentTime + 0.02);
  setTimeout(disconnect, 40);
}

/** 곡을 줄이고 멈춘다 */
function fadeOut(p: Playing, c: AudioContext, sec: number): void {
  ramp(p.bus.gain, c, 0, sec);
  fading.set(p, setTimeout(() => stopSong(p), sec * 1000 + 100));
}

function startSong(id: SongId, c: AudioContext, wait: number, placeTransition: boolean): Playing {
  const bus = c.createGain();
  const rain = c.createGain();
  rain.connect(bus).connect(songs!);
  const at = c.currentTime + wait;
  const fade = placeTransition ? placeFadeIn : id === 'interlude' ? 0.35 : 2;
  bus.gain.setValueAtTime(0, c.currentTime);
  bus.gain.setValueAtTime(0, at);
  bus.gain.linearRampToValueAtTime(1, at + fade);
  return { id, bus, rain, rainOn: true, nodes: new Set(), bar: 0, loop: 0, next: at };
}

/** 다음 한 마디까지 미리 걸어 둔다 */
function fill(p: Playing, c: AudioContext): void {
  const s = SONGS[p.id];
  const len = barSec(s);
  const rainOn = !!want.ctx.rain;
  if (p.rainOn !== rainOn) {
    ramp(p.rain.gain, c, rainOn ? 1 : 0, 0.6);
    p.rainOn = rainOn;
  }
  // 창이 오래 멈췄다 돌아오면(타이머가 늦으면) 밀린 마디는 건너뛰고 지금부터
  if (p.next < c.currentTime) p.next = c.currentTime + 0.1;
  while (p.next < c.currentTime + 1.1) {
    const tones = barTones(p.id, p.bar, p.loop, want.ctx);
    const plain = schedule(c, p.bus, { tones: tones.filter(t => !t.rain) }, p.next);
    const weather = schedule(c, p.rain, { tones: tones.filter(t => t.rain) }, p.next);
    for (const n of [...plain, ...weather]) {
      p.nodes.add(n);
      n.onended = () => p.nodes.delete(n);
    }
    p.next += len;
    p.bar += 1;
    if (p.bar >= loopBars(s)) {
      p.bar = 0;
      p.loop += 1;
    }
  }
}

function visibilityChanged(): void {
  if (document.hidden) step();
  else requestAnimationFrame(step);
}

function step(): void {
  const c = audio();
  const live = on && !document.hidden;
  if (!live || want.quietNow) {
    if (cur) stopSong(cur, c ?? undefined);
    cur = null;
    for (const p of fading.keys()) stopSong(p, c ?? undefined);
  }
  const st = want.stinger;
  if ((!live || stingerKey !== st?.key) && stingerBus) {
    const out = stingerBus;
    if (c) {
      ramp(out.gain, c, 0, 0.02);
      stopNodes(stingerNodes, c.currentTime + 0.02);
      setTimeout(() => out.disconnect(), 40);
    } else {
      // 앱을 숨길 때 컨텍스트부터 멈춘 브라우저에서도 이전 한 소절을 버린다.
      out.disconnect();
      stopNodes(stingerNodes);
    }
    if (songs) ramp(songs.gain, out.context, 1, 0.15);
    stingerNodes = [];
    stingerKey = undefined;
    stingerBus = undefined;
  }
  if (!c) return;
  if (!master || !songs || !warningBus) {
    warningBus = c.createGain();
    warningBus.connect(c.destination);
    master = c.createGain();
    master.gain.value = 0;
    master.connect(warningBus);
    songs = c.createGain();
    songs.connect(master);
    if (currentWarningEnd() > c.currentTime) duckForWarning(warningBus.gain, c.currentTime, currentWarningEnd());
  }
  if (document.hidden) ramp(warningBus.gain, c, 1, 0.1);
  updateMasterVolume(c, live, live ? 0.4 : 0.15);
  const song = live && !want.quietNow ? want.song : null;
  if ((cur?.id ?? null) !== song) {
    const previous = cur;
    const placeTransition = isPlaceTheme(previous?.id ?? null) || isPlaceTheme(song) || [...fading.keys()].some(p => isPlaceTheme(p.id));
    if (placeTransition) for (const p of fading.keys()) stopSong(p, c);
    if (previous) fadeOut(previous, c, placeTransition ? placeFadeOut : song == null ? 2 : 1.5);
    const wait = placeTransition && previous ? placeFadeOut + 0.02 : previous && song !== 'interlude' ? 1 : 0.1;
    cur = song ? startSong(song, c, wait, placeTransition) : null;
  }
  if (cur) fill(cur, c);

  // 특별 장면의 한 소절은 보여 주는 동안 하루에 한 번.
  if (live && st && !playedNow.includes(st.key)) {
    playedNow.push(st.key);
    try {
      localStorage.setItem(PLAYED_KEY, JSON.stringify(playedNow.slice(-12)));
    } catch {
      // 기억하지 못하면 다시 열 때 한 번 더 들린다
    }
    const { tones, length } = stinger(st.id);
    const at = c.currentTime + 0.3;
    stingerKey = st.key;
    stingerBus = c.createGain();
    stingerBus.connect(master);
    stingerNodes = schedule(c, stingerBus, { tones }, at);
    ramp(songs.gain, c, 0.3, 0.3);
    songs.gain.setValueAtTime(0.3, at + length);
    songs.gain.linearRampToValueAtTime(1, at + length + 1.5);
  }
}
