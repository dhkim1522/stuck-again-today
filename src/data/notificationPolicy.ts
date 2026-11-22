/** 켜 둔 게임과 서버 푸시가 공유하는 알림 한도와 야간 시간대(분). */
export const NOTIFICATION_POLICY = {
  day: 4,
  news: 2,
  nightFrom: 23 * 60,
  nightTo: 7 * 60,
} as const;

/** 분은 호출부가 각자의 시간대에서 계산한다. */
export function isNotificationQuietTime(minute: number): boolean {
  return minute >= NOTIFICATION_POLICY.nightFrom || minute < NOTIFICATION_POLICY.nightTo;
}
