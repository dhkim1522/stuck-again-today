import { useCallback, useLayoutEffect, useRef } from 'react';
import type { SoundId } from '../data/sounds.ts';
import { play } from './sound.ts';

export function usePanelSound() {
  const mounted = useRef(false);
  const stopCurrent = useRef<(() => void) | undefined>(undefined);
  const stop = useCallback(() => {
    stopCurrent.current?.();
    stopCurrent.current = undefined;
  }, []);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stop();
    };
  }, [stop]);
  const cue = useCallback((id: SoundId) => {
    if (!mounted.current) return;
    stop();
    stopCurrent.current = play(id);
  }, [stop]);
  return { cue, stop };
}
