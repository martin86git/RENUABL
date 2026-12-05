"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { commissionStatements, PERIOD_WORDS, type CommissionSale, type Period } from "@/lib/domain/design/commission-statement";
import {
  SETTING_GROUPS,
  commissionOf,
  getSetting,
  marginFor,
  withCommissionChoice,
  withSetting,
  type CapKind,
  type CommissionMode,
  type CommissionPeriod,
  type HurdleKind,
  type Workspace,
} from "@/lib/domain/design/pricing";
import { NumberBox, shown, stored } from "./design-settings";

const COMMISSION_WAYS: { mode: CommissionMode; title: string; what: string }[] = [
  { mode: "size", title: "By system size", what: "Dollars a kW of solar and a kWh of battery, added to the price." },
  { mode: "fixed", title: "A set amount a sale", what: "The same amount on every sale, whatever its size, added to the price." },
  {
    mode: "margin",
    title: "A share of the margin",
    what: "A split of what is left after hardware and installation. The price doesn't change.",
  },
];

const HURDLE_WORDS: Record<HurdleKind, string> = {
  deal: "Margin on the deal",
  sales: "Dollars of sales in a period",
  count: "Number of sales in a period",
};
const CAP_WORDS: Record<CapKind, string> = {
  deal: "Commission on one sale",
  commission: "Commission in a period",
  count: "Number of sales paid in a period",
};
const PERIOD_NAMES: Record<CommissionPeriod, string> = { week: "Week", month: "Month", quarter: "Quarter", year: "Financial year" };

/** Two systems the settings are shown on, so each choice can be seen at work. */
const COMMISSION_EXAMPLES = [
  { name: "6.6 kW solar", pvKw: 6.6, batteryKwh: 0 },
  { name: "10 kW solar and a 16 kWh battery", pvKw: 10, batteryKwh: 16 },
];

const card = "rounded-lg bg-surface p-5 shadow-[var(--shadow-soft)] ring-1 ring-line sm:p-6";
const select = "block min-h-10 w-full rounded-md border border-line bg-surface px-2 text-sm outline-none focus:border-forest";
const dollars = (n: number) => `$${Math.round(n).toLocaleString("en-AU")}`;

/**
 * Settings → Sales commission (5 Dec 2026, Martin): how a sale's commission is worked out (by size, a set amount, or a
 * share of the margin); a hurdle and a cap by the deal, by dollars of sales or commission in a period, or by a count of
 * sales in a period; what that comes to on two example systems; and each salesperson's statement for the period.
 */
export function CommissionSettings({ workspace, onChange }: { workspace: Workspace; onChange: (next: Workspace) => void }) {
  const c = workspace.settings.commission;
  const split = c.mode === "margin";
  const byPeriod = c.hurdleBy !== "deal" || c.capBy !== "deal";
  const choose = (choice: Parameters<typeof withCommissionChoice>[1]) =>
    onChange({ ...workspace, settings: withCommissionChoice(workspace.settings, choice) });
  const box = (path: string, o: { help?: string; label?: string; unit?: string } = {}) => {
    const f = SETTING_GROUPS.flatMap((g) => g.fields).find((x) => x.path === path)!;
    const count = o.unit === "sales";
    return (
      <label key={path} className="block text-sm text-ink">
        <span className="flex justify-between gap-2">
          {o.label ?? f.label} <span className="text-xs text-muted">{o.unit ?? f.unit}</span>
        </span>
        <span className="mt-1 block">
          <NumberBox
            value={shown(f, getSetting(workspace.settings, path))}
            onChange={(v) => v !== null && onChange({ ...workspace, settings: withSetting(workspace.settings, path, stored(f, v)) })}
            min={shown(f, f.min)}
            max={count ? 1000 : shown(f, f.max)}
            step={count ? 1 : f.unit === "%" ? 1 : f.step}
            label={o.label ?? f.label}
          />
        </span>
        {o.help && <span className="mt-1 block text-xs text-muted">{o.help}</span>}
      </label>
    );
  };
  const period = PERIOD_WORDS[c.period];
  const hurdleHelp: Record<HurdleKind, string> = {
    deal: split
      ? "Margin the business keeps first on each deal: the share is of the margin above it."
      : "Commission is paid only on a deal whose margin is at least this, so a deal discounted below it pays none.",
    sales: `A salesperson's deals ${period.this} must add up to this before commission is paid.`,
    count: `A salesperson must make this many sales ${period.this} before commission is paid.`,
  };
  const capHelp: Record<CapKind, string> = {
    deal: "The most one sale pays.",
    commission: `The most a salesperson is paid ${period.this}. Sales after it is reached pay nothing more.`,
    count: `Commission is paid on a salesperson's first so many sales ${period.this}, none after.`,
  };

  return (
    <>
      <section className={card} aria-label="How commission is worked out">
        <h2 className="text-[19px] tracking-tight text-ink">How commission is worked out</h2>
        <p className="mt-1 text-sm text-ink-2">Switching keeps the figures of the others, for when you come back.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="How commission is worked out">
          {COMMISSION_WAYS.map((w) => {
            const on = c.mode === w.mode;
            return (
              <button
                key={w.mode}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => !on && choose({ mode: w.mode })}
                className={`rounded-md p-3 text-left transition ${on ? "bg-surface ring-2 ring-sun-line" : "bg-canvas ring-1 ring-line hover:ring-ink-2"}`}
              >
                <span className="flex items-center gap-2 text-sm font-medium text-ink">
                  <span
                    className={`size-3 shrink-0 rounded-full border ${on ? "border-sun-line bg-sun-line" : "border-line bg-surface"}`}
                  />
                  {w.title}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-muted">{w.what}</span>
              </button>
            );
          })}
        </div>

        <div key={c.mode} className="mt-5 grid gap-x-5 gap-y-3 sm:grid-cols-2">
          {c.mode === "size" && [box("commission.perPvKw"), box("commission.perBatteryKwh")]}
          {c.mode === "fixed" && box("commission.fixed", { help: "Paid on every sale, solar only or with a battery." })}
          {split &&
            box("commission.share", {
              help: `The salesperson's share; the business keeps ${Math.round((1 - c.share) * 100)}%. For a 60 / 40 split, type 60.`,
            })}
        </div>
      </section>

      <section className={card} aria-label="Hurdle and cap">
        <h2 className="text-[19px] tracking-tight text-ink">Hurdle and cap</h2>
        <p className="mt-1 text-sm text-ink-2">
          Both are optional: leave them at 0 for none. A hurdle unlocks commission; a cap limits it at the top.
        </p>
        <div className="mt-4 grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="block text-sm text-ink">
              Hurdle by
              <select className={`${select} mt-1`} value={c.hurdleBy} onChange={(e) => choose({ hurdleBy: e.target.value as HurdleKind })}>
                {(Object.keys(HURDLE_WORDS) as HurdleKind[]).map((k) => (
                  <option key={k} value={k}>
                    {HURDLE_WORDS[k]}
                  </option>
                ))}
              </select>
            </label>
            <div key={`h-${c.hurdleBy}-${c.mode}`}>
              {box("commission.hurdle", {
                label: "Hurdle",
                unit: c.hurdleBy === "count" ? "sales" : "$",
                help: hurdleHelp[c.hurdleBy],
              })}
            </div>
          </div>
          <div className="space-y-2">
            <label className="block text-sm text-ink">
              Cap by
              <select className={`${select} mt-1`} value={c.capBy} onChange={(e) => choose({ capBy: e.target.value as CapKind })}>
                {(Object.keys(CAP_WORDS) as CapKind[]).map((k) => (
                  <option key={k} value={k}>
                    {CAP_WORDS[k]}
                  </option>
                ))}
              </select>
            </label>
            <div key={`c-${c.capBy}`}>
              {box("commission.cap", { label: "Cap", unit: c.capBy === "count" ? "sales" : "$", help: capHelp[c.capBy] })}
            </div>
          </div>
        </div>
        {byPeriod && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4 text-sm text-ink">
            <span>Counted over</span>
            <div className="flex gap-1" role="radiogroup" aria-label="Counted over">
              {(Object.keys(PERIOD_NAMES) as CommissionPeriod[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={c.period === p}
                  onClick={() => choose({ period: p })}
                  className={`rounded-full px-3 py-1 text-xs ring-1 ${c.period === p ? "bg-primary text-white ring-primary" : "bg-surface text-ink-2 ring-line hover:ring-ink-2"}`}
                >
                  {PERIOD_NAMES[p]}
                </button>
              ))}
            </div>
            <span className="w-full text-xs text-muted">
              Worked out across each salesperson&apos;s sales, by the deal&apos;s owner and the day it was won. A deal&apos;s quote still
              shows its full commission.
            </span>
          </div>
        )}
        {c.hurdleBy !== "deal" && (
          <div className="mt-4 border-t border-line pt-4 text-sm text-ink">
            <p>When the hurdle is reached</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="When the hurdle is reached">
              {(
                [
                  ["all", "Pay every sale in the period", "The sales before the hurdle are paid too, once it is reached."],
                  ["after", "Pay from the sale that reaches it", "The sales before the hurdle pay nothing."],
                ] as const
              ).map(([v, title, what]) => {
                const on = c.unlockPays === v;
                return (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => !on && choose({ unlockPays: v })}
                    className={`rounded-md p-3 text-left transition ${on ? "bg-surface ring-2 ring-sun-line" : "bg-canvas ring-1 ring-line hover:ring-ink-2"}`}
                  >
                    <span className="block text-sm font-medium text-ink">{title}</span>
                    <span className="mt-1 block text-xs text-muted">{what}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <section className={card} aria-label="At work">
        <h2 className="text-[19px] tracking-tight text-ink">At work</h2>
        <p className="mt-1 text-sm text-ink-2">
          One deal with your margin settings, before anything is changed on a quote
          {byPeriod ? ", leaving out the hurdle and cap counted over a period" : ""}.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {COMMISSION_EXAMPLES.map((ex) => {
            const margin = marginFor(ex.pvKw, ex.batteryKwh, workspace.settings.margin);
            const pay = commissionOf(c, ex.pvKw, ex.batteryKwh, margin);
            const rows: [string, string][] = split
              ? [
                  ["Margin to split", dollars(margin)],
                  ["Commission", dollars(pay)],
                  ["The business keeps", dollars(margin - pay)],
                ]
              : [
                  ["Commission, added to the price", dollars(pay)],
                  ["The business's margin", dollars(margin)],
                ];
            return (
              <dl key={ex.name} className="rounded-md bg-canvas p-3 text-sm">
                <p className="mb-2 font-medium text-ink">{ex.name}</p>
                {rows.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3">
                    <dt className="text-muted">{k}</dt>
                    <dd className="tabular-nums text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            );
          })}
        </div>
      </section>

      <CommissionStatement workspace={workspace} />
    </>
  );
}

/** Each salesperson's commission for a period: their won deals, the hurdle and cap, and what is paid. */
function CommissionStatement({ workspace }: { workspace: Workspace }) {
  const c = workspace.settings.commission;
  const [back, setBack] = useState(0);
  const [got, setGot] = useState<{ period: Period; sales: CommissionSale[]; key: string } | "none" | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const key = `${c.period}-${back}`;

  useEffect(() => {
    let gone = false;
    fetch(`/api/design/commission?period=${c.period}&back=${back}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { ok?: boolean; period: Period; sales: CommissionSale[] } | null) => {
        if (!gone) setGot(j?.ok ? { period: j.period, sales: j.sales, key: `${c.period}-${back}` } : "none");
      })
      .catch(() => !gone && setGot("none"));
    return () => {
      gone = true;
    };
  }, [c.period, back]);

  // Someone who can't see costs, or a business with no deals of its own, gets nothing here.
  if (got === "none") return null;
  const ready = got && got.key === key ? got : null;
  const statements = ready ? commissionStatements(c, ready.sales) : [];

  return (
    <section className={card} aria-label="Commission by salesperson">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[19px] tracking-tight text-ink">Commission by salesperson</h2>
        <div className="flex items-center gap-1 text-sm text-ink">
          <button
            type="button"
            aria-label="Earlier"
            onClick={() => setBack((b) => b + 1)}
            className="grid size-8 place-items-center rounded-full ring-1 ring-line hover:ring-ink-2"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="min-w-36 text-center tabular-nums">{ready?.period.label ?? "…"}</span>
          <button
            type="button"
            aria-label="Later"
            disabled={back === 0}
            onClick={() => setBack((b) => Math.max(0, b - 1))}
            className="grid size-8 place-items-center rounded-full ring-1 ring-line hover:ring-ink-2 disabled:opacity-40"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
      <p className="mt-1 text-sm text-ink-2">
        Deals won in the period, by their owner, each with the commission its signed proposal carries. A guide to pay from, not a payslip.
      </p>
      {!ready ? (
        <p className="mt-4 text-sm text-muted">Reading the period&apos;s sales…</p>
      ) : !statements.length ? (
        <p className="mt-4 text-sm text-muted">No deals won in this period.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line">
          {statements.map((s) => {
            const id = s.owner ?? "none";
            const shut = open !== id;
            return (
              <li key={id} className="py-3">
                <button type="button" onClick={() => setOpen(shut ? id : null)} className="flex w-full items-start gap-3 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{s.owner ?? "No owner"}</span>
                    <span className="block text-xs text-muted">
                      {s.sales} {s.sales === 1 ? "sale" : "sales"} · {dollars(s.salesValue)}
                      {s.hurdleWords ? ` · ${s.hurdleWords}` : ""}
                      {s.capWords ? ` · ${s.capWords}` : ""}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block text-sm tabular-nums text-ink">{dollars(s.total)}</span>
                    {!s.unlocked && s.waiting > 0 && <span className="block text-xs text-sun-ink">{dollars(s.waiting)} waiting</span>}
                  </span>
                </button>
                {!shut && (
                  <table className="mt-2 w-full text-xs">
                    <tbody>
                      {s.rows.map((r) => (
                        <tr key={r.sale.jobId} className="border-t border-line">
                          <td className="py-1.5 pr-2 text-muted tabular-nums">{r.sale.wonOn.slice(5).split("-").reverse().join("/")}</td>
                          <td className="py-1.5 pr-2 text-ink">
                            <a className="hover:underline" href={`/design/deals/${r.sale.jobId}`}>
                              {r.sale.customer}
                            </a>
                            {r.note && <span className="block text-muted">{r.note}</span>}
                          </td>
                          <td className="py-1.5 pr-2 text-right text-muted tabular-nums">{dollars(r.sale.value)}</td>
                          <td className="py-1.5 text-right tabular-nums text-ink">{r.pays === null ? "–" : dollars(r.pays)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
