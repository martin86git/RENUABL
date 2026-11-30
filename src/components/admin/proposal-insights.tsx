/**
 * RENUABL's view of how proposals and the configurator are used across every business (30 Nov 2026, Martin): how far
 * people read, where time goes, what they go back to, taps on things that do nothing, the configurator's steps, and
 * what is worth changing. No words from any page, no link and no business named.
 */
import { timeWords, type PlatformInsights } from "@/lib/domain/design/proposal-insights";

const pc = (n: number) => `${Math.round(n * 100)}%`;

function Row({ label, share, note }: { label: string; share: number; note?: string }) {
  return (
    <li>
      <div className="flex items-baseline justify-between gap-2 text-[13px]">
        <span className="min-w-0 truncate">{label}</span>
        <span className="shrink-0 tabular-nums text-muted">{note ?? pc(share)}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-forest" style={{ width: `${Math.max(2, share * 100)}%` }} />
      </div>
    </li>
  );
}

export function ProposalInsightsPanel({ data }: { data: PlatformInsights }) {
  if (!data.visits) return <p className="px-5 py-4 text-[13px] text-muted">No visits to customers&apos; proposals yet.</p>;
  return (
    <div className="space-y-6 px-5 py-4">
      <p className="text-[13px] text-muted">
        {data.visits} visits to {data.proposals} proposals · half read for {timeWords(data.medianSeconds)} or longer · {pc(data.phoneShare)}{" "}
        on a phone · {pc(data.configureShare)} of proposals opened the configurator
      </p>
      {data.watch.length > 0 && (
        <div>
          <p className="text-[13px] font-medium">Worth changing</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[13px]">
            {data.watch.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <p className="text-[13px] font-medium">How far down the proposal</p>
          <ul className="mt-2 space-y-2">
            {data.depth.map((d) => (
              <Row key={d.at} label={`${d.at}% of the page`} share={d.share} />
            ))}
          </ul>
        </div>
        <div>
          <p className="text-[13px] font-medium">Configurator steps used</p>
          <ul className="mt-2 space-y-2">
            {data.steps.map((s) => (
              <Row
                key={s.id}
                label={s.name}
                share={s.share}
                note={`${pc(s.share)}${s.avgPicks ? ` · ${s.avgPicks.toFixed(1)} presses` : ""}`}
              />
            ))}
          </ul>
        </div>
      </div>
      <div>
        <p className="text-[13px] font-medium">Each part: share of visits reaching it, time there, times gone back</p>
        <ul className="mt-2 grid gap-x-6 gap-y-2 md:grid-cols-2">
          {data.parts.map((p) => (
            <Row
              key={p.id}
              label={p.name}
              share={p.reach}
              note={`${pc(p.reach)} · ${timeWords(p.avgSeconds)}${p.returns >= 0.3 ? ` · back ${p.returns.toFixed(1)}×` : ""}`}
            />
          ))}
        </ul>
      </div>
      {data.taps.length > 0 && (
        <div>
          <p className="text-[13px] font-medium">Taps on things that do nothing</p>
          <ul className="mt-1.5 space-y-0.5 text-[13px]">
            {data.taps.map((t) => (
              <li key={`${t.part}${t.kind}`}>
                A {t.kind} in {t.part} · {t.count}×{t.rage ? ` · ${t.rage} again and again` : ""}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
