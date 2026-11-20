export function durationPlacement(choices?: readonly { minutes?: number }[]) {
  const durations = new Set(choices?.map((choice) => choice.minutes ?? 0).filter((m) => m > 0));
  return { common: durations.size === 1 ? [...durations][0] : undefined, perChoice: durations.size > 1 };
}

export function ChoiceDuration({ minutes }: { minutes?: number }) {
  if (!minutes) return null;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const text = [hours && `${hours}시간`, rest && `${rest}분`].filter(Boolean).join(' ');
  return <span className="choice-duration">{text}</span>;
}
