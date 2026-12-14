import { DESIGNATED_DRIVER } from './designatedDriver.ts';
import { RECOVERY } from './recovery.ts';
import { RECOVERY_COPY } from './recoveryCopy.ts';

const sceneMs = 30_000;

export const SIDE_JOBS = {
  designatedDrive: {
    title: DESIGNATED_DRIVER.label,
    hudLabel: DESIGNATED_DRIVER.label,
    minutes: DESIGNATED_DRIVER.minutes,
    pay: DESIGNATED_DRIVER.pay,
    sceneMs,
  },
  shopShift: {
    title: RECOVERY_COPY.shopShift.title,
    hudLabel: '가게',
    minutes: RECOVERY.shiftMinutes,
    pay: RECOVERY.shiftPay,
    sceneMs,
  },
} as const;

export type SideJobKind = keyof typeof SIDE_JOBS;
