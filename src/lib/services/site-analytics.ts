"use client";

/**
 * The browser's side of RENUABL's own website analytics (domain/site-analytics.ts). Events wait in a short queue and go
 * to /api/t together (on a timer, and as the page is hidden). A random visitor id in localStorage, a session id that
 * ends after 30 minutes idle, and the session's source read once from the address and referrer as it starts. Nothing
 * else about the visitor: never what is typed.
 */
import { SESSION_IDLE_MINUTES, analyticsPath } from "@/lib/domain/site-analytics";

const KEY = "renuabl.analytics";
const OFF = "renuabl.analytics.off";
const ATTR = ["utm_source", "utm_medium", "utm_campaign", "gclid", "fbclid", "msclkid"];

interface Kept {
  v: string;
  s: string;
  last: number;
  a: Record<string, string>;
}

type Ev = { k: "page" | "click" | "view" | "event"; n?: string; p: string; h?: string; t: number };

let queue: Ev[] = [];
let timer: number | null = null;

const rid = () => {
  const b = new Uint8Array(12);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
};

/** This browser isn't counted (staff mark theirs on /admin/analytics). */
export function analyticsOff(): boolean {
  try {
    return localStorage.getItem(OFF) === "1";
  } catch {
    return false;
  }
}

export function setAnalyticsOff(off: boolean) {
  try {
    if (off) localStorage.setItem(OFF, "1");
    else localStorage.removeItem(OFF);
  } catch {
    // Storage blocked: nothing to remember.
  }
}

function state(): Kept | null {
  try {
    const now = Date.now();
    let k: Kept | null = null;
    try {
      k = JSON.parse(localStorage.getItem(KEY) ?? "null") as Kept | null;
    } catch {
      k = null;
    }
    const v = k && typeof k.v === "string" ? k.v : rid();
    const fresh = !k || typeof k.last !== "number" || now - k.last > SESSION_IDLE_MINUTES * 60_000;
    const url = new URL(window.location.href);
    // Only a tagged link that differs from the one the visit started on (the same page's address is read on every send).
    const tagged = ATTR.some((a) => url.searchParams.get(a) && url.searchParams.get(a) !== (k?.a?.[a] ?? ""));
    // A new visit, or an ad's tagged link opened mid-visit, starts a session and reads its source afresh.
    const next: Kept =
      fresh || tagged
        ? {
            v,
            s: rid(),
            last: now,
            a: Object.fromEntries(
              [...ATTR.map((a) => [a, url.searchParams.get(a) ?? ""]), ["referrer", document.referrer]].filter(([, x]) => x),
            ),
          }
        : { ...k!, v, last: now };
    localStorage.setItem(KEY, JSON.stringify(next));
    return next;
  } catch {
    return null;
  }
}

function flush() {
  if (timer !== null) {
    window.clearTimeout(timer);
    timer = null;
  }
  if (!queue.length) return;
  const k = state();
  if (!k) {
    queue = [];
    return;
  }
  const body = JSON.stringify({ v: k.v, s: k.s, a: k.a, w: window.innerWidth, e: queue });
  queue = [];
  try {
    if (navigator.sendBeacon?.("/api/t", new Blob([body], { type: "text/plain" }))) return;
  } catch {
    // Falls back to fetch.
  }
  void fetch("/api/t", { method: "POST", body, keepalive: true, headers: { "content-type": "text/plain" } }).catch(() => undefined);
}

function push(e: Ev) {
  if (typeof window === "undefined" || analyticsOff()) return;
  queue.push(e);
  if (queue.length >= 20) flush();
  else timer ??= window.setTimeout(flush, 4000);
}

/** A page view (public pages only; the server checks too). */
export function trackPage(path: string) {
  if (!analyticsPath(path)) return;
  push({ k: "page", p: path, t: Date.now() });
}

/** A named action: "demo-open", "signup-start"… (KEY_EVENTS). */
export function trackEvent(name: string) {
  push({ k: "event", n: name, p: window.location.pathname, t: Date.now() });
}

export function trackClick(label: string, href: string | null) {
  push({ k: "click", n: label, p: window.location.pathname, ...(href ? { h: href } : {}), t: Date.now() });
}

export function trackView(section: string) {
  push({ k: "view", n: section, p: window.location.pathname, t: Date.now() });
}

export function flushAnalytics() {
  flush();
}
