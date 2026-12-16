import { TIME } from './time.ts';
import { MONEY } from './money.ts';

export interface Employer {
  id: string;
  name: string;
}

export interface EmployerContract extends Employer {
  salary: number;
}

export const FIRST_EMPLOYER = { id: 'first-office', name: '첫 직장', salary: MONEY.salary } satisfies EmployerContract;

export const EMPLOYMENT_RULES = {
  interviewMinutes: 60,
  interviewDays: 5,
  decisionDays: [2, 4],
  offerDays: 5,
  scoutDays: 5,
  overtimeMinutes: 60,
  overtimeFrom: TIME.afterClose,
  salaryStep: 100_000,
  salaryVariation: 100_000,
  scoutRaise: 400_000,
  offerChancePerYear: 0.06,
  offerChance: { base: 0.55, minimum: 0.25, maximum: 0.94 },
  openingCount: 4,
  postingDays: 20,
  specialtyBonus: 0.1,
  initialExperienceYears: 2,
  tradingDaysPerYear: 246,
} as const;

export const EMPLOYMENT_OPENINGS = [
  { id: 'hanbit-retail', name: '한빛 유통', minSalary: 2_600_000, maxSalary: 3_000_000, experience: 2, specialty: 'audit' },
  { id: 'saebom-logistics', name: '새봄 물류', minSalary: 2_800_000, maxSalary: 3_300_000, experience: 4, specialty: 'collaboration' },
  { id: 'daon-trading', name: '다온 상사', minSalary: 2_800_000, maxSalary: 3_400_000, experience: 5, specialty: 'improvement' },
  { id: 'neulbom-retail', name: '늘봄 상회', minSalary: 2_200_000, maxSalary: 2_500_000, experience: 1, specialty: 'audit' },
  { id: 'haeon-distribution', name: '해온 유통', minSalary: 2_400_000, maxSalary: 2_900_000, experience: 2, specialty: 'collaboration' },
  { id: 'narim-services', name: '나림 서비스', minSalary: 2_200_000, maxSalary: 2_700_000, experience: 1, specialty: 'improvement' },
  { id: 'gaonnuri-distribution', name: '가온 유통', minSalary: 3_100_000, maxSalary: 3_800_000, experience: 7, specialty: 'audit' },
  { id: 'nadri-logistics', name: '나드리 물류', minSalary: 3_300_000, maxSalary: 4_200_000, experience: 9, specialty: 'collaboration' },
] as const;

export const SCOUT_EMPLOYERS = [
  { id: 'danbi-distribution', name: '단비 유통' },
  { id: 'onyu-logistics', name: '온유 물류' },
  { id: 'bada-trading', name: '바다 상사' },
] as const;
