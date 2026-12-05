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
  // Australia is ahead of UTC, so only the last day of December (UTC) can fall in the next year in the market.
  // Every other day is the UTC year, read with no formatter (5 Dec 2026, Martin: Deals slow: a formatter made for each
  // of 16,000 deals took seconds on every redraw).
  if (!(at.getUTCMonth() === 11 && at.getUTCDate() === 31)) return at.getUTCFullYear();
  const year = Number(marketYear().format(at));
  return Number.isFinite(year) ? year : null;
}

let yearFormat: Intl.DateTimeFormat | null = null;
/** One formatter for the market's year, made once. */
function marketYear(): Intl.DateTimeFormat {
  return (yearFormat ??= new Intl.DateTimeFormat("en-AU", { timeZone: LAUNCH_MARKET.timeZone, year: "numeric" }));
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
