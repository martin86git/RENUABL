"use client";

// The stage label and the activity words, kept out of design-home.tsx so a page that only needs them
// (Deals, Customers, a deal) doesn't load the overview, Today and the signed-out sales page with them.
import clsx from "clsx";
import { useStageNames } from "./stage-select";
import { WON_STAGES, type JobStage, stageLabel } from "@/lib/domain/design/crm";

/** A stage as a small tag. Won and installed are the good news; lost is quiet. */
export function StageTag({ stage, small }: { stage: JobStage; small?: boolean }) {
  // The business's own names for the stages (pipeline-stages.ts).
  const stageNames = useStageNames();
  return (
    <span
      className={clsx(
        "inline-flex items-center whitespace-nowrap rounded font-medium uppercase tracking-[0.08em]",
        small ? "h-5 px-1.5 text-[10px]" : "h-6 px-2 text-[11px]",
        WON_STAGES.includes(stage)
          ? "bg-positive-soft text-positive"
          : stage === "lost"
            ? "bg-surface-2 text-muted"
            : stage === "proposal"
              ? "bg-sun text-sun-ink"
              : "bg-surface-2 text-ink-2",
      )}
    >
      {stageLabel(stage, stageNames)}
    </span>
  );
}

/** What someone did, in a word. */
export const ACTIVITY_WORD = {
  note: "Note",
  call: "Call",
  email: "Email",
  stage: "Stage",
  proposal: "Proposal",
  message: "Message",
  order: "Order",
  invoice: "Invoice",
  reminder: "Reminder",
  service: "Service",
} as const;
