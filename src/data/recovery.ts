export const RECOVERY = {
  graceCloses: 5,
  adjustmentDivisor: 2,
  shiftMinutes: 120,
  shiftPay: 80_000,
  budgetMinutes: 30,
  budgetDays: 7,
  dailySaving: 10_000,
  forecastDays: 30,
  eveningCutoff: 23 * 60,
} as const;
