import { CAREER_ACHIEVEMENT, type CareerContribution, type CareerScoutReward } from '../data/achievements.ts';
import { EMPLOYMENT_OPENINGS, EMPLOYMENT_RULES, FIRST_EMPLOYER, SCOUT_EMPLOYERS,
  type Employer, type EmployerContract } from '../data/employment.ts';
import { lifeCardById } from '../data/lifeCardCatalog.ts';
import { SPECIAL_DAYS } from '../data/conditions.ts';
import { TIME } from '../data/time.ts';
import type { Account, GameWorld } from './account/state.ts';
import { AchievementBook } from './achievements.ts';
import { weekendAfter } from './blindDateWindows.ts';
import { dateToEpochDay, epochDayToDate, type Calendar } from './calendar.ts';
import { advance, compareTime, sleep, type GameTime } from './clock.ts';
import { Rng } from './rng.ts';
import { isNewStoryMarket } from './storyConditions.ts';

export type EmploymentMode = 'employed' | 'unemployed' | 'investor' | 'retired';
type WorkingStatus = { mode: 'employed'; employer: EmployerContract } | { mode: 'unemployed' | 'investor' | 'retired' };
export type EmploymentTransition = WorkingStatus & {
  age: number;
  at: GameTime;
  date: string;
  applicationId?: string;
  /** 희망퇴직(이야기 7)으로 나간 전이. 위로금이 남은 월급날의 월급을 대신한다. */
  retireOffer?: true;
};
/** withdrawn: 다른 제안을 수락해 남은 지원을 거둔 것 (life-v3 판만) */
type ApplicationStatus = 'applied' | 'interview' | 'waiting' | 'rejected' | 'offered' | 'accepted' | 'declined' | 'expired' | 'withdrawn';

export interface EmploymentOpening {
  id: string;
  employer: Employer;
  minSalary: number;
  maxSalary: number;
  experience: number;
  specialty?: CareerContribution;
}

export interface EmploymentApplication extends EmploymentOpening {
  source: 'direct' | 'scout';
  contribution?: CareerContribution;
  age: number;
  status: ApplicationStatus;
  appliedAt: GameTime;
  appliedDate: string;
  deadline: GameTime;
  deadlineDate: string;
  readyAt: GameTime;
  interviewAt?: GameTime;
  resultAt?: GameTime;
  resultDate?: string;
  offerSalary?: number;
  decidedDate?: string;
  deferred?: true;
}

export interface EmploymentEvent {
  id: string;
  kind: 'interview' | 'offer' | 'scout';
  from: GameTime;
  deadline: GameTime;
  application: EmploymentApplication;
  canChoose: boolean;
}

export interface EmploymentState {
  version: 1;
  history: EmploymentTransition[];
  pending?: EmploymentTransition;
  applications: EmploymentApplication[];
  busyUntil?: GameTime;
  overtimeDay?: number;
  workedWeekend?: string;
  completedTradingDays: number;
  careerWorkplace?: Record<string, string>;
  investment?: { date: string; priorRealized: number; startingRealized: number; livingExpenses: number };
  /** 희망퇴직을 신청한 때(이야기 7). 4월 30일 17:30에 그 직장에 다니고 있으면 위로금을 받고 나간다. */
  retireOffer?: { at: GameTime };
}

export type EmploymentAction =
  | { kind: 'resign' | 'investor' | 'overtime' | 'weekendWork' }
  | { kind: 'apply' | 'interview' | 'accept' | 'decline'; id: string };

export interface EmploymentActionContext {
  weekendSelected?: boolean;
  stories?: readonly string[];
}

const INITIAL: WorkingStatus = { mode: 'employed', employer: FIRST_EMPLOYER };
const RULES = EMPLOYMENT_RULES;

export function employmentMode(account: Pick<Account, 'employment' | 'retired'>): EmploymentMode {
  const mode = careerStatus(account).mode;
  return account.retired && mode === 'employed' ? 'retired' : mode;
}

export function isEmployed(account: Pick<Account, 'employment' | 'retired'>): boolean {
  return employmentMode(account) === 'employed';
}

function careerStatus(account: Pick<Account, 'employment'>): WorkingStatus {
  return account.employment?.history.at(-1) ?? INITIAL;
}

export function currentEmployer(account: Pick<Account, 'employment' | 'retired'>): EmployerContract | undefined {
  const status = careerStatus(account);
  return !account.retired && status.mode === 'employed' ? status.employer : undefined;
}

export function monthlySalary(account: Pick<Account, 'retired' | 'employment'>): number {
  return currentEmployer(account)?.salary ?? 0;
}

function priorExperienceDays(account: Account): number {
  return (Math.min(account.lifeEventAge ?? 29, 55) - 29) * RULES.tradingDaysPerYear;
}

function careerOf(account: Account): EmploymentState {
  return account.employment ??= {
    version: 1, history: [], applications: [], completedTradingDays: priorExperienceDays(account),
  };
}

function available(account: Account): boolean {
  return account.lifeEventAge !== undefined && account.lifeEventAge <= 55 && !account.retired;
}

function chapterExperienceDays(account: Account, until: number): number {
  let cursor = account.startDay;
  let employed = true;
  let days = 0;
  for (const transition of account.employment?.history ?? []) {
    if (transition.age !== account.lifeEventAge) {
      employed = transition.mode === 'employed';
      continue;
    }
    if (transition.at.day > until) break;
    if (employed) days += transition.at.day - cursor;
    employed = transition.mode === 'employed';
    cursor = transition.at.day;
  }
  return days + (employed ? Math.max(0, until - cursor) : 0);
}

export function employmentTenure(account: Account, at = account.at): number {
  const priorDays = account.employment?.completedTradingDays ?? priorExperienceDays(account);
  return Math.floor(RULES.initialExperienceYears + (priorDays + chapterExperienceDays(account, at.day)) / RULES.tradingDaysPerYear);
}

export function isEmploymentAction(action: unknown): action is EmploymentAction {
  if (!action || typeof action !== 'object' || Array.isArray(action) || !('kind' in action)) return false;
  switch (action.kind) {
    case 'resign': case 'investor': case 'overtime': case 'weekendWork':
      return Object.keys(action).length === 1;
    case 'apply': case 'interview': case 'accept': case 'decline':
      return Object.keys(action).length === 2 && 'id' in action && typeof action.id === 'string' &&
        action.id.length > 0 && action.id.length <= 120;
    default: return false;
  }
}

function expiresAt(day: number, chapterEnd: GameTime): GameTime {
  const end = { day, minute: TIME.forcedSleepMinute };
  return compareTime(end, chapterEnd) < 0 ? end : chapterEnd;
}

function active(status: ApplicationStatus): boolean {
  return status === 'applied' || status === 'interview' || status === 'waiting' || status === 'offered';
}

class EmploymentRun {
  constructor(
    private readonly account: Account,
    private readonly world: GameWorld,
    private readonly at: GameTime,
    private readonly chapterEnd: GameTime,
  ) {}

  private get age() { return this.account.lifeEventAge!; }
  private get calendar() { return this.world.calendar; }
  private get state() { return this.account.employment; }
  private get nextDay() { return sleep(this.at); }

  private setDeadline(application: EmploymentApplication, until: GameTime): void {
    application.deadline = until;
    application.deadlineDate = this.calendar.dateOf(until.day);
  }

  private schedulingAllowed(): boolean {
    return !this.state?.pending && this.nextDay.day <= this.chapterEnd.day;
  }

  private resolve(application: EmploymentApplication): EmploymentApplication {
    if (application.deferred || !active(application.status) || application.age !== this.age) return application;
    const copy = { ...application };
    if (copy.status === 'applied' && compareTime(this.at, copy.readyAt) >= 0) copy.status = 'interview';
    if (copy.status === 'waiting' && compareTime(this.at, copy.readyAt) >= 0) {
      copy.status = copy.offerSalary === undefined ? 'rejected' : 'offered';
      copy.resultAt = copy.readyAt;
      copy.resultDate = this.calendar.dateOf(copy.readyAt.day);
      if (copy.status === 'offered') this.setDeadline(copy, expiresAt(copy.readyAt.day + RULES.offerDays - 1, this.chapterEnd));
    }
    if (active(copy.status) && compareTime(this.at, copy.deadline) >= 0) {
      copy.status = 'expired';
      copy.decidedDate = copy.deadlineDate;
    }
    return copy;
  }

  update(): void {
    const state = this.state;
    if (!state) return;
    if (state.pending && compareTime(this.at, state.pending.at) >= 0) {
      if (state.pending.mode === 'investor') {
        state.investment = { date: state.pending.date, priorRealized: 0,
          startingRealized: this.account.realized ?? 0, livingExpenses: 0 };
      } else delete state.investment;
      for (const card of this.account.cards) {
        if (card.pending && lifeCardById(card.card)?.employedOnly) {
          card.pending = false;
          card.missed = true;
        }
      }
      state.history.push(state.pending);
      delete state.pending;
      const salary = lastEmployerSalary(this.account);
      for (const application of state.applications) {
        const resolved = this.resolve(application);
        if (resolved.source === 'scout' && resolved.status === 'offered' && resolved.offerSalary! <= salary) {
          application.minSalary = application.maxSalary = application.offerSalary = salary + RULES.scoutRaise;
        }
      }
    }
    if (state.busyUntil && compareTime(this.at, state.busyUntil) >= 0) delete state.busyUntil;
    state.applications = state.applications.map(application => this.resolve(application));
  }

  private get postingPeriod() {
    return Math.floor((this.at.day - this.account.startDay) / RULES.postingDays);
  }

  openings(): EmploymentOpening[] {
    if (!available(this.account) || this.at.day + RULES.decisionDays[1] + 2 > this.chapterEnd.day ||
      this.interviewContact().day > this.lastInterviewDay) return [];
    const employer = currentEmployer(this.account);
    const applications = this.state?.applications.filter(application => application.age === this.age) ?? [];
    const experience = employmentTenure(this.account, this.at);
    return EMPLOYMENT_OPENINGS
      .map(company => {
        const id = `application:${this.age}:${this.postingPeriod}:${company.id}`;
        const r = Rng.of(this.world.seed, 'job-opening-v1', company.id, this.postingPeriod);
        const adjustment = r.int(-1, 1) * RULES.salaryVariation;
        return { opening: { id, employer: { id: company.id, name: company.name },
          minSalary: company.minSalary + adjustment, maxSalary: company.maxSalary + adjustment,
          experience: company.experience, specialty: company.specialty },
        rank: r.next() + (company.experience > experience ? 0.5 : 0) };
      })
      .sort((a, b) => a.rank - b.rank)
      .slice(0, RULES.openingCount)
      .map(item => item.opening)
      .filter(opening => opening.employer.id !== employer?.id && !applications.some(application =>
        application.id === opening.id || application.employer.id === opening.employer.id && active(this.resolve(application).status)));
  }

  /** 직접 지원의 면접 연락이 오는 날. 새 판(life-v3)은 하루에 한 회사만 연락하므로, 이미 연락이 잡힌 날이면 다음 거래일로 민다 */
  private interviewContact(): GameTime {
    const from = this.nextDay;
    if (!isNewStoryMarket(this.calendar)) return from;
    const booked = new Set((this.state?.applications ?? [])
      .filter(item => item.age === this.age && item.source === 'direct' && !item.deferred &&
        (item.status === 'applied' || item.status === 'interview'))
      .map(item => item.readyAt.day));
    let day = from.day;
    while (booked.has(day)) day++;
    return { day, minute: from.minute };
  }

  private get lastInterviewDay() {
    return this.chapterEnd.day - RULES.decisionDays[1] - 1;
  }

  private createApplication(opening: EmploymentOpening, source: 'direct' | 'scout'): EmploymentApplication {
    const from = source === 'scout' ? this.at : this.interviewContact();
    const untilDay = source === 'scout' ? from.day + RULES.scoutDays - 1
      : Math.min(from.day + RULES.interviewDays - 1, this.lastInterviewDay);
    const until = expiresAt(untilDay, this.chapterEnd);
    return { ...opening, source, age: this.age, status: source === 'scout' ? 'offered' : 'applied',
      appliedAt: this.at, appliedDate: this.calendar.dateOf(this.at.day), readyAt: from,
      deadline: until, deadlineDate: this.calendar.dateOf(until.day) };
  }

  issueScout(employerIndex: number, contribution: CareerContribution): void {
    const employer = SCOUT_EMPLOYERS[employerIndex]!;
    const salary = Math.max(
      monthlySalary(this.account),
      this.state?.pending?.mode === 'employed' ? this.state.pending.employer.salary : 0,
      lastEmployerSalary(this.account),
    ) + RULES.scoutRaise;
    const application = this.createApplication({
      id: `scout:${employer.id}`, employer, minSalary: salary, maxSalary: salary, experience: 0,
    }, 'scout');
    careerOf(this.account).applications.push({
      ...application, offerSalary: salary, contribution,
      ...(this.at.day === this.chapterEnd.day ? { deferred: true } : {}),
    });
  }

  private schedule(status: WorkingStatus, applicationId?: string): void {
    const state = careerOf(this.account);
    state.pending = { ...status, age: this.age, at: this.nextDay,
      date: this.calendar.dateOf(this.nextDay.day), ...(applicationId ? { applicationId } : {}) };
  }

  private interviewFinish(application: EmploymentApplication): GameTime | undefined {
    const to = advance(this.at, RULES.interviewMinutes);
    if (application.status === 'interview' && to.day === this.at.day &&
        compareTime(to, application.deadline) <= 0) return to;
  }

  private interview(application: EmploymentApplication): GameTime | undefined {
    const to = this.interviewFinish(application);
    if (!to) return;
    const rng = Rng.of(this.world.seed, 'job-interview-v1', application.id);
    const when = to.day + rng.int(...RULES.decisionDays);
    if (when >= this.chapterEnd.day) return;
    const { base, minimum, maximum } = RULES.offerChance;
    const experience = employmentTenure(this.account, this.at);
    const progress = this.account.achievements?.[`${CAREER_ACHIEVEMENT.id}:${CAREER_ACHIEVEMENT.version}`];
    const relevantWork = application.specialty && Object.values(progress?.contributions ?? {}).includes(application.specialty);
    const hiringConditions = Rng.of(this.world.seed, 'hiring-conditions-v1', application.id).range(-0.08, 0.08);
    const experienceFit = Math.max(-4, Math.min(4, experience - application.experience));
    const chance = Math.max(minimum, Math.min(maximum, base + experienceFit * RULES.offerChancePerYear +
      (relevantWork ? RULES.specialtyBonus : 0) + hiringConditions));
    if (rng.chance(chance)) {
      application.offerSalary = rng.int(application.minSalary / RULES.salaryStep, application.maxSalary / RULES.salaryStep) * RULES.salaryStep;
    }
    application.status = 'waiting';
    application.interviewAt = to;
    application.readyAt = { day: when, minute: TIME.wakeMinute };
    this.setDeadline(application, expiresAt(when + RULES.offerDays - 1, this.chapterEnd));
    careerOf(this.account).busyUntil = to;
    return to;
  }

  /** 새 판(life-v3)에서 한 제안을 수락하면 아직 진행 중인 다른 지원과 제안을 모두 거둔다 */
  private withdrawOthers(accepted: EmploymentApplication): void {
    const date = this.calendar.dateOf(this.at.day);
    for (const application of this.state!.applications) {
      if (application === accepted || application.deferred || application.age !== this.age || !active(application.status)) continue;
      application.status = 'withdrawn';
      application.decidedDate = date;
    }
  }

  private activityTime(kind: 'overtime' | 'weekendWork', context: EmploymentActionContext) {
    if (!isEmployed(this.account) || this.state?.busyUntil && compareTime(this.at, this.state.busyUntil) < 0) return;
    if (kind === 'overtime') {
      const to = advance(this.at, RULES.overtimeMinutes);
      if (this.at.minute < RULES.overtimeFrom || to.day !== this.at.day ||
        compareTime(to, this.chapterEnd) >= 0 || this.state?.overtimeDay === this.at.day) return;
      return { to };
    }
    const weekend = weekendAfter(this.calendar, this.at.day);
    if (context.weekendSelected || this.at.minute < weekend.from.minute || this.at.day !== weekend.from.day ||
      this.nextDay.day > this.chapterEnd.day || this.age === 55 && this.nextDay.day === this.chapterEnd.day ||
      this.state?.workedWeekend === weekend.weekendDate) return;
    return { to: this.nextDay, weekendDate: weekend.weekendDate };
  }

  apply(action: EmploymentAction, context: EmploymentActionContext): { to: GameTime; selectedWeekend: boolean } | undefined {
    if (!available(this.account) || this.age === 29 && this.at.day === this.account.startDay ||
      compareTime(this.at, this.account.at) < 0 ||
      compareTime(this.at, this.chapterEnd) >= 0 || this.state?.busyUntil && compareTime(this.at, this.state.busyUntil) < 0) return;
    this.update();
    let to = this.at;
    switch (action.kind) {
      case 'resign': case 'investor': {
        const mode = action.kind === 'resign' ? 'unemployed' : 'investor';
        const current = employmentMode(this.account);
        if (!this.schedulingAllowed() || current !== (action.kind === 'resign' ? 'employed' : 'unemployed')) return;
        this.schedule({ mode });
        break;
      }
      case 'apply': {
        const opening = this.openings().find(item => item.id === action.id);
        if (!opening) return;
        const application = this.createApplication(opening, 'direct');
        careerOf(this.account).applications.push(application);
        break;
      }
      case 'interview': case 'accept': case 'decline': {
        const item = this.state?.applications.find(application => application.age === this.age && application.id === action.id);
        if (!item || item.deferred || compareTime(this.at, item.readyAt) < 0 ||
          item.status !== 'interview' && item.status !== 'offered') return;
        if (action.kind === 'interview') {
          const finish = this.interview(item);
          if (!finish) return;
          to = finish;
          break;
        }
        if (action.kind === 'accept') {
          if (!this.schedulingAllowed() || item.status !== 'offered' || !item.offerSalary ||
            currentEmployer(this.account)?.id === item.employer.id) return;
          this.schedule({ mode: 'employed', employer: { ...item.employer, salary: item.offerSalary } }, item.id);
          if (isNewStoryMarket(this.calendar)) this.withdrawOthers(item);
        }
        item.status = action.kind === 'accept' ? 'accepted' : 'declined';
        item.decidedDate = this.calendar.dateOf(this.at.day);
        break;
      }
      case 'overtime': case 'weekendWork': {
        const activity = this.activityTime(action.kind, context);
        if (!activity) return;
        const state = careerOf(this.account);
        to = activity.to;
        state.busyUntil = to;
        if (activity.weekendDate) state.workedWeekend = activity.weekendDate;
        else state.overtimeDay = this.at.day;
        recordEmploymentAchievement(this.account, this.world, to, this.chapterEnd, action.kind,
          activity.weekendDate ?? `${this.age}:${this.calendar.dateOf(this.at.day)}`);
        break;
      }
    }
    return { to, selectedWeekend: action.kind === 'weekendWork' };
  }

  view(context: EmploymentActionContext) {
    const all = this.state?.applications.filter(application => !application.deferred)
      .map(application => this.resolve(application)) ?? [];
    const latest = new Map(all.map(application => [application.employer.id, application]));
    const applications = [...latest.values()].map(application => {
      // Pending interview decisions carry the precomputed result only in the engine.
      if (application.status !== 'waiting') return application;
      const visible = { ...application };
      delete visible.offerSalary;
      return visible;
    });
    const events: EmploymentEvent[] = [];
    for (const application of applications) {
      if (application.age !== this.age || compareTime(this.at, application.readyAt) < 0) continue;
      if (application.status === 'interview') {
        events.push({ id: application.id, kind: 'interview', from: application.readyAt, deadline: application.deadline,
          application, canChoose: !!this.interviewFinish(application) });
      }
      if (application.status === 'offered') {
        events.push({ id: application.id, kind: application.source === 'scout' ? 'scout' : 'offer',
          from: application.readyAt, deadline: application.deadline, application,
          canChoose: this.schedulingAllowed() && currentEmployer(this.account)?.id !== application.employer.id });
      }
    }
    const canAct = available(this.account) && (this.age !== 29 || this.at.day !== this.account.startDay);
    return {
      mode: employmentMode(this.account), employer: currentEmployer(this.account), salary: monthlySalary(this.account),
      pending: this.state?.pending, openings: canAct ? this.openings() : [], applications, events,
      canChange: canAct && this.schedulingAllowed(),
      canOvertime: canAct && !!this.activityTime('overtime', context),
      canWorkWeekend: canAct && !!this.activityTime('weekendWork', context),
    };
  }
}

function lastEmployerSalary(account: Account): number {
  const employment = account.employment?.history.filter(item => item.mode === 'employed').at(-1);
  return employment?.employer.salary ?? FIRST_EMPLOYER.salary;
}

export function applyEmploymentAction(account: Account, world: GameWorld, at: GameTime, deadline: GameTime,
  action: EmploymentAction, context: EmploymentActionContext = {}) {
  return new EmploymentRun(account, world, at, deadline).apply(action, context);
}

export function employmentView(account: Account, world: GameWorld, at: GameTime, deadline: GameTime,
  context: EmploymentActionContext = {}) {
  return new EmploymentRun(account, world, at, deadline).view(context);
}

export function syncEmployment(account: Account, world: GameWorld, at: GameTime): void {
  if (!account.employment || !account.lifeEventDays) return;
  new EmploymentRun(account, world, at, {
    day: account.startDay + account.lifeEventDays - 1, minute: TIME.afterClose,
  }).update();
}

export function recordEmploymentAchievement(account: Account, world: GameWorld, at: GameTime, deadline: GameTime,
  contribution: CareerContribution, id: string): void {
  if (!available(account) || !isEmployed(account) || compareTime(at, deadline) >= 0 ||
    account.lifeEventAge === 55 && at.day === deadline.day) return;
  const book = new AchievementBook(account.achievements ??= {});
  const stages = book.contribute<CareerScoutReward>(CAREER_ACHIEVEMENT, contribution, `${contribution}:${id}`);
  const run = new EmploymentRun(account, world, at, deadline);
  for (const stage of stages) run.issueScout(stage.reward.employerIndex, contribution);
}

export function carryEmployment(from: Account, to: Account, calendar: Calendar): void {
  if (from.achievements) to.achievements = structuredClone(from.achievements);
  if (!from.employment) return;
  const state = structuredClone(from.employment);
  const elapsedYears = (to.lifeEventAge ?? 29) - (from.lifeEventAge ?? 29);
  const playedDays = from.at.day + 1 - from.startDay;
  state.completedTradingDays += chapterExperienceDays(from, from.at.day + 1);
  if (isEmployed(from)) state.completedTradingDays += Math.max(0, elapsedYears * RULES.tradingDaysPerYear - playedDays);
  const investment = investmentLivelihood(from);
  if (state.investment && investment) {
    state.investment.priorRealized = investment.realized;
    state.investment.startingRealized = to.realized ?? 0;
  }
  delete state.pending;
  delete state.busyUntil;
  delete state.overtimeDay;
  delete state.workedWeekend;
  for (const application of state.applications) {
    if (application.deferred && available(to)) {
      application.age = to.lifeEventAge!;
      application.readyAt = { day: to.startDay, minute: TIME.wakeMinute };
      application.deadline = { day: to.startDay + RULES.scoutDays - 1, minute: TIME.forcedSleepMinute };
      application.deadlineDate = calendar.dateOf(application.deadline.day);
      // Keep the originating action's date for the career history.
      delete application.deferred;
    } else if (active(application.status)) {
      application.status = 'expired';
      delete application.deferred;
      application.decidedDate = application.deadlineDate;
    }
  }
  to.employment = state;
}

export function employmentStoryWorkplace(account: Pick<Account, 'employment'>): string {
  const latest = account.employment?.history.filter(item => item.mode === 'employed').at(-1);
  return latest ? workplaceKey(latest) : FIRST_EMPLOYER.id;
}

/** 입사 기록 하나의 `employmentStoryWorkplace` 값 */
export function workplaceKey(item: { employer: { id: string }; age: number; date: string }): string {
  return `${item.employer.id}:${item.age}:${item.date}`;
}

export function rememberCareerWorkplace(account: Account, fact: string): void {
  const workplace = employmentStoryWorkplace(account);
  if (workplace === FIRST_EMPLOYER.id) return;
  const facts = careerOf(account).careerWorkplace ??= {};
  facts[fact] = workplace;
}

export function careerWorkplaceMatches(account: Pick<Account, 'employment'>, fact: string, otherFact?: string): boolean {
  const workplaces = account.employment?.careerWorkplace;
  const workplace = workplaces?.[fact] ?? FIRST_EMPLOYER.id;
  return workplace === (otherFact ? workplaces?.[otherFact] ?? FIRST_EMPLOYER.id : employmentStoryWorkplace(account));
}

export function retireEmployment(account: Account, calendar: Calendar, at: GameTime): boolean {
  if (account.lifeEventAge !== 55 || !isEmployed(account)) return false;
  careerOf(account).history.push({ mode: 'retired', age: account.lifeEventAge, at, date: calendar.dateOf(at.day) });
  return true;
}

/** 희망퇴직 신청(이야기 7). 신청만 남기고 직장은 그대로다. */
export function noteRetireOfferApplication(account: Account, at: GameTime): void {
  careerOf(account).retireOffer ??= { at };
}

/** 희망퇴직 신청 기록과 그 신청으로 나간 전이 */
export function retireOfferRecord(account: Pick<Account, 'employment'>) {
  const state = account.employment;
  return { applied: state?.retireOffer, exit: state?.history.find(change => change.retireOffer) };
}

/**
 * 희망퇴직으로 나간다(이야기 7). 퇴사와 같게 회사 일정과 직장 카드를 닫는다.
 * 그날 잡아 둔 퇴사는 이 퇴직으로 바뀌고, 받아 둔 이직은 다음 날 그대로 이어진다.
 */
export function leaveOnRetireOffer(account: Account, calendar: Calendar, at: GameTime): void {
  const state = careerOf(account);
  for (const card of account.cards) {
    if (card.pending && lifeCardById(card.card)?.employedOnly) {
      card.pending = false;
      card.missed = true;
    }
  }
  delete state.investment;
  if (state.pending?.mode === 'unemployed') delete state.pending;
  state.history.push({ mode: 'unemployed', age: account.lifeEventAge!, at, date: calendar.dateOf(at.day), retireOffer: true });
}

export function recordInvestmentExpense(account: Account, amount: number, through: number, days = 1): void {
  const period = account.employment?.investment;
  if (!period) return;
  const overlap = Math.max(0, Math.min(days, through - dateToEpochDay(period.date) + 1));
  period.livingExpenses += Math.round(amount * overlap / days);
}

export function investmentLivelihood(account: Account) {
  const period = account.employment?.investment;
  if (employmentMode(account) !== 'investor' || !period) return;
  return { date: period.date, livingExpenses: period.livingExpenses,
    realized: period.priorRealized + (account.realized ?? 0) - period.startingRealized };
}

const payday = SPECIAL_DAYS.find(rule => rule.id === 'payday' && rule.kind === 'monthDay');
const paydayDate = payday?.kind === 'monthDay' ? payday.day : 25;

function monthPayday(calendar: Calendar, epoch: number, monthOffset: number): number {
  const [year, month] = epochDayToDate(epoch).split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(year, month - 1 + monthOffset, paydayDate)).toISOString().slice(0, 10);
  let payment = dateToEpochDay(date);
  while (!calendar.isTradingEpochDay(payment)) payment--;
  return payment;
}

/** Regular payday closes its interval. The closing day of a chapter can pay a
 * changed contract's remaining wages without counting those days again. */
function intervalSalary(account: Account, calendar: Calendar, day: number, final: boolean): number {
  if (account.retired) return 0;
  const today = calendar.epochDayOf(day);
  const current = monthPayday(calendar, today, 0);
  if (!final && today !== current || final && today === current) return 0;
  const history = account.employment?.history ?? [];
  const changes = history.filter(transition => transition.age === account.lifeEventAge && transition.mode !== 'retired');
  const pending = account.employment?.pending;
  if (pending && pending.age === account.lifeEventAge) changes.push(pending);
  const prior = monthPayday(calendar, today, today > current ? 0 : -1);
  // The existing game closes at the regular payday. Reconcile the final
  // partial interval only when an actual change lands inside it.
  if (final && !changes.some(change => change.at.day <= day && calendar.epochDayOf(change.at.day) > prior)) return 0;
  const next = today > current ? monthPayday(calendar, today, 1) : current;
  const initial = history.filter(transition => transition.age < (account.lifeEventAge ?? 0)).at(-1) ?? INITIAL;
  if (!changes.length && !final) return initial.mode === 'employed' ? initial.employer.salary : 0;

  // 희망퇴직의 위로금은 나간 날이 든 구간의 월급부터 대신한다. 그 구간에서 나가기 전의 날은 세지 않는다.
  const severed = changes.find(change => change.retireOffer);
  const cut = severed ? calendar.epochDayOf(severed.at.day) : NaN;
  const severedHere = cut > prior && cut <= next;
  let employedDaysValue = 0;
  let tradingDays = 0;
  let status: WorkingStatus = initial;
  let changeIndex = 0;
  for (let date = prior + 1; date <= next; date++) {
    if (!calendar.isTradingEpochDay(date)) continue;
    while (changeIndex < changes.length && calendar.epochDayOf(changes[changeIndex]!.at.day) <= date) {
      status = changes[changeIndex++]!;
    }
    tradingDays++;
    if (date <= today && status.mode === 'employed' && !(severedHere && date < cut)) employedDaysValue += status.employer.salary;
  }
  return Math.round(employedDaysValue / tradingDays);
}

export function paydaySalary(account: Account, calendar: Calendar, day: number): number {
  return intervalSalary(account, calendar, day, false);
}

export function closingEmploymentSalary(account: Account, calendar: Calendar, day: number): number {
  if (!account.lifeEventDays || day !== account.startDay + account.lifeEventDays - 1) return 0;
  return intervalSalary(account, calendar, day, true);
}
