// 효과음 내기 (Web Audio). 소리 모양은 src/data/sounds.ts. 배경음(music.ts)도 같은 컨텍스트를 쓴다.
// 브라우저는 화면을 한 번 누르기 전에는 소리를 막는다. 그래서 처음 누를 때 unlock()으로 연다.
// 끄고 켜기(설정의 효과음)는 이 브라우저에만 기억한다. 배경음은 따로 끄고 켠다.

import { preferenceKey } from '../edition.ts';
import { MASTER_VOLUME, SOUNDS, type SoundDef, type SoundId } from '../data/sounds.ts';

const KEY = preferenceKey('sound');
let ctx: AudioContext | null = null;
/** 컨텍스트마다 쉬익 소리 한 벌 (검사용 OfflineAudioContext도 소리마다 새로 만들지 않게) */
const noises = new WeakMap<BaseAudioContext, AudioBuffer>();
let muted = (() => {
  try {
    return localStorage.getItem(KEY) === 'off';
  } catch {
    return false;
  }
})();
const listeners = new Set<() => void>();

export function isMuted(): boolean {
  return muted;
}

export function setMuted(v: boolean): void {
  muted = v;
  try {
    localStorage.setItem(KEY, v ? 'off' : 'on');
  } catch {
    // 기억하지 못해도 이번 판에는 적용된다
  }
  if (v) stopAll();
  listeners.forEach((f) => f());
}

export function onMuteChange(f: () => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}

/** 소리를 낼 수 있는 컨텍스트 (아직 화면을 누르지 않았으면 null) */
export function audio(): AudioContext | null {
  return ctx && ctx.state === 'running' ? ctx : null;
}

const ready = new Set<() => void>();

/** 소리가 막 나기 시작했을 때(첫 누름으로 컨텍스트가 깨어났을 때) 부른다. 배경음이 0.5초를 기다리지 않고 바로 걸게 */
export function onAudioReady(f: () => void): () => void {
  ready.add(f);
  return () => ready.delete(f);
}

/** 화면을 누를 때마다 부른다 (이미 열려 있으면 아무것도 안 함) */
export function unlock(): void {
  if (ctx?.state === 'running') return;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    ctx.onstatechange = () => {
      if (ctx?.state === 'running') ready.forEach((f) => f());
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopAll();
    });
  }
  // 아이폰 사파리는 누르는 그 순간에 무언가를 틀어야 열리는 일이 있어 소리 없는 한 칸을 튼다
  try {
    const s = ctx.createBufferSource();
    s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    s.connect(ctx.destination);
    s.start();
  } catch {
    // 못 틀어도 resume으로 열린다
  }
  if (ctx.state !== 'running') void ctx.resume().catch(() => {});
}

function noiseBuffer(c: BaseAudioContext): AudioBuffer {
  const b = c.createBuffer(1, Math.floor(c.sampleRate * 0.5), c.sampleRate);
  const d = b.getChannelData(0);
  // 8비트 느낌: 몇 샘플씩 같은 값을 유지하는 거친 쉬익
  for (let i = 0; i < d.length; i += 4) d.fill(Math.random() * 2 - 1, i, i + 4);
  return b;
}

/** 한 소리를 t0(초, 그 컨텍스트 시각)에 시작하도록 걸어 둔다. 미리 듣기·검사에서도 쓴다 */
export function schedule(c: BaseAudioContext, out: AudioNode, def: SoundDef, t0: number): AudioScheduledSourceNode[] {
  const nodes: AudioScheduledSourceNode[] = [];
  for (const tone of def.tones) {
    const start = t0 + tone.at;
    const end = start + tone.dur;
    const g = c.createGain();
    // 처음 값이 1이면 음이 칸 사이에서 시작할 때 한 칸이 튄다(배경음에서 잰 것). 0에서 시작한다
    g.gain.value = 0;
    const peak = tone.vol * MASTER_VOLUME;
    // 딸깍 소리가 나지 않게 짧게(음 길이의 1/10, 4~15ms) 올렸다가, 끝까지 줄인다
    const attack = tone.attack ?? Math.min(0.015, Math.max(0.004, tone.dur / 10));
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peak, start + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    g.connect(out);
    let src: AudioScheduledSourceNode;
    if (tone.wave === 'noise') {
      const s = c.createBufferSource();
      let buf = noises.get(c);
      if (!buf) noises.set(c, (buf = noiseBuffer(c)));
      s.buffer = buf;
      s.loop = true;
      src = s;
    } else {
      const o = c.createOscillator();
      o.type = tone.wave;
      o.frequency.setValueAtTime(tone.freq, start);
      if (tone.to) o.frequency.linearRampToValueAtTime(tone.to, end);
      src = o;
    }
    src.connect(g);
    src.start(start);
    src.stop(end + 0.02);
    nodes.push(src);
  }
  return nodes;
}

const playing = new Set<AudioScheduledSourceNode>();

function stopAll(): void {
  for (const n of playing) {
    try {
      n.stop();
    } catch {
      // 이미 멈춘 소리
    }
  }
  playing.clear();
}

/** 한 번 낸다. 멈추는 함수를 돌려준다 */
export function play(id: SoundId): () => void {
  const def: SoundDef = SOUNDS[id];
  return playFor(id, def.period ?? 1);
}

/** 되풀이하는 소리(알람)를 seconds초 동안. 멈추는 함수를 돌려준다 */
export function playFor(id: SoundId, seconds: number): () => void {
  const def: SoundDef = SOUNDS[id];
  const c = audio();
  if (muted || !c || document.hidden || seconds <= 0) return () => {};
  const period = def.period ?? seconds;
  const mine: AudioScheduledSourceNode[] = [];
  const start = c.currentTime + 0.01;
  for (let at = 0; at < seconds; at += period) {
    for (const n of schedule(c, c.destination, def, start + at)) {
      mine.push(n);
      playing.add(n);
      n.onended = () => playing.delete(n);
    }
  }
  return () => {
    for (const n of mine) {
      if (!playing.delete(n)) continue;
      try {
        n.stop();
      } catch {
        // 이미 멈춘 소리
      }
    }
  };
}
