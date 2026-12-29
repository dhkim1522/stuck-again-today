import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import storeCounter from '../assets/redesign/scenes/storeCounter.png';
import type { SeasonId, WeatherId } from '../data/conditions.ts';
import { SIDE_JOBS, type SideJobKind } from '../data/sideJobs.ts';
import { SIDE_JOB_WAGES } from '../data/sideJobWages.ts';
import { formatMinute } from '../engine/clock.ts';
import type { ActiveSideJob } from '../engine/hourlySideJob.ts';
import { storeCounterScene } from '../engine/scenes.ts';
import { sideJobWageAfter } from '../engine/sideJobWages.ts';
import { useBackStep } from './backstep.ts';
import { keepTabInside } from './dialogFocus.ts';
import type { ChoiceReceipt } from './game.ts';
import { SceneClock } from './SceneClock.tsx';
import { clearNightCarImage, pixelDesignImage } from './sceneRedesign.ts';
import { hourlyShiftFrame, paintShift, SHIFT_ART, shiftFrame } from './shiftMotion.ts';
import { play } from './sound.ts';
import { ActionButton } from './UiChrome.tsx';
import './shift-scene.css';

const rainyNightCarImage = import.meta.env.BASE_URL + 'assets/designated-driver-night.webp';
const realMsPerMinute = 1_000 / SIDE_JOB_WAGES.gameMinutesPerSecond;
const checkpointEveryMs = 1_000;

type ShiftSceneProps = { kind: SideJobKind; season: SeasonId; weather: WeatherId; date: string } & (
  | { receipt: ChoiceReceipt; elapsedMs?: number; onDone: () => void }
  | { active: ActiveSideJob; playStartSound: boolean; onCheckpoint: (elapsedMs: number) => Promise<boolean>; onClockOut: (elapsedMs: number) => Promise<void> }
);

export function ShiftScene(props: ShiftSceneProps) {
  const { kind, season, weather, date } = props;
  const rain = weather === 'rain';
  const job = SIDE_JOBS[kind];
  const startMinute = 'active' in props ? props.active.from.minute : props.receipt.from.minute;
  // 가게 알바는 퇴근길 편의점과 같은 가게다. 그 시각·계절·날씨의 계산대 그림을 쓰고, 파일이 없으면 원본 그림으로 물러난다
  const art = kind === 'shopShift' ? pixelDesignImage(storeCounterScene(season, weather, startMinute)) ?? storeCounter
    : rain ? rainyNightCarImage : clearNightCarImage;
  const modal = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const elapsedLabel = useRef<HTMLSpanElement>(null);
  const initialProps = useRef(props);
  const latest = useRef(props);
  latest.current = props;
  const hourly = 'active' in props;
  const fromMinute = hourly ? props.active.from.minute : props.receipt.from.minute;
  const [minute, setMinute] = useState(() => hourly
    ? hourlyShiftFrame(props.active.elapsedMs, fromMinute, jobDuration(fromMinute)).minute
    : shiftFrame(props.elapsedMs ?? 0, job.sceneMs, props.receipt).minute);
  const settlementAt = useRef<number | undefined>(undefined);
  const settling = useRef(false);
  const [pending, setPending] = useState(false);

  // 이미 표시된 분을 읽어 다음 프레임과 퇴근 입력이 겹쳐도 같은 시각으로 정산한다.
  const displayedElapsed = () => Number(elapsedLabel.current?.dataset.elapsedMs ?? 0);
  const clockOut = useRef(() => {});
  clockOut.current = () => {
    const current = latest.current;
    if (!('active' in current) || settling.current || document.hidden) return;
    const elapsed = settlementAt.current ?? displayedElapsed();
    settlementAt.current = elapsed;
    settling.current = true;
    setMinute(current.active.from.minute + elapsed / realMsPerMinute);
    setPending(true);
    const allowRetry = () => {
      settling.current = false;
      setPending(false);
    };
    void current.onClockOut(elapsed).then(allowRetry, allowRetry);
  };

  // 이미 수락한 부업은 뒤로 가기와 Escape로 닫히지 않는다.
  useBackStep(true, 5, () => false, true);
  useLayoutEffect(() => modal.current?.focus({ preventScroll: true }), []);

  useEffect(() => {
    const initial = initialProps.current;
    const active = 'active' in initial ? initial.active : undefined;
    const receipt = 'receipt' in initial ? initial.receipt : undefined;
    const backdrop = image.current!;
    const context = canvas.current?.getContext('2d');
    const duration = active ? jobDuration(active.from.minute) : job.sceneMs;
    let resumeElapsed = 'active' in initial ? initial.active.elapsedMs : initial.elapsedMs ?? 0;
    const wallStart = Date.now() - resumeElapsed;
    let started: number | undefined;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame: number | undefined;
    let finished = false;
    let lastIndex = -1;
    let lastMinute: number | undefined;
    let lastSaved = resumeElapsed;
    let saving = false;
    let deferredCheckpoint = false;
    let audioStarted = document.hidden || motion.matches || resumeElapsed > 0 ||
      ('active' in initial && !initial.playStartSound);
    let sounds: (() => void)[] = [];

    function checkpoint(force = false) {
      const current = latest.current;
      if (!('active' in current) || finished || (!force && settlementAt.current !== undefined)) return;
      const elapsed = settlementAt.current ?? displayedElapsed();
      if (elapsed <= lastSaved || (!force && elapsed - lastSaved < checkpointEveryMs)) return;
      if (saving) {
        deferredCheckpoint ||= force;
        return;
      }
      saving = true;
      void current.onCheckpoint(elapsed).then(saved => {
        if (saved) lastSaved = elapsed;
      }, () => {}).finally(() => {
        saving = false;
        if (deferredCheckpoint) {
          deferredCheckpoint = false;
          checkpoint(true);
        }
      });
    }

    function stopAudio() {
      for (const stopSound of sounds) stopSound();
      sounds = [];
    }

    function startAudio() {
      if (audioStarted || motion.matches || kind !== 'designatedDrive') return;
      audioStarted = true;
      sounds = [play('driveStart'), play('turnSignal')];
      if (rain) sounds.push(play('driveRain'));
    }

    function stop() {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = undefined;
      stopAudio();
    }

    function finishLegacy() {
      finished = true;
      stop();
      const current = latest.current;
      if ('onDone' in current) current.onDone();
    }

    function animate(now: number) {
      frame = undefined;
      if (finished || document.hidden || started === undefined) return;
      if (settlementAt.current !== undefined) {
        stopAudio();
        return;
      }
      const elapsed = active ? resumeElapsed + Math.max(0, performance.now() - started) : now - started;
      const current = receipt ? shiftFrame(elapsed, duration, receipt) : hourlyShiftFrame(elapsed, fromMinute, duration);
      if (current.done && !active) {
        finishLegacy();
        return;
      }
      // 그림이 없거나 움직임을 줄여도 근무 시계는 흐른다.
      if (backdrop.naturalWidth) {
        if (!active) startAudio();
        if (context && current.index !== lastIndex && (!motion.matches || lastIndex < 0)) {
          lastIndex = motion.matches && active ? 0 : current.index;
          paintShift(context, kind, weather, lastIndex, duration);
        }
      }
      if (current.minute !== lastMinute) {
        lastMinute = current.minute;
        setMinute(current.minute);
      }
      if (active) {
        if (current.done && displayedElapsed() === duration) {
          stopAudio();
          clockOut.current();
          return;
        }
        checkpoint();
      }
      frame = requestAnimationFrame(animate);
    }

    function pause() {
      if (active) {
        resumeElapsed = displayedElapsed();
        lastMinute = undefined;
        setMinute(fromMinute + resumeElapsed / realMsPerMinute);
        checkpoint(true);
      }
      started = undefined;
      audioStarted = true;
      stop();
    }

    function onVisibility() {
      if (document.hidden) {
        pause();
      } else if (!finished && frame === undefined) {
        // 이미 지급한 구판 연출은 실제 시간, 새 근무는 화면에 머문 시간만 사용한다.
        started = active ? performance.now() : performance.now() - (Date.now() - wallStart);
        if (active) startAudio();
        frame = requestAnimationFrame(animate);
      }
    }

    function onMotion(event: MediaQueryListEvent) {
      if (event.matches) {
        audioStarted = true;
        stopAudio();
      }
    }

    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', pause);
    window.addEventListener('pageshow', onVisibility);
    motion.addEventListener('change', onMotion);
    return () => {
      finished = true;
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', pause);
      window.removeEventListener('pageshow', onVisibility);
      motion.removeEventListener('change', onMotion);
    };
  }, [art, kind, rain, weather, job.sceneMs, fromMinute]);

  const minutes = minute - fromMinute;
  const elapsedTime = `${Math.floor(minutes / 60)}시간 경과`;
  return (
    <div className="shift-scene" data-side-job={kind} ref={modal} role="dialog" aria-modal="true"
      aria-label={job.title} aria-busy={pending} tabIndex={-1} onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
        } else keepTabInside(event.currentTarget, event.nativeEvent);
      }}>
      <div className="shift-scene__art" aria-hidden="true">
        <img ref={image} src={art} alt="" />
        <canvas ref={canvas} width={SHIFT_ART.width} height={SHIFT_ART.height} />
      </div>
      <div className="hud">
        <SceneClock time={formatMinute(minute)} place={job.hudLabel} date={date} />
      </div>
      {hourly && <>
        <span className="shift-scene__elapsed" ref={elapsedLabel} data-elapsed-ms={minutes * realMsPerMinute}
          role="timer" aria-label={elapsedTime}>
          <span aria-hidden="true">{elapsedTime}</span>
        </span>
        <div className="shift-scene__actions">
          <ActionButton variant="primary" size="scene" textSize="inherit" className="shift-scene__clock-out"
            aria-disabled={pending} onClick={() => clockOut.current()}>퇴근하기</ActionButton>
        </div>
      </>}
    </div>
  );
}

function jobDuration(minute: number) {
  return sideJobWageAfter(minute, 0)!.maxDurationMs;
}
