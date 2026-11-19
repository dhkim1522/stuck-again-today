import { SPEEDS, setSpeed, type Game } from './game.ts';
import { Icon } from './art.tsx';
import { track } from './metrics.ts';

export function SpeedSeg({ game, disabled, onChange }: { game: Game; disabled: boolean; onChange: () => void }) {
  const speed = game.clock.speed;
  const next = SPEEDS.find((option) => option > speed) ?? SPEEDS[0]!;
  return (
    <div className="speed">
      <button
        type="button"
        className="speed-toggle px6 t9"
        disabled={disabled}
        aria-label={`배속 ${speed}배, 누르면 ${next}배`}
        onClick={() => {
          track('speed', { x: next });
          setSpeed(game, next);
          onChange();
        }}
      >
        <Icon name="fast-forward" size={20} />
        <span>x{speed}</span>
      </button>
    </div>
  );
}
