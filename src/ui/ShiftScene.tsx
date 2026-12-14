import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import storeCounter from '../assets/redesign/scenes/storeCounter.png';
import { SIDE_JOBS, type SideJobKind } from '../data/sideJobs.ts';
import { formatMinute } from '../engine/clock.ts';
import { useBackStep } from './backstep.ts';
import { keepTabInside } from './dialogFocus.ts';
import type { ChoiceReceipt } from './game.ts';
import { clearNightCarImage } from './sceneRedesign.ts';
import { paintShift, SHIFT_ART, shiftFrame } from './shiftMotion.ts';
import { play } from './sound.ts';
import './shift-scene.css';

const rainyNightCarImage = import.meta.env.BASE_URL + 'assets/designated-driver-night.webp';

export function ShiftScene({ kind, receipt, rain, date, elapsedMs = 0, onDone }: {
  kind: SideJobKind; receipt: ChoiceReceipt; rain: boolean; date: string; elapsedMs?: number; onDone: () => void;
}) {
  const job = SIDE_JOBS[kind];
  const art = kind === 'shopShift' ? storeCounter : rain ? rainyNightCarImage : clearNightCarImage;
  const modal = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const finishShift = useRef(onDone);
  const elapsedAtMount = useRef(elapsedMs);
  const [minute, setMinute] = useState(() => shiftFrame(elapsedMs, job.sceneMs, receipt).minute);
  finishShift.current = onDone;

  // 이미 수락한 부업은 뒤로 가기와 Escape로 닫히지 않는다.
  useBackStep(true, 5, () => false, true);
  useLayoutEffect(() => modal.current?.focus({ preventScroll: true }), []);

  const { day: fromDay, minute: fromMinute } = receipt.from;
  const { day: toDay, minute: toMinute } = receipt.to;
  const { minutes } = receipt;
  useEffect(() => {
    const backdrop = image.current!;
    const context = canvas.current?.getContext('2d');
    const timing = { from: { day: fromDay, minute: fromMinute }, to: { day: toDay, minute: toMinute }, minutes };
    let started = performance.now() - elapsedAtMount.current;
    const wallStart = Date.now() - elapsedAtMount.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame: number | undefined;
    let finished = false;
    let lastIndex = -1;
    let lastMinute = shiftFrame(elapsedAtMount.current, job.sceneMs, timing).minute;
    let audioStarted = document.hidden || motion.matches || elapsedAtMount.current > 0;
    let sounds: (() => void)[] = [];

    function stopAudio() {
      for (const stopSound of sounds) stopSound();
      sounds = [];
    }

    function stop() {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = undefined;
      stopAudio();
    }

    function finish() {
      if (finished) return;
      finished = true;
      stop();
      finishShift.current();
    }

    function animate(now: number) {
      frame = undefined;
      if (finished || document.hidden) return;
      const current = shiftFrame(now - started, job.sceneMs, timing);
      if (current.done) {
        finish();
        return;
      }
      // 그림이 없거나 움직임을 줄여도 시계는 완주 시각까지 계속 흐른다.
      if (backdrop.naturalWidth) {
        if (!audioStarted && !motion.matches && kind === 'designatedDrive') {
          audioStarted = true;
          sounds = [play('driveStart'), play('turnSignal')];
          if (rain) sounds.push(play('driveRain'));
        }
        if (context && current.index !== lastIndex && (!motion.matches || lastIndex < 0)) {
          lastIndex = current.index;
          paintShift(context, kind, rain, current.index, job.sceneMs);
        }
      }
      if (current.minute !== lastMinute) {
        lastMinute = current.minute;
        setMinute(current.minute);
      }
      frame = requestAnimationFrame(animate);
    }

    function onVisibility() {
      if (document.hidden) {
        audioStarted = true;
        stop();
      } else if (!finished && frame === undefined) {
        // 기기가 잠든 동안 프레임 시계가 멎어도 실제 경과 시간은 이어진다.
        started = Math.min(started, performance.now() - (Date.now() - wallStart));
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
    motion.addEventListener('change', onMotion);
    return () => {
      finished = true;
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
      motion.removeEventListener('change', onMotion);
    };
  }, [art, kind, rain, job.sceneMs, fromDay, fromMinute, toDay, toMinute, minutes]);

  return (
    <div className="shift-scene" data-side-job={kind} ref={modal} role="dialog" aria-modal="true"
      aria-label={job.title} tabIndex={-1} onKeyDown={event => {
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
        <div className="clock px6">
          <span className="crow">
            <time className="t14">{formatMinute(minute)}</time>
            <span className="t9 sub">{job.hudLabel}</span>
          </span>
          <span className="t9 sub">{date}</span>
        </div>
      </div>
    </div>
  );
}
