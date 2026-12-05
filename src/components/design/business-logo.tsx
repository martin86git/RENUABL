"use client";

import { useEffect, useState } from "react";
import { brandImageUrl, loadBrand } from "@/lib/services/proposals";

/** Read once a tab: the business's logo seldom changes, and the top bar is on every page. */
let cached: Promise<string | null> | null = null;
const logoOf = () =>
  (cached ??= loadBrand().then((r) => {
    const logo = r.ok ? r.images.find((i) => i.kind === "logo") : undefined;
    return logo ? brandImageUrl(logo.id) : null;
  }));

/**
 * The business's own logo beside RENUABL's in the top bar (5 Dec 2026, Martin: "the users company logo should be
 * visible and perhaps to the right of the renuabl logo on desktop"). The logo from its brand kit (Settings → Brand),
 * else its name in quiet type, so the bar always says whose account it is. A fine rule parts the two.
 */
export function BusinessLogo({ name }: { name?: string | null }) {
  const [src, setSrc] = useState<string | null | undefined>(undefined);
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    let gone = false;
    void logoOf().then((u) => !gone && setSrc(u));
    return () => {
      gone = true;
    };
  }, []);
  const label = (name ?? "").trim();
  if (src === undefined || (!src && !label)) return null;
  return (
    <span className="studio-biz-logo flex h-9 min-w-0 items-center gap-4">
      <span aria-hidden className="h-6 w-px shrink-0 bg-line" />
      {src && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element -- the business's own picture, served by our route
        <img
          src={src}
          alt={label || "Your business"}
          onError={() => setBroken(true)}
          className="max-h-8 w-auto max-w-[9.5rem] object-contain"
        />
      ) : (
        <span className="max-w-[12rem] truncate text-[14px] font-medium text-ink-2">{label}</span>
      )}
    </span>
  );
}
