import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { DESIGNATED_DRIVER } from '../data/designatedDriver.ts';
import { formatMinute } from '../engine/clock.ts';
import { useBackStep } from './backstep.ts';
import { keepTabInside } from './dialogFocus.ts';
import { signedWon } from './format.ts';
import { reducedMotion } from './motion.ts';
import { clearNightCarImage } from './sceneRedesign.ts';
import { play } from './sound.ts';
import type { ChoiceReceipt } from './game.ts';
import { ActionButton, ActionRow, Panel } from './UiChrome.tsx';
import './designated-driver.css';

const DRIVE_MS = 3500;

function driveArt(rain: boolean) {
  return rain ? import.meta.env.BASE_URL + 'assets/designated-driver-night.webp' : clearNightCarImage;
}

export function useDesignatedDriverArt(available: boolean, rain: boolean) {
  useEffect(() => {
    if (available && !reducedMotion()) new Image().src = driveArt(rain);
  }, [available, rain]);
}

export function DesignatedDriverScene({ receipt, rain, date, onDone }: {
  receipt: ChoiceReceipt; rain: boolean; date: string; onDone: () => void;
}) {
  const skip = useRef<HTMLButtonElement>(null);
  const audio = useRef<{ frame: number; started: boolean; stops: (() => void)[] }>({ frame: 0, started: false, stops: [] });
  const stopAudio = useCallback(() => {
    const scene = audio.current;
    cancelAnimationFrame(scene.frame);
    scene.frame = 0;
    for (const stop of scene.stops) stop();
    scene.stops = [];
  }, []);
  useLayoutEffect(() => {
    const hide = () => {
      if (!document.hidden) return;
      audio.current.started = true;
      stopAudio();
    };
    hide();
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      stopAudio();
    };
  }, [stopAudio]);
  const onArtLoad = () => {
    const scene = audio.current;
    if (scene.frame || scene.started || reducedMotion() || document.hidden) return;
    scene.frame = requestAnimationFrame(() => {
      scene.frame = 0;
      if (reducedMotion() || document.hidden) return;
      scene.started = true;
      scene.stops = [play('driveStart'), play('turnSignal')];
      if (rain) scene.stops.push(play('driveRain'));
    });
  };
  const [elapsed, setElapsed] = useState(0);
  useBackStep(true, 5, onDone, true);
  useLayoutEffect(() => skip.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    const started = performance.now();
    let animation = requestAnimationFrame(update);
    function update(now: number) {
      setElapsed(Math.min(receipt.minutes, Math.floor((now - started) / DRIVE_MS * receipt.minutes)));
      animation = requestAnimationFrame(update);
    }
    const timer = window.setTimeout(onDone, DRIVE_MS);
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (media.matches) onDone();
    media.addEventListener('change', onMotion);
    function onMotion(event: MediaQueryListEvent) {
      if (event.matches) onDone();
    }
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(animation);
      media.removeEventListener('change', onMotion);
    };
  }, [receipt.minutes, onDone]);
  const art = driveArt(rain);
  return (
    <div className="designated-drive-scene" role="dialog" aria-modal="true"
      aria-label="대리운전 중" onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onDone();
        } else keepTabInside(event.currentTarget, event.nativeEvent);
      }}>
      <div className="designated-drive-art" aria-hidden="true">
        <img src={art} alt="" onLoad={onArtLoad} onError={onDone} />
        <div className="designated-drive-windshield"><img src={art} alt="" /></div>
      </div>
      <div className="hud" aria-hidden="true">
        <div className="clock px6">
          <span className="crow">
            <span className="t14">{formatMinute(receipt.from.minute + elapsed)}</span>
            <span className="t9 sub">{DESIGNATED_DRIVER.label}</span>
          </span>
          <span className="t9 sub">{date}</span>
        </div>
      </div>
      <ActionButton className="designated-drive-skip" ref={skip} onClick={onDone}>정산 바로 보기</ActionButton>
    </div>
  );
}

export function DesignatedDriverReceipt({ receipt, pending, onConfirm }: {
  receipt: ChoiceReceipt; pending: boolean; onConfirm: () => void;
}) {
  const title = useId();
  const panel = useRef<HTMLDivElement>(null);
  useBackStep(!pending, 5, onConfirm, true);
  useLayoutEffect(() => panel.current?.focus({ preventScroll: true }), []);
  return (
    <div className="event-layer designated-drive-result">
      <div className="scrim" />
      <Panel className="modal" ref={panel} role="dialog" aria-modal="true" aria-labelledby={title}
        tabIndex={-1} aria-busy={pending} onKeyDown={event => keepTabInside(event.currentTarget, event.nativeEvent)}>
        <div className="body">
          <h2 className="title t14" id={title}>{DESIGNATED_DRIVER.receiptTitle}</h2>
          <p className="txt t11">{DESIGNATED_DRIVER.receiptText}</p>
          <div className="designated-drive-totals">
            <strong className="t14">{signedWon(receipt.cash)}</strong>
            <span className="t11">{receipt.minutes}분 · {formatMinute(receipt.to.minute)} 도착</span>
          </div>
          <ActionRow>
            <ActionButton variant="primary" disabled={pending} onClick={onConfirm}>확인</ActionButton>
          </ActionRow>
        </div>
      </Panel>
    </div>
  );
}
