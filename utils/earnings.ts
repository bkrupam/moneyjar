import { DAYS_IN_MONTH, SECONDS_IN_DAY, COIN_VALUE } from '../constants';

export function getDailySalary(monthlySalary: number): number {
  return monthlySalary / DAYS_IN_MONTH;
}

/** Rupees earned since a given timestamp (ms), with 2 decimal places. */
export function calcEarningsSince(fromMs: number, monthlySalary: number): number {
  const dailySalary = getDailySalary(monthlySalary);
  const rupeesPerSecond = dailySalary / SECONDS_IN_DAY;
  const secondsElapsed = Math.max(0, (Date.now() - fromMs) / 1000);
  return parseFloat((secondsElapsed * rupeesPerSecond).toFixed(2));
}

/** How many coins should exist for a given rupee amount. */
export function coinsForAmount(rupees: number): number {
  return Math.floor(rupees / COIN_VALUE);
}

/** Whether the collect button should be enabled. */
export function canCollect(uncollected: number, monthlySalary: number): boolean {
  const daily = getDailySalary(monthlySalary);
  return uncollected >= daily * 0.9;
}
