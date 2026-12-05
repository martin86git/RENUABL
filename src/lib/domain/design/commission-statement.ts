/**
 * What each salesperson is paid in a period (5 Dec 2026, Martin: hurdles and caps by dollars of sales or a count of
 * sales "within a certain time period"): their won deals in it, each with the commission its signed proposal carries,
 * set against the business's hurdle and cap by sales, count or commission (pricing.ts `CommissionRule`). A hurdle or
 * cap by the deal is already in each deal's commission. Pure, tested.
 */
import type { ISODate } from "../types";
import { commissionOf, perDealRule, type CommissionPeriod, type CommissionRule } from "./pricing";

export interface CommissionSale {
  jobId: string;
  /** The deal's owner, by email; null when nobody owns it. */
  owner: string | null;
  customer: string;
  title: string;
  /** The day it was won, in the market's time. */
  wonOn: ISODate;
  /** What the deal is worth, as on the deal. */
  value: number;
  /** The commission its signed proposal carries, ex GST; null when it has no signed proposal to read it from. */
  commission: number | null;
  /** The deal's size, to work commission out from when there is no signed proposal (by size or a set amount). */
  kw?: number | null;
  batteryKwh?: number;
}

export interface StatementRow {
  sale: CommissionSale;
  /** What it pays; null when there is no figure to pay from. */
  pays: number | null;
  note?: string;
}

export interface Statement {
  owner: string | null;
  sales: number;
  salesValue: number;
  /** Commission is being paid in the period (no hurdle by sales or count, or it is reached). */
  unlocked: boolean;
  /** How far towards the hurdle, in words, when there is one by sales or count. */
  hurdleWords: string | null;
  /** How far towards the hurdle, 0 to 1; null with none by sales or count. */
  hurdleShare: number | null;
  /** What is still needed to unlock commission, in words, while the hurdle isn't reached. */
  toUnlock: string | null;
  /** Where the cap stands, in words, when there is one by commission or count. */
  capWords: string | null;
  /** How much of the cap is used, 0 to 1; null with none by commission or count. */
  capShare: number | null;
  rows: StatementRow[];
  /** What is paid in the period. */
  total: number;
  /** What would be paid once the hurdle is reached, while it isn't (only when reaching it pays the earlier sales). */
  waiting: number;
}

export interface Period {
  from: ISODate;
  to: ISODate;
  label: string;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const day = (y: number, m: number, d: number): ISODate => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10) as ISODate;

/**
 * The period holding `today`, or `back` periods before it: a week Monday to Sunday, a calendar month, a quarter
 * (January to March…, which are the financial year's quarters too), or a financial year (1 July to 30 June).
 */
export function periodOf(today: ISODate, period: CommissionPeriod, back = 0): Period {
  const [y, m, d] = today.split("-").map(Number);
  if (period === "week") {
    const at = new Date(Date.UTC(y, m - 1, d));
    const monday = d - ((at.getUTCDay() + 6) % 7) - back * 7;
    const from = day(y, m - 1, monday);
    const [fy, fm, fd] = from.split("-").map(Number);
    return { from, to: day(y, m - 1, monday + 6), label: `Week of ${fd} ${MONTHS[fm - 1]} ${fy}` };
  }
  if (period === "month") {
    const start = new Date(Date.UTC(y, m - 1 - back, 1));
    const sy = start.getUTCFullYear();
    const sm = start.getUTCMonth();
    return { from: day(sy, sm, 1), to: day(sy, sm + 1, 0), label: `${MONTHS[sm]} ${sy}` };
  }
  if (period === "quarter") {
    const q = Math.floor((m - 1) / 3);
    const start = new Date(Date.UTC(y, q * 3 - back * 3, 1));
    const sy = start.getUTCFullYear();
    const sm = start.getUTCMonth();
    return { from: day(sy, sm, 1), to: day(sy, sm + 3, 0), label: `${MONTHS[sm].slice(0, 3)} to ${MONTHS[sm + 2].slice(0, 3)} ${sy}` };
  }
  const startYear = (m >= 7 ? y : y - 1) - back;
  return {
    from: day(startYear, 6, 1),
    to: day(startYear + 1, 5, 30),
    label: `${startYear}–${String(startYear + 1).slice(2)} financial year`,
  };
}

export const PERIOD_WORDS: Record<CommissionPeriod, { a: string; this: string }> = {
  week: { a: "a week", this: "this week" },
  month: { a: "a month", this: "this month" },
  quarter: { a: "a quarter", this: "this quarter" },
  year: { a: "a financial year", this: "this financial year" },
};

const dollars = (n: number) => `$${Math.round(n).toLocaleString("en-AU")}`;
const sales = (n: number) => `${n} ${n === 1 ? "sale" : "sales"}`;

/**
 * A deal won with no signed proposal (moved by hand, brought in from another CRM): its commission from the rule where
 * the rule doesn't need its margin (a set amount, or by size when its kW is known), else null.
 */
function withoutProposal(rule: CommissionRule, sale: CommissionSale): { amount: number; note: string } | null {
  if (rule.mode === "margin" || (rule.hurdleBy === "deal" && rule.hurdle > 0)) return null;
  const deal = perDealRule(rule);
  if (rule.mode === "fixed") return { amount: commissionOf(deal, 0, 0, 0), note: "No signed proposal: the set amount" };
  if (!sale.kw) return null;
  return {
    amount: commissionOf(deal, sale.kw, sale.batteryKwh ?? 0, 0),
    note: "No signed proposal: worked out from the deal's size",
  };
}

/** Each salesperson's statement for the sales given (those won in one period), the busiest first, nobody's last. */
export function commissionStatements(
  rule: CommissionRule,
  sold: readonly CommissionSale[],
  /** People to give a statement to even with no sales in the period. */
  everyone: readonly string[] = [],
): Statement[] {
  const byOwner = new Map<string | null, CommissionSale[]>();
  for (const s of sold) byOwner.set(s.owner, [...(byOwner.get(s.owner) ?? []), s]);
  for (const o of everyone) if (!byOwner.has(o)) byOwner.set(o, []);
  const hurdle = rule.hurdleBy !== "deal" && rule.hurdle > 0 ? rule.hurdle : 0;
  const cap = rule.capBy !== "deal" && rule.cap > 0 ? rule.cap : 0;

  const out = [...byOwner].map(([owner, list]): Statement => {
    const ordered = [...list].sort((a, b) => a.wonOn.localeCompare(b.wonOn) || a.jobId.localeCompare(b.jobId));
    const salesValue = Math.round(ordered.reduce((t, s) => t + s.value, 0));
    const reached = rule.hurdleBy === "sales" ? salesValue : ordered.length;
    const unlocked = !hurdle || reached >= hurdle;
    const hurdleWords = !hurdle
      ? null
      : rule.hurdleBy === "sales"
        ? `${dollars(salesValue)} of ${dollars(hurdle)} sold${unlocked ? ": unlocked" : ""}`
        : `${ordered.length} of ${sales(hurdle)}${unlocked ? ": unlocked" : ""}`;

    let paid = 0;
    let counted = 0;
    let waiting = 0;
    // Where the salesperson had got to by each sale, for a hurdle that pays only from the sale that reaches it.
    let soFar = 0;
    const after = rule.unlockPays === "after";
    const rows = ordered.map((sale): StatementRow => {
      soFar += rule.hurdleBy === "sales" ? sale.value : 1;
      const worked = withoutProposal(rule, sale);
      const earned = sale.commission ?? worked?.amount ?? null;
      const from = sale.commission === null && worked ? worked.note : undefined;
      const row = (pays: number, note?: string): StatementRow => {
        const words = [note, from].filter(Boolean).join(". ");
        return { sale, pays, ...(words ? { note: words } : {}) };
      };
      if (earned === null) return { sale, pays: null, note: "No signed proposal to work it out from" };
      if (after && hurdle && soFar < hurdle) return row(0, "Before the hurdle");
      if (!unlocked) {
        waiting += earned;
        return row(0, "Waiting for the hurdle");
      }
      if (rule.capBy === "count" && cap && counted >= cap) return row(0, `Past the cap of ${sales(cap)}`);
      counted += 1;
      if (rule.capBy === "commission" && cap) {
        const pays = Math.max(0, Math.min(earned, cap - paid));
        paid += pays;
        return row(pays, pays < earned ? `Cap of ${dollars(cap)} reached` : undefined);
      }
      paid += earned;
      return row(earned);
    });
    const capWords = !cap
      ? null
      : rule.capBy === "count"
        ? `${Math.min(counted, cap)} of ${sales(cap)} paid`
        : `${dollars(paid)} of ${dollars(cap)} cap`;
    const toGo = hurdle - reached;
    return {
      owner,
      sales: ordered.length,
      salesValue,
      unlocked,
      hurdleWords,
      hurdleShare: hurdle ? Math.min(1, reached / hurdle) : null,
      toUnlock:
        !hurdle || unlocked
          ? null
          : rule.hurdleBy === "sales"
            ? `${dollars(toGo)} more in sales to unlock commission`
            : `${toGo} more ${toGo === 1 ? "sale" : "sales"} to unlock commission`,
      capWords,
      capShare: !cap ? null : Math.min(1, (rule.capBy === "count" ? counted : paid) / cap),
      rows,
      total: Math.round(paid),
      waiting: Math.round(waiting),
    };
  });
  return out.sort((a, b) => (a.owner === null ? 1 : b.owner === null ? -1 : b.salesValue - a.salesValue));
}

/** How the business pays commission, in a salesperson's words: what each deal pays, the hurdle and the cap. */
export function ruleWords(rule: CommissionRule): string[] {
  const p = PERIOD_WORDS[rule.period];
  const out: string[] = [];
  if (rule.mode === "fixed") out.push(`${dollars(rule.fixed)} on each sale.`);
  else if (rule.mode === "margin")
    out.push(
      `${Math.round(rule.share * 100)}% of the margin on each sale${rule.hurdleBy === "deal" && rule.hurdle > 0 ? `, above the first ${dollars(rule.hurdle)}` : ""}.`,
    );
  else out.push(`${dollars(rule.perPvKw)} a kW of solar and ${dollars(rule.perBatteryKwh)} a kWh of battery on each sale.`);
  if (rule.hurdle > 0) {
    if (rule.hurdleBy === "deal" && rule.mode !== "margin") out.push(`Paid on a sale whose margin is ${dollars(rule.hurdle)} or more.`);
    const after = rule.unlockPays === "after" ? "from the sale that reaches it" : "on every sale in it, those before too";
    if (rule.hurdleBy === "sales") out.push(`Unlocks once you sell ${dollars(rule.hurdle)} in ${p.a}, then pays ${after}.`);
    if (rule.hurdleBy === "count") out.push(`Unlocks after ${sales(rule.hurdle)} in ${p.a}, then pays ${after}.`);
  }
  if (rule.cap > 0) {
    if (rule.capBy === "deal") out.push(`Up to ${dollars(rule.cap)} a sale.`);
    if (rule.capBy === "commission") out.push(`Up to ${dollars(rule.cap)} in ${p.a}.`);
    if (rule.capBy === "count") out.push(`Paid on your first ${sales(rule.cap)} in ${p.a}.`);
  }
  return out;
}
