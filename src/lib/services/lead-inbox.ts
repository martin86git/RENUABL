"use client";

import type { LeadInboxEntry, LeadInboxInput, LeadInboxRun, LeadInboxSettings } from "@/lib/domain/design/lead-inbox";
import type { MailItem, MailMove } from "@/lib/domain/design/sol-mailbox";
import { ask } from "./crm";

export interface LeadInboxView {
  settings: LeadInboxSettings;
  mailboxes: { owner: string; address: string }[];
  /** The business's people a new deal can be given to. */
  people: { email: string; name: string }[];
  recent: LeadInboxEntry[];
  /** Sol's mailbox: his replies and flags, newest first. */
  mail: MailItem[];
  lastRunAt: string | null;
  lastRun: LeadInboxRun | null;
  /** Sol has stopped reading for today: why, and the sender most read. */
  stopped?: { note: string; sender: string | null } | null;
  /** When it next checks by itself, and the business's sending hours in words. */
  nextCheckAt?: string | null;
  hoursWords?: string;
  /** Sol's email work this month (reading leads, answering, inbox help): answers and the credits they took. */
  credits?: { count: number; credits: number };
}

/** The lead inbox as set, the business's connected mailboxes and the latest emails it looked at. */
export const loadLeadInbox = () => ask<LeadInboxView>("/api/design/lead-inbox");

/** Keeps the lead inbox's setting. */
export const saveLeadInbox = (s: LeadInboxInput) =>
  ask<Pick<LeadInboxView, "settings" | "lastRunAt" | "lastRun">>("/api/design/lead-inbox", { method: "POST", body: { do: "save", ...s } });

/** Checks the mailbox now. */
export const checkLeadInbox = () =>
  ask<{ run: LeadInboxRun; recent: LeadInboxEntry[]; mail: MailItem[] }>("/api/design/lead-inbox", {
    method: "POST",
    body: { do: "check" },
  });

/** Only whether Sol has stopped reading the mailbox for today (the notice on every page). */
export const loadMailboxStopped = () =>
  ask<{ stopped: { note: string; sender: string | null } | null; address: string | null }>("/api/design/lead-inbox?stopped=1");

/** The owner lifts today's reading limit. */
export const keepReadingToday = () => ask<LeadInboxView>("/api/design/lead-inbox", { method: "POST", body: { do: "keep-reading" } });

/** Puts the sender most read on the never-a-lead list. */
export const passOverSender = (sender: string) =>
  ask<LeadInboxView>("/api/design/lead-inbox", { method: "POST", body: { do: "pass-over", sender } });

/** A person's move on one of Sol's replies or flags. */
export const moveSolMail = (id: string, move: MailMove, reply?: string) =>
  ask<{ mail: MailItem[] }>("/api/design/lead-inbox", {
    method: "POST",
    body: { do: "mail", id, move, ...(reply !== undefined ? { reply } : {}) },
  });
