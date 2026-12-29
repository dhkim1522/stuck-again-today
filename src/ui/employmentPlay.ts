import art from '../assets/events/lifeMessages.jpg';
import { EMPLOYMENT_RULES } from '../data/employment.ts';
import { EMPLOYMENT_COPY as copy } from '../data/employmentCopy.ts';
import { TIME } from '../data/time.ts';
import { compareTime, formatMinute, type GameTime } from '../engine/clock.ts';
import { employmentView, type EmploymentApplication } from '../engine/employment.ts';
import { isNewStoryMarket } from '../engine/storyConditions.ts';
import { retireOfferForfeitNotice } from './earlyRetirement.ts';
import { choiceWon, won } from './format.ts';
import { commitEmployment, now, type Game } from './game.ts';
import type { LifeStoryCardDetails } from './lifeStoryCards.ts';

export { investmentLivelihood } from '../engine/employment.ts';
export { commitEmployment };

export function canOpenEmployment(game: Game, at: GameTime) {
  const life = game.life;
  return !!life && life.age >= 29 && life.age <= 55 && !game.account.retired &&
    (life.age !== 29 || at.day > game.account.startDay) && compareTime(at, life.deadline) < 0;
}

export function employmentForGame(game: Game, at: GameTime) {
  if (!game.life || !canOpenEmployment(game, at)) return;
  return employmentView(game.account, game.world, at, game.life.deadline, {
    weekendSelected: game.weekendVisit?.from.day === at.day,
  });
}

export function employmentDate(date: string, includeYear = false) {
  const [year, month, day] = date.split('-').map(Number);
  return `${includeYear ? `${year}년 ` : ''}${month}월\u00a0${day}일`;
}

export function employmentDeadline(date: string, at: GameTime) {
  return `${employmentDate(date)}${at.minute === TIME.forcedSleepMinute ? '' : ` ${formatMinute(at.minute)}`}`;
}

export function employmentRange(min: number, max: number) {
  return `${won(min / 10_000)}~${won(max / 10_000)}만 원`;
}

export type EmploymentCardId = `employment:${'interview' | 'offer' | 'scout' | 'rejected'}:${string}`;
export type EmploymentCardChoice = 'employment-interview' | 'employment-accept' | 'employment-decline';

function rejectedCard(application: EmploymentApplication): LifeStoryCardDetails {
  const company = application.employer.name;
  return {
    id: `employment:rejected:${application.id}`,
    from: application.resultAt!,
    title: `${company} 채용 결과`,
    text: `${company}에서 아쉽게도 이번 채용은 함께하지 못한다는 연락이 왔다.`,
    art,
    actions: [],
    notice: true,
  };
}

/**
 * 같은 나이(장)에 다른 회사의 면접 연락이 이미 온 뒤의 연락인지 저장된 지원 기록만으로 정한다.
 * 면접을 본 지원은 readyAt이 결과 날로 덮이므로 지원 순서로, 아직 안 본 지원은 연락 시각으로 비교한다.
 */
export function isRepeatInterviewContact(applications: readonly EmploymentApplication[], application: EmploymentApplication) {
  const order = applications.indexOf(application);
  return applications.some((other, index) => other !== application && other.age === application.age &&
    other.source === 'direct' && !other.deferred && other.employer.id !== application.employer.id && other.status !== 'applied' &&
    (other.interviewAt
      ? compareTime(other.appliedAt, application.appliedAt) < 0 || (compareTime(other.appliedAt, application.appliedAt) === 0 && index < order)
      : compareTime(other.readyAt, application.readyAt) < 0));
}

export function employmentCards(game: Game, at: GameTime): LifeStoryCardDetails[] {
  const view = employmentForGame(game, at);
  if (!view) return [];
  const cards = view.events.map(({ id, kind, from, deadline, application, canChoose }): LifeStoryCardDetails => {
    const employer = application.employer.name;
    const interview = kind === 'interview';
    const scout = kind === 'scout';
    return {
      id: `employment:${kind}:${id}`,
      from, answerBy: deadline,
      title: interview ? `${employer} 면접 연락` : scout ? `${employer} 스카우트 제안` : `${employer} 최종 합격`,
      text: interview ? (isNewStoryMarket(game.world.calendar) && isRepeatInterviewContact(view.applications, application)
        ? copy.interviewTextV3Again : copy.interviewText) : !scout ? (isNewStoryMarket(game.world.calendar) ? copy.offerTextV3 : copy.offerText)
        : application.contribution === 'audit' ? copy.auditScoutText : copy.scoutText,
      details: [
        { label: '월 실수령', value: interview ? employmentRange(application.minSalary, application.maxSalary) : choiceWon(application.offerSalary!), emphasis: true },
        ...(scout ? [{ label: '면접', value: '면제' }] : []),
        { label: '답변 마감', value: employmentDeadline(application.deadlineDate, deadline) },
        ...(!interview ? [{ label: '입사', value: '수락 시 다음 거래일' }] : []),
      ],
      status: canChoose ? (interview ? undefined : retireOfferForfeitNotice(game.account, game.world.calendar, at)) : interview ? '지금은 면접에 쓸 시간이 부족해요.'
        : view.pending ? '이미 직업을 바꾸는 일정이 잡혀 있어요.' : '지금은 입사를 확정할 수 없어요.',
      art,
      actions: [
        { choice: interview ? 'employment-interview' : 'employment-accept', label: interview ? copy.interview : copy.accept,
          cost: 0, requiredCash: 0, minutes: interview ? EMPLOYMENT_RULES.interviewMinutes : 0, disabled: !canChoose },
        { choice: 'employment-decline', label: copy.decline, cost: 0, requiredCash: 0, minutes: 0 },
      ],
    };
  });
  for (const application of view.applications) {
    if (application.status === 'rejected' && application.age === game.life?.age && application.resultAt?.day === at.day) {
      cards.push(rejectedCard(application));
    }
  }
  return cards;
}

export function chooseEmploymentCard(game: Game, id: EmploymentCardId, choice: EmploymentCardChoice) {
  const event = employmentForGame(game, now(game))?.events.find(item => id === `employment:${item.kind}:${item.id}`);
  if (!event) return;
  if (choice === 'employment-decline') return commitEmployment(game, { kind: 'decline', id: event.id });
  if (!event.canChoose) return;
  if (choice === 'employment-interview' && event.kind === 'interview') return commitEmployment(game, { kind: 'interview', id: event.id });
  if (choice === 'employment-accept' && event.kind !== 'interview') return commitEmployment(game, { kind: 'accept', id: event.id });
}
