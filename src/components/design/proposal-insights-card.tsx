"use client";

/**
 * What the customer did on their proposal (30 Nov 2026, Martin: proposal insights), on the business's proposal screen:
 * what it may mean first, then where their time went, the systems and configurator steps they pressed, what they never
 * reached and taps on things that do nothing. Read by rule from their visits; nothing here goes to the customer.
 */
import { useEffect, useState } from "react";
import { Eye } from "lucide-react";
import clsx from "clsx";
import { timeWords, type ProposalInsights, type SignalTone } from "@/lib/domain/design/proposal-insights";
import { loadProposalInsights } from "@/lib/services/proposals";
import { ui } from "./design-shell";

const TONE: Record<SignalTone, string> = { act: "bg-danger", watch: "bg-warning", good: "bg-positive" };

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Australia/Melbourne",
  });

function Bar({ label, value, of, note }: { label: string; value: number; of: number; note: string }) {
  return (
    <li>
      <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
        <span className="min-w-0 truncate text-ink">{label}</span>
        <span className="shrink-0 tabular-nums text-muted">{note}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-ink" style={{ width: `${Math.max(4, (value / (of || 1)) * 100)}%` }} />
      </div>
    </li>
  );
}

export function ProposalInsightsCard({ jobId, refreshKey }: { jobId: string; refreshKey?: unknown }) {
  const [data, setData] = useState<ProposalInsights | null>(null);
  useEffect(() => {
    let live = true;
    const read = () => void loadProposalInsights(jobId).then((res) => live && res.ok && setData(res.insights));
    read();
    const every = window.setInterval(read, 60_000);
    return () => {
      live = false;
      window.clearInterval(every);
    };
  }, [jobId, refreshKey]);
  if (!data) return null;

  return (
    <section className="space-y-3 border-t border-line pt-4" aria-label="What the customer looked at">
      <p className={clsx(ui.eyebrow, "flex items-center gap-1.5")}>
        <Eye className="size-3.5" aria-hidden /> What they looked at
      </p>
      {!data.visits ? (
        <p className="text-xs text-muted">Nothing yet. Once your customer opens the proposal, what they read and press shows here.</p>
      ) : (
        <>
          <p className="text-[13px] text-ink">
            {data.visits} visit{data.visits === 1 ? "" : "s"}
            {data.days > 1 ? ` over ${data.days} days` : ""} · {timeWords(data.seconds)} in all
          </p>
          <p className="-mt-2 text-xs text-muted">
            Last {data.lastAt ? when(data.lastAt) : ""} · {data.devices.map((d) => (d === "phone" ? "phone" : "computer")).join(" and ")}
            {data.configured ? " · tried the configurator" : ""}
          </p>

          {data.signals.length > 0 && (
            <ul className="space-y-1.5">
              {data.signals.map((s) => (
                <li key={s.text} className="flex gap-2 text-[12.5px] leading-snug text-ink">
                  <span className={clsx("mt-1.5 size-1.5 shrink-0 rounded-full", TONE[s.tone])} aria-hidden />
                  {s.text}
                </li>
              ))}
            </ul>
          )}

          {data.parts.length > 0 && (
            <div>
              <p className="text-[12px] font-medium text-ink-2">Where the time went</p>
              <ul className="mt-1.5 space-y-2">
                {data.parts.slice(0, 6).map((p) => (
                  <Bar
                    key={p.id}
                    label={p.name}
                    value={p.seconds}
                    of={data.parts[0].seconds}
                    note={`${timeWords(p.seconds)}${p.returns ? ` · back ${p.returns}×` : ""}`}
                  />
                ))}
              </ul>
            </div>
          )}

          {data.options.length > 0 && (
            <div>
              <p className="text-[12px] font-medium text-ink-2">The systems</p>
              <ul className="mt-1.5 space-y-2">
                {data.options.map((o) => (
                  <Bar
                    key={o.key}
                    label={`${o.name}${o.liked ? " ♥" : ""}`}
                    value={o.seconds}
                    of={Math.max(...data.options.map((x) => x.seconds))}
                    note={`${timeWords(o.seconds)}${o.picks ? ` · picked ${o.picks}×` : ""}`}
                  />
                ))}
              </ul>
            </div>
          )}

          {data.steps.length > 0 && (
            <p className="text-[12.5px] text-ink-2">
              <span className="font-medium">In the configurator:</span> {data.steps.map((s) => `${s.name} ${s.picks}×`).join(" · ")}
            </p>
          )}

          {data.notReached.length > 0 && (
            <p className="text-[12.5px] text-ink-2">
              <span className="font-medium">Never reached:</span> {data.notReached.join(", ")}
            </p>
          )}

          {data.taps.length > 0 && (
            <div>
              <p className="text-[12px] font-medium text-ink-2">Tapped, but nothing happened</p>
              <ul className="mt-1 space-y-0.5 text-[12.5px] text-ink-2">
                {data.taps.map((t) => (
                  <li key={`${t.part}${t.what}`}>
                    &ldquo;{t.what}&rdquo; in {t.part} · {t.count}×{t.rage ? " (again and again)" : ""}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-[11px] leading-relaxed text-muted">
            A guide from what they did on the page, not what they thought. Visits by anyone signed in to your business aren&apos;t counted.
          </p>
        </>
      )}
    </section>
  );
}
