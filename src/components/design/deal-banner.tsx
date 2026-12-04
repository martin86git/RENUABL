"use client";

import { useDealStageLabel } from "./stage-select";
import { StageChip } from "./deal-menus";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { CalendarCheck, ChevronUp, Maximize2, MapPin, PenTool } from "lucide-react";
import type { ReactNode } from "react";
import { ROOF_IMAGE } from "@/lib/domain/design/roof-design";
import type { Customer, Job, JobStage } from "@/lib/domain/design/crm";
import type { JobDrawing } from "@/lib/domain/design/job-card";
import type { DealPulse } from "@/lib/domain/design/deal-heat";
import type { BannerFigure } from "@/lib/domain/design/system-summary";
import { loadJobCard } from "@/lib/services/job-card";
import { dollars, shortDate } from "@/lib/services/crm";
import { DealPulseBadges } from "./deal-pulse";

/** The banner's shape, wide and low: width over height. */
const BANNER_ASPECT = 3.2;

/**
 * The part of the roof picture the banner shows: the drawing's own crop (close on the panels) widened to the banner's
 * shape with room round it, kept inside the photo. With no drawing, the middle of the photo, where the address is.
 */
export function bannerView(viewBox: string | null, aspect = BANNER_ASPECT, room = 1.5): string {
  const W = ROOF_IMAGE.width;
  const H = ROOF_IMAGE.height;
  let cx = W / 2;
  let cy = H / 2;
  let w = W * 0.66;
  let h = w / aspect;
  if (viewBox) {
    const [x, y, vw, vh] = viewBox.split(" ").map(Number);
    if ([x, y, vw, vh].every(Number.isFinite) && vw > 0 && vh > 0) {
      cx = x + vw / 2;
      cy = y + vh / 2;
      // Room round the panels, then the banner's shape.
      w = Math.max(vw * room, vh * room * aspect);
      h = w / aspect;
    }
  }
  // Never wider or taller than the photo.
  if (w > W) {
    w = W;
    h = w / aspect;
  }
  if (h > H) {
    h = H;
    w = h * aspect;
  }
  const x = Math.min(Math.max(cx - w / 2, 0), W - w);
  const y = Math.min(Math.max(cy - h / 2, 0), H - h);
  return [x, y, w, h].map((n) => Math.round(n * 10) / 10).join(" ");
}

/**
 * The top of a deal (10 Nov 2026, Martin: the picture across the whole column had stopped telling him anything; the
 * banner should say something useful, the system's size, panels and storage, with the roof as a third of it). Down the
 * left on graphite: who it's for, where, the stage, the price, the deal's clock and heat, then the system in figures
 * (`bannerFigures`). On the right, the roof from above with its design drawn on it, and when the design has a battery,
 * a wall with the battery on it and its kWh. Pressing the roof opens the designer over the page.
 */
export function DealBanner({
  job,
  customer,
  designVersion = 0,
  pulse,
  figures,
  onDesign,
  onPlace,
  compact = false,
  actions,
  onStage,
}: {
  job: Job;
  customer: Customer;
  /** Changes whenever the design is saved: the banner then draws it again. */
  designVersion?: number;
  pulse: DealPulse | null;
  /** The system in figures, from the deal's system details. */
  figures: BannerFigure[];
  onDesign: (() => void) | null;
  onPlace: () => void;
  /** Slimmer, without the figures (8 Nov 2026, Martin: on any tab but the deal's own the tab's work belongs in the first fold). */
  compact?: boolean;
  /** On a phone, the ways of reaching the customer (Call, Email), in the banner's top right corner. */
  actions?: ReactNode;
  /** Moving the deal from the stage on the banner (26 Nov 2026, Martin): absent, the stage is a plain chip. */
  onStage?: (change: { stage: JobStage; subStage: string | null }) => void;
}) {
  // Stages by the business's own names (pipeline-stages.ts).
  const stageWords = useDealStageLabel();
  // On a phone the roof is a strip; a tap opens it tall to look at the layout, and the design from there (21 Nov 2026).
  const [roofOpen, setRoofOpen] = useState(false);
  const [drawing, setDrawing] = useState<JobDrawing | null>(null);
  useEffect(() => {
    if (!job.projectId) return;
    let gone = false;
    void loadJobCard(job.id).then((r) => {
      if (!gone && r.ok) setDrawing(r.card.layout ?? null);
    });
    return () => {
      gone = true;
    };
  }, [job.id, job.projectId, designVersion]);

  const picture = roofPicture(job, designVersion);
  const where = job.address || customer.address;

  return (
    <section className="overflow-hidden rounded-[24px] bg-primary max-sm:rounded-[20px] text-white shadow-[0_8px_30px_rgba(11,11,12,0.10)]">
      {/* From xl the roof stands on its own beside the deal (DealRoofCard), so the banner is who it is for alone. */}
      <div className="grid sm:grid-cols-[minmax(0,1fr)_minmax(0,34%)] xl:grid-cols-1">
        <div
          className={clsx(
            "min-w-0",
            // On a phone (21 Nov 2026, Martin): smaller, the kit stacked down the right beside who it's for.
            "max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:items-start max-sm:gap-x-3 max-sm:gap-y-2 max-sm:px-3.5 max-sm:py-3",
            "sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-6 sm:gap-y-4",
            compact ? "sm:px-6 sm:py-4" : "sm:p-6",
          )}
        >
          <div className="min-w-0">
            <h1
              className={clsx(
                "truncate leading-tight tracking-tight max-sm:text-[18px]",
                compact ? "text-[21px]" : "text-[26px] sm:text-[28px]",
              )}
            >
              {customer.name}
            </h1>
            <p className="mt-0.5 truncate text-sm text-white/75 max-sm:text-[11.5px]">
              {where || "No address yet"}
              {job.title ? ` · ${job.title}` : ""}
            </p>
            <div className={clsx("flex flex-wrap items-center gap-2 max-sm:mt-1.5 max-sm:gap-1", compact ? "mt-2" : "mt-3")}>
              {onStage ? <StageChip job={job} onChange={onStage} /> : <Chip>{stageWords(job)}</Chip>}
              {job.value != null && <Chip>{dollars(job.value)}</Chip>}
              {job.installDate && (
                <span className="max-sm:hidden">
                  <Chip>
                    <CalendarCheck className="mr-1.5 size-3.5 text-sun-line max-sm:mr-1 max-sm:size-3" aria-hidden />
                    Installing {shortDate(job.installDate)}
                  </Chip>
                </span>
              )}
              {pulse && (
                <span className="[&>*]:mt-0 max-sm:basis-full">
                  <DealPulseBadges clock={pulse.clock} heat={pulse.heat} />
                </span>
              )}
            </div>
          </div>
          {/* On a phone (21 Nov 2026, Martin): Call and Email, then the kit down the right edge, its words left of each icon. */}
          <div className="max-sm:flex max-sm:flex-col max-sm:items-end max-sm:gap-2.5">
            {actions && <div className="sm:hidden">{actions}</div>}
            <Kit figures={figures} compact={compact} />
          </div>
          {/* On a phone the install day drops under who it's for and the kit, on its own line (26 Nov 2026, Martin). */}
          {job.installDate && (
            <div className="col-span-2 sm:hidden">
              <Chip>
                <CalendarCheck className="mr-1.5 size-3.5 text-sun-line max-sm:mr-1 max-sm:size-3" aria-hidden />
                Installing {shortDate(job.installDate)}
              </Chip>
            </div>
          )}
        </div>

        {/* The roof, a third of the banner: the design on it, and the battery on its wall when there is one. */}
        <div
          className={clsx(
            "relative bg-black/20 xl:hidden",
            compact ? "min-h-[6.5rem]" : "min-h-[8.5rem]",
            roofOpen ? "max-sm:min-h-[17rem]" : "max-sm:min-h-[4.5rem]",
            "transition-[min-height] duration-300",
          )}
        >
          {picture ? (
            <svg
              viewBox={bannerView(drawing?.viewBox ?? null, 1.5, 1.25)}
              preserveAspectRatio="xMidYMid slice"
              className="absolute inset-0 h-full w-full"
              role="img"
              aria-label={drawing ? "The roof with its design" : "The roof from above"}
            >
              <image href={picture} x={0} y={0} width={ROOF_IMAGE.width} height={ROOF_IMAGE.height} />
              {/* Made on the server from the design's numbers and fixed words only (jobDrawing). */}
              {drawing && <g dangerouslySetInnerHTML={{ __html: drawing.marks }} />}
            </svg>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center p-4">
              <button
                type="button"
                onClick={onPlace}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/90 px-3.5 text-[13px] font-medium text-ink shadow-sm hover:bg-white"
              >
                <MapPin className="size-3.5 text-sun-line" aria-hidden />
                Find the address to see the roof
              </button>
            </div>
          )}
          {picture && onDesign && (
            <button
              type="button"
              onClick={() => {
                // On a phone the first tap opens the strip tall; the design is a tap on its own button from there.
                if (!roofOpen && window.matchMedia("(max-width: 639px)").matches) setRoofOpen(true);
                else onDesign();
              }}
              title={job.projectId ? "Open the design" : "Design this roof"}
              className="absolute inset-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sun-line"
              aria-label={roofOpen ? (job.projectId ? "Open the design" : "Design this roof") : "Show the roof larger"}
            />
          )}
          {picture && !roofOpen && (
            <span
              aria-hidden
              className="pointer-events-none absolute bottom-2 right-2 flex size-7 items-center justify-center rounded-full bg-black/45 text-white sm:hidden"
            >
              <Maximize2 className="size-3.5" />
            </span>
          )}
          {picture && roofOpen && (
            <div className="absolute inset-x-2 bottom-2 flex items-center justify-between sm:hidden">
              <button
                type="button"
                onClick={() => setRoofOpen(false)}
                className="inline-flex h-8 items-center gap-1 rounded-full bg-black/55 px-3 text-[12px] font-medium text-white"
              >
                <ChevronUp className="size-3.5" aria-hidden />
                Smaller
              </button>
              {onDesign && (
                <button
                  type="button"
                  onClick={onDesign}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full bg-sun-line px-3 text-[12px] font-semibold text-white"
                >
                  <PenTool className="size-3.5" aria-hidden />
                  {job.projectId ? "Open the design" : "Design it"}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * The roof picture from above, or null with no place on the map: the deal's own (4 Dec 2026, Martin), the Nearmap
 * capture its design is drawn on when that is the picture in use, else Google's. `v` reads it again after a save.
 */
function roofPicture(job: Job, v = 0): string | null {
  if (job.lat === null || job.lng === null) return null;
  const at = `${job.lat.toFixed(6)},${job.lng.toFixed(6)}`;
  return `/api/design/jobs/${job.id}/roof?at=${at}&d=${job.projectId ?? ""}&v=${v}-${encodeURIComponent(job.updatedAt)}`;
}

/** The deal's design as drawn on its roof (the design signed for, else the primary), read again when it is saved. */
export function useDealDrawing(job: Job | null, designVersion: number): JobDrawing | null {
  const [drawing, setDrawing] = useState<JobDrawing | null>(null);
  const jobId = job?.id;
  const projectId = job?.projectId;
  useEffect(() => {
    if (!jobId || !projectId) return;
    let gone = false;
    void loadJobCard(jobId).then((r) => {
      if (!gone && r.ok) setDrawing(r.card.layout ?? null);
    });
    return () => {
      gone = true;
    };
  }, [jobId, projectId, designVersion]);
  return drawing;
}

/**
 * The home from above, standing beside the deal (3 Dec 2026, Martin: "a vertical home rooftop snapshot… to sit on the
 * right hand side of the deal page. it can be slightly smaller"): the roof with its design drawn on it, who and where,
 * and the designer a press away. It stays in view as the deal scrolls. Shown from xl, where the banner drops its roof.
 */
export function DealRoofCard({
  job,
  customer,
  drawing,
  onDesign,
  onPlace,
}: {
  job: Job;
  customer: Customer;
  drawing: JobDrawing | null;
  onDesign: (() => void) | null;
  onPlace: () => void;
}) {
  const picture = roofPicture(job);
  const where = job.address || customer.address;
  return (
    <aside
      aria-label="Their roof"
      className="overflow-hidden rounded-[24px] bg-surface shadow-[0_8px_30px_rgba(11,11,12,0.08)] ring-2 ring-sun-line/45"
    >
      <div className="relative aspect-[3/4] bg-surface-2">
        {picture ? (
          <svg
            viewBox={bannerView(drawing?.viewBox ?? null, 0.75, 1.25)}
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 h-full w-full"
            role="img"
            aria-label={drawing ? "The roof with its design" : "The roof from above"}
          >
            <image href={picture} x={0} y={0} width={ROOF_IMAGE.width} height={ROOF_IMAGE.height} />
            {/* Made on the server from the design's numbers and fixed words only (jobDrawing). */}
            {drawing && <g dangerouslySetInnerHTML={{ __html: drawing.marks }} />}
          </svg>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center">
            <MapPin className="size-6 text-muted" aria-hidden />
            <p className="text-[13px] text-muted">Not on the map yet</p>
          </div>
        )}
        {picture && onDesign && (
          <button
            type="button"
            onClick={onDesign}
            aria-label={job.projectId ? "Open the design" : "Design this roof"}
            className="absolute inset-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sun-line"
          />
        )}
      </div>
      <div className="p-4">
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">Their roof</p>
        <p className="mt-1 truncate text-[15px] font-medium text-ink">{customer.name}</p>
        <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-snug text-ink-2">{where || "No address yet"}</p>
        {picture ? (
          onDesign && (
            <button
              type="button"
              onClick={onDesign}
              className="mt-3 inline-flex h-8 items-center rounded-full bg-sun px-3 text-[12.5px] font-medium text-sun-ink ring-1 ring-sun-line/40 hover:ring-sun-line"
            >
              {job.projectId ? "Open in the designer" : "Design this roof"}
            </button>
          )
        ) : (
          <button
            type="button"
            onClick={onPlace}
            className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-full bg-surface-2 px-3 text-[12.5px] font-medium text-ink ring-1 ring-line hover:ring-ink/30"
          >
            <MapPin className="size-3.5 text-sun-line" aria-hidden /> Find the address
          </button>
        )}
      </div>
    </aside>
  );
}

/**
 * The system as its kit (10 Nov 2026, Martin: a house didn't say at a glance what he needed; the panels and the battery
 * do): each part the deal knows, as its icon in the signal orange with its size and a few words under it.
 */
function Kit({ figures, compact }: { figures: BannerFigure[]; compact: boolean }) {
  if (!figures.length)
    return <p className="text-[13px] text-white/60 max-sm:max-w-[6rem] max-sm:text-right max-sm:text-[12px]">No system designed yet</p>;
  return (
    <dl
      className={clsx(
        "flex max-sm:flex-col max-sm:items-end max-sm:gap-y-1.5 sm:flex-wrap",
        compact ? "sm:gap-x-5 sm:gap-y-2" : "sm:gap-x-6 sm:gap-y-3",
      )}
    >
      {figures.map((f) => {
        const Icon = KIT_ICONS[f.label] ?? PanelIcon;
        return (
          <div key={f.label} className="flex min-w-0 items-center gap-2.5 max-sm:flex-row-reverse max-sm:gap-2">
            <span
              className={clsx(
                "flex shrink-0 items-center justify-center rounded-full bg-white/10 text-sun-line ring-1 ring-white/15 max-sm:size-8",
                compact ? "size-8" : "size-10",
              )}
              aria-hidden
            >
              <Icon className={clsx("max-sm:size-[17px]", compact ? "size-[18px]" : "size-[22px]")} />
            </span>
            <div className="min-w-0 max-sm:text-right">
              <dt className="sr-only">{f.label}</dt>
              <dd className={clsx("tabular-nums leading-tight text-white max-sm:text-[13px]", compact ? "text-[14px]" : "text-[16px]")}>
                {f.label === "EV charger" ? "EV charger" : f.value}
              </dd>
              {f.note && !compact && <dd className="max-w-[10rem] truncate text-[12px] text-white/60 max-sm:hidden">{f.note}</dd>}
            </div>
          </div>
        );
      })}
    </dl>
  );
}

/** The kit on a phone: one row of small badges, an icon and its size each (21 Nov 2026, Martin). */

type IconProps = { className?: string };
const LINE = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** The kit's icons, in the brand's line (a 24 box, 2-unit round-capped strokes, as the Marketplace's mark). */
export function PanelIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" {...LINE} className={className}>
      <path d="M5 4h14l2 12H3z" />
      <path d="M4 10h16M9.7 4 9 16M14.3 4l.7 12" strokeWidth={1.5} />
      <path d="M12 16v4M8 20h8" />
    </svg>
  );
}
export function BatteryIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" {...LINE} className={className}>
      <rect x="6" y="4" width="12" height="17" rx="2.5" />
      <path d="M10 2h4" />
      <path d="M9 17h6M9 13.5h6" strokeWidth={2.4} />
    </svg>
  );
}
export function InverterIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" {...LINE} className={className}>
      <rect x="4" y="3" width="16" height="18" rx="2.5" />
      <path d="m13 7-3 5h4l-3 5" />
    </svg>
  );
}
export function ChargerIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" {...LINE} className={className}>
      <path d="M9 3v4M15 3v4" />
      <path d="M6 7h12v3a6 6 0 0 1-12 0z" />
      <path d="M12 16v5" />
    </svg>
  );
}
const KIT_ICONS: Record<string, (p: IconProps) => React.ReactNode> = {
  Solar: PanelIcon,
  Battery: BatteryIcon,
  Inverter: InverterIcon,
  "EV charger": ChargerIcon,
};

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex h-7 items-center rounded-full bg-white/10 px-3 text-[13px] tabular-nums text-white ring-1 ring-white/15 max-sm:h-[22px] max-sm:px-2 max-sm:text-[11px]">
      {children}
    </span>
  );
}
