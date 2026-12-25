// 건너뜀 감시: 화면 시계가 실제로 보여 준 시각만으로 판단한다.
// - 플레이어 행동 없이 30분 넘게 뛰면 바로 실패
// - 거래일이 하나라도 빠지면 바로 실패
// - 장이 끝날 때 플레이한 거래일 수가 달력의 거래일 수와 같아야 한다
// 행동(출근·잠자기·주말·시간이 드는 선택)은 action()으로 알린 뒤 settle()로 닫는다. 그 사이의 뜀은 행동 몫으로 기록한다.

export const MAX_QUIET_JUMP = 30;

export class SkipError extends Error {
  constructor(message, detail) {
    super(message);
    this.name = 'SkipError';
    this.detail = detail;
  }
}

/** "07:40" → 460, 날 넘김(00:00~06:59)은 24시를 더해 그 거래일의 밤으로 본다 */
export function hudMinute(time) {
  const m = /^(\d\d):(\d\d)$/.exec(time ?? '');
  if (!m) return null;
  const minute = Number(m[1]) * 60 + Number(m[2]);
  return minute < 7 * 60 ? minute + 24 * 60 : minute;
}

/** "3월 19일 목" → "03-19" */
export function hudMonthDay(label) {
  const m = /(\d+)월 (\d+)일/.exec(label ?? '');
  return m ? `${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}` : null;
}

function nextDate(date) {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

export class SkipMonitor {
  /** dates: { [거래일 번호]: 'YYYY-MM-DD' } 이 장의 거래일, startDay·lastDay: 이 장의 첫·끝 거래일 */
  constructor({ log = () => {} } = {}) {
    this.log = log;
    this.chapters = [];
    this.chapter = null;
  }

  beginChapter({ age, dates, startDay, lastDay }) {
    const byMonthDay = new Map();
    const nightOf = new Map();
    for (const [day, date] of Object.entries(dates)) {
      const n = Number(day);
      if (n < startDay || n > lastDay) continue;
      byMonthDay.set(date.slice(5), n);
      nightOf.set(nextDate(date).slice(5), n);
    }
    this.chapter = { age, startDay, lastDay, byMonthDay, nightOf, days: new Set(), order: [], jumps: [], last: null,
      samples: 0, maxQuiet: 0, actions: 0 };
    this.chapters.push(this.chapter);
    this.pending = null;
  }

  /** 화면 시계(HUD)를 거래일 번호와 그날 분(07:00~26:00)으로 바꾼다 */
  locate(hud) {
    const c = this.chapter;
    const minute = hudMinute(hud.time);
    const md = hudMonthDay(hud.date);
    if (minute == null || !md) return null;
    const day = minute >= 24 * 60 ? c.nightOf.get(md) : c.byMonthDay.get(md);
    return day === undefined ? { unknown: true, md, minute } : { day, minute };
  }

  /** 플레이어가 시간을 쓰는 행동을 했다 */
  action(label) {
    this.pending = { label, from: this.chapter?.last ?? null };
    if (this.chapter) this.chapter.actions++;
  }

  /** 행동이 끝나 화면이 가라앉았다. 그 행동으로 움직인 폭을 기록하고 돌려준다(도구가 행동 뒤 화면 시계를 한 번 읽은 다음 부른다) */
  settle() {
    const c = this.chapter;
    if (this.pending && c?.last && this.pending.from) {
      const { from } = this.pending;
      const gap = (c.last.day - from.day) * 1140 + (c.last.minute - from.minute);
      if (gap !== 0) {
        const jump = { label: this.pending.label, from, to: c.last, minutes: gap };
        c.jumps.push(jump);
        this.pending = null;
        return jump;
      }
    }
    this.pending = null;
    return null;
  }

  sample(hud, context = '') {
    const c = this.chapter;
    if (!c) return null;
    const at = this.locate(hud);
    if (!at) return null;
    if (at.unknown) throw new SkipError(`화면 날짜 ${at.md}가 이 장(${c.age}세)의 거래일이 아니다`, { hud, context });
    c.samples++;
    const prev = c.last;
    if (prev) {
      if (at.day !== prev.day) {
        if (at.day < prev.day) throw new SkipError(`거래일이 거꾸로 갔다 ${prev.day} → ${at.day}`, { hud, prev, at, context });
        if (at.day > prev.day + 1) {
          const missing = [];
          for (let d = prev.day + 1; d < at.day; d++) missing.push(d);
          throw new SkipError(`거래일 ${missing.length}일이 빠졌다 (${missing.join(', ')})`, { hud, prev, at, context });
        }
        // 다음 거래일로 넘어가는 것은 잠자기·주말·02:00 강제 취침뿐이다
        if (!this.pending && prev.minute < 25 * 60 + 30)
          throw new SkipError(`행동 없이 다음 거래일로 넘어갔다 (${fmt(prev)} → ${fmt(at)})`, { hud, prev, at, context });
      } else if (!this.pending) {
        const gap = at.minute - prev.minute;
        if (gap > MAX_QUIET_JUMP)
          throw new SkipError(`행동 없이 시계가 ${gap}분 뛰었다 (${fmt(prev)} → ${fmt(at)})`, { hud, prev, at, context });
        if (gap < -1) throw new SkipError(`시계가 ${-gap}분 거꾸로 갔다 (${fmt(prev)} → ${fmt(at)})`, { hud, prev, at, context });
        if (gap > c.maxQuiet) c.maxQuiet = gap;
      }
    }
    if (!c.days.has(at.day)) { c.days.add(at.day); c.order.push(at.day); }
    c.last = at;
    return at;
  }

  /** 장 끝: 본 거래일 수가 달력과 같은지 */
  endChapter({ throughDay } = {}) {
    const c = this.chapter;
    if (!c) return null;
    const last = throughDay ?? c.lastDay;
    const expected = last - c.startDay + 1;
    const missing = [];
    for (let d = c.startDay; d <= last; d++) if (!c.days.has(d)) missing.push(d);
    const summary = { age: c.age, expected, played: c.days.size, missing, maxQuiet: c.maxQuiet, samples: c.samples,
      actions: c.actions, bigJumps: c.jumps.filter(j => j.minutes > MAX_QUIET_JUMP && j.to.day === j.from.day) };
    if (missing.length) throw new SkipError(`장 끝: 거래일 ${expected}일 가운데 ${missing.length}일을 보지 못했다 (${missing.slice(0, 8).join(', ')})`, summary);
    return summary;
  }
}

export function fmt(at) {
  if (!at) return '?';
  const m = at.minute;
  return `${at.day}일 ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
