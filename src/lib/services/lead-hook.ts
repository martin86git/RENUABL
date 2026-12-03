"use client";

import type { HookEntry, LeadHookSettings } from "@/lib/domain/design/lead-hook";
import { ask } from "./crm";

export interface LeadHookView {
  settings: LeadHookSettings;
  /** The address to give Zapier. */
  url: string;
  lastAt: string | null;
  recent: HookEntry[];
}

/** The webhook as set, its address, and the latest leads posted to it, with who new deals can be given to. */
export const loadLeadHook = () => ask<LeadHookView & { people: { email: string; name: string }[] }>("/api/design/lead-hook");

/** Keeps the webhook's setting. */
export const saveLeadHook = (s: LeadHookSettings) =>
  ask<LeadHookView>("/api/design/lead-hook", { method: "POST", body: { do: "save", ...s } });

/** A new address; the old one stops taking leads. */
export const renewLeadHook = () => ask<LeadHookView>("/api/design/lead-hook", { method: "POST", body: { do: "renew" } });

/** Sends a test lead through the address. */
export const testLeadHook = () => ask<LeadHookView>("/api/design/lead-hook", { method: "POST", body: { do: "test" } });
