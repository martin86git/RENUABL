"use client";

import type {
  EngagementType,
  FieldTarget,
  HsCheck,
  HsListed,
  HsOutcome,
  HsPipeline,
  HsProperty,
  HubSpotMap,
  OldDeals,
} from "@/lib/domain/design/hubspot-import";
import type { CopyCounts, CopyOutcome } from "@/lib/domain/design/primero-proposals";
import { ask } from "./crm";

export interface HubSpotLookView {
  pipelines: HsPipeline[];
  properties: HsProperty[];
  targets: FieldTarget[];
  guess: HubSpotMap;
  deals: HsListed[];
  already: string[];
  more: boolean;
  unread: EngagementType[];
}

/** Checks a HubSpot token and reads what is needed to match stages and fields, with every deal listed. */
export const lookAtHubSpot = (key: string) => ask<HubSpotLookView>("/api/design/hubspot", { method: "POST", body: { do: "look", key } });

/** Brings a few HubSpot deals across by the business's match. */
export const bringFromHubSpot = (key: string, ids: string[], map: HubSpotMap) =>
  ask<{ results: HsOutcome[]; unread: EngagementType[] }>("/api/design/hubspot", { method: "POST", body: { do: "bring", key, ids, map } });

/** What bringing a few HubSpot deals in would do, with nothing written. */
export const checkHubSpot = (key: string, ids: string[], map: HubSpotMap) =>
  ask<{ checks: HsCheck[] }>("/api/design/hubspot", { method: "POST", body: { do: "check", key, ids, map } });

/** Open deals already brought in from HubSpot that are older than `months` with nothing on them since. */
export const oldHubSpotDeals = (months: number) =>
  ask<OldDeals & { months: number }>("/api/design/hubspot", { method: "POST", body: { do: "old", months } });

/** Moves those deals to Lost. */
export const loseOldHubSpot = (months: number) =>
  ask<{ moved: number; months: number }>("/api/design/hubspot", { method: "POST", body: { do: "old-lost", months } });

export interface PrimeroCopyView {
  on: boolean;
  primero: boolean;
  counts: CopyCounts | null;
}

/** Where copying Primero's proposals onto the HubSpot deals stands. */
export const primeroCopyState = () => ask<PrimeroCopyView>("/api/design/hubspot/primero");

/** Copies the next few of Primero's proposals onto their deals. */
export const copyPrimeroNext = () =>
  ask<{ done: { ref: string; outcome: CopyOutcome }[]; counts: CopyCounts }>("/api/design/hubspot/primero", {
    method: "POST",
    body: { do: "next" },
  });

/** Lets the ones that couldn't be made be asked again. */
export const retryPrimeroFailed = () =>
  ask<{ counts: CopyCounts }>("/api/design/hubspot/primero", { method: "POST", body: { do: "retry" } });
