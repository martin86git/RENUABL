/**
 * Server only, for RENUABL's staff alone (domain/design/hq.ts): the people who asked about RENUABL Business. Like
 * design-admin-repo.ts it reads across businesses, so it is never called from a business's own routes.
 */
import { cleanSiteLine, cleanSiteLines, type HqBooking, type HqLead, type HqSiteCall } from "@/lib/domain/design/hq";
import { query } from "./db";

/** The latest enquiries: demos booked, details given in a demo account, Talk to sales, and the Marketplace waiting list. */
export async function hqLeads(): Promise<HqLead[]> {
  const rows = await query<{
    id: string;
    kind: string;
    email: string;
    name: string | null;
    business: string | null;
    mobile: string | null;
    users: number | null;
    note: string | null;
    at: Date | string;
  }>(`select id, kind, email, name, business, mobile, users, note, at from design_leads order by at desc limit 300`);
  return rows.map((r) => ({ ...r, at: new Date(r.at).toISOString() }));
}

/** The homepage's test calls, newest first (site-call.ts): RENUABL admin's Test calls tab. */
export async function hqSiteCalls(): Promise<HqSiteCall[]> {
  const rows = await query<{
    id: string;
    created_at: Date | string;
    mobile: string | null;
    mobile_tail: string | null;
    agent: string | null;
    ended_at: Date | string | null;
    seconds: number | null;
    ended_reason: string | null;
    summary: string | null;
    transcript: string | null;
    booked_at: Date | string | null;
    live_status: string | null;
    started_at: Date | string | null;
    lines: unknown;
    partial: unknown;
    steerable: boolean;
  }>(
    `select id, created_at, mobile, mobile_tail, agent, ended_at, seconds, ended_reason, summary, transcript, booked_at,
            live_status, started_at, lines, partial,
            (control_url is not null and live_status = 'in-progress' and ended_at is null) as steerable
       from site_calls order by created_at desc limit 200`,
  );
  return rows.map((r) => ({
    id: r.id,
    at: new Date(r.created_at).toISOString(),
    mobile: r.mobile,
    tail: r.mobile_tail,
    agent: r.agent,
    endedAt: r.ended_at ? new Date(r.ended_at).toISOString() : null,
    seconds: r.seconds,
    endedReason: r.ended_reason,
    summary: r.summary,
    transcript: r.transcript,
    booked: !!r.booked_at,
    liveStatus: r.live_status,
    startedAt: r.started_at ? new Date(r.started_at).toISOString() : null,
    lines: cleanSiteLines(r.lines),
    partial: cleanSiteLine(r.partial),
    canSteer: r.steerable === true,
  }));
}

/** Demos booked in the last day, newest first: the box staff see bottom right as one comes in. */
export async function hqRecentBookings(): Promise<HqBooking[]> {
  const rows = await query<{
    id: string;
    name: string | null;
    business: string | null;
    email: string;
    mobile: string | null;
    note: string | null;
    at: Date | string;
  }>(
    `select id, name, business, email, mobile, note, at from design_leads
       where kind = 'demo-request' and at > now() - interval '1 day' order by at desc limit 20`,
  );
  return rows.map((r) => ({ ...r, at: new Date(r.at).toISOString() }));
}
