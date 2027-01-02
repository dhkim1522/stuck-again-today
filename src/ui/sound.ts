// 효과음 내기 (Web Audio). 소리 모양은 src/data/sounds.ts. 배경음(music.ts)도 같은 컨텍스트를 쓴다.
// 브라우저는 화면을 한 번 누르기 전에는 소리를 막는다. 그래서 처음 누를 때 unlock()으로 연다.
// 끄고 켜기(설정의 효과음)는 이 브라우저에만 기억한다. 배경음은 따로 끄고 켠다.

import { preferenceKey } from '../edition.ts';
import { MASTER_VOLUME, SOUNDS, type SoundDef, type SoundId } from '../data/sounds.ts';

const KEY = preferenceKey('sound');
const PLAYED_KEY = preferenceKey('first-cues');
const played = new Set<string>();

try {
  const saved: unknown = JSON.parse(localStorage.getItem(PLAYED_KEY) ?? '[]');
  if (Array.isArray(saved)) for (const key of saved) if (typeof key === 'string') played.add(key);
} catch {
  // 저장을 읽지 못해도 이번 방문 동안은 한 번만 재생한다.
}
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
      else stopAll();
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

function noiseBuffer(c: BaseAudioContext, random: () => number): AudioBuffer {
  const b = c.createBuffer(1, Math.floor(c.sampleRate * 0.5), c.sampleRate);
  const d = b.getChannelData(0);
  // 8비트 느낌: 몇 샘플씩 같은 값을 유지하는 거친 쉬익
  for (let i = 0; i < d.length; i += 4) d.fill(random() * 2 - 1, i, i + 4);
  return b;
}

/** 한 소리를 t0(초, 그 컨텍스트 시각)에 시작하도록 걸어 둔다. 미리 듣기·검사에서도 쓴다 */
export function schedule(c: BaseAudioContext, out: AudioNode, def: SoundDef, t0: number, random = Math.random): AudioScheduledSourceNode[] {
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
    const releaseAt = tone.release === undefined ? start + attack : end - tone.release;
    if (tone.release !== undefined) g.gain.setValueAtTime(peak, releaseAt);
    if (tone.softDecay) g.gain.linearRampToValueAtTime(0.0001, end);
    else g.gain.exponentialRampToValueAtTime(0.0001, end);
    g.connect(out);
    let src: AudioScheduledSourceNode;
    let filter: BiquadFilterNode | undefined;
    let startSource: () => void;
    if (tone.wave === 'noise') {
      const s = c.createBufferSource();
      let buf = noises.get(c);
      if (!buf) noises.set(c, (buf = noiseBuffer(c, random)));
      s.buffer = buf;
      s.loop = true;
      src = s;
      if (tone.noiseFilter) {
        filter = c.createBiquadFilter();
        filter.type = tone.noiseFilter.type;
        filter.frequency.value = tone.noiseFilter.freq;
        filter.Q.value = tone.noiseFilter.q;
      }
      const offset = filter ? random() * buf.duration : 0;
      startSource = () => s.start(start, offset);
    } else {
      const o = c.createOscillator();
      o.type = tone.wave;
      o.frequency.setValueAtTime(tone.freq, start);
      if (tone.to) o.frequency.linearRampToValueAtTime(tone.to, end);
      src = o;
      startSource = () => o.start(start);
    }
    if (filter) src.connect(filter).connect(g);
    else src.connect(g);
    src.addEventListener('ended', () => {
      src.disconnect();
      filter?.disconnect();
      g.disconnect();
    }, { once: true });
    startSource();
    src.stop(end + 0.02);
    nodes.push(src);
  }
  return nodes;
}

// 재생 중 경고가 끼어들면 일반 알림은 줄여 끝내고, 확정음은 작게 남긴다.
export function duckForWarning(gain: AudioParam, from: number, until: number): void {
  gain.cancelScheduledValues(from);
  gain.setValueAtTime(gain.value, from);
  gain.linearRampToValueAtTime(0.32, from + 0.025);
  gain.setValueAtTime(0.32, Math.max(until, from + 0.025));
  gain.linearRampToValueAtTime(1, Math.max(until, from + 0.025) + 0.18);
}

const warningListeners = new Set<(from: number, until: number) => void>();
let warningUntil = 0;

export function onWarning(f: (from: number, until: number) => void): () => void {
  warningListeners.add(f);
  return () => warningListeners.delete(f);
}

export function currentWarningEnd(): number {
  return warningUntil;
}

type Priority = 'warning' | 'confirmation' | 'notice' | 'transition' | 'scene' | 'interaction';

function priorityOf(id: SoundId): Priority {
  if (id === 'breaking' || id === 'marginCall') return 'warning';
  if (id === 'buy' || id === 'sell' || id === 'payment' || id === 'income' || id === 'settle' || id === 'recoverySettle' ||
      id === 'savingPlan' || id === 'fitting' || id === 'shopPaid' || id === 'bigGain' || id === 'bigLoss') return 'confirmation';
  if (id === 'sleep' || id === 'dawn' || id === 'alarm') return 'transition';
  // 질주와 출발 신호, 셔터와 입금처럼 같은 순간에도 각 소리가 들린다.
  if (id === 'shopClose' || id === 'driveStart' || id === 'driveRain' || id === 'raceCrowd' || id === 'gallop') return 'scene';
  if (id === 'notebookOpen' || id === 'lifeTab' || id === 'raceFinish' || id === 'hanger') return 'interaction';
  return 'notice';
}

interface PlayingCue {
  id: SoundId;
  priority: Priority;
  end: number;
  bus: GainNode;
  stop: () => void;
}

const playing = new Set<PlayingCue>();
const cueGap = 0.025;

function stopAll(): void {
  for (const cue of playing) cue.stop();
  warningUntil = 0;
}

export function cueLength(def: SoundDef): number {
  return Math.max(...def.tones.map(tone => tone.at + tone.dur));
}

export function afterCue(now: number, end: number): number {
  return Math.max(now, end + cueGap);
}

/** 한 번 낸다. 멈추는 함수를 돌려준다 */
export function play(id: SoundId): () => void {
  const def: SoundDef = SOUNDS[id];
  return playFor(id, def.period ?? 1);
}

/** 다시 열린 결과 화면이 같은 거래일의 확정음을 내지 않도록 소리 설정과 함께 기억한다. */
export function playOnce(id: SoundId, recordKey: string): void {
  if (played.has(recordKey)) return;
  played.add(recordKey);
  if (played.size > 32) played.delete(played.values().next().value!);
  try {
    localStorage.setItem(PLAYED_KEY, JSON.stringify([...played]));
  } catch {
    // 이번 방문 동안은 기억한다.
  }
  play(id);
}

/** 되풀이하는 소리(알람)를 seconds초 동안. 멈추는 함수를 돌려준다 */
export function playFor(id: SoundId, seconds: number): () => void {
  const c = audio();
  if (muted || !c || document.hidden || seconds <= 0) return () => {};

  const def: SoundDef = SOUNDS[id];
  const priority = priorityOf(id);
  const now = c.currentTime;
  let start = now + 0.01;
  const active = [...playing].filter(cue => cue.end > now && cue.priority !== 'transition');
  if (
    (priority === 'notice' && active.some(cue => cue.priority === 'notice' || cue.priority === 'warning' || cue.priority === 'confirmation')) ||
    (priority === 'interaction' && active.some(cue => cue.priority === 'warning' || cue.priority === 'confirmation')) ||
    (priority === 'scene' && active.some(cue => cue.priority === 'warning'))
  ) return () => {};
  for (const cue of active) {
    if (cue.priority === 'warning' && (priority === 'confirmation' || priority === 'warning') ||
        cue.priority === 'confirmation' && priority === 'confirmation') {
      start = afterCue(start, cue.end);
    }
    const brief = cue.priority === 'notice' || cue.priority === 'interaction';
    if (
      (priority === 'warning' && (brief || cue.priority === 'scene')) ||
      (priority === 'confirmation' && brief) ||
      (priority === 'interaction' && cue.priority === 'interaction') ||
      (priority === 'scene' && cue.id === id)
    ) cue.stop();
  }

  const period = def.period ?? seconds;
  const end = start + (Math.ceil(seconds / period) - 1) * period + cueLength(def);
  if (priority === 'warning') {
    warningUntil = end;
    for (const cue of playing) {
      if (cue.priority === 'confirmation' && cue.end > start) duckForWarning(cue.bus.gain, now, end);
    }
    warningListeners.forEach(f => f(now, end));
  }

  const bus = c.createGain();
  bus.connect(c.destination);
  const nodes = new Set<AudioScheduledSourceNode>();
  const cue: PlayingCue = {
    id,
    priority,
    end,
    bus,
    stop: () => {
      if (!playing.delete(cue)) return;
      const now = c.currentTime;
      const audible = c.state === 'running';
      const release = audible ? now + 0.015 : now;
      if (audible) {
        bus.gain.cancelScheduledValues(now);
        bus.gain.setValueAtTime(bus.gain.value, now);
        bus.gain.linearRampToValueAtTime(0, release);
      } else bus.disconnect();
      for (const n of nodes) {
        try {
          n.stop(release);
        } catch {
          // 이미 끝난 음의 ended 이벤트가 아직 오지 않을 수 있다.
        }
      }
    },
  };
  playing.add(cue);
  for (let offset = 0; offset < seconds; offset += period) {
    for (const n of schedule(c, bus, def, start + offset)) {
      nodes.add(n);
      n.addEventListener('ended', () => {
        nodes.delete(n);
        if (nodes.size === 0) {
          playing.delete(cue);
          bus.disconnect();
        }
      }, { once: true });
    }
  }
  return cue.stop;
}
