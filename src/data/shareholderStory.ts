import { shareholderStoryCopy as copy } from './shareholderStoryCopy.ts';

export const SHAREHOLDER_STORY = 'shareholder';
export const SHAREHOLDER_TEMPLATE = 'shareholder-disclosure';
export const SHAREHOLDER_STOCK = 'movie-factory';
export const COMPARISON_STOCK = 'hansori-music';

export const shareholderDates = {
  announcement: { date: '2032-04-05', minute: 10 * 60 },
  bookingCloses: { date: '2032-04-09', minute: 20 * 60 },
  meeting: { date: '2032-04-12', minute: 10 * 60, lastArrival: 10 * 60 + 30 },
  earnings: { date: '2032-05-10', minute: 10 * 60 },
  readingCloses: { date: '2032-05-21', minute: 20 * 60 },
  resultCloses: { date: '2032-05-28', minute: 20 * 60 },
  comparison: { date: '2042-04-07', minute: 10 * 60 },
  comparisonCloses: { date: '2042-04-11', minute: 20 * 60 },
} as const;

export const SHAREHOLDER_BOOKED = 'shareholder-reservation:reserve';
export const SHAREHOLDER_ATTENDED = 'shareholder-meeting:attend';
export const SHAREHOLDER_READ = ['shareholder-reservation:read', 'shareholder-reading:read'] as const;
export const SHAREHOLDER_RESEARCH = [SHAREHOLDER_ATTENDED, ...SHAREHOLDER_READ];
export const SHAREHOLDER_COMPARED = 'shareholder-comparison:compare';

const read = { label: copy.reading.choices.read, fact: copy.reading.read, kind: 'activity', minutes: 15 } as const;

export const SHAREHOLDER_CARDS = {
  'shareholder-reservation': {
    age: 35, story: SHAREHOLDER_STORY, start: { fixed: shareholderDates.announcement.date, end: shareholderDates.bookingCloses.date },
    minute: shareholderDates.announcement.minute, days: 0, untilMinute: shareholderDates.bookingCloses.minute,
    title: copy.reservation.title, text: copy.reservation.text, art: 'shareholder-cinema',
    choices: {
      reserve: { label: copy.reservation.choices.reserve, fact: copy.reservation.reserved },
      read,
      skip: { label: copy.reservation.choices.skip, fact: copy.reservation.skipped },
    },
  },
  'shareholder-meeting': {
    age: 35, story: SHAREHOLDER_STORY, start: { fixed: shareholderDates.meeting.date, end: shareholderDates.meeting.date },
    minute: shareholderDates.meeting.minute, days: 0, untilMinute: shareholderDates.meeting.lastArrival,
    title: copy.meeting.title, text: copy.meeting.text, art: 'shareholder-meeting',
    appointment: true, appointmentTitle: copy.meeting.appointmentTitle, warning: copy.notices.meetingMissed, requires: [SHAREHOLDER_BOOKED],
    choices: {
      attend: { label: copy.meeting.choices.attend, fact: [copy.meeting.attended, copy.meeting.answer].join(' '), kind: 'activity', minutes: 90 },
      skip: { label: copy.meeting.choices.skip, fact: copy.meeting.skipped },
    },
    missed: copy.notices.meetingMissed,
  },
  'shareholder-reading': {
    age: 35, story: SHAREHOLDER_STORY, start: { fixed: shareholderDates.meeting.date, end: shareholderDates.readingCloses.date },
    minute: shareholderDates.meeting.lastArrival, days: 0, untilMinute: shareholderDates.readingCloses.minute,
    title: copy.reading.title, text: copy.reading.text, art: 'shareholder-cinema',
    excludes: SHAREHOLDER_RESEARCH,
    choices: {
      read,
      skip: { label: copy.reading.choices.skip, fact: copy.reading.skipped },
    },
  },
  'shareholder-earnings': {
    age: 35, story: SHAREHOLDER_STORY, start: { fixed: shareholderDates.earnings.date, end: shareholderDates.resultCloses.date },
    minute: shareholderDates.earnings.minute, days: 0, untilMinute: shareholderDates.resultCloses.minute,
    title: copy.earningsNews.title, text: copy.earningsNews.text, art: 'shareholder-cinema',
    requires: SHAREHOLDER_RESEARCH,
    choices: { acknowledge: { label: copy.earningsNews.acknowledge, fact: copy.earningsNews.text, kind: 'result' } },
  },
  'shareholder-comparison': {
    age: 45, story: SHAREHOLDER_STORY, start: { fixed: shareholderDates.comparison.date, end: shareholderDates.comparisonCloses.date },
    minute: shareholderDates.comparison.minute, days: 0, untilMinute: shareholderDates.comparisonCloses.minute,
    title: copy.comparison.title, text: copy.comparison.text, art: 'shareholder-cinema',
    requires: SHAREHOLDER_RESEARCH,
    choices: {
      compare: { label: copy.comparison.choices.compare, fact: copy.comparison.compared, kind: 'activity' },
      skip: { label: copy.comparison.choices.skip, fact: copy.comparison.skipped },
    },
    missed: copy.notices.comparisonMissed,
  },
} as const;
