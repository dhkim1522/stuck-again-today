import { TIME } from '../data/time.ts';
import { BLIND_DATE_DAYS as D } from './chapterEvents.ts';
import type { GameTime } from './clock.ts';

export const FIRST = { cost: 18_000, minutes: 120 };
export const TEA = { cost: 12_000, minutes: 60 };
export type BlindDateStep = 'offer' | 'weekend' | 'contact' | 'tea' | 'continue' | 'reconnect' | 'reunion';
export const blindDateFactId = (step: BlindDateStep, result: string) => `blind-date-${step}-${result}`;
interface Window {
  step: BlindDateStep;
  from: GameTime;
  until: GameTime;
  missed: string;
  promised?: boolean;
}

export function blindDateWindows(age: number, start: number, deadline: GameTime, ids: readonly string[]): Window[] {
  const has = (step: BlindDateStep, result: string) => ids.includes(blindDateFactId(step, result));

  const at = (offset: number, minute: number): GameTime => ({ day: start + offset, minute });
  const windows: Window[] = [];
  if (age === 29) {
    windows.push({ step: 'offer', from: at(D.offer, 12 * 60 + 30), until: at(D.weekend, TIME.afterClose),
      missed: '소개팅 제안은 확인하지 못한 채 지나갔다.' });
    if (has('offer', 'yes')) windows.push({ step: 'weekend', from: at(D.weekend, TIME.afterClose), until: at(D.contact, TIME.wakeMinute),
      missed: '주말에 만나기로 했지만 약속은 이루어지지 않았다.', promised: true });
    if (has('weekend', 'yes')) windows.push({ step: 'contact', from: at(D.contact, TIME.preOpen), until: at(D.tea, 18 * 60),
      missed: '첫 만남 뒤에 온 연락은 확인하지 못한 채 지나갔다.' });
    if (has('contact', 'yes')) windows.push({ step: 'tea', from: at(D.tea, 18 * 60), until: at(D.tea, TIME.afterClose),
      missed: '다시 만나기로 했지만 약속은 이루어지지 않았다.', promised: true });
    if (has('tea', 'yes')) windows.push({ step: 'continue', from: at(D.followUp, TIME.preOpen), until: deadline,
      missed: '두 번째 만남 뒤에 온 연락은 확인하지 못한 채 지나갔다.' });
  }
  if (age === 35 && has('weekend', 'yes') && !has('contact', 'no') && !has('continue', 'no')) {
    windows.push({ step: 'reconnect', from: at(D.reconnect, TIME.preOpen), until: at(D.reunion, 18 * 60),
      missed: '오랜만에 온 연락은 확인하지 못한 채 지나갔다.' });
    if (has('reconnect', 'yes')) windows.push({ step: 'reunion', from: at(D.reunion, 18 * 60), until: at(D.reunion, TIME.afterClose),
      missed: '오랜만에 만나기로 한 약속은 이루어지지 않았다.', promised: true });
  }
  return windows.filter(({ step }) => !has(step, 'yes') && !has(step, 'no'));
}
