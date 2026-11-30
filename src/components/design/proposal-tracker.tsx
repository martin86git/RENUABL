"use client";

/**
 * What the customer does on their proposal, configurator and order page (30 Nov 2026, Martin: proposal insights), sent
 * to the business as beats (`Beat` in proposal-insights.ts): the part being read each second, how far down, the system
 * on show, presses, taps on things that do nothing, and big scrolls back up. Never a word they type or a key they press.
 * Each page in a browser is one visit; a beat goes every 15 s while in view and as the page is hidden or left.
 */
import { useEffect, useRef } from "react";
import { INSIGHT_LIMITS, type Beat, type DeadTap, type InsightPage, type TapKind } from "@/lib/domain/design/proposal-insights";

const INTERACTIVE =
  "a,button,input,select,textarea,label,summary,video,audio,iframe,[role=button],[role=switch],[role=tab],[role=slider],[contenteditable=true],[tabindex]:not([tabindex='-1'])";
/** Taps in these aren't the proposal's own content (the chat, a question card, a dialog). */
const SKIP = "[role=dialog],[role=log],[data-insight-skip]";
const IDLE_MS = 30_000;

type Delta = Omit<Beat, "visit" | "page" | "device" | "scroll" | "shown">;
const empty = (): Delta => ({ active: 0, blocks: {}, returns: {}, options: {}, picks: {}, taps: [], ups: 0 });
const bump = (m: Record<string, number>, k: string, by = 1) => (m[k] = (m[k] ?? 0) + by);

function visitId(): string {
  try {
    return crypto.randomUUID().replace(/-/g, "");
  } catch {
    return Math.random().toString(36).slice(2, 14) + Date.now().toString(36);
  }
}

function tapKind(el: Element, words: string): TapKind {
  if (el.closest("img,svg,canvas,picture,figure")) return "picture";
  if (el.closest("h1,h2,h3,h4")) return "heading";
  return /[$%]|\d/.test(words) ? "figure" : "text";
}

/** The part of the page being read: the one across the line a little above the middle of the screen. */
function partNow(): string | null {
  const line = window.innerHeight * 0.45;
  let best: { id: string; seen: number } | null = null;
  for (const el of document.querySelectorAll<HTMLElement>("[data-block]")) {
    const r = el.getBoundingClientRect();
    if (r.top <= line && r.bottom >= line) return el.dataset.block ?? null;
    const seen = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
    if (seen > 0 && (!best || seen > best.seen)) best = { id: el.dataset.block ?? "", seen };
  }
  return best?.id || null;
}

export function useVisitTracker({ token, page, option }: { token: string; page: InsightPage; option?: string | null }) {
  const optionRef = useRef(option ?? null);
  useEffect(() => {
    optionRef.current = option ?? null;
  }, [option]);
  const delta = useRef<Delta>(empty());

  useEffect(() => {
    const visit = visitId();
    const url = `/api/proposal/${encodeURIComponent(token)}/insights`;
    const device = window.matchMedia("(pointer: coarse)").matches && window.innerWidth < 1024 ? "phone" : "computer";
    let lastInput = Date.now();
    let scroll = 0;
    let lastY = window.scrollY;
    let upRun = 0;
    let upCounted = false;
    const visited = new Set<string>();
    let held: string | null = null;
    let candidate: { id: string; ticks: number } | null = null;
    let lastTap: { x: number; y: number; at: number; tap: DeadTap; count: number } | null = null;

    const shown = () =>
      [...document.querySelectorAll<HTMLElement>("[data-block]")]
        .map((el) => el.dataset.block ?? "")
        .filter(Boolean)
        .slice(0, INSIGHT_LIMITS.keys);
    const depth = () => {
      const h = document.documentElement.scrollHeight;
      return h ? Math.min(100, Math.round(((window.scrollY + window.innerHeight) / h) * 100)) : 0;
    };

    const send = (leaving = false) => {
      const d = delta.current;
      if (!d.active && !Object.keys(d.picks).length && !d.taps.length && !leaving) return;
      delta.current = empty();
      const beat: Beat = { ...d, visit, page, device, scroll, shown: shown() };
      const body = JSON.stringify(beat);
      try {
        if (leaving && navigator.sendBeacon?.(url, new Blob([body], { type: "application/json" }))) return;
      } catch {
        // Falls through to fetch.
      }
      void fetch(url, { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
    };

    const awake = () => (lastInput = Date.now());
    const onScroll = () => {
      awake();
      scroll = Math.max(scroll, depth());
      const y = window.scrollY;
      if (y < lastY) {
        upRun += lastY - y;
        if (upRun > 900 && !upCounted) {
          delta.current.ups++;
          upCounted = true;
        }
      } else if (y - lastY > 0) {
        upRun = 0;
        upCounted = false;
      }
      lastY = y;
    };
    const onClick = (e: MouseEvent) => {
      awake();
      const el = e.target instanceof Element ? e.target : null;
      if (!el || el.closest(SKIP)) return;
      const live = el.closest(INTERACTIVE);
      if (live) {
        const step = live.closest<HTMLElement>("[data-config-step]")?.dataset.configStep;
        if (step) bump(delta.current.picks, step);
        return;
      }
      const raw = (el.getAttribute("alt") || el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim();
      const what = raw.length > 80 ? raw.split(" ").slice(0, 6).join(" ") + "…" : raw;
      const block = el.closest<HTMLElement>("[data-block]")?.dataset.block ?? "page";
      const now = Date.now();
      if (lastTap && now - lastTap.at < 1200 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 40) {
        lastTap.count++;
        lastTap.at = now;
        if (lastTap.count >= 3) lastTap.tap.rage = true;
        return;
      }
      const tap: DeadTap = { block, what: what.slice(0, INSIGHT_LIMITS.what), kind: tapKind(el, what) };
      if (delta.current.taps.length < INSIGHT_LIMITS.taps) delta.current.taps.push(tap);
      lastTap = { x: e.clientX, y: e.clientY, at: now, tap, count: 1 };
    };

    const tick = window.setInterval(() => {
      if (document.visibilityState !== "visible" || Date.now() - lastInput > IDLE_MS) return;
      const d = delta.current;
      d.active++;
      if (optionRef.current) bump(d.options, optionRef.current);
      const part = partNow();
      if (!part) return;
      bump(d.blocks, part);
      // A part counts as gone back to once it is read again for two seconds after another part.
      if (part === held) candidate = null;
      else if (candidate?.id === part && ++candidate.ticks >= 2) {
        if (held) visited.add(held);
        if (visited.has(part)) bump(d.returns, part);
        held = part;
        candidate = null;
      } else if (candidate?.id !== part) candidate = { id: part, ticks: 1 };
      if (!held) held = part;
    }, 1000);
    const beat = window.setInterval(() => send(), INSIGHT_LIMITS.beatMs);
    const onHide = () => document.visibilityState === "hidden" && send(true);
    const onLeave = () => send(true);

    scroll = depth();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", awake, { passive: true });
    window.addEventListener("keydown", awake);
    window.addEventListener("touchstart", awake, { passive: true });
    document.addEventListener("click", onClick, true);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onLeave);
    return () => {
      send(true);
      window.clearInterval(tick);
      window.clearInterval(beat);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", awake);
      window.removeEventListener("keydown", awake);
      window.removeEventListener("touchstart", awake);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onLeave);
    };
  }, [token, page]);

  /** A press worth knowing: "pick:<key>", "like:<key>". */
  return { pick: (key: string) => bump(delta.current.picks, key) };
}
