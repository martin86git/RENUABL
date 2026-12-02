"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { analyticsPath } from "@/lib/domain/site-analytics";
import { flushAnalytics, trackClick, trackEvent, trackPage, trackView } from "@/lib/services/site-analytics";

/** What a click was on, in a few words: its own label, else its words, never a field's contents. */
function labelOf(el: HTMLElement): string {
  const own = el.dataset.trackLabel || el.getAttribute("aria-label") || el.getAttribute("title") || el.innerText || "";
  return own.replace(/\s+/g, " ").trim().slice(0, 80);
}

/**
 * RENUABL's own website analytics on the public pages (domain/site-analytics.ts): each page viewed, every link or button
 * pressed, which sections of a page were scrolled to, and the named actions pages send (`trackEvent`). For staff on
 * /admin/analytics only.
 */
export function SiteAnalytics() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || !analyticsPath(pathname)) return;
    trackPage(pathname);
    const seen = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          const name = el.dataset.trackView || el.id;
          if (!name || seen.has(name)) continue;
          seen.add(name);
          trackView(name);
          if (name === "pricing") trackEvent("pricing-view");
          io.unobserve(el);
        }
      },
      { threshold: 0.35 },
    );
    const scan = () => document.querySelectorAll("section[id], [data-track-view]").forEach((el) => io.observe(el));
    const timers = [window.setTimeout(scan, 400), window.setTimeout(scan, 2500)];
    return () => {
      io.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [pathname]);

  useEffect(() => {
    const onClick = (ev: MouseEvent) => {
      if (!analyticsPath(window.location.pathname)) return;
      const el = (ev.target as HTMLElement | null)?.closest<HTMLElement>("a, button, [role=button], [data-track]");
      if (!el) return;
      const label = labelOf(el);
      const href = el instanceof HTMLAnchorElement ? el.getAttribute("href") : null;
      if (label || href) trackClick(label || "(no label)", href);
      if (el.dataset.track) trackEvent(el.dataset.track);
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") flushAnalytics();
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flushAnalytics);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flushAnalytics);
    };
  }, []);

  return null;
}
