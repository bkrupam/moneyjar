import { DAYS_IN_MONTH, SECONDS_IN_DAY, NOTE_INTERVAL_SECONDS } from '../constants';

export function getDailySalary(monthlySalary: number): number {
  return monthlySalary / DAYS_IN_MONTH;
}

/** Earnings since a given timestamp (ms), with 2 decimal places. */
export function calcEarningsSince(fromMs: number, monthlySalary: number): number {
  const dailySalary = getDailySalary(monthlySalary);
  const perSecond = dailySalary / SECONDS_IN_DAY;
  const secondsElapsed = Math.max(0, (Date.now() - fromMs) / 1000);
  return parseFloat((secondsElapsed * perSecond).toFixed(2));
}

/**
 * Note count is purely time-based: one note per NOTE_INTERVAL_SECONDS elapsed.
 * This keeps the jar visually alive regardless of salary size — a ₹20k earner
 * and a ₹2L earner both see notes dropping in at the same visual rate.
 * The currency amount shown still reflects actual rupees/currency earned.
 */
export function coinsForAmount(earned: number, monthlySalary: number): number {
  if (!monthlySalary) return 0;
  const perSecond = getDailySalary(monthlySalary) / SECONDS_IN_DAY;
  const secondsElapsed = earned / perSecond;
  return Math.floor(secondsElapsed / NOTE_INTERVAL_SECONDS);
}

/** Whether the collect button should be enabled. */
export function canCollect(uncollected: number, monthlySalary: number): boolean {
  const daily = getDailySalary(monthlySalary);
  return uncollected >= daily * 0.9;
}
