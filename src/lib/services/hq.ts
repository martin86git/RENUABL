/** RENUABL admin for staff (domain/design/hq.ts): what it shows, and answering a business's support ticket. */
import type { HqBooking, HqLead, HqSiteCall, OwnCustomer } from "@/lib/domain/design/hq";
import type { DesignBusinessRow } from "@/lib/server/design-admin-repo";
import type { StaffTicket } from "@/lib/server/design-support";
import { ask } from "./crm";

export type HqView = {
  leads: HqLead[];
  tickets: StaffTicket[];
  businesses: DesignBusinessRow[];
  own: OwnCustomer[];
  calls: HqSiteCall[];
};

export const loadHq = () => ask<HqView>("/api/design/hq");

/** Only the homepage's test calls: asked every few seconds while RENUABL admin is open. */
export const loadSiteCalls = () => ask<{ calls: HqSiteCall[]; bookings?: HqBooking[] }>("/api/design/hq?calls=1");

export const answerTicket = (
  body: { id: string; do: "reply"; text: string; resolve?: boolean } | { id: string; do: "resolve" | "reopen" },
) => ask<{ emailed?: boolean }>("/api/design/hq", { method: "POST", body });

/** Tells the agent something on a homepage test call that's on: a note, or words to say as written. */
export const steerSiteCall = (call: string, text: string, say: boolean) =>
  ask("/api/design/hq", { method: "POST", body: { do: "steer", call, text, say } });

/** Removes customers, with their deals, from the staff member's own account for good. */
export const removeOwnCustomers = (ids: string[]) =>
  ask<{ removed: number }>("/api/design/hq", { method: "POST", body: { do: "remove-customers", ids } });
