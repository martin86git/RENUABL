/**
 * Deals by the year they were made (2 Dec 2026, Martin: "we should also have a way of filtering deals by year", with
 * leads five and six years old brought in from another CRM beside this year's). The year is the market's own, so a
 * deal made on New Year's morning in Melbourne isn't counted in the year before.
 */
import { LAUNCH_MARKET } from "../market";

/** The year a deal was made, in the market's time; null when its date can't be read. */
export function yearOfDeal(createdAt: string | null | undefined): number | null {
  if (!createdAt) return null;
  const at = new Date(createdAt);
  if (Number.isNaN(at.getTime())) return null;
  const year = Number(new Intl.DateTimeFormat("en-AU", { timeZone: LAUNCH_MARKET.timeZone, year: "numeric" }).format(at));
  return Number.isFinite(year) ? year : null;
}

/** Every year the deals were made in, newest first, each with how many. */
export function dealYears(deals: readonly { createdAt: string }[]): { year: number; count: number }[] {
  const counts = new Map<number, number>();
  for (const d of deals) {
    const y = yearOfDeal(d.createdAt);
    if (y !== null) counts.set(y, (counts.get(y) ?? 0) + 1);
  }
  return [...counts].map(([year, count]) => ({ year, count })).sort((a, b) => b.year - a.year);
}

/** Whether a deal shows under the year chosen (null is every year). */
export const inYear = (createdAt: string, year: number | null): boolean => year === null || yearOfDeal(createdAt) === year;
