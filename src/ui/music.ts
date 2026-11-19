// 배경음 내기 (Web Audio, 효과음과 같은 컨텍스트). 곡은 src/data/music.ts, 마디로 늘어놓기는 score.ts.
//
// - 화면이 setMusic으로 "지금 무슨 곡을, 어떤 모습으로"를 알려 주면, 0.5초마다 다음 한 마디를 미리 걸어 둔다(앞서 걸기 한 마디).
// - 곡이 바뀌면 옛 곡은 1.5초에 걸쳐 줄이고(잠들 때는 2초), 새 곡은 2초에 걸쳐 올린다. 같은 곡이면 장면이 바뀌어도 그대로.
// - 모달(소식·생활 카드·결산·갈림길)이 떠 있으면 절반, 특별 장면의 한 소절이 나오는 동안 곡은 30%.
// - 화면을 처음 누른 뒤(sound.ts unlock)부터 나고, 창이 숨으면 멈춘다. 끄고 켜기는 이 브라우저에 기억(기본 켬).
//
// 소리 사슬: 곡마다 bus → songs(한 소절 동안 30%) → master(켬·끔, 모달 절반, MUSIC_VOLUME) → 스피커. 한 소절은 master로 바로.

import { MUSIC_VOLUME, SONGS, type SongId, type StingerId } from '../data/music.ts';
import { barSec, barTones, loopBars, stinger, type ScoreCtx } from './score.ts';
import { audio, onAudioReady, schedule } from './sound.ts';

const KEY = 'stuck-again-today:bgm';
const PLAYED_KEY = 'stuck-again-today:stinger';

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
  /** 특별 장면이 나와 있다: 그 한 소절과 하루 한 번을 가리는 열쇠(예 'payday:123') */
  stinger?: { id: StingerId; key: string };
}

let want: MusicScene = { song: null, ctx: { day: 0, minute: 0 }, duck: false };
let timer: ReturnType<typeof setInterval> | null = null;

/** 화면이 지금 모습을 알려 준다 (렌더마다 불러도 된다) */
export function setMusic(s: MusicScene): void {
  want = s;
  if (!timer && typeof window !== 'undefined') {
    timer = setInterval(step, 500);
    document.addEventListener('visibilitychange', step);
    onAudioReady(step);
  }
}

interface Playing {
  id: SongId;
  bus: GainNode;
  nodes: Set<AudioScheduledSourceNode>;
  bar: number;
  loop: number;
  /** 다음 마디를 걸 컨텍스트 시각 */
  next: number;
}

let master: GainNode | null = null;
let songs: GainNode | null = null;
let cur: Playing | null = null;
let masterTarget = -1;
let stingerNodes: AudioScheduledSourceNode[] = [];

function played(): string[] {
  try {
    return JSON.parse(localStorage.getItem(PLAYED_KEY) ?? '[]') as string[];
  } catch {
    return [];
  }
}
const playedNow: string[] = played();

function stopNodes(nodes: Iterable<AudioScheduledSourceNode>): void {
  for (const n of nodes) {
    try {
      n.stop();
    } catch {
      // 이미 멈춘 소리
    }
  }
}

function ramp(p: AudioParam, c: BaseAudioContext, to: number, sec: number, from = c.currentTime): void {
  p.cancelScheduledValues(from);
  p.setValueAtTime(p.value, from);
  p.linearRampToValueAtTime(to, from + sec);
}

function updateMasterVolume(c: AudioContext, live: boolean, sec: number): void {
  if (!master) return;
  const target = live ? MUSIC_VOLUME * (want.duck ? 0.5 : 1) : 0;
  if (target === masterTarget) return;
  ramp(master.gain, c, target, sec);
  masterTarget = target;
}

/** 방송이 시작되면 다음 마디를 예약하는 틱을 기다리지 않고 곡부터 줄인다 */
export function duckForBroadcast(): void {
  const c = audio();
  if (c && on && !document.hidden) updateMasterVolume(c, true, 0.12);
}

/** 곡을 줄이고 멈춘다 */
function fadeOut(p: Playing, c: AudioContext, sec: number): void {
  ramp(p.bus.gain, c, 0, sec);
  setTimeout(() => {
    stopNodes(p.nodes);
    p.bus.disconnect();
  }, sec * 1000 + 100);
}

function startSong(id: SongId, c: AudioContext, wait: number): Playing {
  const bus = c.createGain();
  bus.connect(songs!);
  const at = c.currentTime + wait;
  bus.gain.setValueAtTime(0, c.currentTime);
  bus.gain.setValueAtTime(0, at);
  bus.gain.linearRampToValueAtTime(1, at + 2);
  return { id, bus, nodes: new Set(), bar: 0, loop: 0, next: at };
}

/** 다음 한 마디까지 미리 걸어 둔다 */
function fill(p: Playing, c: AudioContext): void {
  const s = SONGS[p.id];
  const len = barSec(s);
  // 창이 오래 멈췄다 돌아오면(타이머가 늦으면) 밀린 마디는 건너뛰고 지금부터
  if (p.next < c.currentTime) p.next = c.currentTime + 0.1;
  while (p.next < c.currentTime + len + 0.6) {
    for (const n of schedule(c, p.bus, { tones: barTones(p.id, p.bar, p.loop, want.ctx) }, p.next)) {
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

function step(): void {
  const c = audio();
  if (!c) return;
  if (!master || !songs) {
    master = c.createGain();
    master.gain.value = 0;
    master.connect(c.destination);
    songs = c.createGain();
    songs.connect(master);
  }
  const live = on && !document.hidden;
  updateMasterVolume(c, live, live ? 0.4 : 0.15);
  const song = live ? want.song : null;
  if ((cur?.id ?? null) !== song) {
    const had = !!cur;
    if (cur) fadeOut(cur, c, !live ? 0.2 : song == null ? 2 : 1.5);
    cur = song ? startSong(song, c, had ? 1 : 0.1) : null;
  }
  if (cur) fill(cur, c);

  // 특별 장면의 한 소절: 그 장면이 처음 나올 때 하루 한 번
  if (!live && stingerNodes.length) {
    stopNodes(stingerNodes);
    stingerNodes = [];
  }
  const st = want.stinger;
  if (live && st && !playedNow.includes(st.key)) {
    playedNow.push(st.key);
    try {
      localStorage.setItem(PLAYED_KEY, JSON.stringify(playedNow.slice(-12)));
    } catch {
      // 기억하지 못하면 다시 열 때 한 번 더 들린다
    }
    const { tones, length } = stinger(st.id);
    const at = c.currentTime + 0.3;
    stingerNodes = schedule(c, master, { tones }, at);
    ramp(songs.gain, c, 0.3, 0.3);
    songs.gain.setValueAtTime(0.3, at + length);
    songs.gain.linearRampToValueAtTime(1, at + length + 1.5);
  }
}
